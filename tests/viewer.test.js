import {supportFits,placementIssue,solids} from '../src/placement.js';
import { equipmentModel, attachEquipment } from '../src/equipment.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3, MathUtils} from "three";
import { furnitureMesh, standingDesk, twoDrawerCabinet } from "../src/geometry.js";
import { furniturePresentation } from "../src/furniture-presentation.js";
import { architecture } from "../src/architecture.js";
import { architecturePresentation } from "../src/architecture-presentation.js";
import {describe,dimensions,footprintFits} from '../src/model.js';
const load=p=>JSON.parse(readFileSync(new URL('../data/'+p,import.meta.url)));
const room=load('room.json'), furniture=load('furniture.json');
const layouts=['current','dual-workstation'].map(n=>load('layouts/'+n+'.json'));
const def=i=>furniture.items.find(f=>f.id===i.furnitureId);
test('room axes and independent layouts',()=>{assert.deepEqual(dimensions(room),[216,67,95]);assert.notDeepEqual(layouts[0].instances[2].position,layouts[1].instances[2].position);});
test('render positioned furniture with photo and assumed desk heights',()=>{for(const layout of layouts){const items=layout.instances.map(i=>describe(i,def(i)));assert.equal(items.filter(i=>i.placed).length,3);assert.equal(items[0].height,25.75);assert.equal(def(layout.instances[0]).dimensions.height.value,null);assert.equal(def(layout.instances[0]).lowestDisplayedHeight.value,23.8);assert.equal(items[2].height,29.5);assert(items.filter(i=>i.placed).every(i=>i.provisional&&footprintFits(i,room)));}});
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

test('both plans preserve furniture transforms, footprint bounds and rendered elevations', () => {
  const worldBounds = {
    F01: [[0, 0, 13], [28, 25.75, 67]],
    F02: [[0, 0, 0], [15.75, 21.6, 18.9]],
    F03: {
      current: [[89, 0.03, 40], [131, 29.5, 67]],
      'dual-workstation': [[189, 0.03, 12.5], [216, 29.5, 54.5]],
    },
  };
  for (const layout of layouts) {
    for (const instance of layout.instances) {
      const item = describe(instance, def(instance));
      if (!item.placed) continue;
      const mesh = furnitureMesh(item);
      assert.deepEqual(mesh.position.toArray(), instance.position.value);
      assert.equal(mesh.rotation.y, MathUtils.degToRad(instance.rotationY.value));
      const footprint = mesh.getObjectByName('footprint');
      assert.equal(footprint.geometry.parameters.width, item.width);
      assert.equal(footprint.geometry.parameters.height, item.depth);
      assert.deepEqual(bounds(mesh), item.furnitureId === 'F03'
        ? worldBounds.F03[layout.id] : worldBounds[item.furnitureId]);
      if (item.furnitureId === 'F02') {
        // Fronts face into the room along +X in both plans.
        assert.equal(bounds(mesh.getObjectByName('drawer-upper'))[1][0], 15.75);
      }
    }
  }
});

test('E7 tabletop, posts and feet meet at the configured heights', () => {
  const instance = layouts[0].instances[0];
  const definition = def(instance);
  const item = describe(instance, definition);
  const model = standingDesk(item);
  assert.deepEqual(bounds(model.getObjectByName('tabletop')), [[-27, 25.05, -14], [27, 25.75, 14]]);

  const frame = furniturePresentation.deskFrame;
  for (const side of ['left', 'right']) {
    const foot = model.getObjectByName(`foot-${side}`);
    const leg = model.getObjectByName(`leg-${side}`);
    assert.equal(foot.geometry.parameters.width, 3.75);
    assert.equal(foot.geometry.parameters.depth, frame.footLength);
    assert.equal(bounds(foot)[0][1], 0);
    assert.equal(bounds(foot)[1][1], bounds(leg)[0][1]);
    assert.equal(bounds(leg)[1][1], 25.05);
    assert.equal(foot.position.x, leg.position.x);
    assert.equal(foot.position.z, leg.position.z);
  }
  assert.equal(model.children.length, 5);

  for (const height of [0.8, 30]) {
    const edited = furnitureMesh(describe(instance, definition, { height }));
    assert.deepEqual(bounds(edited), [[0, 0, 13], [28, height, 67]]);
    assert.equal(bounds(edited.getObjectByName('leg-left'))[1][1], Math.round((height - 0.7) * 100) / 100);
  }
});

