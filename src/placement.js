import {Box3, MathUtils, Vector3} from 'three';
import {OBB} from 'three/addons/math/OBB.js';

export function supportFits(desk, spec, {x,z,yaw}, margin = 0) {
  const {width,depth} = spec.standFootprint?.value ?? spec.dimensions;
  const radians = MathUtils.degToRad(yaw);
  const c = Math.abs(Math.cos(radians)), s = Math.abs(Math.sin(radians));
  return Math.abs(x)+margin <= (desk.width-width*c-depth*s)/2 + 1e-6 &&
         Math.abs(z)+margin <= (desk.depth-width*s-depth*c)/2 + 1e-6;
}

// Compare actual solid parts, including the hinged lid. Ignore decals and
// floor outlines. Inset contact faces slightly to tolerate float32 rounding.
export function solids(group) {
  const boxes = [];
  group.updateWorldMatrix(true,true);
  group.traverse(mesh => {
    const plane = mesh.name === 'tabletop' && mesh.geometry?.type === 'PlaneGeometry';
    if (!plane && mesh.geometry?.type !== 'BoxGeometry') return;
    mesh.geometry.computeBoundingBox();
    const box = new OBB().fromBox3(mesh.geometry.boundingBox);
    if (!plane) box.halfSize.addScalar(-1e-5);
    boxes.push(box.applyMatrix4(mesh.matrixWorld));
  });
  return boxes;
}

export function placementIssue(desks, specs, [length,width,height]) {
  const room = new Box3(new Vector3(), new Vector3(length,height,width));
  const occupied = desks.flatMap(({mesh}) => mesh.children
    .filter(child => !specs.some(spec => spec.id === child.name))
    .flatMap(solids));
  for (const {mesh,item} of desks) {
    for (const spec of specs) {
      const device = mesh.getObjectByName(spec.id);
      if (!device) continue;
      const {x,y,z} = device.position;
      const yaw = MathUtils.radToDeg(device.rotation.y);
      if (y !== item.height || !supportFits(item,spec,{x,z,yaw})) return 'Base outside tabletop or at wrong height.';
      mesh.updateMatrixWorld();
      const bounds = new Box3().setFromObject(device,true);
      if (Math.abs(bounds.min.y-item.position[1]-item.height)>1e-5) return 'Check support height.';
      if (!room.containsBox(bounds)) return 'Equipment outside room bounds.';
      const parts = solids(device);
      if (parts.some(a => occupied.some(b => a.intersectsOBB(b)))) return 'Equipment collision.';
      occupied.push(...parts);
    }
  }
}
