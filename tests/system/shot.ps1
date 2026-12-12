# スクリーンショットと測定。使い方（リポジトリ直下で）：
#   powershell -ExecutionPolicy Bypass -File tests/system/shot.ps1 -Scene game -Level 3 -W 390 -H 844 -Out docs/point01/images/game_390.png [-Font wide]
# PC 相当は -W 1280 -H 800 で撮る（W と H を省くとウィンドウ全体の大きさ）。測定の結果（SHOT {...}）を表示する。
# Out は、リポジトリ直下からの相対パスか、絶対パス。
param(
  [string]$Scene = 'title',
  [int]$Level = 1,
  [int]$W = 0,
  [int]$H = 0,
  [int]$WinW = 1280,
  [int]$WinH = 800,
  [string]$Font = '',
  [string]$Out = ''
)
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$root = $repo -replace '\\', '/'
$q = "scene=$Scene&level=$Level"
if ($W -gt 0) { $q += "&w=$W&h=$H" }
if ($Font) { $q += "&font=$Font" }
$url = "file:///$root/tests/system/shot.html?$q"
# ヘッドレス Edge の表示領域はウィンドウより小さくなることがあるため、iframe より少し大きめのウィンドウにする
if ($W -gt 0) { $WinW = [Math]::Max($W, 500); $WinH = $H + 100 }
$common = @('--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars', '--virtual-time-budget=5000', "--window-size=$WinW,$WinH")
$dom = & $edge @common --dump-dom $url 2>$null | Out-String  # パイプで受けないと出力を取りこぼすことがある
$m = [regex]::Match($dom, 'SHOT \{[^<]*\}')
if ($m.Success) { Write-Output $m.Value } else { Write-Output 'SHOT なし（測定できなかった）' }
if ($Out) {
  if ([System.IO.Path]::IsPathRooted($Out)) { $outPath = $Out } else { $outPath = Join-Path $repo $Out }
  & $edge @common "--screenshot=$outPath" $url 2>$null | Out-Null
  Write-Output "saved $outPath"
}
