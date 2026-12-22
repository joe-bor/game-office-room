import * as THREE from 'three';
import { furniturePresentation } from './furniture-presentation.js';

const mat=(color,opacity=1)=>new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1});
function plane(w,h,color,opacity=1){return new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat(color,opacity));}
function edges(mesh,color){const line=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),new THREE.LineBasicMaterial({color}));mesh.add(line);}

const bamboo = 0xbc9059;
const whiteFrame = 0xefede8;

function box(name, width, height, depth, color, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color }),
  );
  mesh.name = name;
  mesh.position.set(x, y, z);
  return mesh;
}

export function standingDesk({ width, depth, height, thickness, footWidth }, frame = furniturePresentation.deskFrame) {
  const group = new THREE.Group();
  const underside = height - thickness;
  group.add(box('tabletop', width, thickness, depth, bamboo, 0, height - thickness / 2, 0));

  // Keep the frame inside the tabletop envelope even for very low temporary edits.
  const footHeight = Math.min(frame.footHeight, underside / 2);
  const legHeight = underside - footHeight;
  const halfSpacing = width / 2 - frame.legInset;
  for (const [side, x] of [['left', -halfSpacing], ['right', halfSpacing]]) {
    group.add(box(`foot-${side}`, footWidth, footHeight, frame.footLength, whiteFrame, x, footHeight / 2, frame.frameOffsetZ));
    group.add(box(`leg-${side}`, frame.legWidth, legHeight, frame.legDepth, whiteFrame, x, footHeight + legHeight / 2, frame.frameOffsetZ));
  }
  return group;
}

export function twoDrawerCabinet({ width, depth, height }, front = furniturePresentation.cabinetFront) {
  const { thickness, sideReveal, endReveal, drawerGap } = front;
  const group = new THREE.Group();
  group.add(box('case', width, height, depth - thickness, 0x98704e, 0, height / 2, -thickness / 2));

  // Drawer fronts face local +Z. The complete cabinet fits its original footprint.
  const drawerHeight = (height - 2 * endReveal - drawerGap) / 2;
  const drawerWidth = width - 2 * sideReveal;
  const z = (depth - thickness) / 2;
  const lowerY = endReveal + drawerHeight / 2;
  group.add(box('drawer-lower', drawerWidth, drawerHeight, thickness, 0xb58b62, 0, lowerY, z));
  group.add(box('drawer-upper', drawerWidth, drawerHeight, thickness, 0xb58b62, 0, lowerY + drawerHeight + drawerGap, z));
  return group;
}

export function furnitureMesh(item){
  const group=new THREE.Group();group.position.set(...item.position);group.rotation.y=THREE.MathUtils.degToRad(item.yaw);
  const color=item.provisional?0xc47c25:0x456e53;
  const footprint=plane(item.width,item.depth,bamboo,.4);footprint.name='footprint';footprint.rotation.x=-Math.PI/2;footprint.position.y=.03;edges(footprint,color);group.add(footprint);
  if (item.furnitureId === 'F01' && item.height != null && item.thickness != null && item.footWidth != null) {
    group.add(standingDesk(item));
  } else if (item.furnitureId === 'F02' && item.height != null) {
    group.add(twoDrawerCabinet(item));
  } else if (item.height != null) {
    // Keep an unknown tabletop thickness as a surface at the support height.
    const desk=item.heightOverride || item.furnitureId === "F03";
    const thickness=desk?item.thickness:item.height;
    const mesh=thickness!=null?new THREE.Mesh(new THREE.BoxGeometry(item.width,thickness,item.depth),mat(bamboo,.72)):plane(item.width,item.depth,bamboo);
    mesh.name='tabletop';
    if(thickness==null){mesh.rotation.x=-Math.PI/2;mesh.position.y=item.height;}
    else mesh.position.y=item.height-thickness/2;
    edges(mesh,color);group.add(mesh);
  }
  return group;
}
export function clear(group){while(group.children.length){const child=group.children[0];group.remove(child);child.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}}
