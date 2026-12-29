import {createLayout, layoutHistory} from './layout.js';
import {bindInteraction} from './interaction.js';
import {drawOverlay} from './overlay.js';
import {inventory} from './inventory.js';
import {clear} from './geometry.js';

const $ = id => document.getElementById(id);
const rounded = n => String(Number(n.toFixed(3)));

export function editor({rig, scene, invalidate, layouts, definitions, equipment, placements, room}) {
  const histories = new Map(Object.values(layouts).map(layout =>
    [layout.id, layoutHistory(layout, placements[layout.id])]));
  let layout, selected, gizmo, rotating, guides = {}, editing = false;
  const viewport = $('viewport');
  const poseForm = $('pose');
  const options = () => ({grid:Number($('grid').value), angle:Number($('angle').value), align:$('align').checked});
  const ui = {
    get layout() { return layout; },
    get selected() { return selected; },
    get editing() { return editing; },
    get gizmo() { return gizmo; },
    select, apply, preview, refresh, options
  };
  const interaction = bindInteraction(viewport, rig, ui);

  function display(error, rejected = false) {
    const node = layout.nodes.get(selected);
    $('badge').hidden = $('inspector').hidden = !node;
    if (node) {
      $('selected').textContent = node.name;
      const warning = layout.warning(selected);
      viewport.dataset.state = error ? 'invalid' : warning ? 'warning' : 'valid';
      $('placement').textContent = error ? (rejected ? '× Rejected · ' : '× Invalid · ') + error :
        warning ? '△ '+warning : '✓ Valid placement';
      $('frame').textContent = (node.parent ? 'Desk' : 'Room') + ' · in';
      for (const key of ['x','z','yaw']) poseForm.elements[key].value = rounded(node.pose[key]);
    }
    invalidate();
  }

  function refresh(error) {
    guides = {};
    rotating = undefined;
    $('undo').disabled = !layout.history.canUndo;
    $('redo').disabled = !layout.history.canRedo;
    for (const row of $('inventory').children) {
      row.classList.toggle('selected', !!selected && row.dataset.items.split(' ').includes(selected));
    }
    for (const button of $('inventory').querySelectorAll('[data-device]')) {
      button.setAttribute('aria-pressed', button.dataset.device === selected);
    }
    display(error, true);
  }

  function select(id) {
    selected = id;
    $('edit-status').textContent = '';
    refresh();
  }

  function preview(id, pose, lines, handle) {
    guides = lines;
    rotating = handle;
    display(layout.preview(id, pose));
  }

  function apply(id, pose, status) {
    selected = id;
    const error = layout.apply(id, pose);
    if (!error) inventory($('inventory'), ui, equipment, true);
    else if (status) status.textContent = error;
    $('edit-status').textContent = error ?? 'Temporary edit applied.';
    refresh(error);
  }

  function action(command) {
    interaction.cancel();
    layout.action(command);
    inventory($('inventory'), ui, equipment, command !== 'restore');
    if (command === 'restore') selected = undefined;
    $('edit-status').textContent = {restore:'Layout defaults restored.', undo:'Edit undone.', redo:'Edit redone.'}[command];
    refresh();
  }

  function switchLayout() {
    interaction.cancel();
    if (layout) {
      scene.remove(layout.group);
      clear(layout.group);
    }
    const id = $('layout').value;
    layout = createLayout(layouts[id], definitions, equipment, placements[id], room, histories.get(id));
    scene.add(layout.group);
    inventory($('inventory'), ui, equipment, false);
    select();
  }

  function mode(edit) {
    interaction.cancel();
    editing = edit;
    $('browse').setAttribute('aria-pressed', !edit);
    $('edit').setAttribute('aria-pressed', edit);
    $('snaps').hidden = !edit;
    viewport.classList.toggle('editing', edit);
    const camera = $('view').value === 'top' ? 'pan' : 'orbit';
    $('help').textContent = edit ?
      'Drag an item to move it or its round handle to rotate. Drag empty space to '+camera+'. Pinch or scroll to zoom.' :
      'Select an item or switch to Edit to move it. Drag to '+camera+'. Pinch or scroll to zoom. Right-drag or use two fingers to pan.';
    refresh();
  }

  function rotate(direction) {
    const pose = layout.nodes.get(selected).pose;
    const step = options().angle || 15;
    const yaw = options().angle ? direction * (Math.floor(direction * pose.yaw / step) + 1) * step :
      pose.yaw + direction * step;
    apply(selected, {...pose, yaw});
  }

  poseForm.addEventListener('submit', event => {
    event.preventDefault();
    const pose = {...layout.history.current[selected]};
    for (const [key,value] of new FormData(poseForm)) {
      // Applying just yaw must not round a previously dragged position.
      if (value !== rounded(pose[key])) pose[key] = Number(value);
    }
    apply(selected, pose);
  });
  $('browse').onclick = () => mode(false);
  $('edit').onclick = () => mode(true);
  $('ccw').onclick = () => rotate(1);
  $('cw').onclick = () => rotate(-1);
  $('reset-item').onclick = () => apply(selected, layout.history.defaults[selected]);
  $('deselect').onclick = () => select();
  for (const command of ['undo','redo','restore']) $(command).onclick = () => action(command);
  $('layout').onchange = switchLayout;
  $('view').onchange = () => {
    mode(editing);
    rig.reset($('view').value);
    $('orientation').hidden = $('view').value !== 'top';
  };
  $('reset').onclick = () => { interaction.cancel(); rig.reset(); };
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (interaction.active) interaction.cancel();
      else select();
      return;
    }
    if (event.target.matches('input, select, textarea, [contenteditable]')) return;
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
      event.preventDefault();
      action(event.shiftKey || key === 'y' ? 'redo' : 'undo');
    }
  });
  switchLayout();
  mode(false);
  return () => {
    gizmo = drawOverlay(viewport, rig.camera, layout.nodes.get(selected), guides, editing, rotating);
  };
}
