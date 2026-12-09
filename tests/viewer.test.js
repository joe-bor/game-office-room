import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3, MathUtils} from "three";
import {architecture, furnitureMesh} from "../src/geometry.js";
import {describe,dimensions,footprintFits} from '../src/model.js';
const load=p=>JSON.parse(readFileSync(new URL('../data/'+p,import.meta.url)));
const room=load('room.json'), furniture=load('furniture.json');
const layouts=['current','dual-workstation'].map(n=>load('layouts/'+n+'.json'));
const def=i=>furniture.items.find(f=>f.id===i.furnitureId);
test('room axes and independent layouts',()=>{assert.deepEqual(dimensions(room),[216,67,95]);assert.notDeepEqual(layouts[0].instances[2].position,layouts[1].instances[2].position);});
test('render only positioned items and preserve unknown heights',()=>{for(const layout of layouts){const items=layout.instances.map(i=>describe(i,def(i)));assert.equal(items.filter(i=>i.placed).length,3);assert.equal(items[0].height,null);assert.equal(items[2].height,null);assert(items.filter(i=>i.placed).every(i=>i.provisional&&footprintFits(i,room)));}});
test('temporary edits do not mutate canonical instances',()=>{const i=layouts[0].instances[0], before=JSON.stringify(i);const item=describe(i,def(i),{position:[-100,0,0],yaw:0,height:30});assert.equal(footprintFits(item,room),false);assert.equal(item.heightOverride,true);assert.equal(JSON.stringify(i),before);});

test('architecture renders canonical wall planes and nominal panel divisions', () => {
  const { group, walls } = architecture(room);
  group.updateMatrixWorld(true);
  const bounds = object => {
    const box = new Box3().setFromObject(object);
    return [box.min.toArray(), box.max.toArray()].map(point => point.map(n => Math.round(n * 1e6) / 1e6 || 0));
  };
  assert.deepEqual(bounds(group), [[0, 0, 0], [216, 95, 67]]);
  assert.deepEqual(walls.children.map(bounds), [
    [[0, 0, 0], [216, 34, 0]], [[0, 34, 0], [216, 95, 0]],
    [[0, 0, 67], [54, 95, 67]], [[54, 0, 67], [108, 95, 67]],
    [[108, 0, 67], [162, 95, 67]], [[162, 0, 67], [216, 95, 67]],
    [[0, 0, 0], [0, 95, 67]], [[216, 0, 0], [216, 95, 67]],
  ]);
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
