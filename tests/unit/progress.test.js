import { describe, test, assert } from '../lib/runner.js';
import { emptyProgress, recordClear, isUnlocked, firstPlayableIndex, serialize, deserialize } from '../../src/js/core/progress.js';

const levels = [{ id: 'A' }, { id: 'B' }, { id: 'C' }];

describe('progress', () => {
  test('最初は1面だけ遊べる（F-02）', () => {
    const p = emptyProgress();
    assert.equal(isUnlocked(p, levels, 0), true);
    assert.equal(isUnlocked(p, levels, 1), false);
    assert.equal(isUnlocked(p, levels, 3), false);
    assert.equal(isUnlocked(p, levels, -1), false);
    assert.equal(firstPlayableIndex(p, levels), 0);
  });
  test('クリアすると次の面が遊べ、最少手数を覚える（F-13）', () => {
    let p = recordClear(emptyProgress(), 'A', 9);
    assert.equal(p.best.A, 9);
    assert.equal(isUnlocked(p, levels, 1), true);
    assert.equal(isUnlocked(p, levels, 2), false);
    assert.equal(firstPlayableIndex(p, levels), 1);
    p = recordClear(p, 'A', 12);
    assert.equal(p.best.A, 9, '多い手数では上書きしない');
    p = recordClear(p, 'A', 7);
    assert.equal(p.best.A, 7);
  });
  test('recordClear は元の進み具合を変更しない', () => {
    const p = emptyProgress();
    recordClear(p, 'A', 3);
    assert.deepEqual(p.best, {});
  });
  test('全部クリアしたら「はじめる」は最後の面', () => {
    let p = emptyProgress();
    for (const l of levels) p = recordClear(p, l.id, 5);
    assert.equal(firstPlayableIndex(p, levels), 2);
  });
  test('保存用の文字列との変換で同じ内容に戻る', () => {
    const p = recordClear(recordClear(emptyProgress(), 'A', 4), 'B', 6);
    assert.deepEqual(deserialize(serialize(p)), p);
  });
  test('壊れた文字列・形の違うデータは空の進み具合になる', () => {
    assert.deepEqual(deserialize(null), emptyProgress());
    assert.deepEqual(deserialize('{壊れた'), emptyProgress());
    assert.deepEqual(deserialize('{"version":2,"best":{}}'), emptyProgress());
    assert.deepEqual(deserialize('{"version":1,"best":[1]}'), emptyProgress());
    assert.deepEqual(deserialize('{"version":1,"best":{"A":0,"B":2.5,"C":"3","D":4}}'), { version: 1, best: { D: 4 } });
  });
});
