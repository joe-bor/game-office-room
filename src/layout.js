import {Group, MathUtils} from 'three';
import {describe, dimensions} from './model.js';
import {attachEquipment} from './equipment.js';
import {clear, furnitureMesh} from './geometry.js';
export {layoutHistory} from './history.js';
import {placementIssue, clearance} from './placement.js';

export function createLayout(layout, definitions, specs, placements, room, history) {
  const group = new Group();
  const nodes = new Map();
  const [length, width] = dimensions(room);
  const floor = {x: [0, length], z: [0, width]};
  const rows = layout.instances.map(instance => ({
    instance, definition: definitions.get(instance.furnitureId)
  }));

  function register(id, mesh, pose, size, name, surface, parent) {
    mesh.userData.editId = id;
    nodes.set(id, {id, mesh, pose, size, name, surface, parent});
  }

  function build(row, poses) {
    const {instance, definition} = row;
    const pose = poses[instance.id];
    const item = describe(instance, definition, pose !== history.defaults[instance.id] ? {
      position: [pose.x, instance.position.value[1], pose.z], yaw: pose.yaw, height: pose.height
    } : undefined);
    row.item = item;
    if (!item.placed) return;
    const mesh = row.mesh = furnitureMesh(item);
    group.add(mesh);
    register(item.id, mesh, pose, item, item.name, floor);
    const devices = Object.fromEntries(specs.map(({id}) => [id, {value: poses[id]}]));
    attachEquipment(mesh, item, layout.instances, specs, devices);
    const surface = {x: [-item.width/2, item.width/2], z: [-item.depth/2, item.depth/2]};
    for (const spec of specs) {
      const child = mesh.getObjectByName(spec.id);
      if (child) register(spec.id, child, poses[spec.id], spec.standFootprint?.value ?? spec.dimensions,
        spec.name, surface, row);
    }
  }
  for (const row of rows) build(row, history.current);
  const furniture = rows.filter(row => row.mesh);

  function transform(node, pose) {
    const {mesh} = node;
    mesh.position.x = pose.x;
    mesh.position.z = pose.z;
    mesh.rotation.y = MathUtils.degToRad(pose.yaw);
    node.pose = pose;
    if (!node.parent) {
      node.size.position = mesh.position.toArray();
      node.size.yaw = pose.yaw;
    }
  }

  // Only a height change needs different geometry. Reattach using the same
  // snapshot so resetting a desk never silently resets its children's poses.
  function sync(poses) {
    for (const row of furniture) {
      const id = row.item.id;
      if (poses[id].height !== nodes.get(id).pose.height) {
        group.remove(row.mesh);
        clear(row.mesh);
        build(row, poses);
      }
    }
    for (const node of nodes.values()) transform(node, poses[node.id]);
  }

  const issue = () => placementIssue(furniture, specs, dimensions(room));
  function preview(id, pose) {
    transform(nodes.get(id), pose);
    return issue();
  }

  function apply(id, pose) {
    if (pose.height != null && pose.height <= Math.max(0, nodes.get(id).size.thickness ?? 0)) {
      return 'Invalid dimensions or outside room bounds.';
    }
    const next = {...history.current, [id]: pose};
    sync(next);
    const error = issue();
    if (error) sync(history.current);
    else history.commit(next);
    return error;
  }

  function action(command) {
    if (command === 'restore') history.commit(history.defaults);
    else if (command === 'undo') history.undo();
    else if (command === 'redo') history.redo();
    sync(history.current);
  }

  return {
    group, rows, nodes, history, placements, preview, apply, action, issue,
    cancel: () => sync(history.current),
    warning: id => clearance(nodes.get(id), room),
    peers: id => [...nodes.values()].filter(node => node.id !== id && node.parent === nodes.get(id).parent)
  };
}

// Validate the entire snapshot off-scene. A sequence of single edits could
// incorrectly reject a legal swap because the other item hasn't moved yet.
export function checkLayout(layout, definitions, specs, placements, room, history) {
  const candidate = createLayout(layout, definitions, specs, placements, room, history);
  try {
    if (Object.keys(history.current).some(id => !candidate.nodes.has(id))) {
      return 'This layout contains unsupported furniture or equipment.';
    }
    return candidate.issue();
  } finally {
    clear(candidate.group);
  }
}
