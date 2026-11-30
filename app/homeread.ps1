# 英语教练 · 读「我的 YouTube 主页」（由 launch.ps1 在后台启动，不打开任何窗口）
# 用看 YouTube 的那个浏览器资料夹（你在那里登录过 YouTube）开一个没有窗口的 Edge，打开 YouTube 首页，
# 通过 Edge 自带的本机调试连接（只在本机、随机端口、读完就关）在页面里运行 homeread.js，
# 把读到的视频列表写进 $Out，然后正常关掉浏览器。
param(
  [Parameter(Mandatory = $true)][string]$Edge,
  [Parameter(Mandatory = $true)][string]$ProfileDir,
  [Parameter(Mandatory = $true)][string]$Out,
  [string]$LogFile = '',
  [switch]$More,   # 「加载更多」：保留之前读到的视频，再多读 36 个新的接在后面；不带它就是重新读一遍（60 个）
  [string]$Chip64 = '',   # 首页上方的某个分类（UTF-8 再 base64，免得中文和引号在命令行里出问题）
  [string]$Query64 = '',   # 搜索的词（同上）
  [string]$Lang = '',      # 'en'：软件是英文界面，YouTube 也用英文界面读（分类名、「几天前」都是英文）
  [switch]$Keep            # 读完不关浏览器（暂停页面留着），下次直接用：省掉每次开关浏览器的几秒；「加载更多」接着往下滚
)
$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot
$utf8 = [System.Text.UTF8Encoding]::new($false)
function Write-Log([string]$msg) {
  if (-not $LogFile) { return }
  try { Add-Content -LiteralPath $LogFile -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '  home: ' + $msg) -Encoding UTF8 } catch { }
}

