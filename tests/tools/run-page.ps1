# 道具のページ（tests/tools/*.html）をヘッドレス Edge で開き、<pre id="results"> の中身を表示する。
# 使い方（どこからでも）：
#   powershell -ExecutionPolicy Bypass -File tests/tools/run-page.ps1 -Page metrics.html [-Query "a=1&b=2"] [-Out 結果.txt]
# 時間のかかる計算は、ページの側で同期の処理として書く（--dump-dom は読み込みの完了を待つ）。
param(
  [Parameter(Mandatory = $true)][string]$Page,
  [string]$Query = '',
  [string]$Out = '',
  [int]$Budget = 600000
)
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$root = $repo -replace '\\', '/'
$url = "file:///$root/tests/tools/$Page"
if ($Query) { $url += "?$Query" }
$profile = Join-Path $env:TEMP ('hinoko-tool-' + [guid]::NewGuid())
$args2 = @('--headless=new', '--disable-gpu', '--allow-file-access-from-files', "--user-data-dir=$profile", "--virtual-time-budget=$Budget", '--dump-dom', $url)
$dom = & $edge @args2 2>$null | Out-String  # パイプで受けないと出力を取りこぼすことがある
$m = [regex]::Match($dom, '<pre id="results">([\s\S]*?)</pre>')
if ($m.Success) { $text = [System.Net.WebUtility]::HtmlDecode($m.Groups[1].Value) } else { $text = 'results が見つからない' }
if ($Out) { [System.IO.File]::WriteAllText($Out, $text, (New-Object System.Text.UTF8Encoding($false))) }
$text
Start-Sleep -Milliseconds 500
Remove-Item -Recurse -Force $profile -ErrorAction SilentlyContinue
