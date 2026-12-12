# テストの実行。使い方（どこからでも）：
#   powershell -ExecutionPolicy Bypass -File tests/run.ps1 [-Suite unit|integration|fun|all|perf] [-Budget 60000]
# src/js/core と src/js の実際のファイル一覧を調べて URL に付け（?core= と ?js=）、
# ヘッドレス Edge（file://、--allow-file-access-from-files）で tests/index.html を開き、結果を表示する。
# perf は tests/perf.html を仮想時間なしで開く（performance.now() を進めるため）。
param(
  [string]$Suite = 'all',
  [int]$Budget = 120000
)
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$root = $repo -replace '\\', '/'
$core = (Get-ChildItem -File (Join-Path $repo 'src\js\core') -Filter *.js | ForEach-Object { $_.Name }) -join ','
$jsDir = Join-Path $repo 'src\js'
$js = (Get-ChildItem -File -Recurse $jsDir -Filter *.js | ForEach-Object { $_.FullName.Substring($jsDir.Length + 1) -replace '\\', '/' }) -join ','
$profile = Join-Path $env:TEMP ('hinoko-test-' + [guid]::NewGuid())
if ($Suite -eq 'perf') {
  $url = "file:///$root/tests/perf.html"
  $args2 = @('--headless=new', '--disable-gpu', '--allow-file-access-from-files', "--user-data-dir=$profile", '--dump-dom', $url)
} else {
  $url = "file:///$root/tests/index.html?suite=$Suite&core=$core&js=$js"
  $args2 = @('--headless=new', '--disable-gpu', '--allow-file-access-from-files', "--user-data-dir=$profile", "--virtual-time-budget=$Budget", '--window-size=1280,1000', '--dump-dom', $url)
}
$dom = & $edge @args2 2>$null | Out-String  # パイプで受けないと出力を取りこぼすことがある
$m = [regex]::Match($dom, '<pre id="results">([\s\S]*?)</pre>')
if ($m.Success) {
  [System.Net.WebUtility]::HtmlDecode($m.Groups[1].Value)
} else {
  'results が見つからない'
}
Start-Sleep -Milliseconds 500
Remove-Item -Recurse -Force $profile -ErrorAction SilentlyContinue
