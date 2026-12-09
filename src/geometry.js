import * as THREE from 'three';
const mat=(color,opacity=1)=>new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1});
function plane(w,h,color,opacity=1){return new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat(color,opacity));}
function edges(mesh,color){const line=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),new THREE.LineBasicMaterial({color}));mesh.add(line);}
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
