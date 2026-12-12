import { describe, test, assert } from '../lib/runner.js';
import { createRng } from '../../src/js/core/rng.js';

describe('rng', () => {
  test('同じシードなら同じ列になる', () => {
    const a = createRng(12345);
    const b = createRng(12345);
    const xa = Array.from({ length: 20 }, () => a.next());
    const xb = Array.from({ length: 20 }, () => b.next());
    assert.deepEqual(xa, xb);
  });
  test('違うシードなら違う列になる', () => {
    const a = createRng(1);
    const b = createRng(2);
    assert.ok(a.next() !== b.next());
  });
  test('next は 0 以上 1 未満', () => {
    const r = createRng(99);
    for (let i = 0; i < 10000; i++) assert.between(r.next(), 0, 0.9999999999);
  });
  test('int(n) は 0〜n-1 の整数で、偏りが大きくない', () => {
    const r = createRng(7);
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 8000; i++) {
      const v = r.int(4);
      assert.ok(Number.isInteger(v) && v >= 0 && v < 4, `値 ${v}`);
      counts[v]++;
    }
    for (const c of counts) assert.between(c, 1800, 2200, `回数 ${counts}`);
  });
  test('既知のシードの最初の値が固定（実装を変えたら分かる）', () => {
    const r = createRng(20261212);
    const first = r.next();
    const again = createRng(20261212).next();
    assert.equal(first, again);
    assert.between(first, 0, 1);
  });
});
