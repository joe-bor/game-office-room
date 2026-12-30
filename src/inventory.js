import {equipmentDetails, equipmentSize} from './equipment-preview.js';

function furnitureForm(node, definition, apply) {
  const form = document.createElement('form');
  const {pose, size} = node;
  const fields = [['X',pose.x], ['Z',pose.z], ['Yaw',pose.yaw]];
  if (definition.adjustable || definition.dimensions.height.value === null) {
    fields.push(['Provisional height',pose.height ?? '']);
  }
  for (const [name,value] of fields) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    label.textContent = name;
    Object.assign(input, {name, type:'number', step:'any', value, required:name !== 'Provisional height'});
    if (name === 'Provisional height') input.placeholder = size.height;
    label.append(input);
    form.append(label);
  }
  const save = document.createElement('button');
  save.textContent = 'Apply edit';
  const status = document.createElement('p');
  status.setAttribute('role','status');
  form.append(save, status);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const draft = {x:Number(data.get('X')), z:Number(data.get('Z')), yaw:Number(data.get('Yaw'))};
    if (data.get('Provisional height')) draft.height = Number(data.get('Provisional height'));
    apply(node.id, draft, status);
  });
  return form;
}

export function inventory(container, ui, equipment, keepOpen) {
  const {rows, nodes, placements, history} = ui.layout;
  const open = new Set(keepOpen ? Array.from(container.querySelectorAll('details[open]'), e => e.dataset.row) : []);
  const poses = {...placements};
  for (const {id} of equipment) {
    if (history.current[id] !== history.defaults[id]) poses[id] = {status:'custom',value:history.current[id]};
  }
  container.replaceChildren();
  for (const {instance, item, definition} of rows) {
    const entry = document.createElement('details');
    entry.dataset.row = instance.id;
    const summary = document.createElement('summary');
    const detail = document.createElement('p');
    const specs = equipment.filter(spec => spec.furnitureId === item.furnitureId);
    const attached = specs.filter(spec => nodes.has(spec.id));
    const ids = item.placed ? [item.id] : attached.map(spec => spec.id);
    entry.dataset.items = ids.join(' ');
    summary.addEventListener('click', () => {
      if (!entry.open && ids.length) ui.select(ids[0]);
    });
    const labels = attached.map(({id}) => poses[id].status === 'measured' ? 'confirmed' :
      poses[id].status === 'custom' ? 'custom' : 'estimated');
    const kind = !item.placed ? 'unplaced' : item.provisional ? 'provisional' : 'measured';
    summary.textContent = item.name+' — '+(attached.length ? [...new Set(labels)].join(' / ') : kind);
    detail.textContent = [item.width,item.depth,item.height].map(n=>n??'unknown').join(' × ')+' in. '+(item.note??'');
    if (item.photoHeight != null) {
      detail.textContent += item.heightOverride ? ' Custom tabletop height.' : ' Provisional tabletop height from photo.';
      detail.textContent += ' Frame dimensions and placement are provisional.';
    } else if (definition.dimensions.height.status === 'assumed') {
      detail.textContent += item.heightOverride ? ' Custom tabletop height.' : ' Assumed tabletop height.';
    }
    if (specs.length) detail.textContent = instance.note + ' Illustrative previews, independently scaled.';
    entry.append(summary, detail);
    equipmentDetails(entry, specs, poses, attached, ui.apply, ui.select);
    if (item.placed) entry.append(furnitureForm(nodes.get(item.id), definition, ui.apply));
    entry.open = open.has(instance.id);
    container.append(entry);
  }
}

// Workstation controls share the editor inspector and submission path. Keep
// room-relative furniture fields and unrelated inventory out of this panel.
export function stationPanel(ui, equipment) {
  const $ = id => document.getElementById(id);
  const height = $('height');
  $('height-form').onsubmit = event => {
    event.preventDefault();
    const id = ui.desk.item.id;
    const draft = {...ui.layout.history.current[id]};
    if (height.value) draft.height = height.valueAsNumber;
    else delete draft.height;
    ui.apply(id, draft, $('height-status'));
  };

  return () => {
    const {desk, layout} = ui;
    $('room-items').hidden = !!desk;
    $('station').hidden = !desk;
    $('devices').replaceChildren();
    if (!desk) return;
    const {id, name, width, depth, height:elevation} = desk.item;
    $('desk-name').textContent = name;
    $('desk-size').textContent = width+' × '+depth+' in · '+elevation+' in high';
    height.value = layout.history.current[id].height ?? '';
    height.placeholder = elevation;
    $('height-status').textContent = layout.warning(id) ?? '';
    for (const spec of equipment) {
      if (layout.nodes.get(spec.id)?.parent !== desk) continue;
      const button = document.createElement('button');
      button.dataset.device = spec.id;
      button.textContent = spec.name;
      button.onclick = () => ui.select(spec.id);
      const detail = document.createElement('p');
      detail.textContent = equipmentSize(spec);
      $('devices').append(button, detail);
    }
  };
}
