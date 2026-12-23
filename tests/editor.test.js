import {solids} from '../src/placement.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ray, Vector3} from 'three';
import {owner, supportPoint} from '../src/interaction.js';
import {createLayout, layoutHistory} from '../src/layout.js';
import {movePose, snap} from '../src/snapping.js';

const load = path => JSON.parse(readFileSync(new URL('../data/'+path+'.json', import.meta.url)));
const room = load('room');
const definitions = new Map(load('furniture').items.map(item => [item.id, item]));
const specs = load('equipment').items;
const placements = load('equipment-placements');

function build(id = 'current') {
  const layout = load('layouts/'+id);
  return createLayout(layout, definitions, specs, placements[id], room, layoutHistory(layout, placements[id]));
}

test('nested hits select device or furniture, never architecture or unplaced inventory', () => {
  const layout = build();
  assert.equal(layout.nodes.size, 7);
  for (const [id, part] of [['laptop','lid'], ['mainMonitor','display'], ['I01','leg-left'], ['I02','case']]) {
    assert.equal(owner(layout.nodes.get(id).mesh.getObjectByName(part)), id);
  }
  assert.equal(owner(layout.group), undefined);
  assert.equal(owner(undefined), undefined);
});

test('rays project to local inches on the support plane of a rotated desk', () => {
  const layout = build();
  const node = layout.nodes.get('mainMonitor');
  const down = new Ray(new Vector3(12,80,37), new Vector3(0,-1,0));
  const point = supportPoint(down, node);
  assert.ok(point.distanceTo(new Vector3(3,25.75,-2)) < 1e-8);
  assert.deepEqual(supportPoint(down,layout.nodes.get('I01')).toArray(), [12,0,37]);
});

test('grid and angle snapping are optional, alignment uses projected edges and centers', () => {
  const start = {x:10.25,z:12.125,yaw:90};
  const size = {width:12,depth:6};
  const surface = {x:[0,100], z:[0,60]};
  const peer = {size, pose:{x:36,z:20,yaw:0}};
  const move = (x,z,options) => movePose(start,{x:x-start.x,z:z-start.z},options,size,surface,[peer]);
  assert.deepEqual(move(start.x,start.z,{}).pose, start);
  for (const grid of [1,3,6,12]) assert.equal(move(12.4,24.3,{grid}).pose.x,12);
  for (const angle of [15,45,90]) assert.equal(snap(88.4,angle),90);
  assert.equal(snap(-14.37,0), -14.37);
  const edges = move(26.75,6.3,{align:true});
  assert.deepEqual(edges.guides, {x:30,z:0});
  assert.deepEqual(edges.pose, {x:27,z:6,yaw:90});
  assert.deepEqual(move(49.6,19.7,{align:true}).guides, {x:50,z:20});
});

test('previews cross obstacles without rebuilding geometry or entering history', () => {
  const layout = build();
  const {history,nodes} = layout;
  const desk = nodes.get('I03').mesh;
  assert.match(layout.warning('I03'), /door/);
  assert.match(layout.preview('I03',{x:21,z:33,yaw:0}), /collision/);
  const end = {x:55.125,z:35,yaw:0};
  assert.equal(layout.preview('I03', end), undefined);
  assert.equal(history.canUndo, false);
  assert.equal(layout.apply('I03',end), undefined);
  assert.equal(nodes.get('I03').mesh, desk);
  assert.equal(layout.warning('I03'), undefined);
  layout.action('undo');
  assert.equal(history.canUndo, false);
  assert.equal(desk.position.z, 53.5);
  assert.equal(layout.apply('I03',{...history.current.I03,x:115}), undefined);
  assert.equal(history.canRedo, false);
});

test('under-desk space is usable but physical frame and tabletop collisions fail', () => {
  const layout = build();
  const {history} = layout;
  assert.equal(layout.apply('I02',{...history.current.I02,x:9}), undefined);
  assert.match(layout.apply('I02',{...history.current.I02,z:11}), /Furniture collision/);
  assert.equal(history.current.I02.z,9.45);
  assert.match(layout.apply('I01',{...history.current.I01,height:21}), /collision/);
  assert.equal(layout.nodes.get('tower').mesh.position.y,25.75);
  assert.equal(layout.apply('I02',{x:14,z:40,yaw:0}), undefined);
});

test('room bounds, support, and solids reject invalid drops and preserve redo', () => {
  const layout = build();
  const {history,nodes} = layout;
  const tower = nodes.get('tower').mesh;
  const before = JSON.stringify(placements);
  layout.apply('tower',{...history.current.tower,x:20});
  layout.action('undo');
  for (const [id,change,error] of [
    ['I01',{yaw:75},/outside room/], ['tower',{x:25},/tabletop/],
    ['tower',{x:0},/collision/], ['I03',{height:90},/outside room/],
    ['mainMonitor',{z:-10},/tabletop/], ['laptop',{z:8.5},/tabletop/]
  ]) {
    const pose = {...history.current[id],...change};
    assert.match(layout.apply(id,pose),error);
    assert.deepEqual(nodes.get(id).pose,history.defaults[id]);
  }
  layout.preview('tower',{x:16,z:0,yaw:0});
  layout.cancel();
  assert.equal(tower.position.x,21);
  layout.action('redo');
  assert.equal(tower.position.x,20);
  assert.equal(JSON.stringify(placements),before);
});

test('desk and device transforms, resets and history stay independent', () => {
  const current = build(), proposed = build('dual-workstation');
  for (const layout of [current,proposed]) {
    const {history,nodes} = layout;
    const local = {...history.current.mainMonitor,x:-2.12345678};
    assert.equal(layout.apply('mainMonitor',local),undefined);
    assert.equal(layout.apply('I01',{x:54,z:35,yaw:0,height:32}),undefined);
    for (const id of ['mainMonitor','tower']) {
      const {x,z} = history.current[id];
      const world = nodes.get(id).mesh.getWorldPosition(new Vector3());
      assert.deepEqual(world.toArray(),[54+x,32,35+z]);
    }
    assert.equal(layout.apply('I01',history.defaults.I01),undefined);
    assert.equal(history.current.mainMonitor,local);
    layout.action('restore');
    assert.equal(history.current,history.defaults);
    layout.action('undo');
    assert.equal(history.current.mainMonitor,local);
  }
  current.action('redo');
  assert.equal(current.history.current.mainMonitor.x,0);
  assert.equal(proposed.history.current.mainMonitor.x,-2.12345678);
});

test('inclined laptop lid can strike the Acer even when the chassis clears', () => {
  const layout = build();
  assert.match(layout.preview('laptop',{x:2,z:4,yaw:45}), /Equipment collision/);
  const [base,lid] = solids(layout.nodes.get('laptop').mesh);
  const panel = solids(layout.nodes.get('secondaryMonitor').mesh);
  assert.ok(panel.every(part => !base.intersectsOBB(part)));
  assert.ok(panel.some(part => lid.intersectsOBB(part)));
});

test('different elevations allow overlap until another tabletop intersects the equipment', () => {
  const layout = build();
  // The desk plane above the E7 clears its top but passes through the monitor.
  assert.match(layout.apply('I03',{x:21,z:33,yaw:0}), /Equipment collision/);
  assert.equal(layout.apply('I03',{x:21,z:33,yaw:0,height:50}), undefined);
});
