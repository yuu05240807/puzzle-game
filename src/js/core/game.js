// 遊んでいる1面の状態、手数、1手戻す、やり直し。
import { slide, isCleared } from './rules.js';

export class Game {
  constructor(level) {
    this.level = level;
    this.restart();
  }

  restart() {
    this.state = this.level.start;
    this.history = [];
    this.moves = 0;
  }

  get cleared() {
    return isCleared(this.level, this.state);
  }

  get canUndo() {
    return this.history.length > 0 && !this.cleared;
  }

  move(dir) {
    if (this.cleared) return null;
    const result = slide(this.level, this.state, dir);
    if (!result) return null;
    this.history.push(this.state);
    this.state = result.state;
    this.moves += 1;
    return result;
  }

  undo() {
    if (!this.canUndo) return false;
    this.state = this.history.pop();
    this.moves -= 1;
    return true;
  }
}
