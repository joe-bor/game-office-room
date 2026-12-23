import {Box3, MathUtils, Vector3} from 'three';
import {spans} from './snapping.js';
import {dimensions, fitsRoom} from './model.js';
import {OBB} from 'three/addons/math/OBB.js';

export function supportFits(desk, spec, {x,z,yaw}, margin = 0) {
  const span = spans(spec.standFootprint?.value ?? spec.dimensions, yaw);
  return Math.abs(x)+margin <= (desk.width-span.x)/2 + 1e-6 &&
         Math.abs(z)+margin <= (desk.depth-span.z)/2 + 1e-6;
}

export function clearance(node, room) {
  const {parent, pose, size} = node;
  if (parent) {
    if (!supportFits(parent.item, {dimensions:size}, pose, 1)) return 'Base near tabletop edge';
    return;
  }
  const [length, width] = dimensions(room);
  const opening = room.walls.find(wall => wall.id === 'B')?.glass.nominalOpening.value;
  const span = spans(size, pose.yaw);
  if (pose.z + span.z / 2 >= width - 1 && Math.abs(pose.x - length / 2) < (opening + span.x) / 2) {
    return 'Check sliding door access';
  }
}

// Compare actual solid parts, including the hinged lid. Ignore decals and
// floor outlines. Inset contact faces slightly to tolerate float32 rounding.
export function solids(group) {
  const boxes = [];
  group.updateWorldMatrix(true,true);
  group.traverse(mesh => {
    const plane = mesh.name === 'tabletop' && mesh.geometry?.type === 'PlaneGeometry';
    if (!plane && mesh.geometry?.type !== 'BoxGeometry') return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const box = new OBB().fromBox3(mesh.geometry.boundingBox);
    if (!plane) box.halfSize.addScalar(-1e-5).max(new Vector3());
    boxes.push(box.applyMatrix4(mesh.matrixWorld));
  });
  return boxes;
}

export function placementIssue(furniture, specs, roomSize) {
  const [length,width,height] = roomSize;
  const room = new Box3(new Vector3(), new Vector3(length,height,width));
  room.expandByScalar(1e-5);
  const occupied = [];
  for (const {mesh, item} of furniture) {
    if (!fitsRoom(item, mesh.position.toArray(), MathUtils.radToDeg(mesh.rotation.y), roomSize)) {
      return 'Invalid dimensions or outside room bounds.';
    }
    // Test distinct assemblies, never the parts within one assembly.
    const parts = mesh.children.filter(child => !specs.some(spec => spec.id === child.name)).flatMap(solids);
    if (parts.some(a => occupied.some(b => a.intersectsOBB(b)))) return 'Furniture collision.';
    occupied.push(...parts);
  }
  for (const {mesh,item} of furniture) {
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
