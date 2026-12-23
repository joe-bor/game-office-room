import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function cameraRig(element, renderer, [length, width, height], invalidate) {
  const span = Math.max(length, width, height);
  // A room-scale near plane preserves depth precision for floor-level footprints.
  const perspective = new THREE.PerspectiveCamera(45, 1, span / 100, span * 20);
  const top = new THREE.OrthographicCamera(-span, span, span, -span, 0.1, span * 20);
  const center = new THREE.Vector3(length / 2, height / 2, width / 2);
  const direction = new THREE.Vector3(0.42, 0.85, 1).normalize();
  const right = new THREE.Vector3().crossVectors(perspective.up, direction).normalize();
  const up = new THREE.Vector3().crossVectors(direction, right);
  const offsets = [];
  for (const x of [-center.x, center.x]) {
    for (const y of [-center.y, center.y]) {
      for (const z of [-center.z, center.z]) {
        offsets.push(new THREE.Vector3(x, y, z));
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
      top.up.set(0, 0, -1);
      top.position.copy(target).setY(span * 2);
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
  reset();
  return {
    resize,
    reset,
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
