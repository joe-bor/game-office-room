import * as THREE from 'three';
import { dimensions, value } from './model.js';
import { architecturePresentation } from './architecture-presentation.js';

function surface(name, width, height, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  return mesh;
}

function box(name, width, height, depth, material, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  return mesh;
}

function floorGrid(length, width, { columns, rows }) {
  const points = [];
  for (let column = 0; column <= columns; column++) {
    const x = column * length / columns;
    points.push(x, 0, 0, x, 0, width);
  }
  for (let row = 0; row <= rows; row++) {
    const z = row * width / rows;
    points.push(0, 0, z, length, 0, z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const lines = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0x9e927e }));
  lines.name = 'tile-joints';
  lines.position.y = 0.01;
  return lines;
}

function glazedPanel(name, width, height, profile, depth, frame, glass) {
  const panel = new THREE.Group();
  panel.name = name;
  const clearWidth = width - 2 * profile;
  const clearHeight = height - 2 * profile;
  for (const side of [-1, 1]) {
    panel.add(box('stile', profile, height, depth, frame, side * (width - profile) / 2, 0, 0));
    panel.add(box('rail', clearWidth, profile, depth, frame, 0, side * (height - profile) / 2, 0));
  }
  panel.add(surface('glass', clearWidth, clearHeight, glass, 0, 0, 0));
  return panel;
}

function exteriorWall(wall, finish, frame, glass, display) {
  const group = new THREE.Group();
  group.name = wall.id;
  const opening = wall.window;
  const length = value(wall.length);
  const bottom = value(opening.bottomY);
  const height = value(opening.height);
  const width = value(opening.width);
  const lowerWall = surface('lower-wall', length, bottom, finish, length / 2, bottom / 2, 0);
  const sill = box('sill', width, display.sillHeight, display.sillDepth, frame,
    width / 2, bottom - display.sillHeight / 2, -display.sillDepth / 2);
  group.add(lowerWall, sill);

  const paneWidth = width / display.paneCount;
  for (let index = 0; index < display.paneCount; index++) {
    const panel = glazedPanel(`window-${index + 1}`, paneWidth, height, display.profile, display.depth, frame, glass);
    panel.position.set((index + 0.5) * paneWidth, bottom + height / 2, -display.depth / 2);
    group.add(panel);
  }
  return group;
}

function slidingAssembly(wall, z, frame, glass, display) {
  const group = new THREE.Group();
  group.name = wall.id;
  const assembly = wall.glass;
  const length = value(wall.length);
  const height = value(assembly.height);
  // Fit the approximate panel widths to the confirmed overall assembly span.
  const panelWidth = length / assembly.panelCount;
  const edge = display.panelDepth / 2;
  for (const [index, operation] of assembly.panels.entries()) {
    const panel = glazedPanel(`door-${index + 1}`, panelWidth, height - 2 * display.trackHeight,
      display.profile, display.panelDepth, frame, glass);
    panel.userData.operation = operation;
    const lane = operation === 'fixed' ? 0 : display.laneSpacing;
    panel.position.set((index + 0.5) * panelWidth, height / 2, z + edge + lane);
    group.add(panel);
  }
  for (const lane of [0, display.laneSpacing]) {
    group.add(
      box('lower-track', length, display.trackHeight, display.panelDepth, frame,
        length / 2, display.trackHeight / 2, z + edge + lane),
      box('upper-track', length, display.trackHeight, display.panelDepth, frame,
        length / 2, height - display.trackHeight / 2, z + edge + lane),
    );
  }
  return group;
}

export function architecture(room, display = architecturePresentation) {
  const [length, width, height] = dimensions(room);
  const group = new THREE.Group();
  const walls = new THREE.Group();
  walls.name = 'walls';
  const wallData = Object.fromEntries(room.walls.map(wall => [wall.id, wall]));

  const finish = new THREE.MeshLambertMaterial({ color: 0xe1ded4, side: THREE.DoubleSide });
  const tile = new THREE.MeshLambertMaterial({ color: 0xd9ccb6, side: THREE.DoubleSide });
  const frame = new THREE.MeshLambertMaterial({ color: 0x566269 });
  const glass = new THREE.MeshBasicMaterial({
    color: 0x82b8c9, side: THREE.DoubleSide, transparent: true, opacity: 0.16, depthWrite: false,
  });

  const floor = surface('floor', length, width, tile, length / 2, 0, width / 2);
  floor.rotation.x = -Math.PI / 2;
  const ceiling = surface('ceiling', length, width, finish, length / 2, height, width / 2);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.visible = false;

  const exterior = exteriorWall(wallData.A, finish, frame, glass, display.window);
  const house = slidingAssembly(wallData.B, width, frame, glass, display.door);
  const endWall = (wall, x, angle) => {
    const wallHeight = value(wall.height);
    const mesh = surface(wall.id, value(wall.length), wallHeight, finish, x, wallHeight / 2, width / 2);
    mesh.rotation.y = angle;
    return mesh;
  };
  const c = endWall(wallData.C, 0, Math.PI / 2);
  const d = endWall(wallData.D, length, -Math.PI / 2);

  walls.add(exterior, house, c, d);
  group.add(floor, floorGrid(length, width, display.floorGrid), walls, ceiling);
  const lowerWall = exterior.getObjectByName('lower-wall');
  return {
    group, walls, ceiling,
    updateCutaway(camera) {
      // Preserve the plan edges while panning the orthographic camera.
      const plan = camera.isOrthographicCamera;
      lowerWall.visible = plan || camera.position.z >= 0;
      c.visible = plan || camera.position.x >= 0;
      d.visible = plan || camera.position.x <= length;
    },
  };
}
