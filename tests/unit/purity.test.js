import { describe, test, assert } from '../lib/runner.js';
import { CORE_FILES } from '../../src/js/core/manifest.js';

// core のファイルが DOM などに依存していないことを確かめる（N-07、N-08）。
// 確認の対象は core/manifest.js の一覧。tests/run.ps1 が実際のファイル一覧を ?core= で渡し、一致も確かめる。
function readText(path) {
  const xhr = new XMLHttpRequest();
  xhr.open('GET', path, false);
  xhr.overrideMimeType('text/plain; charset=utf-8');
  xhr.send();
  if (xhr.status !== 0 && xhr.status !== 200) throw new Error(`${path} を読めない（${xhr.status}）`);
  return xhr.responseText;
}

function stripComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const FORBIDDEN = [/\bdocument\b/, /\bwindow\b/, /\blocalStorage\b/, /\bHTMLElement\b/, /canvas/i, /Math\.random/, /\bnavigator\b/, /from\s+['"]\.\.\/ui\//];

describe('purity', () => {
  test('実際の core のファイル一覧と manifest の一覧が一致する', () => {
    const given = new URLSearchParams(location.search).get('core');
    assert.ok(given, '?core= がない（tests/run.ps1 から実行する）');
    const actual = given.split(',').filter(Boolean).sort();
    assert.deepEqual(actual, [...CORE_FILES].sort());
    assert.equal(actual.length, CORE_FILES.length);
  });
  test('core のどのファイルも DOM・保存領域・Math.random・ui を使わない', () => {
    assert.ok(CORE_FILES.length >= 8);
    for (const f of CORE_FILES) {
      const src = stripComments(readText(`../src/js/core/${f}`));
      assert.ok(src.length > 0, `${f} が空`);
      for (const re of FORBIDDEN) assert.ok(!re.test(src), `${f} に ${re} がある`);
    }
  });
  test('src のどのファイルも Math.random を使わない（N-08）', () => {
    const given = new URLSearchParams(location.search).get('js');
    assert.ok(given, '?js= がない（tests/run.ps1 から実行する）');
    const files = given.split(',').filter(Boolean);
    assert.ok(files.length >= CORE_FILES.length + 5, `ファイル数 ${files.length}`);
    for (const f of files) {
      const src = stripComments(readText(`../src/js/${f}`));
      assert.ok(!/Math\.random/.test(src), f);
    }
  });
});
