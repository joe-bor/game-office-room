import {LayoutHistory, layoutHistory, samePose} from './history.js';

export const storageKey = 'game-office-room.layouts';
const schemaVersion = '1.0.0';
const referenceNames = {current:'Current', 'dual-workstation':'Dual workstation (proposed)'};

function exactKeys(value, keys) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function checkedName(value) {
  const name = typeof value === 'string' && value.trim();
  if (!name || name.length > 60 || /[\u0000-\u001f]/.test(name)) {
    throw new Error('Enter a layout name of 1 to 60 characters.');
  }
  return name;
}

function configuration({name, baseId, history}) {
  return {schemaVersion, units:'in', name, baseId, poses:history.current};
}

// Configuration data is independent of the scene. The caller supplies the same
// placement check as the editor, run once on the entire candidate snapshot.
export function layoutLibrary({layouts, placements, definitions, checkPlacement,
  storage = () => window.localStorage}) {
  const references = new Map();
  const custom = new Map();
  const adjustable = new Map();
  for (const layout of Object.values(layouts)) {
    const {id, instances} = layout;
    const {defaults} = layoutHistory(layout, placements[id]);
    references.set(id, {id, name:referenceNames[id], baseId:id, defaults});
    adjustable.set(id, new Map(instances.map(instance => [instance.id, definitions.get(instance.furnitureId)])
      .filter(([,definition]) => definition.adjustable)));
  }

  function decode(data) {
    if (!exactKeys(data, ['schemaVersion','units','baseId','name','poses']) ||
        data.schemaVersion !== schemaVersion || data.units !== 'in' || !references.has(data.baseId)) {
      throw new Error('Incompatible layout. Choose a version 1.0.0 room layout in inches.');
    }
    const {baseId, poses} = data;
    const name = checkedName(data.name);
    const {defaults} = references.get(baseId);
    if (!exactKeys(poses, Object.keys(defaults))) throw new Error('Missing or unknown furniture or equipment ID.');
    for (const [id, pose] of Object.entries(poses)) {
      const desk = adjustable.get(baseId).get(id);
      const hasHeight = desk && pose && Object.hasOwn(pose, 'height');
      const keys = hasHeight ? ['x','z','yaw','height'] : ['x','z','yaw'];
      if (!exactKeys(pose, keys) || !keys.every(key => Number.isFinite(pose[key])) ||
          (hasHeight && pose.height <= (desk.tabletopThickness?.value ?? 0))) {
        throw new Error('Invalid position, rotation or height for '+id+'.');
      }
      // Preserve reference identity used by the inventory for estimated placements.
      if (samePose(pose, defaults[id])) poses[id] = defaults[id];
    }
    const history = new LayoutHistory(defaults, poses);
    const error = checkPlacement(baseId, history);
    if (error) throw new Error(error);
    return {name, baseId, history};
  }

  const entries = () => [...references.values(), ...custom.values()];
  const taken = (name, except) => entries().some(entry =>
    entry.id !== except && entry.name.toLowerCase() === name.toLowerCase());
  function unique(name) {
    let result = name;
    for (let n = 2; taken(result); n++) {
      const suffix = ' ('+n+')';
      result = name.slice(0, 60-suffix.length).trimEnd() + suffix;
    }
    return result;
  }

  function select(id) {
    const ref = references.get(id);
    if (ref) return {...ref, history:new LayoutHistory(ref.defaults)};
    if (!custom.has(id)) throw new Error('Unknown layout.');
    return custom.get(id);
  }

  let active = select('current');
  let previous, warning = '', writeFailed = false;
  try {
    previous = storage().getItem(storageKey);
    if (previous !== null) {
      const saved = JSON.parse(previous);
      if (!exactKeys(saved, ['schemaVersion','selectedId','layouts']) || saved.schemaVersion !== schemaVersion ||
          !saved.layouts || typeof saved.layouts !== 'object' || Array.isArray(saved.layouts)) {
        throw new Error('Invalid library');
      }
      for (const [id, data] of Object.entries(saved.layouts)) {
        try {
          if (!/^custom-\d+$/.test(id)) throw new Error('Invalid ID');
          const entry = decode(data);
          if (taken(entry.name)) throw new Error('Duplicate name');
          custom.set(id, {...entry, id});
        } catch {
          warning = 'Some saved layouts are incompatible. Autosave is paused to protect them.';
        }
      }
      if (references.has(saved.selectedId) || custom.has(saved.selectedId)) active = select(saved.selectedId);
    }
  } catch {
    warning = 'Cannot read saved layouts. Changes will only last this session.';
  }

  function save() {
    if (warning) return;
    try {
      const store = storage();
      if (store.getItem(storageKey) !== previous) {
        warning = 'Layouts changed in another tab. Export your edits before reloading.';
        return;
      }
      const layouts = Object.fromEntries([...custom].map(([id, entry]) => [id, configuration(entry)]));
      const json = JSON.stringify({schemaVersion, selectedId:active.id, layouts});
      store.setItem(storageKey, json);
      previous = json;
      writeFailed = false;
    } catch {
      writeFailed = true;
    }
  }

  function add(name, baseId, history) {
    name = checkedName(name);
    if (taken(name)) throw new Error('That name is already in use.');
    let number = 1;
    while (custom.has('custom-'+number)) number++;
    const id = 'custom-'+number;
    active = {id, name, baseId, history};
    custom.set(id, active);
    save();
  }

  function requireCustom() {
    if (!custom.has(active.id)) throw new Error('Reference layouts are read-only.');
  }

  return {
    entries,
    get active() { return active; },
    get isCustom() { return custom.has(active.id); },
    get warning() {
      return warning || (writeFailed ? 'Cannot save in this browser. Export your edits before leaving.' : '');
    },
    switchTo(id) {
      active = select(id);
      save();
    },
    create(name, baseId) {
      if (!references.has(baseId)) throw new Error('Unknown reference layout.');
      add(name, baseId, new LayoutHistory(references.get(baseId).defaults));
    },
    duplicate(name) {
      const {baseId, history} = active;
      add(name, baseId, new LayoutHistory(history.defaults, history.current));
    },
    rename(name) {
      requireCustom();
      name = checkedName(name);
      if (taken(name, active.id)) throw new Error('That name is already in use.');
      active.name = name;
      save();
    },
    remove() {
      requireCustom();
      custom.delete(active.id);
      active = select(active.baseId);
      save();
    },
    // Transfer the working history on the first real edit, including its undo.
    edited(before) {
      if (before === active.history.current) return false;
      if (custom.has(active.id)) save();
      else add(unique(active.name+' copy'), active.baseId, active.history);
      return true;
    },
    exportJSON() {
      requireCustom();
      return JSON.stringify(configuration(active), null, 2);
    },
    importJSON(text) {
      let data;
      try { data = JSON.parse(text); }
      catch { throw new Error('Unable to parse JSON. Choose an exported layout file.'); }
      const {name, baseId, history} = decode(data);
      add(unique(name), baseId, history);
    }
  };
}
