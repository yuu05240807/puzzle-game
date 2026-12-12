// 盤の描画と動き、盤の大きさの計算。
export const CELL_MIN = 24;
export const CELL_MAX = 64;

export function computeCellSize(areaW, areaH, cols, rows) {
  const size = Math.floor(Math.min(areaW / cols, areaH / rows));
  return Math.max(CELL_MIN, Math.min(CELL_MAX, size));
}

function restartClass(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth; // 動きを最初からやり直すため、配置を計算させる
  el.classList.add(cls);
}

export class BoardView {
  constructor(container) {
    this.container = container;
    this.doc = container.ownerDocument;
    this.el = this.doc.createElement('div');
    this.el.className = 'board';
    container.appendChild(this.el);
    this.level = null;
    this.cells = [];
    this.stoneEls = [];
  }

  setLevel(level, state) {
    this.level = level;
    this.el.textContent = '';
    this.el.style.setProperty('--cols', level.width);
    this.cells = [];
    this.candleEls = [];
    for (let i = 0; i < level.width * level.height; i++) {
      const c = this.doc.createElement('div');
      c.className = 'cell';
      if (level.walls[i]) c.classList.add('wall');
      const k = level.candles.indexOf(i);
      if (k !== -1) {
        c.classList.add('candle');
        const f = this.doc.createElement('div');
        f.className = 'candle-flame';
        c.appendChild(f);
        this.candleEls[k] = c;
      }
      this.cells.push(c);
      this.el.appendChild(c);
    }
    this.stoneEls = state.stones.map(() => {
      const s = this.doc.createElement('div');
      s.className = 'stone';
      s.innerHTML = '<div class="stone-body"></div><div class="flame"></div>';
      this.el.appendChild(s);
      return s;
    });
    this.render(state);
  }

  resize(areaW, areaH) {
    if (!this.level) return 0;
    const cell = computeCellSize(areaW, areaH, this.level.width, this.level.height);
    this.el.style.setProperty('--cell', `${cell}px`);
    this.cell = cell;
    return cell;
  }

  render(state, result = null) {
    const w = this.level.width;
    state.stones.forEach((pos, i) => {
      const s = this.stoneEls[i];
      s.style.setProperty('--x', pos % w);
      s.style.setProperty('--y', Math.floor(pos / w));
      s.classList.toggle('fire', i === state.fire);
    });
    this.candleEls.forEach((c, k) => c.classList.toggle('lit', (state.lit & (1 << k)) !== 0));
    if (result && result.relayTo >= 0) restartClass(this.stoneEls[result.relayTo], 'relay');
    if (result && result.litCandle >= 0) restartClass(this.candleEls[result.litCandle], 'flash');
  }

  shake(state) {
    restartClass(this.stoneEls[state.fire], 'shake');
  }
}
