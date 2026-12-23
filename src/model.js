import {spans} from './snapping.js';
// Canonical values remain inches; one scene unit equals one inch.
export const value = measurement => measurement?.value ?? null;
export function dimensions(room) {
  return ['length','width','height'].map(key => value(room.dimensions[key]));
}
export function describe(instance, definition, override = {}) {
  const [width,depth,height] = ['width','depth','height'].map(k=>value(definition.dimensions[k]));
  const position = override.position ?? value(instance.position);
  const yaw = override.yaw ?? value(instance.rotationY);
  const photoHeight = height === null ? value(definition.photographedConfiguration?.tabletopTop) : null;
  const elevation = override.height ?? height ?? photoHeight;
  const placed = Array.isArray(position) && position.every(Number.isFinite) && Number.isFinite(yaw) && width>0 && depth>0;
  return {id:instance.id,furnitureId:definition.id,name:definition.name,width,depth,height:elevation,position,yaw,placed,
    provisional:instance.position.status !== 'measured' || instance.rotationY.status !== 'measured' ||
      Object.values(definition.dimensions).some(m=>m.status !== 'measured') || photoHeight != null ||
      Object.keys(override).length>0,
    heightOverride:override.height != null, photoHeight, thickness:value(definition.tabletopThickness),
    footWidth:value(definition.photographedConfiguration?.footWidth), note:instance.note};
}
export function footprintFits(item, room) {
  if (!item.placed) return false;
  return fitsRoom(item, item.position, item.yaw, dimensions(room));
}

export function fitsRoom(size, [x,y,z], yaw, [length,width,height]) {
  const span = spans(size, yaw);
  return x-span.x/2 >= -1e-8 && x+span.x/2 <= length+1e-8 &&
    z-span.z/2 >= -1e-8 && z+span.z/2 <= width+1e-8 && y >= 0 && y+(size.height ?? 0) <= height;
}
