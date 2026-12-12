// 結合テスト：実際のゲーム画面（src/index.html）を iframe で開き、キー・ボタン・スワイプで流れを確かめる。
import { describe, test, assert } from '../lib/runner.js';

const STORAGE_KEY = 'hinoko-relay-progress-v1';

function openFrame(query) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.style.width = '390px';
    frame.style.height = '844px';
    const timer = setTimeout(() => reject(new Error('iframe の読み込みが終わらない')), 8000);
    frame.addEventListener('load', () => {
      clearTimeout(timer);
      resolve(frame);
    });
    frame.src = `../src/index.html${query}`;
    document.getElementById('frames').appendChild(frame);
  });
}

function key(win, k) {
  win.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
}

function click(doc, selector) {
  const el = doc.querySelector(selector);
  if (!el) throw new Error(`${selector} がない`);
  el.click();
}

function swipe(win, el, dx, dy) {
  const r = el.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const opt = { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0 };
  el.dispatchEvent(new win.PointerEvent('pointerdown', { ...opt, clientX: x, clientY: y }));
  el.dispatchEvent(new win.PointerEvent('pointerup', { ...opt, clientX: x + dx, clientY: y + dy }));
}

const visible = (doc, id) => !doc.getElementById(id).hidden;
const text = (doc, id) => doc.getElementById(id).textContent;

let frame;
let win;
let doc;
let app;
let LEVELS;

