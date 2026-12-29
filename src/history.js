// Snapshots share immutable poses. Only completed, accepted operations enter history.
export class LayoutHistory {
  #past = [];
  #future = [];

  constructor(defaults) {
    this.defaults = defaults;
    this.current = defaults;
  }

  get canUndo() { return this.#past.length > 0; }
  get canRedo() { return this.#future.length > 0; }

  commit(next) {
    if (Object.keys(next).every(id => {
      const a = next[id], b = this.current[id];
      return a === b || (a.x === b.x && a.z === b.z && a.yaw === b.yaw && a.height === b.height);
    })) return;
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
