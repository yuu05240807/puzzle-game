// 画面の切り替え、ゲームの見出し・重ね表示、ボタン、core とのつなぎ。
import { parseLevel } from '../core/level.js';
import { Game } from '../core/game.js';
import { countLit } from '../core/rules.js';
import { isStuck } from '../core/solver.js';
import { recordClear, isUnlocked, firstPlayableIndex } from '../core/progress.js';
import { BoardView } from './board.js';
import { attachInput } from './input.js';

const SCREENS = ['title', 'select', 'howto', 'game'];

export class App {
  constructor(doc, { levels, storage }) {
    this.doc = doc;
    this.win = doc.defaultView;
    this.levels = levels;
    this.storage = storage;
    this.progress = storage.load();
    this.game = null;
    this.index = 0;
    this.stuck = false;
    const $ = (id) => doc.getElementById(id);
    this.el = {
      screens: Object.fromEntries(SCREENS.map((s) => [s, $(`screen-${s}`)])),
      grid: $('level-grid'),
      title: $('stage-title'),
      hint: $('hint'),
      moves: $('moves'),
      par: $('par'),
      lit: $('lit'),
      candles: $('candles'),
      area: $('board-area'),
      stuck: $('stuck'),
      clear: $('clear'),
      clearMoves: $('clear-moves'),
      clearBest: $('clear-best'),
      next: $('btn-next'),
      undo: $('btn-undo'),
    };
    this.board = new BoardView(this.el.area);
    attachInput(this.win, doc.getElementById('app'), this.el.area, (a) => this.onAction(a));
    this.win.addEventListener('resize', () => this.resize());
    this.show('title');
  }

  show(screen) {
    this.screen = screen;
    for (const [name, el] of Object.entries(this.el.screens)) el.hidden = name !== screen;
    if (screen === 'select') this.renderSelect();
    if (screen === 'game') this.resize();
  }

  get clearShown() {
    return !this.el.clear.hidden;
  }

  onAction(action) {
    if (action.startsWith('play:')) {
      const i = Number(action.slice(5));
      if (isUnlocked(this.progress, this.levels, i)) this.startLevel(i);
      return;
    }
    switch (action) {
      case 'start': this.startLevel(firstPlayableIndex(this.progress, this.levels)); return;
      case 'select': this.show('select'); return;
      case 'howto': this.show('howto'); return;
      case 'title': this.show('title'); return;
      case 'howto-play': this.startLevel(0); return;
      default: break;
    }
    if (this.screen === 'title') {
      if (action === 'next') this.startLevel(firstPlayableIndex(this.progress, this.levels));
      return;
    }
    if (this.screen === 'select' || this.screen === 'howto') {
      if (action === 'menu') this.show('title');
      return;
    }
    if (this.screen !== 'game') return;
    if (action === 'menu') { this.show('select'); return; }
    if (this.clearShown) {
      if (action === 'next') this.nextLevel();
      else if (action === 'restart') this.restart();
      return;
    }
    if ('UDLR'.includes(action) && action.length === 1) this.doMove(action);
    else if (action === 'undo') this.undo();
    else if (action === 'restart') this.restart();
  }

  startLevel(index) {
    this.index = index;
    const level = parseLevel(this.levels[index]);
    this.game = new Game(level);
    this.el.clear.hidden = true;
    this.setStuck(false);
    this.el.title.textContent = `${index + 1}. ${level.name}`;
    this.el.hint.textContent = level.hint;
    this.el.par.textContent = level.par;
    this.el.candles.textContent = level.candles.length;
    this.board.setLevel(level, this.game.state);
    this.show('game');
    this.updateHud();
  }

  nextLevel() {
    if (this.index + 1 < this.levels.length) this.startLevel(this.index + 1);
    else this.show('select');
  }

  doMove(dir) {
    const result = this.game.move(dir);
    if (!result) {
      this.board.shake(this.game.state);
      return;
    }
    this.board.render(this.game.state, result);
    this.updateHud();
    if (this.game.cleared) this.onClear();
    else this.checkStuck();
  }

  undo() {
    if (!this.game.undo()) return;
    this.board.render(this.game.state);
    this.updateHud();
    this.checkStuck();
  }

  restart() {
    this.game.restart();
    this.el.clear.hidden = true;
    this.board.render(this.game.state);
    this.updateHud();
    this.setStuck(false);
  }

  checkStuck() {
    this.setStuck(isStuck(this.game.level, this.game.state));
  }

  setStuck(on) {
    this.stuck = on;
    this.el.stuck.hidden = !on;
  }

  onClear() {
    const { level, moves } = this.game;
    this.progress = recordClear(this.progress, level.id, moves);
    this.storage.save(this.progress);
    this.setStuck(false);
    this.el.clearMoves.textContent = `手数 ${moves}（最短 ${level.par}）`;
    this.el.clearBest.textContent = moves <= level.par ? '★ 最短クリア！' : 'もっと短い手順があります';
    const last = this.index + 1 >= this.levels.length;
    this.el.next.textContent = last ? '面をえらぶ' : '次の面へ';
    this.el.clear.hidden = false;
  }

  updateHud() {
    this.el.moves.textContent = this.game.moves;
    this.el.lit.textContent = countLit(this.game.state);
    this.el.undo.disabled = !this.game.canUndo;
  }

  resize() {
    if (this.screen !== 'game' || !this.game) return;
    const area = this.el.area;
    this.board.resize(area.clientWidth - 12, area.clientHeight - 12);
  }

  renderSelect() {
    const grid = this.el.grid;
    grid.textContent = '';
    this.levels.forEach((def, i) => {
      const btn = this.doc.createElement('button');
      btn.className = 'btn level-btn';
      btn.dataset.action = `play:${i}`;
      const best = this.progress.best[def.id];
      const unlocked = isUnlocked(this.progress, this.levels, i);
      btn.disabled = !unlocked;
      if (best !== undefined) btn.classList.add('cleared');
      const rec = best === undefined ? '' : `${best <= def.par ? '★' : ''}${best}手`;
      btn.innerHTML = `<span class="num">${i + 1}</span><span class="name">${unlocked ? def.name : '？'}</span><span class="rec">${rec}</span>`;
      grid.appendChild(btn);
    });
  }
}
