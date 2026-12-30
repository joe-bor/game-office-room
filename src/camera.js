import * as THREE from 'three';
import {workstationFrame} from './workstation.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function cameraRig(element, renderer, size, invalidate, frame = {}, initialMode = 'perspective') {
  const [length, width, height] = size;
  const rotation = frame.rotation ?? new THREE.Quaternion();
  const span = Math.max(length, width, height);
  // A room-scale near plane preserves depth precision for floor-level footprints.
  const perspective = new THREE.PerspectiveCamera(45, 1, span / 100, span * 20);
  const top = new THREE.OrthographicCamera(-span, span, span, -span, 0.1, span * 20);
  const center = frame.center ?? new THREE.Vector3(length / 2, height / 2, width / 2);
  const direction = (frame.direction ?? new THREE.Vector3(0.42, 0.85, 1).normalize()).applyQuaternion(rotation);
  const right = new THREE.Vector3().crossVectors(perspective.up, direction).normalize();
  const up = new THREE.Vector3().crossVectors(direction, right);
  const offsets = [];
  for (const x of [-length / 2, length / 2]) {
    for (const y of [-height / 2, height / 2]) {
      for (const z of [-width / 2, width / 2]) {
        offsets.push(new THREE.Vector3(x, y, z).applyQuaternion(rotation));
      }
    }
  }

  let camera, controls, mode = 'perspective', userMoved = false;

  function framePerspective() {
    const vertical = Math.tan(THREE.MathUtils.degToRad(perspective.fov / 2));
    const horizontal = vertical * perspective.aspect;
    const distance = Math.max(...offsets.map(offset =>
      offset.dot(direction) + 1.14 * Math.max(
        Math.abs(offset.dot(right)) / horizontal,
        Math.abs(offset.dot(up)) / vertical,
      )
    ));
    perspective.position.copy(center).addScaledVector(direction, distance);
    perspective.lookAt(center);
  }

  function resize() {
    const w = Math.max(1, element.clientWidth);
    const h = Math.max(1, element.clientHeight);
    const aspect = w / h;
    renderer.setSize(w, h, false);
    perspective.aspect = aspect;
    perspective.updateProjectionMatrix();

    const half = Math.max(width, length / aspect) * 0.57;
    Object.assign(top, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
    top.updateProjectionMatrix();
    if (camera === perspective && !userMoved) framePerspective();
    invalidate();
  }

  function reset(next = mode) {
    mode = next;
    controls?.dispose();
    camera = mode === 'top' ? top : perspective;
    camera.zoom = 1;
    const target = center.clone();
    if (mode === 'top') {
      target.y = 0;
      top.up.set(0, 0, -1).applyQuaternion(rotation);
      top.position.copy(target).setY(center.y + span * 2);
      top.lookAt(target);
    } else {
      framePerspective();
    }
    camera.updateProjectionMatrix();

    connect(target);
    userMoved = false;
  }

  function connect(target) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(target);
    controls.enableRotate = mode !== 'top';
    controls.enableDamping = true;
    controls.minDistance = span * 0.03;
    controls.maxDistance = span * 12;
    controls.minZoom = 0.15;
    controls.maxZoom = 12;
    if (mode === 'top') {
      controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
      controls.touches.ONE = THREE.TOUCH.PAN;
    }
    controls.update();
    controls.addEventListener('start', () => { userMoved = true; });
    controls.addEventListener('change', invalidate);
    invalidate();
  }

  resize();
  reset(initialMode);
  return {
    resize,
    reset,
    dispose() { controls.dispose(); },
    resume() { resize(); connect(controls.target); },
    get mode() { return mode; },
    get camera() { return camera; },
    pause(paused) { controls.enabled = !paused; },
    release() {
      // A lost pointer can leave OrbitControls waiting for an up event.
      controls.dispose();
      connect(controls.target);
    },
    update() { if (controls.enabled) controls.update(); },
  };
}

// Only the active rig owns canvas listeners. Retain the room cameras and
// target while the workstation borrows the renderer.
export function viewerRig(element, renderer, size, invalidate) {
  const room = cameraRig(element, renderer, size, invalidate);
  let active = room, desk, layout, pose;

  function fit(mode) {
    active.dispose();
    const frame = workstationFrame(desk, layout);
    active = cameraRig(element, renderer, frame.size, invalidate, frame, mode);
    pose = layout.nodes.get(desk.item.id).pose;
  }

  return {
    focus(next, model) {
      if (next) {
        if (next === desk && pose === model.nodes.get(next.item.id).pose) return;
        const mode = next === desk ? active.mode : 'perspective';
        desk = next;
        layout = model;
        fit(mode);
      } else if (desk) {
        active.dispose();
        active = room;
        desk = layout = pose = undefined;
        room.resume();
      }
    },
    get camera() { return active.camera; },
    get mode() { return active.mode; },
    reset(mode = active.mode) { if (desk) fit(mode); else room.reset(mode); },
    resize: () => active.resize(),
    pause: paused => active.pause(paused),
    release: () => active.release(),
    update: () => active.update()
  };
}
