import { describe, test, assert, note } from '../lib/runner.js';
import { parseLevel } from '../../src/js/core/level.js';
import { solve, isStuck, replay, STUCK_MAX_STATES } from '../../src/js/core/solver.js';
import { slide, DIR_KEYS } from '../../src/js/core/rules.js';
import { LEVELS } from '../../src/js/core/levels.js';

const L = (rows) => parseLevel({ id: 'T', name: 't', hint: '', rows, par: 1, solution: '' });

describe('solver', () => {
  test('簡単な盤の最短手順を求める', () => {
    const r = solve(L(['O...', '....', '...c']));
    assert.equal(r.solvable, true);
    assert.equal(r.length, 2);
    assert.ok(r.path === 'RD' || r.path === 'DR', r.path);
  });
  test('リレーが必要な盤：リレーありは解け、なしは解けない', () => {
    const l = L(['......', '.O..o.', '......', '....c.', '....#.']);
    const a = solve(l);
    assert.equal(a.solvable, true);
    assert.equal(a.path, 'RD');
    assert.equal(a.relays, 1);
    assert.equal(solve(l, l.start, { relay: false }).solvable, false);
  });
  test('解けない盤は false', () => {
    // 火の石は左右にしか動けず、ろうそくに止まれない
    assert.equal(solve(L(['O.c.'])).solvable, false);
  });
  test('上限に達したら null（分からない）', () => {
    const l = parseLevel(LEVELS[8]);
    const r = solve(l, l.start, { maxStates: 10 });
    assert.equal(r.solvable, null);
  });
  test('すでにクリアの状態なら 0 手', () => {
    const l = L(['O.c']);
    const r = solve(l, { ...l.start, lit: 1 });
    assert.equal(r.solvable, true);
    assert.equal(r.length, 0);
  });
  test('isStuck：詰みなら true、解けるなら false（F-10）', () => {
    const l = L(['......', '.O..o.', '......', '....c.', '....#.']);
    assert.equal(isStuck(l, l.start), false);
    // 1〜2手で行ける状態のうち、全探索で解けないものを探し、isStuck が true になることを確かめる
    let found = null;
    for (const a of DIR_KEYS) {
      const r1 = slide(l, l.start, a);
      if (!r1) continue;
      for (const b of ['', ...DIR_KEYS]) {
        const r2 = b ? slide(l, r1.state, b) : r1;
        if (r2 && solve(l, r2.state).solvable === false) { found = r2.state; break; }
      }
      if (found) break;
    }
    assert.ok(found, '詰みの状態が見つからない');
    assert.equal(isStuck(l, found), true);
  });
  test('isStuck は上限に達したときは false（知らせない）', () => {
    const l = parseLevel(LEVELS[8]);
    assert.equal(isStuck(l, l.start, 5), false);
  });
  test('replay：正しい手順は ok、無効な手が入ると ok でない', () => {
    const l = L(['......', '.O..o.', '......', '....c.', '....#.']);
    assert.equal(replay(l, 'RD').ok, true);
    assert.equal(replay(l, 'RD').relays, 1);
    assert.equal(replay(l, 'R').ok, false);
    assert.equal(replay(l, 'UU').ok, false);
  });
  test('全10面のどの到達可能な状態でも、詰みの判定が上限内で終わる（N-11）', () => {
    let maxStates = 0;
    let total = 0;
    for (const def of LEVELS) {
      const l = parseLevel(def);
      // 到達できる状態を全部集める（火以外の石は区別しない鍵）
      const key = (s) => `${s.stones[s.fire]}|${s.stones.filter((_, i) => i !== s.fire).sort((a, b) => a - b)}|${s.lit}`;
      const seen = new Map([[key(l.start), l.start]]);
      const queue = [l.start];
      while (queue.length) {
        const s = queue.shift();
        for (const d of DIR_KEYS) {
          const r = slide(l, s, d);
          if (r && !seen.has(key(r.state))) { seen.set(key(r.state), r.state); queue.push(r.state); }
        }
      }
      total += seen.size;
      // 各状態からの探索で調べる状態数の最大は、到達できる状態の総数を超えない
      maxStates = Math.max(maxStates, seen.size);
    }
    note(`到達できる状態数の最大（面ごと）：${maxStates}、全面の合計：${total}、詰み判定の上限：${STUCK_MAX_STATES}`);
    assert.ok(maxStates < STUCK_MAX_STATES, `${maxStates}`);
  });
});
