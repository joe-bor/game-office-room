import * as THREE from 'three';
import {placementIssue} from './placement.js';
import equipment from '../data/equipment.json';
import placements from '../data/equipment-placements.json';
import {attachEquipment} from './equipment.js';
import {equipmentDetails} from './equipment-preview.js';
import room from '../data/room.json';
import furniture from '../data/furniture.json';
import current from '../data/layouts/current.json';
import proposed from '../data/layouts/dual-workstation.json';
import {dimensions,describe,footprintFits} from './model.js';
import {architecture} from './architecture.js';
import {furnitureMesh,clear} from './geometry.js';
import {cameraRig} from './camera.js';
import './style.css';
const $=id=>document.getElementById(id);
const layouts={[current.id]:current,[proposed.id]:proposed};
const definitions=new Map(furniture.items.map(f=>[f.id,f]));
const edits=new Map(Object.keys(layouts).map(id=>[id,new Map()]));
function start(){
  $('dimensions').textContent=dimensions(room).join(' × ')+' in (length × width × height)';
  const viewport=$('viewport'),renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));viewport.append(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color(0xf1f3ed);
  const arch=architecture(room);scene.add(arch.group);
  scene.add(new THREE.HemisphereLight(0xffffff,0xc0b3a4,1.6));
  const daylight=new THREE.DirectionalLight(0xffffff,.9);
  daylight.position.set(1,2,1);
  scene.add(daylight);
  const objects=new THREE.Group();scene.add(objects);
  // OrbitControls requests follow-up frames during damping. An idle scene
  // needs no GPU work until a control, layout or viewport changes.
  let frame;
  function invalidate(){
    frame ??= requestAnimationFrame(()=>{
      frame=undefined;
      rig.update();
      arch.updateCutaway(rig.camera);
      renderer.render(scene,rig.camera);
    });
  }
  const rig=cameraRig(viewport,renderer,dimensions(room),invalidate);
  renderer.domElement.addEventListener('webglcontextrestored',invalidate);
  new ResizeObserver(()=>rig.resize()).observe(viewport);
  function buildLayout(layout, overrides) {
    const poses = {...placements[layout.id]};
    for (const {id} of equipment.items) {
      if (overrides.has(id)) poses[id] = {status:'temporary',value:overrides.get(id)};
    }
    const desks = layout.instances.map(instance => {
      const item = describe(instance,definitions.get(instance.furnitureId),overrides.get(instance.id));
      if (!item.placed) return {instance,item};
      const mesh = furnitureMesh(item);
      attachEquipment(mesh,item,layout.instances,equipment.items,poses);
      return {instance,item,mesh};
    });
    return {poses,desks};
  }

  function renderLayout(savedId){
    let savedSummary;
    clear(objects);$('inventory').replaceChildren();
    const layout=layouts[$('layout').value], overrides=edits.get(layout.id);
    const {poses,desks} = buildLayout(layout, overrides);
    function apply(key, draft, instance, status) {
      const candidate = buildLayout(layout,new Map(overrides).set(key,draft));
      const models = candidate.desks.filter(row => row.mesh);
      const issue = placementIssue(models,equipment.items,dimensions(room));
      for (const {mesh} of models) clear(mesh);
      if (issue) return status.textContent = issue;
      overrides.set(key,draft);
      renderLayout(instance.id);
      $('edit-status').textContent='Temporary edit applied.';
    }
    for(const {instance,item,mesh} of desks){
      const definition=definitions.get(instance.furnitureId), override=overrides.get(instance.id)??{};

      const entry=document.createElement('details'), summary=document.createElement('summary');
      summary.textContent=item.name+' — '+(!item.placed?'unplaced':item.provisional?'provisional':'measured');entry.append(summary);
      if(instance.id===savedId){entry.open=true;savedSummary=summary;}
      const detail=document.createElement('p');detail.textContent=[item.width,item.depth,item.height].map(n=>n??'unknown').join(' × ')+' in. '+(item.note??'');
      if (item.photoHeight != null) {
        detail.textContent += item.heightOverride ? ' Temporary tabletop height.' : ' Provisional tabletop height from photo.';
        detail.textContent += ' Frame dimensions and placement are provisional.';
      }
      if (definition.dimensions.height.status === 'assumed') {
        detail.textContent += item.heightOverride ? ' Temporary tabletop height.' : ' Assumed tabletop height.';
      }
      const specs = equipment.items.filter(spec => spec.furnitureId === item.furnitureId);
      const attached = specs.filter(spec => desks.some(row => row.mesh?.getObjectByName(spec.id)));
      if (attached.length) {
        const labels = attached.map(({id}) => poses[id].status === 'measured' ? 'confirmed' :
          poses[id].status === 'temporary' ? 'temporary' : 'estimated');
        summary.textContent = item.name+' — '+[...new Set(labels)].join(' / ');
      }
      if (specs.length) detail.textContent = instance.note + ' Illustrative previews, independently scaled.';
      entry.append(detail);
      equipmentDetails(entry, specs, poses, attached, (id,draft,status) => apply(id,draft,instance,status));
      if(item.placed){
        objects.add(mesh);
        const form=document.createElement('form');
        const fields=[['X',item.position[0]],['Z',item.position[2]],['Yaw',item.yaw]];
        if(definition.adjustable || definition.dimensions.height.value===null)fields.push(['Provisional height',override.height??'']);
        for(const [name,n] of fields){const label=document.createElement('label'),input=document.createElement('input');label.textContent=name;input.name=name;input.type='number';input.step='any';input.value=n;input.required=name!=='Provisional height';
          if (name === 'Provisional height' && item.photoHeight != null) input.placeholder=String(item.photoHeight);
          label.append(input);form.append(label);}
        const save=document.createElement('button');save.textContent='Apply temporary edit';form.append(save);
        const status=document.createElement('p');status.setAttribute('role','status');form.append(status);
        form.addEventListener('submit',e=>{e.preventDefault();const fd=new FormData(form);
          const draft={position:[Number(fd.get('X')),item.position[1],Number(fd.get('Z'))],yaw:Number(fd.get('Yaw'))};
          const height=fd.get('Provisional height');if(height!==null&&height!=='')draft.height=Number(height);
          const candidate=describe(instance,definition,draft);
          if(!footprintFits(candidate,room)||(draft.height!=null&&draft.height<=Math.max(0,item.thickness??0))){status.textContent='Invalid dimensions or outside room bounds.';return;}
          apply(instance.id,draft,instance,status);
        });entry.append(form);
      }
      $('inventory').append(entry);
    }
    savedSummary?.focus({preventScroll:true});
    invalidate();
  }
  $('layout').addEventListener('change',()=>{$('edit-status').textContent='';renderLayout();});
  $('view').addEventListener('change',()=>{
    const mode=$('view').value;
    rig.reset(mode);
    $('orientation').hidden=mode!=='top';
    $('help').textContent=mode==='top'
      ? 'Drag to pan. Pinch or scroll to zoom.'
      : 'Drag to orbit. Pinch or scroll to zoom. Two-finger drag or right-drag to pan.';
  });
  $('reset').addEventListener('click',()=>rig.reset());
  $('walls').addEventListener('change',()=>{arch.walls.visible=$('walls').checked;invalidate();});
  $('ceiling').addEventListener('change',()=>{arch.ceiling.visible=$('ceiling').checked;invalidate();});
  $('restore').addEventListener('click',()=>{edits.get($('layout').value).clear();renderLayout();$('edit-status').textContent='Layout defaults restored.';});
  renderLayout();
}
try{start();}catch(error){$('error').textContent='Unable to initialize 3D viewer: '+error.message;console.error(error);}
