// 進み具合（クリア済み・最少手数・解放）。保存そのものは ui/storage.js が行う。
export function emptyProgress() {
  return { version: 1, best: {} };
}

export function recordClear(progress, levelId, moves) {
  const best = { ...progress.best };
  if (!(levelId in best) || best[levelId] > moves) best[levelId] = moves;
  return { version: 1, best };
}

export function isUnlocked(progress, levels, index) {
  if (index <= 0) return index === 0;
  if (index >= levels.length) return false;
  return levels[index - 1].id in progress.best;
}

export function firstPlayableIndex(progress, levels) {
  const i = levels.findIndex((l) => !(l.id in progress.best));
  return i === -1 ? levels.length - 1 : i;
}

export function serialize(progress) {
  return JSON.stringify(progress);
}

export function deserialize(text) {
  try {
    const p = JSON.parse(text);
    if (!p || p.version !== 1 || typeof p.best !== 'object' || p.best === null || Array.isArray(p.best)) return emptyProgress();
    const best = {};
    for (const [id, v] of Object.entries(p.best)) {
      if (Number.isInteger(v) && v >= 1) best[id] = v;
    }
    return { version: 1, best };
  } catch {
    return emptyProgress();
  }
}
