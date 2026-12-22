# 英语教练 · 后台取文稿的小助手（由 launch.ps1 在后台启动，不打开任何窗口）
# launch.ps1 已经用一个全新的临时资料夹开了一个没有窗口的 Edge（about:blank）。这里通过 Edge 自带的本机调试连接
# （只在本机、随机端口）控制它，而且一直留着用：launch.ps1 每要一个视频，就往这里写一行「get 视频编号」。
# - 第一个视频整页打开；后面的在同一个页面里直接换过去（不用重新打开整个 YouTube），换不过去再整页打开。
# - 读到的文稿交给英语教练的收件箱，读不到就告诉它原因，然后等下一行。
# - 正在取的时候又来了新的一行：手上这个不要了，马上取新的（launch.ps1 会把被打断的排回队里）。
# - 那一头断了（软件退出）：请浏览器关掉，自己也退出。
param(
  [Parameter(Mandatory = $true)][string]$ProfileDir,
  [string]$V = '',   # 更新以后软件还没重新打开时，旧的 launch.ps1 会这样叫它：只取这一个，取完就退出
  [int]$Port = 47615,
  [string]$LogFile = ''
)
$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot
$utf8 = [System.Text.UTF8Encoding]::new($false)
$none = [Threading.CancellationToken]::None
function Write-Log([string]$msg) {
  if (-not $LogFile) { return }
  try { Add-Content -LiteralPath $LogFile -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '  fetch: ' + $msg) -Encoding UTF8 } catch { }
}

$stdin = New-Object System.IO.StreamReader([Console]::OpenStandardInput())
$script:line = $stdin.ReadLineAsync()   # 正在等的下一行
$script:next = $(if ($V -match '^[\w-]{11}$') { $V } else { $null })    # 收到、还没开始取的视频
$once = [bool]$script:next
$script:bye = $false    # 那一头断了
$script:busy = $false   # 正在取一个视频
$script:gone = $false   # 浏览器意外关掉了
$script:ws = $null
$script:rx = $null      # 正在等的页面消息（同一时间只能等一个，所以被打断了也要留着接着等）
$script:buf = New-Object byte[] 262144
$script:ms = New-Object System.IO.MemoryStream
$script:id = 0

