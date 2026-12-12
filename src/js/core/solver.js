// 幅優先探索のソルバー。最短手順、詰みの判定、リレーなしの変種。
import { slide, isCleared, DIR_KEYS } from './rules.js';

export const STUCK_MAX_STATES = 30000;

function keyOf(state) {
  const others = [];
  for (let i = 0; i < state.stones.length; i++) if (i !== state.fire) others.push(state.stones[i]);
  others.sort((a, b) => a - b);
  return `${state.stones[state.fire]}|${others.join(',')}|${state.lit}`;
}

/**
 * 戻り値 { solvable: true|false|null, path, length, states, relays }
 * solvable が null のときは、maxStates に達して分からない。
 */
export function solve(level, state = level.start, options = {}) {
  const relay = options.relay !== false;
  const maxStates = options.maxStates ?? Infinity;
  if (isCleared(level, state)) return { solvable: true, path: '', length: 0, states: 1, relays: 0 };
  const startKey = keyOf(state);
  const parent = new Map([[startKey, null]]);
  let queue = [state];
  let keys = [startKey];
  while (queue.length > 0) {
    const nextQueue = [];
    const nextKeys = [];
    for (let q = 0; q < queue.length; q++) {
      const cur = queue[q];
      const curKey = keys[q];
      for (const dir of DIR_KEYS) {
        const r = slide(level, cur, dir, { relay });
        if (!r) continue;
        const k = keyOf(r.state);
        if (parent.has(k)) continue;
        parent.set(k, { from: curKey, dir, relayed: r.relayTo !== -1 });
        if (isCleared(level, r.state)) {
          let path = '';
          let relays = 0;
          for (let p = parent.get(k); p; p = parent.get(p.from)) {
            path = p.dir + path;
            if (p.relayed) relays++;
          }
          return { solvable: true, path, length: path.length, states: parent.size, relays };
        }
        if (parent.size >= maxStates) return { solvable: null, path: '', length: 0, states: parent.size, relays: 0 };
        nextQueue.push(r.state);
        nextKeys.push(k);
      }
    }
    queue = nextQueue;
    keys = nextKeys;
  }
  return { solvable: false, path: '', length: 0, states: parent.size, relays: 0 };
}

export function isStuck(level, state, maxStates = STUCK_MAX_STATES) {
  return solve(level, state, { maxStates }).solvable === false;
}

export function replay(level, path, options = {}) {
  let state = level.start;
  let relays = 0;
  for (const dir of path) {
    const r = slide(level, state, dir, options);
    if (!r) return { state, ok: false, relays };
    if (r.relayTo !== -1) relays++;
    state = r.state;
  }
  return { state, ok: isCleared(level, state), relays };
}
