import * as THREE from 'three';
import { equipmentModel } from './equipment.js';
import { clear } from './geometry.js';

// Cache static views across layout switches. Never change the room camera.
const images = new Map();
function preview(spec) {
  if (images.has(spec.id)) return images.get(spec.id);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf1f3ed);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xafa798, 2));
  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(1, 2, 3);
  scene.add(light);
  const model = equipmentModel(spec);
  scene.add(model);
  const bounds = new THREE.Box3().setFromObject(model);
  model.position.sub(bounds.getCenter(new THREE.Vector3()));
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 200);
  camera.position.set(35, 24, 70);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const size = bounds.translate(model.position).applyMatrix4(camera.matrixWorldInverse).getSize(new THREE.Vector3());
  camera.zoom = 1.8 / Math.max(size.x, size.y);
  camera.updateProjectionMatrix();
  const renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setSize(480, 480);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL();
  clear(scene);
  renderer.dispose();
  renderer.forceContextLoss();
  images.set(spec.id, url);
  return url;
}

export function equipmentDetails(entry, specs) {
  for (const spec of specs) {
    const {width, depth, height} = spec.dimensions;
    const label = document.createElement('p');
    const size = width ? [width, depth, height].map(n => n.toFixed(2)).join(' × ') + ' in (W × D × H)'
      : spec.diagonal + ' in diagonal · assumed ' + spec.aspect.join(':');
    label.textContent = spec.name + ' — ' + size;
    if (spec.id === 'laptop') label.textContent += ' closed. Provisional opening ' + spec.openingDegrees + '°.';
    if (spec.standFootprint) label.textContent += ' Stand footprint unknown.';
    const image = document.createElement('img');
    image.alt = spec.name + ' illustrative preview';
    image.style.width = '100%';
    entry.append(label, image);
    entry.addEventListener('toggle', () => {
      if (entry.open && !image.src) image.src = preview(spec);
    });
  }
}
