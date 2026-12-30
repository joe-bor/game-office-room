import {MathUtils, Plane, Raycaster, Vector3} from 'three';
import {movePose, snap} from './snapping.js';

export function owner(object) {
  for (let part = object; part; part = part.parent) {
    if (part.userData.editId) return part.userData.editId;
  }
}

export function supportPoint(ray, node, grabY) {
  const origin = node.mesh.getWorldPosition(new Vector3());
  // Intersect parallel to the support at the picked surface, then drop to
  // support height. This removes perspective slip on tall objects.
  const plane = new Plane(new Vector3(0,1,0), -(grabY ?? origin.y));
  const point = ray.intersectPlane(plane, new Vector3());
  return point && node.mesh.parent.worldToLocal(point.setY(origin.y));
}

export function bindInteraction(viewport, rig, ui) {
  const canvas = viewport.querySelector('canvas');
  const caster = new Raycaster();
  const pointers = new Set();
  let gesture;

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    caster.setFromCamera({x:x/rect.width*2-1, y:1-y/rect.height*2}, rig.camera);
    return {x,y};
  }

  function cancel() {
    if (gesture?.node) {
      ui.layout.cancel();
      ui.refresh();
    }
    gesture = undefined;
    rig.pause(false);
    canvas.classList.remove('dragging');
  }

  // Let OrbitControls capture and register the first pointer. Pause its moves
  // in the bubble phase. A second touch can then take over both pointers.
  canvas.addEventListener('pointerdown', event => {
    pointers.add(event.pointerId);
    if (pointers.size > 1) return cancel();
    if (event.button !== 0 || event.ctrlKey || event.shiftKey || event.metaKey) return;
    const start = point(event);
    const {handle,center} = ui.gizmo ?? {};
    const rotate = handle && Math.hypot(handle.x-start.x,handle.y-start.y) <= 22;
    ui.layout.group.updateMatrixWorld();
    const hit = caster.intersectObject(ui.desk?.mesh ?? ui.layout.group).find(hit => hit.object.isMesh);
    const picked = owner(hit?.object);
    // The desk stays fixed in isolation. Its surface is available for orbit/pan.
    const id = rotate ? ui.selected : (picked === ui.desk?.item.id ? undefined : picked);
    gesture = {start, id, pointer:event.pointerId};
    if (!id || !ui.editing) return;
    const node = ui.layout.nodes.get(id);
    const grabY = hit?.point.y;
    const grab = supportPoint(caster.ray, node, grabY);
    if (!grab && !rotate) return;
    ui.select(id);
    Object.assign(gesture, {node, grab, grabY, rotate, center, pose:node.pose, previous:start, turn:0});
  }, true);

  // The canvas is entirely pointer-driven. Suppress the browser's parallel
  // touch gesture so a fling cannot swallow a subsequent tap on a toolbar.
  canvas.addEventListener('touchstart', event => {
    if (gesture?.node && event.cancelable) event.preventDefault();
  }, {passive:false});

  viewport.addEventListener('pointerdown', () => {
    if (gesture?.node) {
      rig.pause(true);
      canvas.classList.add('dragging');
    }
  });

  function move(event) {
    if (gesture?.pointer !== event.pointerId) return;
    const end = point(event);
    const {start, node, id, pose, rotate, center, grab} = gesture;
    if (!gesture.moved && Math.hypot(end.x-start.x,end.y-start.y) < 3) return;
    gesture.moved = true;
    if (!node) return;
    const options = ui.options();
    if (rotate) {
      const angle = p => Math.atan2(p.y-center.y, p.x-center.x);
      // Screen Y increases down. Counterclockwise from above is positive +Y.
      const delta = angle(gesture.previous)-angle(end);
      gesture.previous = end;
      gesture.turn += Math.atan2(Math.sin(delta), Math.cos(delta));
      const yaw = pose.yaw + MathUtils.radToDeg(gesture.turn);
      ui.preview(id, {...pose, yaw:snap(yaw, options.angle)}, {}, end);
    } else {
      const point = supportPoint(caster.ray, node, gesture.grabY);
      if (!point) return;
      const result = movePose(pose, point.sub(grab), options, node.size, node.surface, ui.layout.peers(id));
      ui.preview(id, result.pose, result.guides);
    }
  }
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', event => {
    pointers.delete(event.pointerId);
    if (gesture?.pointer !== event.pointerId) return;
    move(event);
    const {id, node, moved} = gesture;
    gesture = undefined;
    rig.pause(false);
    canvas.classList.remove('dragging');
    if (!moved) ui.select(id);
    else if (node) ui.apply(id, node.pose);
  }, true);
  canvas.addEventListener('pointercancel', event => {
    pointers.delete(event.pointerId);
    cancel();
  }, true);

  function release() {
    if (!pointers.size) return;
    cancel();
    for (const id of pointers) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    pointers.clear();
    rig.release();
  }
  canvas.addEventListener('lostpointercapture', event => {
    if (pointers.has(event.pointerId)) release();
  });
  window.addEventListener('blur', release);
  return {cancel: release, get active() { return !!gesture?.node; }};
}
