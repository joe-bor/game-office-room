import {MathUtils} from 'three';

export const snap = (value, step) => step ? Math.round(value / step) * step : value;

export function spans({width, depth}, yaw) {
  const radians = MathUtils.degToRad(yaw);
  const c = Math.abs(Math.cos(radians)), s = Math.abs(Math.sin(radians));
  return {x: width*c + depth*s, z: width*s + depth*c};
}

// Coordinates, peer bounds and guides all share the moving object's support frame.
export function movePose(start, delta, {grid, align}, size, surface, peers) {
  const pose = {...start};
  const guides = {};
  const extent = spans(size, start.yaw);
  for (const axis of ['x', 'z']) {
    const raw = start[axis] + delta[axis];
    pose[axis] = snap(raw, grid);
    const [min, max] = surface[axis];
    if (!align) continue;
    const half = extent[axis] / 2;
    let distance = 1; // Magnetic reach in inches, independent of zoom.
    function match(center, guide) {
      const gap = Math.abs(center - raw);
      if (gap > distance) return;
      distance = gap;
      pose[axis] = center;
      guides[axis] = guide;
    }
    for (const peer of peers) {
      const center = peer.pose[axis];
      const radius = spans(peer.size, peer.pose.yaw)[axis] / 2;
      match(center, center);
      for (const edge of [center - radius, center + radius]) {
        match(edge - half, edge);
        match(edge + half, edge);
      }
    }
    match((max + min) / 2, (max + min) / 2);
    match(min + half, min);
    match(max - half, max);
  }
  return {pose, guides};
}
