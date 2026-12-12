import { describe, test, assert } from '../lib/runner.js';
import { parseLevel, cellIndex, cellXY } from '../../src/js/core/level.js';

const def = (rows) => ({ id: 'T', name: 't', hint: '', rows, par: 1, solution: '' });

describe('level', () => {
  test('大きさ、壁、ろうそく、石、火を読む', () => {
    const l = parseLevel(def(['#.c', 'oO.', 'C..']));
    assert.equal(l.width, 3);
    assert.equal(l.height, 3);
    assert.deepEqual(l.walls, [true, false, false, false, false, false, false, false, false]);
    assert.deepEqual(l.candles, [2, 6]);
    assert.deepEqual(l.start.stones, [3, 4, 6]);
    assert.equal(l.start.fire, 1);
    assert.equal(l.start.lit, 0);
  });
  test('@ はろうそくの上の火の石', () => {
    const l = parseLevel(def(['@.c']));
    assert.deepEqual(l.candles, [0, 2]);
    assert.deepEqual(l.start.stones, [0]);
    assert.equal(l.start.fire, 0);
  });
  test('火の石がない・2個ある・ろうそくがないと例外', () => {
    assert.throws(() => parseLevel(def(['o.c'])));
    assert.throws(() => parseLevel(def(['OOc'])));
    assert.throws(() => parseLevel(def(['O..'])));
  });
  test('知らない記号、行の長さの違い、大きすぎる盤は例外', () => {
    assert.throws(() => parseLevel(def(['O.x', 'c..'])));
    assert.throws(() => parseLevel(def(['O.c', 'c.'])));
    assert.throws(() => parseLevel(def(['O.c.....'])));
    assert.throws(() => parseLevel(def(['O', 'c', '.', '.', '.', '.', '.', '.', '.'])));
  });
  test('マス番号と座標の変換', () => {
    const l = parseLevel(def(['O..', '..c']));
    assert.equal(cellIndex(l, 2, 1), 5);
    assert.deepEqual(cellXY(l, 5), { x: 2, y: 1 });
  });
});
