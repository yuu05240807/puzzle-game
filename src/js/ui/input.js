// キー・スワイプ・ドラッグ・ボタンを、同じ「操作」に変換する（基本設計 3.2）。
export const SWIPE_MIN = 30;

const KEY_MAP = {
  ArrowUp: 'U', w: 'U', W: 'U',
  ArrowDown: 'D', s: 'D', S: 'D',
  ArrowLeft: 'L', a: 'L', A: 'L',
  ArrowRight: 'R', d: 'R', D: 'R',
  z: 'undo', Z: 'undo', Backspace: 'undo',
  r: 'restart', R: 'restart',
  Enter: 'next', ' ': 'next',
  Escape: 'menu',
};

export function keyToAction(key) {
  return Object.prototype.hasOwnProperty.call(KEY_MAP, key) ? KEY_MAP[key] : null;
}

export function swipeToDir(dx, dy, min = SWIPE_MIN) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'R' : 'L';
  return dy > 0 ? 'D' : 'U';
}

/**
 * win：keydown を受ける window。swipeArea：スワイプ・ドラッグを受ける要素。
 * root：[data-action] のボタンを探す要素。onAction(action) に操作を渡す。
 */
export function attachInput(win, root, swipeArea, onAction) {
  win.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const action = keyToAction(e.key);
    if (!action) return;
    e.preventDefault();
    onAction(action);
  });

  let start = null;
  swipeArea.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    try { swipeArea.setPointerCapture(e.pointerId); } catch { /* 捕まえられなくても続ける */ }
  });
  swipeArea.addEventListener('pointerup', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dir = swipeToDir(e.clientX - start.x, e.clientY - start.y);
    start = null;
    if (dir) onAction(dir);
  });
  swipeArea.addEventListener('pointercancel', () => { start = null; });

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.disabled) return;
    onAction(btn.dataset.action);
  });
}
