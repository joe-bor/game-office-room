import * as THREE from 'three';
import {editor} from './editor.js';
import equipment from '../data/equipment.json';
import placements from '../data/equipment-placements.json';
import room from '../data/room.json';
import furniture from '../data/furniture.json';
import current from '../data/layouts/current.json';
import proposed from '../data/layouts/dual-workstation.json';
import {dimensions} from './model.js';
import {architecture} from './architecture.js';
import {viewerRig} from './camera.js';
import './style.css';
const $=id=>document.getElementById(id);
const layouts={[current.id]:current,[proposed.id]:proposed};
const definitions=new Map(furniture.items.map(f=>[f.id,f]));
function start(){
  $('dimensions').textContent=dimensions(room).join(' × ')+' in';
  const viewport=$('viewport'),renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));viewport.append(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color(0xf1f3ed);
  const arch=architecture(room);scene.add(arch.group);
  scene.add(new THREE.HemisphereLight(0xffffff,0xc0b3a4,1.6));
  const daylight=new THREE.DirectionalLight(0xffffff,.9);
  daylight.position.set(1,2,1);
  scene.add(daylight);

  // OrbitControls requests follow-up frames during damping. An idle scene
  // needs no GPU work until a control, layout or viewport changes.
  let frame;
  function invalidate(){
    frame ??= requestAnimationFrame(()=>{
      frame=undefined;
      rig.update();
      arch.updateCutaway(rig.camera);
      renderer.render(scene,rig.camera);
      overlay();
    });
  }
  const rig=viewerRig(viewport,renderer,dimensions(room),invalidate);
  renderer.domElement.addEventListener('webglcontextrestored',invalidate);
  new ResizeObserver(()=>rig.resize()).observe(viewport);
  const overlay = editor({rig, scene, arch, invalidate, layouts, definitions, equipment:equipment.items, placements, room});
  $('walls').addEventListener('change',()=>{arch.walls.visible=$('walls').checked;invalidate();});
  $('ceiling').addEventListener('change',()=>{arch.ceiling.visible=$('ceiling').checked;invalidate();});
}
try{start();}catch(error){$('error').textContent='Unable to initialize 3D viewer: '+error.message;console.error(error);}
