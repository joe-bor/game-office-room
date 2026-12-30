import {createLayout, checkLayout} from './layout.js';
import {layoutLibrary} from './configurations.js';
import {layoutManager} from './layout-manager.js';
import {bindInteraction} from './interaction.js';
import {drawOverlay} from './overlay.js';
import {isolate, workstations} from './workstation.js';
import {inventory, stationPanel} from './inventory.js';
import {clear} from './geometry.js';

const $ = id => document.getElementById(id);
const rounded = n => String(Number(n.toFixed(3)));

export function editor({rig, scene, arch, invalidate, layouts, definitions, equipment, placements, room}) {
  const modelArgs = (baseId, history) =>
    [layouts[baseId], definitions, equipment, placements[baseId], room, history];
  const library = layoutLibrary({
    layouts, definitions, placements,
    checkPlacement:(id, history) => checkLayout(...modelArgs(id, history))
  });
  let layout, desk, selected, gizmo, rotating, guides = {}, editing = false;
  const viewport = $('viewport');
  const poseForm = $('pose');
  const options = () => ({grid:Number($('grid').value), angle:Number($('angle').value), align:$('align').checked});
  const ui = {
    get layout() { return layout; },
    get desk() { return desk; },
    get selected() { return selected; },
    get editing() { return editing; },
    get gizmo() { return gizmo; },
    select, apply, preview, refresh, options
  };
  const interaction = bindInteraction(viewport, rig, ui);

  const renderStation = stationPanel(ui, equipment);
  const roomTitle = document.querySelector('h1').textContent;
  const roomSize = $('dimensions').textContent;

  function selectedDesk() {
    if (!selected) return;
    const node = layout.nodes.get(selected);
    return node?.parent ?? workstations(layout).find(row => row.item.id === selected);
  }

  function display(error, rejected = false) {
    const node = layout.nodes.get(selected);
    $('open-desk').hidden = !!desk || !selectedDesk();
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
    gizmo = undefined;
    guides = {};
    rotating = undefined;
    $('undo').disabled = !layout.history.canUndo;
    $('redo').disabled = !layout.history.canRedo;
    for (const row of $('inventory').children) {
      row.classList.toggle('selected', !!selected && row.dataset.items.split(' ').includes(selected));
    }
    for (const button of document.querySelectorAll('[data-device]')) {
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
    if (id !== desk?.item.id) selected = id;
    const before = layout.history.current;
    const error = layout.apply(id, pose);
    recordEdit(before);
    if (desk ? id === desk.item.id : !error) updatePanel(true);
    if (error && status) status.textContent = desk ? '× Rejected · ' + error : error;
    $('edit-status').textContent = error ?? 'Edit applied.';
    refresh(id === desk?.item.id ? undefined : error);
  }

  function action(command) {
    interaction.cancel();
    const before = layout.history.current;
    layout.action(command);
    recordEdit(before);
    updatePanel(command !== 'restore');
    if (command === 'restore') selected = undefined;
    $('edit-status').textContent = {restore:'Layout defaults restored.', undo:'Edit undone.', redo:'Edit redone.'}[command];
    refresh();
  }

  function updatePanel(keepOpen) {
    // A height edit or undo can replace the desk mesh, even on rejection.
    if (desk) {
      isolate(layout, desk.item.id);
      rig.focus(desk, layout);
      renderStation();
    } else {
      inventory($('inventory'), ui, equipment, keepOpen);
    }
  }

  function changeView(id, retain = true) {
    interaction.cancel();
    desk = isolate(layout, id);
    arch.group.visible = !desk;
    document.body.classList.toggle('station', !!desk);
    document.querySelector('h1').textContent = desk ? 'Workstation View' : roomTitle;
    $('dimensions').textContent = desk ? desk.item.width+' × '+desk.item.depth+' in desktop' : roomSize;
    $('scope').value = desk?.item.id ?? '';
    $('back').hidden = !desk;
    $('scope-label').hidden = !!desk;
    viewport.setAttribute('aria-label', desk ? 'Workstation View · '+desk.item.name : 'Interactive room model');
    if (desk) {
      $('inventory').replaceChildren();
      $('feedback').append($('badge'));
    } else {
      viewport.insertBefore($('badge'), $('orientation'));
    }
    rig.focus(desk, layout);
    $('view').value = rig.mode;
    renderStation();
    if (!desk) inventory($('inventory'), ui, equipment, false);
    if (!retain || (desk && layout.nodes.get(selected)?.parent !== desk)) selected = undefined;
    $('edit-status').textContent = '';
    mode(editing);
  }

  function switchLayout() {
    interaction.cancel();
    if (layout) {
      scene.remove(layout.group);
      clear(layout.group);
    }
    layout = createLayout(...modelArgs(library.active.baseId, library.active.history));
    scene.add(layout.group);
    $('desks').replaceChildren(...workstations(layout).map(row => new Option(row.item.name, row.item.id)));
    changeView(desk?.item.id, false);
  }

  function mode(edit) {
    interaction.cancel();
    editing = edit;
    $('browse').setAttribute('aria-pressed', !edit);
    $('edit').setAttribute('aria-pressed', edit);
    $('snaps').hidden = !edit;
    viewport.classList.toggle('editing', edit);
    const top = $('view').value === 'top';
    $('orientation').hidden = !!desk || !top;
    const camera = top ? 'pan' : 'orbit';
    $('help').textContent = desk ?
      (edit ? 'Drag equipment to move it, or its round handle to rotate. ' : 'Select equipment or switch to Edit to drag it. ') +
      'Drag the desktop to '+camera+'. Pinch or scroll to zoom. ' +
      (top ? '+X points right and +Z points down. ' : '') + 'The entire room is checked for collisions.' : edit ?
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
  $('scope').onchange = () => changeView($('scope').value);
  $('back').onclick = () => { changeView(); $('scope').focus(); };
  $('open-desk').onclick = () => { changeView(selectedDesk().item.id); $('scope').focus(); };
  $('browse').onclick = () => mode(false);
  $('edit').onclick = () => mode(true);
  $('ccw').onclick = () => rotate(1);
  $('cw').onclick = () => rotate(-1);
  $('reset-item').onclick = () => apply(selected, layout.history.defaults[selected]);
  $('deselect').onclick = () => select();
  for (const command of ['undo','redo','restore']) $(command).onclick = () => action(command);
  $('view').onchange = () => {
    mode(editing);
    rig.reset($('view').value);
  };
  $('reset').onclick = () => { interaction.cancel(); rig.reset(); };
  window.addEventListener('keydown', event => {
    if ($('manager').open) return;
    if (event.key === 'Escape') {
      if (interaction.active) interaction.cancel();
      else select();
      return;
    }
    if (event.target.matches('input, textarea, [contenteditable]')) return;
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
      event.preventDefault();
      action(event.shiftKey || key === 'y' ? 'redo' : 'undo');
    }
  });
  const recordEdit = layoutManager(library, switchLayout, interaction.cancel);
  return () => {
    gizmo = drawOverlay(viewport, rig.camera, layout.nodes.get(selected), guides, editing, rotating);
  };
}