function Test-Browser {
  try { [void](Invoke-WebRequest "http://127.0.0.1:$dport/json/version" -UseBasicParsing -TimeoutSec 3); return $true } catch { return $false }
}
# 等页面的一条消息，或者 launch.ps1 的新一行，哪个先到算哪个。返回页面消息的文字；新的一行记在 $script:next 里；超时返回 $null。
# 浏览器意外关掉会马上报错；正在取视频的时候，2 秒没有动静也会看一下浏览器还在不在
function Read-Next([int]$waitMs) {
  $deadline = [DateTime]::UtcNow.AddMilliseconds($waitMs)
  while ($true) {
    if (-not $script:rx) { $script:rx = $script:ws.ReceiveAsync([ArraySegment[byte]]::new($script:buf), $none) }
    $left = [int][Math]::Max(1, ($deadline - [DateTime]::UtcNow).TotalMilliseconds)
    $k = [System.Threading.Tasks.Task]::WaitAny([System.Threading.Tasks.Task[]]@($script:line, $script:rx), $(if ($script:busy) { [Math]::Min($left, 2000) } else { $left }))
    if ($k -lt 0) {
      if (-not $script:busy -or $left -le 2000) { return $null }
      if (-not (Test-Browser)) { $script:gone = $true; throw 'browser is gone' }
      continue
    }
    if ($k -eq 0) {
      $s = $script:line.GetAwaiter().GetResult()
      if ($null -eq $s) { $script:bye = $true; throw 'bye' }
      $script:line = $stdin.ReadLineAsync()
      if ($s -match 'get ([\w-]{11})\s*$') { $script:next = $Matches[1]; return '' }
      continue
    }
    # 不能写 .Result：浏览器意外关掉时 PowerShell 会把错误吞掉，这里就会一直空转
    $t = $script:rx
    $script:rx = $null
    $r = $t.GetAwaiter().GetResult()
    if ($r.MessageType -eq [System.Net.WebSockets.WebSocketMessageType]::Close) { throw 'browser closed' }
    $script:ms.Write($script:buf, 0, $r.Count)
    if (-not $r.EndOfMessage) { continue }
    $s = $utf8.GetString($script:ms.GetBuffer(), 0, [int]$script:ms.Length)
    $script:ms.SetLength(0)
    return $s
  }
}
# 和页面说话：发一条命令，等对应编号的回复（页面发来的事件，比如网络请求，直接跳过、不解析）。等的时候来了新的一行：停下
# （-Keep：不停下，新的一行先记着）
function Invoke-Cdp([string]$method, $params, [int]$waitMs = 30000, [switch]$Keep) {
  $script:id++
  $id = $script:id
  $bytes = $utf8.GetBytes((@{ id = $id; method = $method; params = $params } | ConvertTo-Json -Compress -Depth 6))
  $script:ws.SendAsync([ArraySegment[byte]]::new($bytes), [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $none).Wait()
  $deadline = [DateTime]::UtcNow.AddMilliseconds($waitMs)
  while ($true) {
    $s = Read-Next ([int][Math]::Max(1, ($deadline - [DateTime]::UtcNow).TotalMilliseconds))
    if ($null -eq $s) { throw 'cdp timeout' }
    if ($script:next -and -not $Keep) { throw 'newer' }
    if (-not $s) { continue }
    if ($s.StartsWith('{"method"')) { continue }
    $o = $s | ConvertFrom-Json
    if ($o.id -eq $id) { return $o }
  }
}
function Open-Ws([string]$url) {
  $w = [System.Net.WebSockets.ClientWebSocket]::new()
  if (-not $w.ConnectAsync([Uri]$url, $none).Wait(8000)) { throw 'ws connect timeout' }
  return $w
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
function Read-Transcript([string]$v, [string]$how, [int]$waitMs) {
  $r = Invoke-Cdp 'Runtime.evaluate' @{ expression = $js + "('$v','$how')"; awaitPromise = $true; returnByValue = $true } $waitMs
  return [string]$r.result.result.value
}

$dport = $null; $bpath = $null
try {
  $js = [System.IO.File]::ReadAllText((Join-Path $Root 'fetchtx.js'), $utf8).TrimEnd()
  # 1. 等浏览器写出调试端口，找到它的那个空白页
  $portFile = Join-Path $ProfileDir 'DevToolsActivePort'
  for ($i = 0; $i -lt 500 -and -not $dport; $i++) {
    if (Test-Path -LiteralPath $portFile) {
      $l = @(Get-Content -LiteralPath $portFile -ErrorAction SilentlyContinue)
      if ($l.Count -ge 2 -and $l[0] -match '^\d+$') { $dport = $l[0]; $bpath = $l[1]; break }
    }
    Start-Sleep -Milliseconds 30
  }
  if (-not $dport) { throw 'no debug port' }
  $page = $null
  for ($i = 0; $i -lt 100 -and -not $page; $i++) {
    try { $page = @((Invoke-WebRequest "http://127.0.0.1:$dport/json/list" -UseBasicParsing -TimeoutSec 2).Content | ConvertFrom-Json) | ForEach-Object { $_ } | Where-Object { $_.type -eq 'page' } | Select-Object -First 1 } catch { }
    if (-not $page) { Start-Sleep -Milliseconds 30 }
  }
  if (-not $page) { throw 'no page' }
  $script:ws = Open-Ws $page.webSocketDebuggerUrl
  # 2. 不加载视频画面、播放器、图片、字体、广告和统计（只要文字）
  [void](Invoke-Cdp 'Network.enable' @{ maxTotalBufferSize = 1048576; maxResourceBufferSize = 262144 } -Keep)
  [void](Invoke-Cdp 'Network.setBlockedURLs' @{ urls = @('*googlevideo.com*', '*i.ytimg.com*', '*yt3.ggpht.com*', '*yt3.googleusercontent.com*',
        '*/s/player/*', '*fonts.gstatic.com*', '*fonts.googleapis.com*',
        '*doubleclick.net*', '*googlesyndication.com*', '*googleadservices.com*', '*/pagead/*', '*/ptracking*', '*/api/stats/*', '*play.google.com/log*', '*/youtubei/v1/log_event*') } -Keep)
  [void](Invoke-Cdp 'Network.setExtraHTTPHeaders' @{ headers = @{ 'Accept-Language' = 'en-US,en;q=0.9' } } -Keep)   # 一直要英文的页面和文稿
  $open = $false   # 页面里开着 YouTube（可以直接换视频）
  $n = 0
  while ($true) {
    # 3. 等 launch.ps1 说要哪个视频（等的时候页面发来的消息读掉就好）
    $script:busy = $false
    if ($once -and $n) { break }
    while (-not $script:next) { [void](Read-Next 60000) }
    $want = $script:next
    $script:next = $null
    $script:busy = $true
    $t0 = [DateTime]::UtcNow
    $n++
    $reason = 'error'
    $how = 'load'
    try {
      # 4. 能换就换；每 12 个视频整页打开一次（页面一直开着会越用越占内存）
      $val = ''
      if ($open -and $n % 12) {
        $how = 'switch'
        $val = Read-Transcript $want 'switch' 25000
        if (-not $val -or $val.Contains('"reason":"switch"')) { $val = ''; $how = 'switch, load' }
      }
      if (-not $val) {
        $open = $false
        $r = Invoke-Cdp 'Page.navigate' @{ url = "https://www.youtube.com/watch?v=$want&hl=en" } 20000
        if ($r.result.errorText) { throw ('page: ' + $r.result.errorText) }
        $there = $false
        for ($i = 0; $i -lt 200 -and -not $there; $i++) {
          $r = Invoke-Cdp 'Runtime.evaluate' @{ expression = "location.href.indexOf('$want') >= 0"; returnByValue = $true } 5000
          $there = [bool]$r.result.result.value
          if (-not $there) { Start-Sleep -Milliseconds 20 }
        }
        if (-not $there) { throw 'page timeout' }
        $val = Read-Transcript $want 'load' 42000
        $open = $true
      }
      if ($val.StartsWith('{"ok":true')) {
        Send-Server '/__inbox' $utf8.GetBytes($val)
        $reason = ''
        Write-Log ("ok $want in " + [Math]::Round(([DateTime]::UtcNow - $t0).TotalSeconds, 1) + " s ($how), " + $val.Length + ' chars')
      }
      elseif ($val -match '"reason":"([a-z]{1,12})"') { $reason = $Matches[1] }
      else { $reason = 'empty' }
      # 留着用的浏览器说「不是英文」：先不下结论（会记住这个视频没有英文字幕），报成出错，软件会用新的浏览器再试一次
      if ($reason -in 'zh', 'lang' -and $n -gt 1) { Write-Log "$reason $want, will retry in a new browser"; $reason = 'error' }
    }
    catch {
      $m = "$($_.Exception.Message)"
      if ($script:bye) { throw }
      if ($script:next) { $open = $false; Write-Log "dropped $want for $($script:next)"; continue }
      $open = $false
      if ($m -match 'timeout') { $reason = 'timeout' }
      Write-Log ("failed $want ($reason): " + $m)
      if ($script:gone -or $script:ws.State -ne [System.Net.WebSockets.WebSocketState]::Open) { throw }   # 浏览器没了：自己也退出，launch.ps1 会重新开一个
    }
    if ($reason) {
      Write-Log ("no transcript $want ($reason) in " + [Math]::Round(([DateTime]::UtcNow - $t0).TotalSeconds, 1) + " s ($how)")
      try { Send-Server "/__fetch/fail?v=$want&r=$reason" $null } catch { }
    }
  }
}
catch { if (-not $script:bye) { Write-Log ('helper stopped: ' + $_.Exception.Message) } }
# 5. 请浏览器自己关掉
if ($dport) {
  try {
    if ($script:ws) { $script:ws.Dispose() }
    $b = Open-Ws ("ws://127.0.0.1:$dport" + $bpath)
    $x = $utf8.GetBytes('{"id":1,"method":"Browser.close"}')
    [void]$b.SendAsync([ArraySegment[byte]]::new($x), [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $none).Wait(2000)
    Start-Sleep -Milliseconds 300
    $b.Dispose()
  } catch { }
}
