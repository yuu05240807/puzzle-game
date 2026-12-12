import { describe, test, assert } from '../lib/runner.js';
import { keyToAction, swipeToDir, SWIPE_MIN } from '../../src/js/ui/input.js';

describe('input', () => {
  test('矢印キーと WASD は方向（F-12）', () => {
    assert.equal(keyToAction('ArrowUp'), 'U');
    assert.equal(keyToAction('ArrowDown'), 'D');
    assert.equal(keyToAction('ArrowLeft'), 'L');
    assert.equal(keyToAction('ArrowRight'), 'R');
    assert.equal(keyToAction('w'), 'U');
    assert.equal(keyToAction('s'), 'D');
    assert.equal(keyToAction('a'), 'L');
    assert.equal(keyToAction('d'), 'R');
    assert.equal(keyToAction('D'), 'R');
  });
  test('Z・Backspace は戻す、R はやり直し、Enter・Space は次へ、Esc はメニュー', () => {
    assert.equal(keyToAction('z'), 'undo');
    assert.equal(keyToAction('Z'), 'undo');
    assert.equal(keyToAction('Backspace'), 'undo');
    assert.equal(keyToAction('r'), 'restart');
    assert.equal(keyToAction('R'), 'restart');
    assert.equal(keyToAction('Enter'), 'next');
    assert.equal(keyToAction(' '), 'next');
    assert.equal(keyToAction('Escape'), 'menu');
  });
  test('対応しないキーは null', () => {
    assert.equal(keyToAction('x'), null);
    assert.equal(keyToAction('toString'), null);
    assert.equal(keyToAction('Shift'), null);
  });
  test('スワイプ：大きい軸の向きになる。短い動きは null', () => {
    assert.equal(swipeToDir(50, 10), 'R');
    assert.equal(swipeToDir(-50, 20), 'L');
    assert.equal(swipeToDir(10, 60), 'D');
    assert.equal(swipeToDir(-5, -40), 'U');
    assert.equal(swipeToDir(SWIPE_MIN - 1, 0), null);
    assert.equal(swipeToDir(0, 0), null);
    assert.equal(swipeToDir(SWIPE_MIN, 0), 'R');
  });
});
