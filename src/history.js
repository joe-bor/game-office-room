export function layoutHistory(layout, placements) {
  const defaults = {};
  for (const instance of layout.instances) {
    const position = instance.position.value;
    if (position) defaults[instance.id] = {x: position[0], z: position[2], yaw: instance.rotationY.value};
  }
  for (const [id, pose] of Object.entries(placements)) {
    if (pose.value) defaults[id] = {...pose.value};
  }
  for (const pose of Object.values(defaults)) Object.freeze(pose);
  return new LayoutHistory(Object.freeze(defaults));
}

// Snapshots share immutable poses. Only completed, accepted operations enter history.
export class LayoutHistory {
  #past = [];
  #future = [];

  constructor(defaults, current = defaults) {
    this.defaults = defaults;
    this.current = current;
  }

  get canUndo() { return this.#past.length > 0; }
  get canRedo() { return this.#future.length > 0; }

  commit(next) {
    if (Object.keys(next).every(id => samePose(next[id], this.current[id]))) return;
    this.#past.push(this.current);
    this.current = next;
    this.#future = [];
  }

  undo() {
    if (!this.canUndo) return;
    this.#future.push(this.current);
    this.current = this.#past.pop();
  }

  redo() {
    if (!this.canRedo) return;
    this.#past.push(this.current);
    this.current = this.#future.pop();
  }
}

export function samePose(a, b) {
  return a === b || (a.x === b.x && a.z === b.z && a.yaw === b.yaw && a.height === b.height);
}
