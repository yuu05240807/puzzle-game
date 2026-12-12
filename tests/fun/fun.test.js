// 面白さの確かめ（N-10、詳細設計 16.1）。
// 全面が解けること、最短の一致、リレーが本質的に効いていること、でたらめ・単純な戦略では解けにくいことを数値で確かめる。
import { describe, test, assert, note } from '../lib/runner.js';
import { parseLevel } from '../../src/js/core/level.js';
import { slide, isCleared, validDirs } from '../../src/js/core/rules.js';
import { solve, replay } from '../../src/js/core/solver.js';
import { createRng } from '../../src/js/core/rng.js';
import { LEVELS } from '../../src/js/core/levels.js';

const TRIALS = 500;
const SEED_BASE = 20261212;

/** 方針 pick(level, state, dirs, rng) で、最大 par×5 手まで遊ばせ、クリアできた割合を返す */
function successRate(level, pick, seed) {
  const rng = createRng(seed);
  const limit = level.par * 5;
  let ok = 0;
  for (let t = 0; t < TRIALS; t++) {
    let s = level.start;
    for (let m = 0; m < limit; m++) {
      const dirs = validDirs(level, s);
      if (dirs.length === 0) break;
      s = slide(level, s, pick(level, s, dirs, rng)).state;
      if (isCleared(level, s)) { ok++; break; }
    }
  }
  return ok / TRIALS;
}

const randomPick = (level, s, dirs, rng) => dirs[rng.int(dirs.length)];

/** 単純な戦略：新しく灯せる手 > ぶつかる（火が移る）手 > でたらめ */
const greedyPick = (level, s, dirs, rng) => {
  const results = dirs.map((d) => [d, slide(level, s, d)]);
  const lighting = results.filter(([, r]) => r.litCandle !== -1).map(([d]) => d);
  if (lighting.length) return lighting[rng.int(lighting.length)];
  const relaying = results.filter(([, r]) => r.relayTo !== -1).map(([d]) => d);
  if (relaying.length) return relaying[rng.int(relaying.length)];
  return dirs[rng.int(dirs.length)];
};

const pct = (x) => `${(x * 100).toFixed(1)}%`;

describe('面白さ', () => {
  const rows = [];
  LEVELS.forEach((def, i) => {
    const n = i + 1;
    test(`${n}面：解ける・最短の一致・記録した手順でクリア`, () => {
      const l = parseLevel(def);
      const r = solve(l);
      assert.equal(r.solvable, true);
      assert.equal(r.length, def.par);
      assert.equal(replay(l, def.solution).ok, true);
    });
    if (n >= 2) {
      test(`${n}面：リレーなしの変種では解けない（リレーが必要）`, () => {
        const l = parseLevel(def);
        assert.equal(solve(l, l.start, { relay: false }).solvable, false);
      });
    }
    test(`${n}面：でたらめな操作・単純な戦略での成功率`, () => {
      const l = parseLevel(def);
      const random = successRate(l, randomPick, SEED_BASE + n);
      const greedy = successRate(l, greedyPick, SEED_BASE + 100 + n);
      const relays = solve(l).relays;
      rows.push(`${n}面 最短${def.par}手 リレー${relays}回 でたらめ${pct(random)} 単純な戦略${pct(greedy)}`);
      if (n >= 4) {
        assert.ok(random < 0.05, `でたらめ ${pct(random)}`);
        assert.ok(greedy < 0.4, `単純な戦略 ${pct(greedy)}`);
      }
    });
  });
  test('同じシードなら成功率も同じ（検証の再現性）', () => {
    const l = parseLevel(LEVELS[4]);
    assert.equal(successRate(l, randomPick, 42), successRate(l, randomPick, 42));
    for (const r of rows) note(r);
  });
});