describe('結合', () => {
  test('IT-01 起動するとタイトル画面が出る（F-01）。?debug=1 のときだけ窓口がある（N-12）', async () => {
    const plain = await openFrame('');
    assert.equal(plain.contentWindow.__hinoko, undefined, 'debug なしで窓口がある');
    assert.ok(visible(plain.contentDocument, 'screen-title'));
    plain.remove();
    frame = await openFrame('?debug=1');
    win = frame.contentWindow;
    doc = frame.contentDocument;
    win.localStorage.removeItem(STORAGE_KEY);
    frame.contentWindow.location.reload();
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    win = frame.contentWindow;
    doc = frame.contentDocument;
    ({ app, LEVELS } = win.__hinoko);
    assert.ok(app, '窓口がない');
    assert.ok(visible(doc, 'screen-title'));
    assert.ok(!visible(doc, 'screen-game'));
    assert.equal(doc.title, 'ひのこリレー');
    assert.ok(doc.querySelector('link[rel="icon"]').href.startsWith('data:image/svg+xml'), 'favicon');
  });

  test('IT-02 Enter で1面が始まり、見出しに面の名前・手数・最短・ろうそくが出る（F-14、F-11）', () => {
    key(win, 'Enter');
    assert.equal(app.screen, 'game');
    assert.ok(visible(doc, 'screen-game'));
    assert.equal(text(doc, 'stage-title'), '1. すべる');
    assert.equal(text(doc, 'moves'), '0');
    assert.equal(text(doc, 'par'), String(LEVELS[0].par));
    assert.equal(text(doc, 'lit'), '0');
    assert.equal(text(doc, 'candles'), '2');
    assert.equal(text(doc, 'hint'), LEVELS[0].hint);
    assert.equal(doc.querySelectorAll('.board .cell').length, 6 * 7);
    assert.equal(doc.querySelectorAll('.board .stone').length, 2);
    assert.equal(doc.querySelectorAll('.board .stone.fire').length, 1);
    assert.ok(doc.getElementById('btn-undo').disabled, '最初は戻せない');
  });

  test('IT-03 キーで滑る。石の位置が盤の表示に反映される（F-03、F-04、F-12）', () => {
    key(win, 'ArrowUp');
    assert.equal(text(doc, 'moves'), '1');
    const fire = doc.querySelector('.board .stone.fire');
    assert.equal(fire.style.getPropertyValue('--x'), '2');
    assert.equal(fire.style.getPropertyValue('--y'), '0');
    assert.ok(!doc.getElementById('btn-undo').disabled);
  });

  test('IT-04 動けない方向は手数が増えず、石が震える（F-04）', () => {
    key(win, 'ArrowUp');
    assert.equal(text(doc, 'moves'), '1');
    assert.ok(doc.querySelector('.board .stone.fire').classList.contains('shake'));
  });

  test('IT-05 「戻す」ボタン・Z キーで1手戻す（F-08）', () => {
    click(doc, '#btn-undo');
    assert.equal(text(doc, 'moves'), '0');
    key(win, 'ArrowUp');
    key(win, 'ArrowLeft');
    assert.equal(text(doc, 'moves'), '2');
    assert.equal(text(doc, 'lit'), '1', '左上のろうそくが灯る');
    assert.ok(doc.querySelector('.board .cell.candle.lit'));
    key(win, 'z');
    assert.equal(text(doc, 'moves'), '1');
    assert.equal(text(doc, 'lit'), '0');
  });

  test('IT-06 R キー・「やり直し」ボタンで最初からになる（F-09）', () => {
    key(win, 'r');
    assert.equal(text(doc, 'moves'), '0');
    key(win, 'ArrowDown');
    click(doc, '.controls [data-action="restart"]');
    assert.equal(text(doc, 'moves'), '0');
  });

  test('IT-07 方向ボタンとスワイプでも同じ操作になる（F-12）', () => {
    click(doc, '.controls [data-action="U"]');
    assert.equal(text(doc, 'moves'), '1');
    swipe(win, doc.getElementById('board-area'), -80, 5);
    assert.equal(text(doc, 'moves'), '2', '左へのスワイプ');
    assert.equal(text(doc, 'lit'), '1');
    swipe(win, doc.getElementById('board-area'), 10, 8);
    assert.equal(text(doc, 'moves'), '2', '短い動きは操作にならない');
    key(win, 'r');
  });

  test('IT-08 最短手順でクリアすると、クリアの表示と最短の印が出て、保存される（F-06、F-07、F-13）', () => {
    for (const d of LEVELS[0].solution) app.onAction(d);
    assert.ok(visible(doc, 'clear'));
    assert.includes(text(doc, 'clear-moves'), `手数 ${LEVELS[0].par}`);
    assert.includes(text(doc, 'clear-best'), '最短クリア');
    assert.equal(text(doc, 'btn-next'), '次の面へ');
    assert.equal(text(doc, 'lit'), '2');
    const saved = JSON.parse(win.localStorage.getItem(STORAGE_KEY));
    assert.equal(saved.best.L01, LEVELS[0].par);
    key(win, 'ArrowDown');
    assert.equal(text(doc, 'moves'), String(LEVELS[0].par), 'クリア後は動かない');
  });

  test('IT-09 クリアの表示で R を押すと同じ面をもう一度（F-07）', () => {
    key(win, 'r');
    assert.ok(!visible(doc, 'clear'));
    assert.equal(text(doc, 'stage-title'), '1. すべる');
    assert.equal(text(doc, 'moves'), '0');
  });

  test('IT-10 最短より多い手数でクリアすると、最短の印は出ず、記録は上書きされない', () => {
    // 1面：上・左で左上を灯し、下・上・下と往復してから右で最後の1本を灯す（6手）
    for (const d of 'ULDUDR') app.onAction(d);
    assert.ok(app.game.cleared, `クリアしていない（手数 ${app.game.moves}）`);
    assert.ok(app.game.moves > LEVELS[0].par);
    assert.includes(text(doc, 'clear-best'), 'もっと短い');
    const saved = JSON.parse(win.localStorage.getItem(STORAGE_KEY));
    assert.equal(saved.best.L01, LEVELS[0].par);
  });

  test('IT-11 クリアの表示で Enter を押すと次の面へ（F-07）', () => {
    key(win, 'Enter');
    assert.ok(!visible(doc, 'clear'));
    assert.equal(text(doc, 'stage-title'), '2. リレー');
    assert.equal(text(doc, 'hint'), LEVELS[1].hint);
  });

  test('IT-12 ぶつかると火が移り、受け取った石が光る（F-05）', () => {
    const stones = [...doc.querySelectorAll('.board .stone')];
    assert.ok(stones[0].classList.contains('fire'));
    key(win, 'ArrowRight');
    assert.ok(!stones[0].classList.contains('fire'));
    assert.ok(stones[1].classList.contains('fire'));
    assert.ok(stones[1].classList.contains('relay'));
    key(win, 'z');
  });

  test('IT-13 詰むと「もう灯せません」が出て、戻すと消える（F-10）', () => {
    let found = '';
    for (const d of 'UDLR') {
      app.onAction(d);
      if (app.game.moves === 1 && app.stuck) { found = d; break; }
      app.onAction('undo');
    }
    assert.ok(found, '1手で詰む手が見つからない');
    assert.ok(visible(doc, 'stuck'));
    click(doc, '#stuck [data-action="undo"]');
    assert.ok(!visible(doc, 'stuck'));
    app.onAction(found);
    assert.ok(visible(doc, 'stuck'));
    click(doc, '#stuck [data-action="restart"]');
    assert.ok(!visible(doc, 'stuck'));
    assert.equal(text(doc, 'moves'), '0');
  });

  test('IT-14 Esc で面の選択へ。クリアした面には記録、次の面まで遊べ、その先は押せない（F-02）', () => {
    key(win, 'Escape');
    assert.equal(app.screen, 'select');
    const btns = [...doc.querySelectorAll('#level-grid .level-btn')];
    assert.equal(btns.length, 10);
    assert.includes(btns[0].textContent, `★${LEVELS[0].par}手`);
    assert.ok(!btns[0].disabled);
    assert.ok(!btns[1].disabled, '2面は遊べる');
    assert.ok(btns[2].disabled, '3面はまだ遊べない');
    assert.includes(btns[2].textContent, '？');
    btns[2].click();
    assert.equal(app.screen, 'select', '押せない面は始まらない');
    app.onAction('play:2');
    assert.equal(app.screen, 'select', '操作を直接送っても始まらない');
    btns[1].click();
    assert.equal(app.screen, 'game');
    assert.equal(text(doc, 'stage-title'), '2. リレー');
  });

  test('IT-15 全10面を記録した手順で順にクリアでき、最後は「面をえらぶ」になる（F-07、N-10）', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      assert.equal(app.index, i);
      for (const d of LEVELS[i].solution) app.onAction(d);
      assert.ok(app.game.cleared, `${i + 1}面がクリアにならない`);
      assert.ok(visible(doc, 'clear'));
      if (i < LEVELS.length - 1) key(win, 'Enter');
    }
    assert.equal(text(doc, 'btn-next'), '面をえらぶ');
    key(win, 'Enter');
    assert.equal(app.screen, 'select');
    const btns = [...doc.querySelectorAll('#level-grid .level-btn')];
    assert.ok(btns.every((b) => !b.disabled));
    assert.ok(btns.every((b) => b.textContent.includes('★')));
  });

  test('IT-16 遊び方の画面から1面を始められる（F-11）', () => {
    key(win, 'Escape');
    assert.equal(app.screen, 'title');
    click(doc, '[data-action="howto"]');
    assert.equal(app.screen, 'howto');
    assert.equal(doc.querySelectorAll('.howto li').length, 4);
    click(doc, '[data-action="howto-play"]');
    assert.equal(app.screen, 'game');
    assert.equal(text(doc, 'stage-title'), '1. すべる');
  });

  test('IT-17 開き直しても進み具合が残り、「はじめる」は最後の面になる（F-13）', async () => {
    win.location.reload();
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    win = frame.contentWindow;
    doc = frame.contentDocument;
    app = win.__hinoko.app;
    assert.equal(Object.keys(app.progress.best).length, 10);
    click(doc, '[data-action="start"]');
    assert.equal(text(doc, 'stage-title'), '10. 最後の灯');
  });

  test('IT-18 保存が壊れていても起動して遊べる（F-13）', async () => {
    win.localStorage.setItem(STORAGE_KEY, '{壊れた');
    win.location.reload();
    await new Promise((r) => frame.addEventListener('load', r, { once: true }));
    win = frame.contentWindow;
    doc = frame.contentDocument;
    app = win.__hinoko.app;
    assert.deepEqual(app.progress.best, {});
    key(win, 'Enter');
    assert.equal(text(doc, 'stage-title'), '1. すべる');
    win.localStorage.removeItem(STORAGE_KEY);
    frame.remove();
  });
});
