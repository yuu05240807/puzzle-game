import { describe, test, assert } from '../lib/runner.js';
import { parseLevel } from '../../src/js/core/level.js';
import { Game } from '../../src/js/core/game.js';

const L = (rows) => parseLevel({ id: 'T', name: 't', hint: '', rows, par: 1, solution: '' });

describe('game', () => {
  test('有効な手で手数が増え、無効な手では増えない（F-14）', () => {
    const g = new Game(L(['O...', '...c']));
    assert.equal(g.move('U'), null);
    assert.equal(g.moves, 0);
    assert.ok(g.move('R'));
    assert.equal(g.moves, 1);
  });
  test('1手戻すで前の状態に戻る。何手でも戻せる（F-08）', () => {
    const l = L(['O...', '.c..', '....']);
    const g = new Game(l);
    g.move('R');
    const s1 = g.state;
    g.move('D');
    g.move('L');
    assert.equal(g.moves, 3);
    assert.ok(g.undo());
    assert.ok(g.undo());
    assert.equal(g.state, s1);
    assert.equal(g.moves, 1);
    assert.ok(g.undo());
    assert.equal(g.state, l.start);
    assert.equal(g.undo(), false, '最初の状態では戻せない');
    assert.equal(g.moves, 0);
  });
  test('やり直しで最初の状態に戻る（F-09）', () => {
    const l = L(['O...', '.c..', '....']);
    const g = new Game(l);
    g.move('R');
    g.move('D');
    g.restart();
    assert.equal(g.state, l.start);
    assert.equal(g.moves, 0);
    assert.equal(g.canUndo, false);
  });
  test('クリアしたら、それ以上動かせず、戻せない（F-07）', () => {
    const g = new Game(L(['O..c']));
    g.move('R');
    assert.ok(g.cleared);
    assert.equal(g.move('L'), null);
    assert.equal(g.canUndo, false);
    assert.equal(g.undo(), false);
    assert.equal(g.moves, 1);
  });
});
