import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3, MathUtils} from "three";
import { furnitureMesh } from "../src/geometry.js";
import { architecture } from "../src/architecture.js";
import { architecturePresentation } from "../src/architecture-presentation.js";
import {describe,dimensions,footprintFits} from '../src/model.js';
const load=p=>JSON.parse(readFileSync(new URL('../data/'+p,import.meta.url)));
const room=load('room.json'), furniture=load('furniture.json');
const layouts=['current','dual-workstation'].map(n=>load('layouts/'+n+'.json'));
const def=i=>furniture.items.find(f=>f.id===i.furnitureId);
test('room axes and independent layouts',()=>{assert.deepEqual(dimensions(room),[216,67,95]);assert.notDeepEqual(layouts[0].instances[2].position,layouts[1].instances[2].position);});
test('render only positioned items and preserve unknown heights',()=>{for(const layout of layouts){const items=layout.instances.map(i=>describe(i,def(i)));assert.equal(items.filter(i=>i.placed).length,3);assert.equal(items[0].height,null);assert.equal(items[2].height,null);assert(items.filter(i=>i.placed).every(i=>i.provisional&&footprintFits(i,room)));}});
test('temporary edits do not mutate canonical instances',()=>{const i=layouts[0].instances[0], before=JSON.stringify(i);const item=describe(i,def(i),{position:[-100,0,0],yaw:0,height:30});assert.equal(footprintFits(item,room),false);assert.equal(item.heightOverride,true);assert.equal(JSON.stringify(i),before);});

const bounds = object => {
  const box = new Box3().setFromObject(object);
  return [box.min.toArray(), box.max.toArray()].map(point =>
    point.map(n => Math.round(n * 1e6) / 1e6 || 0));
};

test('architectural surfaces preserve interior dimensions and the exterior opening', () => {
  const { group, walls, ceiling } = architecture(room);
  const [length, width, height] = dimensions(room);
  const exterior = walls.getObjectByName('A');
  const { window } = room.walls.find(wall => wall.id === 'A');
  const { depth, paneCount, sillHeight, sillDepth } = architecturePresentation.window;
  const bottom = window.bottomY.value;
  const top = window.topY.value;
  const paneWidth = window.width.value / paneCount;

  assert.deepEqual(bounds(group.getObjectByName('floor')), [[0, 0, 0], [length, 0, width]]);
  assert.deepEqual(bounds(ceiling), [[0, height, 0], [length, height, width]]);
  assert.equal(ceiling.visible, false);
  assert.deepEqual(bounds(walls.getObjectByName('C')), [[0, 0, 0], [0, height, width]]);
  assert.deepEqual(bounds(walls.getObjectByName('D')), [[length, 0, 0], [length, height, width]]);
  assert.deepEqual(bounds(exterior.getObjectByName('lower-wall')), [[0, 0, 0], [length, bottom, 0]]);
  assert.deepEqual(bounds(exterior.getObjectByName('sill')), [
    [0, bottom - sillHeight, -sillDepth], [length, bottom, 0],
  ]);

  const panes = exterior.children.filter(child => child.name.startsWith('window-'));
  assert.equal(panes.length, paneCount);
  panes.forEach((pane, index) => {
    assert.deepEqual(bounds(pane), [[index * paneWidth, bottom, -depth], [(index + 1) * paneWidth, top, 0]]);
    assert.equal(pane.children.filter(child => child.name === 'stile').length, 2);
    assert.equal(pane.children.filter(child => child.name === 'rail').length, 2);
    const glass = pane.getObjectByName('glass');
    assert.equal(glass.material.transparent, true);
    assert.equal(glass.material.depthWrite, false);
    assert.equal(glass.geometry.parameters.width, paneWidth - 2 * architecturePresentation.window.profile);
  });
});

test('closed sliding assembly preserves the nominal divisions, operations, and full opening', () => {
  const { walls } = architecture(room);
  const doors = walls.getObjectByName('B');
  const [length, width, height] = dimensions(room);
  const { glass } = room.walls.find(wall => wall.id === 'B');
  const { laneSpacing, panelDepth, trackHeight } = architecturePresentation.door;

  assert.deepEqual(bounds(doors), [[0, 0, width], [length, height, width + laneSpacing + panelDepth]]);
  const panels = doors.children.filter(child => child.name.startsWith('door-'));
  assert.deepEqual(panels.map(panel => panel.userData.operation), glass.panels);
  panels.forEach((panel, index) => {
    const lane = panel.userData.operation === 'fixed' ? 0 : laneSpacing;
    const panelWidth = glass.panelWidth.value;
    assert.deepEqual(bounds(panel), [
      [index * panelWidth, trackHeight, width + lane],
      [(index + 1) * panelWidth, height - trackHeight, width + lane + panelDepth],
    ]);
  });

  for (const [name, minY, maxY] of [
    ['lower-track', 0, trackHeight],
    ['upper-track', height - trackHeight, height],
  ]) {
    assert.deepEqual(doors.children.filter(child => child.name === name).map(bounds), [
      [[0, minY, width], [length, maxY, width + panelDepth]],
      [[0, minY, width + laneSpacing], [length, maxY, width + laneSpacing + panelDepth]],
    ]);
  }
});

test('cutaway restores walls for the plan and keeps glazing visible', () => {
  const { walls, updateCutaway } = architecture(room);
  const c = walls.getObjectByName('C');
  const d = walls.getObjectByName('D');
  const a = walls.getObjectByName('lower-wall');
  const window = walls.getObjectByName('window-1');
  const door = walls.getObjectByName('B');

  updateCutaway({ position: { x: -5, z: -5 } });
  assert.deepEqual([a, c, d, window, door].map(mesh => mesh.visible), [false, false, true, true, true]);
  updateCutaway({ position: { x: 220, z: 80 } });
  assert.deepEqual([a, c, d].map(mesh => mesh.visible), [true, true, false]);
  updateCutaway({ isOrthographicCamera: true, position: { x: 220, z: 80 } });
  assert.deepEqual([a, c, d].map(mesh => mesh.visible), [true, true, true]);
});

test('both plans render canonical furniture footprints and omit unknown heights', () => {
  for (const layout of layouts) {
    for (const instance of layout.instances) {
      const item = describe(instance, def(instance));
      if (!item.placed) continue;
      const mesh = furnitureMesh(item);
      assert.deepEqual(mesh.position.toArray(), instance.position.value);
      assert.equal(mesh.rotation.y, MathUtils.degToRad(instance.rotationY.value));
      assert.equal(mesh.children.length, item.height === null ? 1 : 2);
      assert.equal(mesh.children[0].geometry.parameters.width, item.width);
      assert.equal(mesh.children[0].geometry.parameters.height, item.depth);
    }
  }
});