# 和页面说话：发一条命令，等对应编号的回复
function Invoke-Cdp($ws, [int]$id, [string]$method, $params, [int]$waitMs = 90000) {
  $ct = [Threading.CancellationToken]::None
  $msg = @{ id = $id; method = $method; params = $params } | ConvertTo-Json -Compress -Depth 6
  $bytes = $utf8.GetBytes($msg)
  $ws.SendAsync([ArraySegment[byte]]::new($bytes), [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $ct).Wait()
  $buf = New-Object byte[] 262144
  while ($true) {
    $ms = New-Object System.IO.MemoryStream
    do {
      $t = $ws.ReceiveAsync([ArraySegment[byte]]::new($buf), $ct)
      if (-not $t.Wait($waitMs)) { throw 'cdp timeout' }
      $r = $t.Result
      $ms.Write($buf, 0, $r.Count)
    } while (-not $r.EndOfMessage)
    $o = $utf8.GetString($ms.ToArray()) | ConvertFrom-Json
    if ($o.id -eq $id) { return $o }
  }
}
function Open-Ws([string]$url) {
  $ws = [System.Net.WebSockets.ClientWebSocket]::new()
  if (-not $ws.ConnectAsync([Uri]$url, [Threading.CancellationToken]::None).Wait(8000)) { throw 'ws connect timeout' }
  return $ws
}

$chip = ''; $query = ''
try { if ($Chip64) { $chip = $utf8.GetString([Convert]::FromBase64String($Chip64)).Trim() } } catch { }
try { if ($Query64) { $query = $utf8.GetString([Convert]::FromBase64String($Query64)).Trim() } } catch { }
# 搜索时直接打开搜索结果页；首页和分类都从首页开始
$startUrl = 'https://www.youtube.com/'
# 搜索只找「有字幕」的视频（YouTube 搜索的「字幕」筛选 sp=EgIoAQ）：搜出来的都能精听
if ($query) { $startUrl = 'https://www.youtube.com/results?search_query=' + [uri]::EscapeDataString($query) + '&sp=EgIoAQ%253D%253D' }
if ($Lang -eq 'en') { $startUrl += $(if ($startUrl.Contains('?')) { '&hl=en' } else { '?hl=en' }) }

$portFile = Join-Path $ProfileDir 'DevToolsActivePort'
$stateFile = Join-Path $ProfileDir 'ec-page.json'   # 留着的那个页面现在显示的是哪个来源（首页 / 分类 / 搜索）
# 上次留下的浏览器还在：直接用它
$reuse = $false; $port = $null; $bpath = $null; $proc = $null; $failed = $false
if ($Keep -and (Test-Path -LiteralPath $portFile)) {
  $l = @(Get-Content -LiteralPath $portFile -ErrorAction SilentlyContinue)
  if ($l.Count -ge 2 -and $l[0] -match '^\d+$') {
    try {
      $pg = ((Invoke-WebRequest "http://127.0.0.1:$($l[0])/json" -UseBasicParsing -TimeoutSec 2).Content | ConvertFrom-Json) | Where-Object { $_.type -eq 'page' -and $_.url -like 'https://www.youtube.com/*' } | Select-Object -First 1
      if ($pg) {
        $w = [System.Net.WebSockets.ClientWebSocket]::new()
        if ($w.ConnectAsync([Uri]$pg.webSocketDebuggerUrl, [Threading.CancellationToken]::None).Wait(3000)) {
          $ok = (Invoke-Cdp $w 1 'Runtime.evaluate' @{ expression = '1+1'; returnByValue = $true } 3000).result.result.value -eq 2
          if ($ok) { $port = $l[0]; $bpath = $l[1]; $reuse = $true }
        }
        try { $w.Dispose() } catch { }
      }
    } catch { }
  }
}
if (-not $reuse) {
  # 没有能用的：把残留的没窗口浏览器清掉（同一个资料夹只能开一个），再开一个新的
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine -like "*$ProfileDir*" -and $_.CommandLine -like '*--headless*' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Remove-Item -LiteralPath $portFile, $stateFile -Force -ErrorAction SilentlyContinue
}
$a = @('--headless=new', "--user-data-dir=`"$ProfileDir`"", '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
  '--hide-crash-restore-bubble', '--mute-audio', '--window-size=1280,1600', "`"$startUrl`"")
if ($Lang -eq 'en') { $a = @('--lang=en-US') + $a }
if (-not $reuse) { $proc = Start-Process -FilePath $Edge -ArgumentList $a -WindowStyle Hidden -PassThru }
$browserWs = $null
try {
  # 1. 等浏览器写出调试端口（用留着的浏览器就不用等）
  for ($i = 0; $i -lt 60 -and -not $port; $i++) {
    Start-Sleep -Milliseconds 250
    if (Test-Path -LiteralPath $portFile) {
      $l = @(Get-Content -LiteralPath $portFile -ErrorAction SilentlyContinue)
      if ($l.Count -ge 2 -and $l[0] -match '^\d+$') { $port = $l[0]; $bpath = $l[1] }
    }
  }
  if (-not $port) { throw 'no debug port' }
  # 2. 找到 YouTube 首页那个标签页，等它加载好
  $page = $null
  for ($i = 0; $i -lt 60 -and -not $page; $i++) {
    Start-Sleep -Milliseconds 500
    try { $page = ((Invoke-WebRequest "http://127.0.0.1:$port/json" -UseBasicParsing).Content | ConvertFrom-Json) | Where-Object { $_.type -eq 'page' -and $_.url -like 'https://www.youtube.com/*' } | Select-Object -First 1 } catch { }
  }
  if (-not $page) { throw 'no youtube page' }
  $ws = Open-Ws $page.webSocketDebuggerUrl
  # 用留着的页面：先让它「醒」过来；来源一样的「加载更多」就停在原来的位置接着往下滚，不然打开新的网址
  $keepPage = $false
  if ($reuse) {
    $cur = $null
    try { $cur = [System.IO.File]::ReadAllText($stateFile, $utf8) | ConvertFrom-Json } catch { }
    $keepPage = [bool]($More -and $cur -and ([string]$cur.chip -eq $chip) -and ([string]$cur.q -eq $query))
    if (-not $keepPage) {
      $origin = (Invoke-Cdp $ws 91 'Runtime.evaluate' @{ expression = 'performance.timeOrigin'; returnByValue = $true }).result.result.value
      [void](Invoke-Cdp $ws 92 'Page.navigate' @{ url = $startUrl })
      for ($i = 0; $i -lt 60; $i++) {
        Start-Sleep -Milliseconds 250
        try {
          $v = (Invoke-Cdp $ws (200 + $i) 'Runtime.evaluate' @{ expression = "performance.timeOrigin + '|' + location.hostname + '|' + document.readyState"; returnByValue = $true }).result.result.value
          $p = "$v".Split('|')
          if ($p.Count -ge 3 -and $p[0] -ne "$origin" -and $p[1] -eq 'www.youtube.com' -and $p[2] -match 'interactive|complete') { break }
        } catch { }
      }
    }
  }
  $ready = $false
  for ($i = 0; $i -lt 40 -and -not $ready; $i++) {
    try {
      $r = Invoke-Cdp $ws (100 + $i) 'Runtime.evaluate' @{ expression = "location.hostname + '|' + document.readyState"; returnByValue = $true }
      $ready = ($r.result.result.value -match '^www\.youtube\.com\|(interactive|complete)$')
    } catch { }
    if (-not $ready) { Start-Sleep -Milliseconds 500 }
  }
  # 3. 在页面里读视频列表
  $js = [System.IO.File]::ReadAllText((Join-Path $Root 'homeread.js'), $utf8)
  $old = 'null'
  if ($More -and (Test-Path -LiteralPath $Out)) { $old = [System.IO.File]::ReadAllText($Out, $utf8).Trim(); if (-not $old) { $old = 'null' } }
  $src = ConvertTo-Json -InputObject ([ordered]@{ chip = $chip; q = $query }) -Compress
  # 一次要多读几个新视频：搜索第一次 30 个（先快点出结果），分类 40 个，首页 60 个；加载更多每次 30–36 个
  $want = $(if ($More) { 30 } elseif ($query) { 20 } elseif ($chip) { 24 } else { 30 })
  $js = $js.Replace('__WANT__', [string]$want).Replace('__SRC__', $src).Replace('__OLD__', $old).Replace('__KEEP__', $(if ($keepPage) { 'true' } else { 'false' }))
  $r = Invoke-Cdp $ws 1 'Runtime.evaluate' @{ expression = $js; awaitPromise = $true; returnByValue = $true }
  $val = $r.result.result.value
  if (-not $val) { throw ('no result ' + ($r.result.exceptionDetails | ConvertTo-Json -Compress -Depth 3)) }
  [System.IO.File]::WriteAllText($Out, $val, $utf8)
  $o = $val | ConvertFrom-Json
  Write-Log ('read ' + $(if ($query) { 'search' } elseif ($chip) { 'chip' } else { 'home' }) + ' more=' + [bool]$More + ' signedIn=' + $o.signedIn + ' items=' + @($o.items).Count + ' added=' + $o.added + ' ended=' + $o.ended + ' mainEnded=' + $o.mainEnded + ' chips=' + $o.chips + ' chipsDone=' + @($o.chipsDone).Count)
  if ($Keep) {
    # 4a. 留着浏览器：记下页面现在是哪个来源，把页面上在放的视频（首页顶上的广告片）停掉，省电脑；下次直接用
    #     （不用「冻住」页面：冻过的页面醒来后不再往下加载新视频）
    [System.IO.File]::WriteAllText($stateFile, (ConvertTo-Json -InputObject ([ordered]@{ chip = $chip; q = $query }) -Compress), $utf8)
    try { [void](Invoke-Cdp $ws 3 'Runtime.evaluate' @{ expression = "document.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (e) { } }); 1"; returnByValue = $true }) } catch { }
    try { $ws.Dispose() } catch { }
    return
  }
  try { $ws.Dispose() } catch { }
  # 4. 请浏览器自己关掉（不强制结束，大约 1 秒；登录状态保存在资料夹里，不会丢）
  $browserWs = Open-Ws ("ws://127.0.0.1:$port" + $bpath)
  try { [void](Invoke-Cdp $browserWs 2 'Browser.close' @{}) } catch { }
}
catch {
  $failed = $true
  Write-Log ('failed: ' + $_.Exception.Message)
}
finally {
  if ($browserWs) { try { $browserWs.Dispose() } catch { } }
}
# 留着浏览器、而且这次读成功了：到这里就结束（浏览器继续开着）
if ($Keep -and -not $failed) { exit }
& {
  Remove-Item -LiteralPath $stateFile -Force -ErrorAction SilentlyContinue
  # 5 秒后还没关掉才强制关（用的是留着的浏览器时没有 $proc）
  try { if ($proc -and -not $proc.WaitForExit(5000)) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue } } catch { }
  Start-Sleep -Milliseconds 500
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine -like "*$ProfileDir*" -and $_.CommandLine -like '*--headless*' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}
