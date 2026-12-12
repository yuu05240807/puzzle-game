// 面の文字列を読み、面のデータ（Level）を作る。
export const MAX_WIDTH = 7;
export const MAX_HEIGHT = 8;

export function parseLevel(def) {
  const rows = def.rows;
  if (!Array.isArray(rows) || rows.length === 0) throw new Error(`${def.id}: 盤がない`);
  const height = rows.length;
  const width = rows[0].length;
  if (width === 0 || width > MAX_WIDTH || height > MAX_HEIGHT) throw new Error(`${def.id}: 盤の大きさが範囲外`);
  const walls = [];
  const candles = [];
  const stones = [];
  let fire = -1;
  for (let y = 0; y < height; y++) {
    if (rows[y].length !== width) throw new Error(`${def.id}: ${y} 行目の長さが違う`);
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const ch = rows[y][x];
      walls.push(ch === '#');
      if (ch === 'c' || ch === 'C' || ch === '@') candles.push(i);
      if (ch === 'o' || ch === 'C') stones.push(i);
      if (ch === 'O' || ch === '@') {
        if (fire !== -1) throw new Error(`${def.id}: 火の石が2個以上ある`);
        fire = stones.length;
        stones.push(i);
      }
      if (!'#.cCoO@'.includes(ch)) throw new Error(`${def.id}: 知らない記号 ${ch}`);
    }
  }
  if (fire === -1) throw new Error(`${def.id}: 火の石がない`);
  if (candles.length === 0) throw new Error(`${def.id}: ろうそくがない`);
  return {
    id: def.id,
    name: def.name,
    hint: def.hint,
    width,
    height,
    walls,
    candles,
    start: { stones, fire, lit: 0 },
    par: def.par,
    solution: def.solution,
  };
}

export function cellIndex(level, x, y) {
  return y * level.width + x;
}

export function cellXY(level, i) {
  return { x: i % level.width, y: Math.floor(i / level.width) };
}