test('MALM has two distinct drawer fronts within its full envelope', () => {
  const instance = layouts[0].instances[1];
  const cabinet = twoDrawerCabinet(describe(instance, def(instance)));
  assert.deepEqual(bounds(cabinet), [[-9.45, 0, -7.875], [9.45, 21.6, 7.875]]);
  const lower = bounds(cabinet.getObjectByName('drawer-lower'));
  const upper = bounds(cabinet.getObjectByName('drawer-upper'));
  assert.equal(lower[1][2], 7.875);
  assert.equal(upper[1][2], 7.875);
  assert(Math.abs(upper[0][1] - lower[1][1] - furniturePresentation.cabinetFront.drawerGap) < 1e-6);
  assert.equal(cabinet.children.filter(child => child.name.startsWith('drawer-')).length, 2);
});

test('secondary tabletop elevation is editable', () => {
  for (const layout of layouts) {
    const instance = layout.instances[2];
    const definition = def(instance);
    const defaultModel = furnitureMesh(describe(instance, definition));
    assert.equal(defaultModel.getObjectByName('tabletop').position.y, 29.5);
    const edited = furnitureMesh(describe(instance, definition, { height: 28 }));
    const tabletop = edited.getObjectByName('tabletop');
    assert.equal(edited.children.length, 2);
    assert.equal(tabletop.geometry.type, 'PlaneGeometry');
    assert.equal(tabletop.geometry.parameters.width, 42);
    assert.equal(tabletop.geometry.parameters.height, 27);
    assert.equal(tabletop.position.y, 28);
    assert.deepEqual(edited.position.toArray(), instance.position.value);
    assert.equal(edited.rotation.y, MathUtils.degToRad(instance.rotationY.value));
  }
});

const specs = load('equipment.json').items;
const equipmentPoses = load('equipment-placements.json');
test('equipment envelopes match published dimensions and provisional screen scale', () => {
  const [tower, ktc, dell, acer] = specs;
  function envelope(object, expected) {
    const [min, max] = bounds(object);
    expected.forEach((length, i) => assert.ok(Math.abs(max[i]-min[i]-length) < 1e-5));
    assert.equal(min[1], 0);
  }
  envelope(equipmentModel(tower), [8.5,19.53,18.98]);
  envelope(equipmentModel(ktc), [617,548,211].map(mm => mm/25.4));
  envelope(equipmentModel(dell, 0), [389,24.95,274.7].map(mm => mm/25.4));
  const [min, max] = bounds(equipmentModel(dell));
  assert.ok(min[2] < -dell.dimensions.depth/2 && max[1] > 10);
  const [left, right] = bounds(equipmentModel(acer).getObjectByName('display'));
  assert.ok(Math.abs(Math.hypot(right[0]-left[0],right[1]-left[1])-21) < 1e-5);
  assert.equal(right[2]-left[2], 0);
});

