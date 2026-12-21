import * as THREE from 'three';

const graphite = 0x282c36;
const glass = 0x284359;

// Decorative proportions are illustrative. The group origin is the support
// center, with the front facing +Z. Only the outer envelopes are specified.
export function equipmentModel(spec, opening = spec.openingDegrees) {
  const group = new THREE.Group();
  group.name = spec.id;
  function part(name, w, h, d, color, x, y, z, parent = group) {
    const geometry = d ? new THREE.BoxGeometry(w, h, d) : new THREE.PlaneGeometry(w, h);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({color, side: THREE.DoubleSide, polygonOffset: !d, polygonOffsetFactor: -1, polygonOffsetUnits: -1}));
    mesh.name = name;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  const {width: w, height: h, depth: d} = spec.dimensions;
  switch (spec.id) {
    case 'tower': {
      part('case', w, h, d, 0xf1f0ea, 0, h/2, 0);
      const sidePanel = part('window', d*.9, h*.9, 0, glass, w/2, h/2, 0);
      sidePanel.rotation.y = Math.PI/2;
      part('mesh', w*.9, h*.94, 0, graphite, 0, h/2, d/2);
      for (const [index, color] of [0x62cfd4, 0x8581ee, 0xe998cc].entries()) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(w*.27, w*.32, 48),
          new THREE.MeshBasicMaterial({color, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3}));
        ring.position.set(0, h*(.18 + index*.32), d/2);
        group.add(ring);
      }
      break;
    }
    case 'mainMonitor': {
      const panel = spec.panel;
      const z = (d-panel.depth)/2;
      part('panel', panel.width, panel.height, panel.depth, graphite, 0, h-panel.height/2, z);
      part('display', w*.97, panel.height*.92, 0, glass, 0, h-panel.height/2, d/2);
      part('stem', w*.07, h*.55, d*.16, graphite, 0, h*.275, d*.06);
      part('illustrative base', w*.41, h*.02, d, graphite, 0, h*.01, 0);
      break;
    }
    case 'laptop': {
      const lid = h*.24, base = h-lid;
      part('chassis', w, base, d, graphite, 0, base/2, 0);
      for (let row = 0; row < 5; row++) {
        part('key row', w*.9, d*.078, 0, 0x101219, 0, base, d*(row-3)*.094).rotation.x = -Math.PI/2;
      }
      part('trackpad', w*.27, d*.22, 0, 0x51545c, 0, base, d*.31).rotation.x = -Math.PI/2;
      const hinge = new THREE.Group();
      hinge.position.set(0, base, -d/2);
      hinge.rotation.x = -THREE.MathUtils.degToRad(opening);
      group.add(hinge);
      part('lid', w, lid, d, graphite, 0, lid/2, d/2, hinge);
      part('display', w*.94, d*.8, 0, glass, 0, 0, d/2, hinge).rotation.x = Math.PI/2;
      break;
    }
    case 'secondaryMonitor': {
      const [x,y] = spec.aspect;
      const scale = spec.diagonal / Math.hypot(x,y);
      part('screen only', x*scale, y*scale, 0, glass, 0, y*scale/2, 0);
      break;
    }
    default: throw new Error('Unknown equipment model ' + spec.id);
  }
  return group;
}

export function attachEquipment(desk, item, instances, specs, placements) {
  if (!item.placed || !(item.height > 0) || !desk.getObjectByName('tabletop')) return;
  for (const spec of specs) {
    const child = instances.find(i => i.furnitureId === spec.furnitureId);
    const pose = placements?.[spec.id]?.value;
    if (child?.parentId !== item.id || !pose || spec.dimensions.status === 'unknown') continue;
    if (![pose.x, pose.z, pose.yaw].every(Number.isFinite)) continue;
    const model = equipmentModel(spec);
    model.position.set(pose.x, item.height, pose.z);
    model.rotation.y = THREE.MathUtils.degToRad(pose.yaw);
    desk.add(model);
  }
}
