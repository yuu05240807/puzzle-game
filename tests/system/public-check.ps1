# 公開URLをヘッドレス Edge で開き、DevTools プロトコルで「はじめる」を押して1面を解き、結果を表示する
# 使い方：powershell -ExecutionPolicy Bypass -File tests/system/public-check.ps1 [-Url https://yuu05240807.github.io/puzzle-game/]
# 公開URLは別のオリジンなので iframe からは操作できない。そのため remote-debugging-port（9339）で操作する。
# パイプの途中で止める（Select-Object -First など）と後片付けが動かないことがあるため、出力は最後まで受け取ること。
param([string]$Url = 'https://yuu05240807.github.io/puzzle-game/')
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$p = Join-Path $env:TEMP ('hinoko-cdp-' + [guid]::NewGuid())
$port = 9339
$proc = Start-Process -FilePath $edge -ArgumentList @('--headless=new','--disable-gpu',"--user-data-dir=$p","--remote-debugging-port=$port",'--window-size=390,844',$Url) -PassThru
try {
  $targets = $null
  for ($i = 0; $i -lt 40 -and -not $targets; $i++) {
    Start-Sleep -Milliseconds 500
    try { $targets = @(Invoke-RestMethod "http://127.0.0.1:$port/json") | ForEach-Object { $_ } | Where-Object { $_.type -eq 'page' -and $_.url -like "$Url*" } } catch {}
  }
  Start-Sleep -Seconds 3
  $ws = New-Object System.Net.WebSockets.ClientWebSocket
  $ws.ConnectAsync([Uri]$targets[0].webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait()
  $js = @'
(() => {
  const doc = document;
  const key = (k) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const r = {};
  r.title = doc.title;
  r.titleScreen = !doc.getElementById('screen-title').hidden;
  r.debugApi = typeof window.__hinoko;
  doc.querySelector('[data-action="start"]').click();
  r.gameScreen = !doc.getElementById('screen-game').hidden;
  r.stage = doc.getElementById('stage-title').textContent;
  for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']) key(k);
  r.moves = doc.getElementById('moves').textContent;
  r.lit = doc.getElementById('lit').textContent + '/' + doc.getElementById('candles').textContent;
  r.clearShown = !doc.getElementById('clear').hidden;
  r.clearText = doc.getElementById('clear-best').textContent;
  r.saved = localStorage.getItem('hinoko-relay-progress-v1');
  key('Enter');
  r.next = doc.getElementById('stage-title').textContent;
  r.vw = innerWidth; r.vh = innerHeight; r.scroll = doc.scrollingElement.scrollHeight > innerHeight;
  return JSON.stringify(r);
})()
'@
  $msg = @{ id = 1; method = 'Runtime.evaluate'; params = @{ expression = $js; returnByValue = $true } } | ConvertTo-Json -Compress -Depth 5
  $bytes = [Text.Encoding]::UTF8.GetBytes($msg)
  $ws.SendAsync([ArraySegment[byte]]$bytes, 'Text', $true, [Threading.CancellationToken]::None).Wait()
  $buf = New-Object byte[] 65536
  $sb = New-Object Text.StringBuilder
  do {
    $res = $ws.ReceiveAsync([ArraySegment[byte]]$buf, [Threading.CancellationToken]::None).Result
    [void]$sb.Append([Text.Encoding]::UTF8.GetString($buf, 0, $res.Count))
  } while (-not $res.EndOfMessage)
  $obj = $sb.ToString() | ConvertFrom-Json
  $obj.result.result.value
  $ws.Dispose()
} finally {
  # 自分で起動した Edge（とその子プロセス）を止める
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$p*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Milliseconds 800
  Remove-Item -Recurse -Force $p -ErrorAction SilentlyContinue
}
