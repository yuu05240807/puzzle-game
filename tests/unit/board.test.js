import { describe, test, assert } from '../lib/runner.js';
import { computeCellSize, CELL_MIN, CELL_MAX } from '../../src/js/ui/board.js';

describe('board', () => {
  test('幅と高さの小さい方に合わせる', () => {
    assert.equal(computeCellSize(344, 420, 7, 8), 49);
    assert.equal(computeCellSize(374, 620, 7, 8), 53);
    assert.equal(computeCellSize(300, 200, 6, 8), 25);
  });
  test('上限と下限に収める', () => {
    assert.equal(computeCellSize(1000, 1000, 6, 6), CELL_MAX);
    assert.equal(computeCellSize(50, 50, 7, 8), CELL_MIN);
  });
});
