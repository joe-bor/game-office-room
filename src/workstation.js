import {Box3, MathUtils, Matrix4, Vector3} from 'three';

// The layout registers a device only after resolving its canonical support.
export function workstations(layout) {
  return layout.rows.filter(row => row.mesh && row.definition.adjustable &&
    row.mesh.getObjectByName('tabletop'));
}

export function isolate(layout, id) {
  const desk = workstations(layout).find(row => row.instance.id === id);
  for (const row of layout.rows) {
    if (!row.mesh) continue;
    row.mesh.visible = !desk || row === desk;
    row.mesh.getObjectByName('footprint').visible = !desk;
  }
  return desk;
}

// Fit in desk axes, including panel and lid overhang. Exclude the floor
// annotation so a desk with unknown legs frames just the modeled assembly.
export function workstationFrame(desk, layout) {
  const root = desk.mesh;
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const bounds = new Box3();
  const local = new Matrix4();
  root.traverseVisible(part => {
    if (!part.geometry) return;
    if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
    local.multiplyMatrices(inverse, part.matrixWorld);
    bounds.union(part.geometry.boundingBox.clone().applyMatrix4(local));
  });
  const {min, max} = bounds;
  const span = key => 2 * Math.max(Math.abs(min[key]), Math.abs(max[key]));
  // Approach from the reference seating side even after individual turns.
  const facing = [...layout.nodes.values()].filter(node => node.parent === desk)
    .reduce((sum, node) => sum + Math.cos(MathUtils.degToRad(layout.history.defaults[node.id].yaw)), 0);
  const side = facing < 0 ? -1 : 1;
  return {
    size: [span('x'), span('z'), max.y - min.y],
    center: root.localToWorld(new Vector3(0, (min.y + max.y) / 2, 0)),
    rotation: root.quaternion.clone(),
    direction: new Vector3(.38 * side, .65, side).normalize()
  };
}
