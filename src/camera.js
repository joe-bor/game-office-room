import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export function cameraRig(element,renderer,[L,W,H]){
  const span=Math.max(L,W,H), perspective=new THREE.PerspectiveCamera(45,1,.1,span*20);
  const top=new THREE.OrthographicCamera(-span,span,span,-span,.1,span*20);
  let camera=perspective, controls, mode='perspective';
  function resize(){
    const w=Math.max(1,element.clientWidth),h=Math.max(1,element.clientHeight),aspect=w/h;
    renderer.setSize(w,h);perspective.aspect=aspect;perspective.updateProjectionMatrix();
    const half=Math.max(W,L/aspect)*.65;
    Object.assign(top,{left:-half*aspect,right:half*aspect,top:half,bottom:-half});top.updateProjectionMatrix();
  }
  function reset(next=mode){
    mode=next;controls?.dispose();camera=mode==='top'?top:perspective;camera.zoom=1;
    const target=new THREE.Vector3(L/2,0,W/2);
    if(mode==='top'){camera.up.set(0,0,-1);camera.position.set(L/2,span*2,W/2);}
    else {camera.up.set(0,1,0);const distance=span*1.3/Math.min(1,perspective.aspect);camera.position.copy(target).add(new THREE.Vector3(distance*.55,distance*.8,distance));}
    camera.lookAt(target);camera.updateProjectionMatrix();
    controls=new OrbitControls(camera,renderer.domElement);controls.target.copy(target);
    controls.enableRotate=mode!=='top';controls.enableDamping=true;
    controls.minDistance=span*.03;controls.maxDistance=span*12;
    controls.minZoom=.15;controls.maxZoom=12;
    if(mode==='top'){controls.mouseButtons.LEFT=THREE.MOUSE.PAN;controls.touches.ONE=THREE.TOUCH.PAN;}
    controls.update();
  }
  resize();reset();return {resize,reset,get camera(){return camera;},update(){controls.update();}};
}
