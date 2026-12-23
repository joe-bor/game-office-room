import {Vector3} from 'three';

// Convex outline in screen pixels, so small devices stay legible at any zoom.
function hull(points) {
  function half(points) {
    const edge = [];
    for (const p of points) {
      while (edge.length > 1) {
        const a = edge.at(-2), b = edge.at(-1);
        if ((b.x-a.x)*(p.y-a.y) > (b.y-a.y)*(p.x-a.x)) break;
        edge.pop();
      }
      edge.push(p);
    }
    return edge.slice(0, -1);
  }
  points.sort((a,b) => a.x-b.x || a.y-b.y);
  return [...half(points), ...half(points.reverse())];
}

export function drawOverlay(viewport, camera, node, guides, editing, rotating) {
  const overlay = viewport.querySelector('svg');
  overlay.style.display = node ? '' : 'none';
  if (!node) return;
  const {clientWidth:w, clientHeight:h} = viewport;
  const {mesh, parent, surface} = node;
  function project(object, x, y, z) {
    const p = new Vector3(x,y,z).applyMatrix4(object.matrixWorld).project(camera);
    return {x:(1+p.x)*w/2, y:(1-p.y)*h/2, z:p.z};
  }
  const xy = p => p.x.toFixed(2) + ',' + p.y.toFixed(2);
  const center = project(mesh, 0, parent ? 0 : node.size.height, 0);
  if (center.z > 1 || center.z < -1) {
    overlay.style.display = 'none';
    return;
  }

  // Keep the label clear of objects near the left edge on short screens.
  viewport.classList.toggle('label-right', center.x < w * .43 && h < 300);
  const points = [];
  if (parent) {
    mesh.traverse(part => {
      if (part.geometry?.type !== 'BoxGeometry') return;
      if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
      const {min, max} = part.geometry.boundingBox;
      for (const x of [min.x,max.x]) for (const y of [min.y,max.y]) for (const z of [min.z,max.z]) {
        points.push(project(part,x,y,z));
      }
    });
  } else {
    const {width,depth,height} = node.size;
    for (const x of [-width/2,width/2]) for (const z of [-depth/2,depth/2]) {
      points.push(project(mesh,x,height,z));
    }
  }
  overlay.querySelector('#outline').setAttribute('points', hull(points).map(xy).join(' '));
  const support = (x,z) => xy(project(mesh.parent, x, mesh.position.y, z));
  const lines = [];
  if (guides.x != null) lines.push('M'+support(guides.x,surface.z[0])+'L'+support(guides.x,surface.z[1]));
  if (guides.z != null) lines.push('M'+support(surface.x[0],guides.z)+'L'+support(surface.x[1],guides.z));
  overlay.querySelector('#guides').setAttribute('d', lines.join(' '));

  const gizmo = overlay.querySelector('#gizmo');
  gizmo.style.display = editing ? '' : 'none';
  if (!editing) return;
  const radius = Math.max(54, ...points.map(p => center.y-p.y+28));
  const below = Math.max(54, ...points.map(p => p.y-center.y+28));
  const handle = rotating ?? {
    x: Math.max(22, Math.min(w-22, center.x)),
    y: center.y-radius > 22 ? center.y-radius : Math.min(h-22, center.y+below)
  };
  gizmo.querySelector('path').setAttribute('d', 'M'+xy(center)+'L'+xy(handle));
  gizmo.querySelector('#handle').setAttribute('transform', 'translate('+xy(handle)+')');
  return {center, handle};
}
