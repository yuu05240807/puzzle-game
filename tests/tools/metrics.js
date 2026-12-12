// 難しさの指標の計算（ポイント2 要件追加 5章、詳細設計 9章）。面づくりの道具とテストで使う。
// ゲーム本体（src/）には入れない。乱数は使わない（すべて決まった計算）。
import { slide, isCleared, DIR_KEYS } from '../../src/js/core/rules.js';
import { solve } from '../../src/js/core/solver.js';

export function stateKey(s) {
  const others = [];
  for (let i = 0; i < s.stones.length; i++) if (i !== s.fire) others.push(s.stones[i]);
  others.sort((a, b) => a - b);
  return `${s.stones[s.fire]}|${others.join(',')}|${s.lit}`;
}

/** 到達できる状態のグラフ。nodes[i] = { state, next: [i...], cleared } */
export function stateGraph(level, options = {}, limit = 200000) {
  const index = new Map();
  const nodes = [];
  const add = (s) => {
    const k = stateKey(s);
    let i = index.get(k);
    if (i === undefined) {
      i = nodes.length;
      index.set(k, i);
      nodes.push({ state: s, next: null, cleared: isCleared(level, s) });
    }
    return i;
  };
  add(level.start);
  for (let q = 0; q < nodes.length; q++) {
    if (nodes.length > limit) return null;
    const n = nodes[q];
    n.next = [];
    if (n.cleared) continue; // クリアしたら終わり
    for (const d of DIR_KEYS) {
      const r = slide(level, n.state, d, options);
      if (r) n.next.push(add(r.state));
    }
  }
  return nodes;
}

/**
 * 指標をまとめて計算する。
 * - par：最短手数、relays：最短手順の中のリレーの回数
 * - states：到達できる状態の数
 * - deadRatio：到達できる（クリア前の）状態のうち、そこからはもう解けない状態の割合
 * - pRandom：有効な方向を同じ確率で選ぶでたらめな操作が、par×3 手以内にクリアする確率（正確な値。動けなくなったら失敗）
 * - pRandom5：同じく par×5 手以内の確率（面白さの確かめ fun.test.js の条件と同じ手数）
 * - score：運の要らなさ = -log10(pRandom)（でたらめでは何回に1回しか解けないか、の桁数）。pRandom が 1e-9 未満なら 9
 * - difficulty：難しさの点 = 0.5×par + relays + score（要件追加 5.1）
 * - optimalCount：最短手順の数（解き方の幅。多いほど易しい）
 */
export function levelMetrics(level, options = {}) {
  const nodes = stateGraph(level, options);
  if (!nodes) return null;
  const n = nodes.length;
  // 後ろ向きにたどって「解ける状態」を求める
  const prev = Array.from({ length: n }, () => []);
  nodes.forEach((node, i) => node.next.forEach((j) => prev[j].push(i)));
  const good = new Uint8Array(n);
  const stack = [];
  nodes.forEach((node, i) => { if (node.cleared) { good[i] = 1; stack.push(i); } });
  while (stack.length) {
    const j = stack.pop();
    for (const i of prev[j]) if (!good[i]) { good[i] = 1; stack.push(i); }
  }
  let open = 0;
  let dead = 0;
  nodes.forEach((node, i) => { if (!node.cleared) { open++; if (!good[i]) dead++; } });
  const sol = solve(level, level.start, options);
  const par = sol.solvable ? sol.length : 0;
  // でたらめな操作がクリアする確率（k 手以内）：p_k(s) = 平均 p_{k-1}(次の状態)。par×3 手と par×5 手の値を取る
  const limit3 = Math.max(1, par * 3);
  const limit = Math.max(1, par * 5);
  let pRandom = 0;
  let p = new Float64Array(n);
  nodes.forEach((node, i) => { if (node.cleared) p[i] = 1; });
  for (let k = 0; k < limit; k++) {
    const q = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const node = nodes[i];
      if (node.cleared) { q[i] = 1; continue; }
      if (node.next.length === 0) continue;
      let sum = 0;
      for (const j of node.next) sum += p[j];
      q[i] = sum / node.next.length;
    }
    p = q;
    if (k + 1 === limit3) pRandom = p[0];
  }
  const pRandom5 = p[0];
  // 最短手順の数（距離の層ごとに数える）
  const dist = new Int32Array(n).fill(-1);
  const ways = new Float64Array(n);
  dist[0] = 0;
  ways[0] = 1;
  let layer = [0];
  let optimalCount = 0;
  while (layer.length && optimalCount === 0) {
    const nextLayer = [];
    for (const i of layer) {
      for (const j of nodes[i].next) {
        if (dist[j] === -1) { dist[j] = dist[i] + 1; nextLayer.push(j); }
        if (dist[j] === dist[i] + 1) ways[j] += ways[i];
      }
    }
    for (const j of nextLayer) if (nodes[j].cleared) optimalCount += ways[j];
    layer = nextLayer;
  }
  const score = pRandom < 1e-9 ? 9 : -Math.log10(pRandom);
  const difficulty = par * 0.5 + (sol.relays || 0) + score;
  return {
    solvable: sol.solvable === true,
    par,
    path: sol.path,
    relays: sol.relays,
    states: n,
    deadRatio: open ? dead / open : 0,
    pRandom,
    pRandom5,
    score,
    difficulty,
    optimalCount,
  };
}
