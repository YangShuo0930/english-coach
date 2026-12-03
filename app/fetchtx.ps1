# 英语教练 · 后台取一个视频的文稿（由 launch.ps1 在后台启动，不打开任何窗口）
# launch.ps1 已经用一个全新的临时资料夹开了一个没有窗口的 Edge（about:blank）。这里通过 Edge 自带的本机调试连接
# （只在本机、随机端口）：先让它不加载视频画面、图片和广告（页面出来得快），再打开这个视频，在页面里运行 fetchtx.js
# 读「转写文稿」，读到的交给英语教练的收件箱（读不到就告诉它原因），最后请浏览器自己关掉。
param(
  [Parameter(Mandatory = $true)][string]$ProfileDir,
  [Parameter(Mandatory = $true)][string]$V,
  [int]$Port = 47615,
  [string]$LogFile = ''
)
$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot
$utf8 = [System.Text.UTF8Encoding]::new($false)
function Write-Log([string]$msg) {
  if (-not $LogFile) { return }
  try { Add-Content -LiteralPath $LogFile -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '  fetch: ' + $msg) -Encoding UTF8 } catch { }
}
if ($V -notmatch '^[\w-]{11}$') { exit 1 }

# 和页面说话：发一条命令，等对应编号的回复（页面发来的事件，比如网络请求，直接跳过、不解析）
function Invoke-Cdp($ws, [int]$id, [string]$method, $params, [int]$waitMs = 30000) {
  $ct = [Threading.CancellationToken]::None
  $msg = @{ id = $id; method = $method; params = $params } | ConvertTo-Json -Compress -Depth 6
  $bytes = $utf8.GetBytes($msg)
  $ws.SendAsync([ArraySegment[byte]]::new($bytes), [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $ct).Wait()
  $buf = New-Object byte[] 262144
  $deadline = (Get-Date).AddMilliseconds($waitMs)
  while ($true) {
    $ms = New-Object System.IO.MemoryStream
    do {
      $left = [int]([Math]::Max(1, ($deadline - (Get-Date)).TotalMilliseconds))
      $t = $ws.ReceiveAsync([ArraySegment[byte]]::new($buf), $ct)
      if (-not $t.Wait($left)) { throw 'cdp timeout' }
      $r = $t.Result
      $ms.Write($buf, 0, $r.Count)
    } while (-not $r.EndOfMessage)
    $s = $utf8.GetString($ms.ToArray())
    if ($s.StartsWith('{"method"')) { continue }
    $o = $s | ConvertFrom-Json
    if ($o.id -eq $id) { return $o }
  }
}
function Open-Ws([string]$url) {
  $ws = [System.Net.WebSockets.ClientWebSocket]::new()
  if (-not $ws.ConnectAsync([Uri]$url, [Threading.CancellationToken]::None).Wait(8000)) { throw 'ws connect timeout' }
  return $ws
}
# 把结果交给英语教练（和文稿助手插件用的是同一个收件箱）
function Send-Server([string]$path, [byte[]]$body) {
  $wc = New-Object System.Net.WebClient
  $wc.Proxy = $null
  $wc.Headers.Add('X-EC', '1')
  $wc.Headers.Add('Content-Type', 'application/json; charset=utf-8')
  if ($null -eq $body) { $body = New-Object byte[] 0 }   # 没有内容也要给一个空的字节数组（给 $null 会出错）
  try { [void]$wc.UploadData("http://127.0.0.1:$Port$path", 'POST', $body) } finally { $wc.Dispose() }
}

$portFile = Join-Path $ProfileDir 'DevToolsActivePort'
$t0 = Get-Date
$reason = 'error'
$ws = $null; $dport = $null; $bpath = $null
try {
  # 1. 等浏览器写出调试端口，找到它的那个空白页
  for ($i = 0; $i -lt 150 -and -not $dport; $i++) {
    if (Test-Path -LiteralPath $portFile) {
      $l = @(Get-Content -LiteralPath $portFile -ErrorAction SilentlyContinue)
      if ($l.Count -ge 2 -and $l[0] -match '^\d+$') { $dport = $l[0]; $bpath = $l[1]; break }
    }
    Start-Sleep -Milliseconds 100
  }
  if (-not $dport) { throw 'no debug port' }
  $page = $null
  for ($i = 0; $i -lt 50 -and -not $page; $i++) {
    try { $page = @((Invoke-WebRequest "http://127.0.0.1:$dport/json/list" -UseBasicParsing -TimeoutSec 2).Content | ConvertFrom-Json) | ForEach-Object { $_ } | Where-Object { $_.type -eq 'page' } | Select-Object -First 1 } catch { }
    if (-not $page) { Start-Sleep -Milliseconds 100 }
  }
  if (-not $page) { throw 'no page' }
  $ws = Open-Ws $page.webSocketDebuggerUrl
  # 2. 不加载视频画面、图片、广告和统计（只要文字），再打开视频页（英文界面：有人工英文字幕的就拿到人工字幕）
  [void](Invoke-Cdp $ws 1 'Network.enable' @{ maxTotalBufferSize = 1048576; maxResourceBufferSize = 262144 })
  [void](Invoke-Cdp $ws 2 'Network.setBlockedURLs' @{ urls = @('*googlevideo.com*', '*i.ytimg.com*', '*yt3.ggpht.com*', '*yt3.googleusercontent.com*',
        '*doubleclick.net*', '*googlesyndication.com*', '*googleadservices.com*', '*/pagead/*', '*/ptracking*', '*/api/stats/*', '*play.google.com/log*', '*/youtubei/v1/log_event*') })
  [void](Invoke-Cdp $ws 3 'Page.navigate' @{ url = "https://www.youtube.com/watch?v=$V&hl=en" })
  # 3. 等这个视频页的页面结构出来（最多 20 秒）
  $ready = $false
  for ($i = 0; $i -lt 200 -and -not $ready; $i++) {
    try {
      $r = Invoke-Cdp $ws (100 + $i) 'Runtime.evaluate' @{ expression = "location.href.indexOf('$V') >= 0 ? document.readyState : ''"; returnByValue = $true } 3000
      $ready = ($r.result.result.value -match '^(interactive|complete)$')
    } catch { }
    if (-not $ready) { Start-Sleep -Milliseconds 100 }
  }
  if (-not $ready) { $reason = 'timeout'; throw 'page did not load' }
  # 4. 在页面里读文稿
  $js = [System.IO.File]::ReadAllText((Join-Path $Root 'fetchtx.js'), $utf8)
  $r = Invoke-Cdp $ws 1000 'Runtime.evaluate' @{ expression = $js; awaitPromise = $true; returnByValue = $true } 50000
  $val = [string]$r.result.result.value
  if ($val.StartsWith('{"ok":true')) {
    Send-Server '/__inbox' $utf8.GetBytes($val)
    $reason = ''
    Write-Log ("ok $V in " + [Math]::Round(((Get-Date) - $t0).TotalSeconds, 1) + ' s, ' + $val.Length + ' chars')
  }
  elseif ($val -match '"reason":"([a-z]{1,12})"') { $reason = $Matches[1] }
  else { $reason = 'empty' }
  if ($reason) { Write-Log ("no transcript $V ($reason) in " + [Math]::Round(((Get-Date) - $t0).TotalSeconds, 1) + ' s') }
}
catch {
  if ("$($_.Exception.Message)" -match 'timeout') { $reason = 'timeout' }
  Write-Log ("failed $V ($reason): " + $_.Exception.Message)
}
if ($reason) {
  try { Send-Server "/__fetch/fail?v=$V&r=$reason" $null } catch { }
}
# 5. 请浏览器自己关掉（launch.ps1 稍后也会确认关掉了）
try { if ($ws) { $ws.Dispose() } } catch { }
if ($dport) {
  try {
    $bws = Open-Ws ("ws://127.0.0.1:$dport" + $bpath)
    try { [void](Invoke-Cdp $bws 2 'Browser.close' @{} 2000) } catch { }
    $bws.Dispose()
  } catch { }
}
