import { describe, test, assert } from '../lib/runner.js';
import { parseLevel } from '../../src/js/core/level.js';
import { slide, isCleared, validDirs, countLit } from '../../src/js/core/rules.js';

const L = (rows) => parseLevel({ id: 'T', name: 't', hint: '', rows, par: 1, solution: '' });

describe('rules', () => {
  test('壁の手前まで滑る（F-04）', () => {
    const l = L(['O...#c']);
    const r = slide(l, l.start, 'R');
    assert.equal(r.to, 3);
    assert.equal(r.from, 0);
    assert.equal(r.relayTo, -1);
    assert.equal(r.state.fire, 0);
  });
  test('盤の端まで滑る（盤の外は壁と同じ）', () => {
    const l = L(['..O..', 'c....']);
    assert.equal(slide(l, l.start, 'R').to, 4);
    assert.equal(slide(l, l.start, 'U'), null);
  });
  test('1マスも動けない方向は null（無効な手）', () => {
    const l = L(['#O#', '.o.', 'c..']);
    assert.equal(slide(l, l.start, 'L'), null);
    assert.equal(slide(l, l.start, 'R'), null);
    assert.equal(slide(l, l.start, 'U'), null);
    assert.equal(slide(l, l.start, 'D'), null, 'くっついた石には動けない');
  });
  test('石にぶつかって止まると、火が相手に移る（F-05）', () => {
    const l = L(['O..o', 'c...']);
    const r = slide(l, l.start, 'R');
    assert.equal(r.to, 2);
    assert.equal(r.relayTo, 1);
    assert.equal(r.state.fire, 1);
    assert.deepEqual(r.state.stones, [2, 3]);
  });
  test('ろうそくに止まると灯る（F-06）', () => {
    const l = L(['O..c']);
    const r = slide(l, l.start, 'R');
    assert.equal(r.litCandle, 0);
    assert.equal(r.state.lit, 1);
    assert.ok(isCleared(l, r.state));
  });
  test('ろうそくを通り過ぎただけでは灯らない', () => {
    const l = L(['Oc..', 'c...']);
    const r = slide(l, l.start, 'R');
    assert.equal(r.to, 3);
    assert.equal(r.litCandle, -1);
    assert.equal(r.state.lit, 0);
  });
  test('ぶつかって止まった場所がろうそくなら、灯ってから火が移る（決定事項4）', () => {
    const l = L(['O.co']);
    const r = slide(l, l.start, 'R');
    assert.equal(r.litCandle, 0);
    assert.equal(r.relayTo, 1);
    assert.equal(r.state.lit, 1);
    assert.equal(r.state.fire, 1);
  });
  test('リレーなしの変種では、ぶつかっても火は移らない', () => {
    const l = L(['O..o', 'c...']);
    const r = slide(l, l.start, 'R', { relay: false });
    assert.equal(r.relayTo, -1);
    assert.equal(r.state.fire, 0);
  });
  test('灯ったろうそくは灯ったまま。もう一度止まっても litCandle は -1', () => {
    const l = L(['c..O', '....', 'c...']);
    let s = slide(l, l.start, 'L').state;
    assert.equal(s.lit, 1);
    s = slide(l, s, 'R').state;
    const r = slide(l, s, 'L');
    assert.equal(r.litCandle, -1);
    assert.equal(r.state.lit, 1);
    assert.equal(countLit(r.state), 1);
    assert.ok(!isCleared(l, r.state));
  });
  test('火を受け取っただけ（動いていない石）では灯らない（決定事項5）', () => {
    const l = L(['O.C']);
    const r = slide(l, l.start, 'R');
    assert.equal(r.relayTo, 1);
    assert.equal(r.state.lit, 0);
  });
  test('元の状態を変更しない', () => {
    const l = L(['O..o', 'c...']);
    const before = JSON.stringify(l.start);
    slide(l, l.start, 'R');
    assert.equal(JSON.stringify(l.start), before);
  });
  test('validDirs は動ける方向だけを返す', () => {
    const l = L(['#O#', '...', 'c..']);
    assert.deepEqual(validDirs(l, l.start), ['D']);
  });
  test('知らない方向は null', () => {
    const l = L(['O.c']);
    assert.equal(slide(l, l.start, 'X'), null);
  });
});
