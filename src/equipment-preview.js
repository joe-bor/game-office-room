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

export function equipmentSize(spec) {
  const {width, depth, height} = spec.dimensions;
  let description = width ? [width, depth, height].map(n => n.toFixed(2)).join(' × ') + ' in (W × D × H)'
    : spec.diagonal + ' in diagonal · assumed ' + spec.aspect.join(':');
  if (spec.id === 'laptop') description += ' closed. Provisional opening ' + spec.openingDegrees + '°.';
  if (spec.standFootprint) {
    const {width,depth} = spec.standFootprint.value;
    description += ' Stand ('+spec.standFootprint.status+') '+width+' × '+depth+' in.';
  }
  return description;
}

export function equipmentDetails(entry, specs, poses, attached, apply, select) {
  for (const spec of specs) {
    const label = document.createElement('p');
    label.textContent = spec.name + ' — ' + equipmentSize(spec);
    const image = document.createElement('img');
    image.alt = spec.name + ' illustrative preview';
    image.style.width = '100%';
    if (attached.includes(spec)) {
      const choose = document.createElement('button');
      choose.dataset.device = spec.id;
      choose.textContent = 'Select ' + spec.name.split(' · ')[0];
      choose.addEventListener('click', () => select(spec.id));
      image.addEventListener('click', () => select(spec.id));
      entry.append(choose);
    }
    entry.append(label, image);
    if (attached.includes(spec)) {
      const {value,status} = poses[spec.id];
      const form = document.createElement('form');
      form.setAttribute('aria-label',spec.name);
      const note = document.createElement('p');
      note.textContent = (status === 'measured' ? 'Confirmed' : status === 'custom' ? 'Custom' : 'Estimated') +
        ' placement · inches from desk center';
      form.append(note);
      for (const [key,title] of [['x','X'],['z','Z'],['yaw','Yaw (°)']]) {
        const field = document.createElement('label');
        field.textContent = title;
        const input = document.createElement('input');
        Object.assign(input,{type:'number',name:key,step:'any',required:true,value:value[key]});
        field.append(input);
        form.append(field);
      }
      const button = document.createElement('button');
      button.textContent = 'Apply edit';
      const message = document.createElement('p');
      message.setAttribute('role','status');
      form.append(button,message);
      form.addEventListener('submit', event => {
        event.preventDefault();
        const draft = Object.fromEntries(Array.from(new FormData(form), ([k,v]) => [k,Number(v)]));
        apply(spec.id,draft,message);
      });
      entry.append(form);
    }
    entry.addEventListener('toggle', () => {
      if (entry.open && !image.src) image.src = preview(spec);
    });
  }
}