test('only supported desk-local poses follow temporary edits in both layouts', () => {
  for (const layout of layouts) {
    const poses = equipmentPoses[layout.id];
    const fixture = Object.fromEntries(specs.map(({id}) => [id, {value:{x:3,z:2,yaw:-30}}]));
    for (const index of [0,2]) {
      const instance = layout.instances[index];
      const build = (overrides, placements) => {
        const item = describe(instance, def(instance), overrides);
        const desk = furnitureMesh(item);
        attachEquipment(desk, item, layout.instances, specs, placements);
        desk.updateMatrixWorld();
        return desk;
      };
      const edit = {position:[50,0,30],yaw:90,height:32};
      for (const spec of specs) {
        assert.equal(build(edit, {}).getObjectByName(spec.id), undefined);
      }
      const original = build({}, poses);
      assert.equal(Boolean(original.getObjectByName('tower')), index === 0);
      assert.equal(Boolean(original.getObjectByName('laptop')), index === 2);
      const desk = build(edit, fixture);
      const expected = index === 0 ? ['tower','mainMonitor'] : ['laptop','secondaryMonitor'];
      assert.deepEqual(specs.filter(s => desk.getObjectByName(s.id)).map(s => s.id), expected);
      for (const id of expected) {
        const model = desk.getObjectByName(id);
        const matrix = model.matrixWorld.elements;
        assert.deepEqual(matrix.slice(12,15), [52,32,27]);
        assert.ok(Math.abs(matrix[0]-Math.cos(Math.PI/3)) < 1e-6);
        assert.ok(Math.abs(bounds(model)[0][1]-32) < 1e-5);
      }
    }
  }
});

test('rotated support uses the stand and respects inset edges', () => {
  const desk = {width:12,depth:10};
  const fits = yaw => supportFits(desk,specs[1],{x:0,z:0,yaw},.5);
  assert.ok(fits(0));
  assert.ok(!fits(90));
  assert.ok(!fits(45));
});

for (const layout of layouts) test(layout.id+' supports all four equipment models', () => {
  const poses = equipmentPoses[layout.id];
  const desks = [0,2].map(index => {
    const instance = layout.instances[index];
    const item = describe(instance,def(instance));
    const mesh = furnitureMesh(item);
    attachEquipment(mesh,item,layout.instances,specs,poses);
    return {item,mesh};
  });
  const issue = () => placementIssue(desks,specs,dimensions(room));
  assert.equal(issue(),undefined);
  for (const [i,spec] of specs.entries()) {
    const {mesh,item} = desks[i<2 ? 0 : 1];
    const device = mesh.getObjectByName(spec.id);
    assert.equal(poses[spec.id].status,'derived');
    assert.ok(supportFits(item,spec,poses[spec.id].value,1));
    assert.equal(device.position.y,i<2 ? 25.75 : 29.5);
    assert.ok(Math.abs(bounds(device)[0][1]-item.height)<1e-5);
    assert.ok(solids(device).length >= (spec.panel ? 3 : 1));
  }
  const laptop = desks[1].mesh.getObjectByName('laptop');
  const acer = desks[1].mesh.getObjectByName('secondaryMonitor');
  // Padded solids exercise the stand, panel and inclined lid separately.
  const padded = model => solids(model).map(box => {
    box.halfSize.addScalar(.5);
    return box;
  });
  assert.ok(padded(laptop).every(a => padded(acer).every(b => !a.intersectsOBB(b))));
  const targetZ = layout.id === 'current' ? -26 : 26;
  const yaw = Math.atan2(laptop.position.x-acer.position.x,targetZ-acer.position.z);
  assert.ok(Math.abs(MathUtils.radToDeg(yaw-acer.rotation.y))<.005);
  const tower = desks[0].mesh.getObjectByName('tower');
  assert.ok(bounds(tower)[0][0]>=2);
  tower.position.x=0;
  assert.match(issue(),/collision/);
  tower.position.x=26;
  assert.match(issue(),/outside tabletop/);
  tower.position.x=21;
  tower.position.y++;
  assert.match(issue(),/height/);
});

test('Acer envelope follows the assumed bezel and stand proportions', () => {
  const {panel,dimensions,standFootprint,assumptions} = specs[3];
  assert.equal(panel.depth,assumptions.panelDepth);
  assert.equal(panel.width,dimensions.width);
  assert.ok(Math.abs(panel.height+assumptions.panelClearance-dimensions.height)<1e-6);
  assert.equal(standFootprint.value.depth,dimensions.depth);
  assert.equal(standFootprint.status,'assumed');
  assert.equal(specs[1].standFootprint.status,'assumed');
});
