import { describe, test, assert } from '../lib/runner.js';
import { parseLevel, MAX_WIDTH, MAX_HEIGHT } from '../../src/js/core/level.js';
import { solve, replay } from '../../src/js/core/solver.js';
import { LEVELS } from '../../src/js/core/levels.js';

describe('levels', () => {
  test('10面あり、id が重ならない（N-02）', () => {
    assert.equal(LEVELS.length, 10);
    assert.equal(new Set(LEVELS.map((l) => l.id)).size, 10);
  });
  LEVELS.forEach((def, i) => {
    test(`${i + 1}面「${def.name}」：読める、大きさが範囲内、最初の火の石はろうそくの上にない`, () => {
      const l = parseLevel(def);
      assert.ok(l.width <= MAX_WIDTH && l.height <= MAX_HEIGHT);
      assert.ok(!l.candles.includes(l.start.stones[l.start.fire]));
    });
    test(`${i + 1}面「${def.name}」：記録した手順を再生するとクリアになり、長さが最短手数と同じ`, () => {
      const l = parseLevel(def);
      assert.equal(def.solution.length, def.par);
      assert.equal(replay(l, def.solution).ok, true);
    });
    test(`${i + 1}面「${def.name}」：ソルバーの最短手数が記録した最短手数と一致する`, () => {
      const l = parseLevel(def);
      const r = solve(l);
      assert.equal(r.solvable, true);
      assert.equal(r.length, def.par);
    });
  });
  test('最短手数は 2〜15 手、後の面ほど長い（同じか増える）', () => {
    for (let i = 0; i < LEVELS.length; i++) {
      assert.between(LEVELS[i].par, 2, 15, LEVELS[i].id);
      if (i >= 2) assert.ok(LEVELS[i].par >= LEVELS[i - 1].par, LEVELS[i].id);
    }
  });
  test('名前は6文字以内、ヒントは22文字以内（N-05）', () => {
    for (const l of LEVELS) {
      assert.ok([...l.name].length <= 6, l.name);
      assert.ok([...l.hint].length <= 22, `${l.hint}（${[...l.hint].length}文字）`);
    }
  });
});
