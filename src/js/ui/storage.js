// 進み具合を localStorage に読み書きする。使えない環境では何もしない（F-13）。
import { serialize, deserialize, emptyProgress } from '../core/progress.js';

export const STORAGE_KEY = 'hinoko-relay-progress-v1';

export function loadProgress() {
  try {
    return deserialize(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, serialize(progress));
  } catch {
    // 保存できなくても遊べる
  }
}
