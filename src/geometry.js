import * as THREE from 'three';
import {dimensions,value} from './model.js';
const mat=(color,opacity=1)=>new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1});
function plane(w,h,color,opacity=1){return new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat(color,opacity));}
function edges(mesh,color){const line=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),new THREE.LineBasicMaterial({color}));mesh.add(line);}
export function architecture(room){
  const [L,W,H]=dimensions(room), group=new THREE.Group(), walls=new THREE.Group();
  const floor=plane(L,W,0xd9ccb6); floor.rotation.x=-Math.PI/2;floor.position.set(L/2,0,W/2);group.add(floor);edges(floor,0x625f56);
  const map=Object.fromEntries(room.walls.map(w=>[w.id,w]));
  const A=map.A.window, B=map.B.glass;
  function wall(w,h,x,y,z,rot,glass=false){
    const mesh=plane(w,h,glass?0x82b8c9:0xddd9cf,glass?.19:.28);
    mesh.position.set(x,y,z);mesh.rotation.y=rot;edges(mesh,glass?0x6792a4:0x92958c);walls.add(mesh);
  }
  wall(L,value(A.bottomY),L/2,value(A.bottomY)/2,0,0);
  wall(value(A.width),value(A.height),L/2,value(A.bottomY)+value(A.height)/2,0,0,true);
  for(let i=0;i<B.panelCount;i++){const pw=value(B.panelWidth);wall(pw,value(B.height),(i+.5)*pw,value(B.height)/2,W,0,true);}
  wall(value(map.C.length),value(map.C.height),0,H/2,W/2,Math.PI/2);
  wall(value(map.D.length),value(map.D.height),L,H/2,W/2,Math.PI/2);
  group.add(walls);return {group,walls};
}
export function furnitureMesh(item){
  const group=new THREE.Group();group.position.set(...item.position);group.rotation.y=THREE.MathUtils.degToRad(item.yaw);
  const color=item.provisional?0xc47c25:0x456e53;
  const footprint=plane(item.width,item.depth,0xb68b56,.4);footprint.rotation.x=-Math.PI/2;footprint.position.y=.03;edges(footprint,color);group.add(footprint);
  if(item.height!=null){
    // A user-supplied desk height only defines a top plane (or known slab).
    const desk=item.heightOverride;
    const thickness=desk?item.thickness:item.height;
    const mesh=thickness!=null?new THREE.Mesh(new THREE.BoxGeometry(item.width,thickness,item.depth),mat(0xb99972,.72)):plane(item.width,item.depth,0xb99972,.72);
    if(thickness==null){mesh.rotation.x=-Math.PI/2;mesh.position.y=item.height;}
    else mesh.position.y=item.height-thickness/2;
    edges(mesh,color);group.add(mesh);
  }
  return group;
}
export function clear(group){while(group.children.length){const child=group.children[0];group.remove(child);child.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}}
