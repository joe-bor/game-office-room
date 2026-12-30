import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {layoutLibrary, storageKey} from '../src/configurations.js';
import {checkLayout} from '../src/layout.js';

const load = path => JSON.parse(readFileSync(new URL('../data/'+path+'.json', import.meta.url)));
const room = load('room');
const definitions = new Map(load('furniture').items.map(item => [item.id, item]));
const specs = load('equipment').items;
const placements = load('equipment-placements');
const layouts = Object.fromEntries(['current','dual-workstation'].map(id => [id,load('layouts/'+id)]));

function memory() {
  const items = new Map();
  return {getItem:key => items.get(key) ?? null, setItem:(key,value) => items.set(key,value)};
}

function open(store = memory()) {
  return layoutLibrary({
    layouts, definitions, placements, storage:() => store,
    checkPlacement:(id, history) => checkLayout(layouts[id], definitions, specs, placements[id], room, history)
  });
}

function edit(library, id, patch) {
  const {history} = library.active;
  const before = history.current;
  history.commit({...before, [id]:{...before[id], ...patch}});
  library.edited(before);
}

for (const id of Object.keys(layouts)) {
  test(id+' stays immutable, first change forks once and selection survives reopening', () => {
    const store = memory(), library = open(store);
    library.switchTo(id);
    const defaults = structuredClone(library.active.history.current);
    assert.throws(() => library.rename('Changed'), /read-only/);
    assert.throws(() => library.remove(), /read-only/);
    assert.throws(() => library.exportJSON(), /read-only/);
    edit(library,'I01',{});
    assert.equal(library.entries().length,2);
    edit(library,'I01',{x:54,z:35,yaw:0,height:32});
    assert.equal(library.active.history.canUndo,true);
    edit(library,'mainMonitor',{x:-2.1234567,yaw:2});
    assert.equal(library.entries().length,3);
    const restored = open(store);
    assert.equal(restored.active.id,library.active.id);
    assert.deepEqual(restored.active.history.current,library.active.history.current);
    assert.equal(restored.active.history.canUndo,false);
    assert.equal(restored.active.history.current.tower,restored.active.history.defaults.tower);
    restored.switchTo(id);
    assert.deepEqual(restored.active.history.current,defaults);
    assert.equal(open(store).active.id,id);
    assert.deepEqual(layouts[id],load('layouts/'+id));
    assert.deepEqual(placements,load('equipment-placements'));
  });
}

test('create, duplicate, rename and delete preserve independent layouts and histories', () => {
  const store = memory(), library = open(store);
  library.create('  Work  ','dual-workstation');
  const source = library.active.id;
  assert.equal(library.active.name,'Work');
  edit(library,'I03',{height:32});
  library.duplicate('Evening');
  assert.equal(library.active.history.canUndo,false);
  assert.equal(library.active.history.current.I03.height,32);
  edit(library,'I03',{height:35});
  for (const name of ['work','Current','  ','a'.repeat(61)]) assert.throws(() => library.rename(name));
  library.rename('After hours');
  const restored = open(store);
  assert.equal(restored.active.name,'After hours');
  restored.remove();
  assert.equal(restored.active.id,'dual-workstation');
  assert.equal(open(store).entries().length,3);
  restored.switchTo(source);
  assert.equal(restored.active.history.current.I03.height,32);
});

test('versioned JSON round trip creates a fresh copy without storage IDs or measurements', () => {
  const library = open();
  library.duplicate('Desk');
  edit(library,'tower',{x:20,yaw:3});
  const source = library.active.id;
  const text = library.exportJSON();
  assert.deepEqual(Object.keys(JSON.parse(text)),['schemaVersion','units','name','baseId','poses']);
  library.importJSON(text);
  assert.notEqual(library.active.id,source);
  assert.equal(library.active.name,'Desk (2)');
  assert.deepEqual(library.active.history.current,JSON.parse(text).poses);
});

test('invalid or incompatible files never change selection, storage or physical data', () => {
  const store = memory(), library = open(store);
  library.duplicate('Original');
  const original = store.getItem(storageKey);
  const active = library.active;
  const input = library.exportJSON();
  for (const bad of ['{','null','[]',input.replace('"x": 14','"x": 1e999')]) {
    assert.throws(() => library.importJSON(bad));
  }
  for (const change of [
    data => data.schemaVersion = '2.0.0', data => data.units = 'cm', data => data.name = ' ',
    data => data.baseId = '__proto__', data => data.room = {}, data => data.poses.I01.width = 1,
    data => data.poses.I04 = data.poses.I01, data => delete data.poses.I02,
    data => delete data.poses.laptop, data => data.poses.fakeDevice = data.poses.tower,
    data => data.poses.I01.x = '14', data => data.poses.tower.yaw = null,
    data => data.poses.mainMonitor.parentId = 'I03', data => data.poses.I02.height = 10,
    data => data.poses.laptop.height = 5, data => data.poses.I01.height = 0.1,
    data => data.poses.I03.height = 90, data => data.poses.I01.x = -10,
    data => data.poses.tower.x = 0, data => data.poses.mainMonitor.z = -20
  ]) {
    const data = JSON.parse(input);
    change(data);
    assert.throws(() => library.importJSON(JSON.stringify(data)),undefined,String(change));
  }
  assert.equal(library.active,active);
  assert.equal(store.getItem(storageKey),original);
  assert.deepEqual(room,load('room'));
  assert.deepEqual([...definitions.values()],load('furniture').items);
  assert.deepEqual(specs,load('equipment').items);
});

test('corrupt storage preserves readable entries and never overwrites the original', () => {
  const store = memory(), library = open(store);
  library.duplicate('Good');
  library.duplicate('Damaged');
  const saved = JSON.parse(store.getItem(storageKey));
  saved.layouts[library.active.id].poses.tower.x = 999;
  for (const raw of [JSON.stringify(saved),'broken','{"schemaVersion":"2"}']) {
    store.setItem(storageKey,raw);
    const restored = open(store);
    assert.equal(restored.active.id,'current');
    assert.ok(restored.warning);
    if (raw.includes('Good')) assert.equal(restored.entries().at(-1).name,'Good');
    restored.duplicate('Session');
    assert.equal(store.getItem(storageKey),raw);
  }
});

test('storage failures and competing tabs leave edits available for export', () => {
  const store = memory(), otherTab = open(store);
  open(store).duplicate('External');
  for (const library of [otherTab,open(null),open({getItem:()=>null,setItem:()=>{throw Error('Quota');}})]) {
    library.duplicate('Unsaved');
    assert.ok(library.warning);
    assert.equal(JSON.parse(library.exportJSON()).name,'Unsaved');
  }
  assert.equal(open(store).active.name,'External');
});
