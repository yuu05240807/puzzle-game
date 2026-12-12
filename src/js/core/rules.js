// 1手の処理（滑る・リレー・灯す）とクリア判定。要件 3.2。
export const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
export const DIR_KEYS = ['U', 'D', 'L', 'R'];

/**
 * 火を持つ石を dir の方向へ滑らせる。動けなければ null。
 * 戻り値 { state, stone, from, to, relayTo, litCandle }
 */
export function slide(level, state, dir, options = {}) {
  const relay = options.relay !== false;
  const d = DIRS[dir];
  if (!d) return null;
  const { width, height, walls, candles } = level;
  const stones = state.stones;
  const fire = state.fire;
  const from = stones[fire];
  let x = from % width;
  let y = Math.floor(from / width);
  let blocker = -1;
  for (;;) {
    const nx = x + d[0];
    const ny = y + d[1];
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) break;
    const ni = ny * width + nx;
    if (walls[ni]) break;
    const hit = stones.indexOf(ni);
    if (hit !== -1) {
      blocker = hit;
      break;
    }
    x = nx;
    y = ny;
  }
  const to = y * width + x;
  if (to === from) return null;
  const nextStones = stones.slice();
  nextStones[fire] = to;
  let lit = state.lit;
  let litCandle = -1;
  const k = candles.indexOf(to);
  if (k !== -1 && (lit & (1 << k)) === 0) {
    lit |= 1 << k;
    litCandle = k;
  }
  let nextFire = fire;
  let relayTo = -1;
  if (relay && blocker !== -1) {
    nextFire = blocker;
    relayTo = blocker;
  }
  return {
    state: { stones: nextStones, fire: nextFire, lit },
    stone: fire,
    from,
    to,
    relayTo,
    litCandle,
  };
}

export function isCleared(level, state) {
  return state.lit === (1 << level.candles.length) - 1;
}

export function validDirs(level, state, options) {
  return DIR_KEYS.filter((d) => slide(level, state, d, options) !== null);
}

export function countLit(state) {
  let n = 0;
  for (let b = state.lit; b; b &= b - 1) n++;
  return n;
}
