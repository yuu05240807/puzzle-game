// 起動。?debug=1 のときだけテスト用の窓口 window.__hinoko を出す（N-12）。
import { App } from './ui/app.js';
import { LEVELS } from './core/levels.js';
import { loadProgress, saveProgress } from './ui/storage.js';

const app = new App(document, { levels: LEVELS, storage: { load: loadProgress, save: saveProgress } });

if (new URLSearchParams(location.search).get('debug') === '1') {
  window.__hinoko = { app, LEVELS };
}
