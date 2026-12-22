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
  [switch]$Keep,           # 读完不关浏览器（暂停页面留着），下次直接用：省掉每次开关浏览器的几秒；「加载更多」接着往下滚
  [int]$ChipIdx = -1,      # 分类在分类栏里的位置、分类栏一共几个（名字对不上时按位置找，比如界面语言变了）
  [int]$ChipTotal = 0,
  [string]$Upd = '',       # 搜索的发布时间：day 一天内 / week 一周内 / month 一个月内 / year 一年内（空 = 不限）
  [string]$Chan64 = '',    # 某个频道（地址 /@名字 或 /channel/UC…，同样是 base64）：读这个频道「视频」页上的视频
  [string]$Tab = '',       # 'pl'：读这个频道的「合集」页（播放列表、课程），不读视频
  [string]$Pl = ''         # 某个合集（播放列表编号）：按合集里的顺序读里面的视频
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
    $s = $utf8.GetString($ms.ToArray())
    if ($s.StartsWith('{"method"')) { continue }   # 页面发来的事件（比如网络请求）：跳过，不解析
    $o = $s | ConvertFrom-Json
    if ($o.id -eq $id) { return $o }
  }
}
# 写结果：先写临时文件再换过去（小服务器读的时候不会读到写了一半的）；正好被读着就等一下再试
function Write-Out([string]$text) {
  $tmp = $Out + '.tmp'
  [System.IO.File]::WriteAllText($tmp, $text, $utf8)
  for ($k = 0; $k -lt 20; $k++) {
    try { Move-Item -LiteralPath $tmp -Destination $Out -Force -ErrorAction Stop; return } catch { Start-Sleep -Milliseconds 50 }
  }
  [System.IO.File]::WriteAllText($Out, $text, $utf8)
}
function Open-Ws([string]$url) {
  $ws = [System.Net.WebSockets.ClientWebSocket]::new()
  if (-not $ws.ConnectAsync([Uri]$url, [Threading.CancellationToken]::None).Wait(8000)) { throw 'ws connect timeout' }
  return $ws
}

$chip = ''; $query = ''
try { if ($Chip64) { $chip = $utf8.GetString([Convert]::FromBase64String($Chip64)).Trim() } } catch { }
try { if ($Query64) { $query = $utf8.GetString([Convert]::FromBase64String($Query64)).Trim() } } catch { }
$chan = ''
try { if ($Chan64) { $chan = $utf8.GetString([Convert]::FromBase64String($Chan64)).Trim() } } catch { }
# 只接受 YouTube 频道地址的样子（/@名字、/channel/UC…、/c/…、/user/…）；搜索优先
if ($query -or $chan -notmatch '^/(@[^/?#\s"''<>\\]{1,100}|channel/[\w-]{10,40}|c/[^/?#\s"''<>\\]{1,100}|user/[^/?#\s"''<>\\]{1,100})$') { $chan = '' }
if ($chan) { $chip = '' }
if ($Tab -ne 'pl' -or -not $chan) { $Tab = '' }
# 合集编号只有字母、数字、- 和 _
if ($query -or $Pl -notmatch '^[\w-]{10,64}$') { $Pl = '' }
if ($Pl) { $chip = ''; $chan = ''; $Tab = '' }
# 搜索时直接打开搜索结果页；频道打开它的「视频」页（最新的在前）；首页和分类都从首页开始
$startUrl = 'https://www.youtube.com/'
if ($chan) { $startUrl = 'https://www.youtube.com' + $chan + $(if ($Tab) { '/playlists' } else { '/videos' }) }
if ($Pl) { $startUrl = 'https://www.youtube.com/playlist?list=' + $Pl }
# 搜索只找「有字幕」的视频（YouTube 搜索的「字幕」筛选 sp=EgIoAQ）：搜出来的都能精听
# 选了发布时间：「字幕」+「上传日期」两个筛选一起用（EgQIAigB 今天、EgQIAygB 本周、EgQIBCgB 本月、EgQIBSgB 今年，都带着「字幕」）
$spByUpd = @{ day = 'EgQIAigB'; week = 'EgQIAygB'; month = 'EgQIBCgB'; year = 'EgQIBSgB' }
if (-not $query -or -not $spByUpd.ContainsKey($Upd)) { $Upd = '' }
if ($query) { $startUrl = 'https://www.youtube.com/results?search_query=' + [uri]::EscapeDataString($query) + '&sp=' + $(if ($Upd) { $spByUpd[$Upd] } else { 'EgIoAQ%253D%253D' }) }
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
# 新开的浏览器先开空白页：设好「不加载视频画面、图片和广告」再打开 YouTube（页面出来得快，电脑也不卡）
$a = @('--headless=new', "--user-data-dir=`"$ProfileDir`"", '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
  '--hide-crash-restore-bubble', '--mute-audio', '--window-size=1280,1600', 'about:blank')
if ($Lang -eq 'en') { $a = @('--lang=en-US') + $a }
if (-not $reuse) { $proc = Start-Process -FilePath $Edge -ArgumentList $a -WindowStyle Hidden -PassThru }
$browserWs = $null
try {
  # 1. 等浏览器写出调试端口（用留着的浏览器就不用等）
  for ($i = 0; $i -lt 150 -and -not $port; $i++) {
    Start-Sleep -Milliseconds 100
    if (Test-Path -LiteralPath $portFile) {
      $l = @(Get-Content -LiteralPath $portFile -ErrorAction SilentlyContinue)
      if ($l.Count -ge 2 -and $l[0] -match '^\d+$') { $port = $l[0]; $bpath = $l[1] }
    }
  }
  if (-not $port) { throw 'no debug port' }
  # 2. 找到那个标签页（留着的浏览器：YouTube 页面；新开的：空白页）
  $page = $null
  for ($i = 0; $i -lt 100 -and -not $page; $i++) {
    try { $page = @((Invoke-WebRequest "http://127.0.0.1:$port/json" -UseBasicParsing -TimeoutSec 2).Content | ConvertFrom-Json) | ForEach-Object { $_ } | Where-Object { $_.type -eq 'page' -and (-not $reuse -or $_.url -like 'https://www.youtube.com/*') } | Select-Object -First 1 } catch { }
    if (-not $page) { Start-Sleep -Milliseconds 100 }
  }
  if (-not $page) { throw 'no page' }
  $ws = Open-Ws $page.webSocketDebuggerUrl
  try {
    [void](Invoke-Cdp $ws 81 'Network.enable' @{ maxTotalBufferSize = 1048576; maxResourceBufferSize = 262144 } 5000)
    [void](Invoke-Cdp $ws 82 'Network.setBlockedURLs' @{ urls = @('*googlevideo.com*', '*i.ytimg.com*', '*yt3.ggpht.com*', '*yt3.googleusercontent.com*',
          '*doubleclick.net*', '*googlesyndication.com*', '*googleadservices.com*', '*/pagead/*', '*/ptracking*', '*/api/stats/*', '*play.google.com/log*', '*/youtubei/v1/log_event*') } 5000)
  } catch { Write-Log ('block failed: ' + $_.Exception.Message) }
  # 用留着的页面：来源一样的「加载更多」就停在原来的位置接着往下滚；不然（还有新开的浏览器）打开新的网址
  $keepPage = $false
  if ($reuse) {
    $cur = $null
    try { $cur = [System.IO.File]::ReadAllText($stateFile, $utf8) | ConvertFrom-Json } catch { }
    $keepPage = [bool]($More -and $cur -and ([string]$cur.chip -eq $chip) -and ([string]$cur.q -eq $query) -and ([string]$cur.upd -eq $Upd) -and ([string]$cur.cu -eq $chan) -and ([string]$cur.tab -eq $Tab) -and ([string]$cur.pl -eq $Pl))
  }
  if (-not $keepPage) {
    $origin = (Invoke-Cdp $ws 91 'Runtime.evaluate' @{ expression = 'performance.timeOrigin'; returnByValue = $true }).result.result.value
    [void](Invoke-Cdp $ws 92 'Page.navigate' @{ url = $startUrl })
    for ($i = 0; $i -lt 150; $i++) {
      Start-Sleep -Milliseconds 100
      try {
        $v = (Invoke-Cdp $ws (200 + $i) 'Runtime.evaluate' @{ expression = "performance.timeOrigin + '|' + location.hostname + '|' + document.readyState"; returnByValue = $true } 5000).result.result.value
        $p = "$v".Split('|')
        if ($p.Count -ge 3 -and $p[0] -ne "$origin" -and $p[1] -eq 'www.youtube.com' -and $p[2] -match 'interactive|complete') { break }
      } catch { }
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
  # 3. 在页面里读视频列表。分两次读：第一次读到十几个就先写出来（软件马上显示），第二次接着往下读剩下的
  $jsTpl = [System.IO.File]::ReadAllText((Join-Path $Root 'homeread.js'), $utf8)
  # 分类、搜索、频道、合集：每个来源最近一次读到的列表另存一份（feeds 文件夹，按来源起名）。
  # 这样从频道点进合集、再返回频道以后，「加载更多」还能接着那个频道原来的列表往下加
  $cacheFile = $null
  if ($chip -or $query -or $chan -or $Pl) {
    $feedDir = Join-Path (Split-Path -Parent $Out) 'feeds'
    try {
      New-Item -ItemType Directory -Force -Path $feedDir | Out-Null
      $sha = [System.Security.Cryptography.SHA1]::Create()
      $h = -join ($sha.ComputeHash($utf8.GetBytes("$chip`n$query`n$Upd`n$chan`n$Tab`n$Pl")) | Select-Object -First 8 | ForEach-Object { $_.ToString('x2') })
      $cacheFile = Join-Path $feedDir "$h.json"
      # 只留最近的 30 份
      Get-ChildItem -LiteralPath $feedDir -Filter '*.json' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -Skip 30 | Remove-Item -Force -ErrorAction SilentlyContinue
    } catch { $cacheFile = $null }
  }
  $old = 'null'
  if ($More) {
    $of = $(if ($cacheFile -and (Test-Path -LiteralPath $cacheFile)) { $cacheFile } else { $Out })
    if (Test-Path -LiteralPath $of) { $old = [System.IO.File]::ReadAllText($of, $utf8).Trim(); if (-not $old) { $old = 'null' } }
  }
  $src = ConvertTo-Json -InputObject ([ordered]@{ chip = $chip; q = $query; chipIdx = $ChipIdx; chipTotal = $ChipTotal; upd = $Upd; cu = $chan; tab = $Tab; pl = $Pl }) -Compress
  # 这一轮一共要读几个新视频：首页 30 个，分类、频道、合集 24 个，搜索 20 个；加载更多每次 24 个。第一次先读 12 个
  $want = $(if ($More) { 24 } elseif ($query) { 20 } elseif ($chip -or $chan -or $Pl) { 24 } else { 30 })
  $first = [Math]::Min(12, $want)
  # 以前查过的「有没有英文字幕」（同一个视频不重复查）：放在 cc-cache.json，读之前交给页面，读完再存回来
  $ccFile = Join-Path (Split-Path -Parent $Out) 'cc-cache.json'
  $script:ccJson = '{}'
  try { if (Test-Path -LiteralPath $ccFile) { $c = [System.IO.File]::ReadAllText($ccFile, $utf8).Trim(); if ($c.StartsWith('{') -and $c.EndsWith('}')) { $script:ccJson = $c } } } catch { }
  function Read-List([int]$n, [string]$oldJson, [bool]$keepIt, [bool]$final, [int]$id) {
    $js = $jsTpl.Replace('__CC__', $script:ccJson).Replace('__WANT__', [string]$n).Replace('__SRC__', $src).Replace('__OLD__', $oldJson).Replace('__KEEP__', $(if ($keepIt) { 'true' } else { 'false' })).Replace('__FINAL__', $(if ($final) { 'true' } else { 'false' }))
    $r = Invoke-Cdp $ws $id 'Runtime.evaluate' @{ expression = $js; awaitPromise = $true; returnByValue = $true }
    $v = $r.result.result.value
    if (-not $v) { throw ('no result ' + ($r.result.exceptionDetails | ConvertTo-Json -Compress -Depth 3)) }
    Write-Out $v
    if ($cacheFile) { try { [System.IO.File]::WriteAllText($cacheFile, $v, $utf8) } catch { } }
    # 这次查到的字幕结果存起来
    try {
      $c = (Invoke-Cdp $ws ($id + 50) 'Runtime.evaluate' @{ expression = 'JSON.stringify(window.__ecCC || null)'; returnByValue = $true } 10000).result.result.value
      if ($c -and $c.StartsWith('{')) {
        $script:ccJson = $c
        [System.IO.File]::WriteAllText($ccFile + '.tmp', $c, $utf8)
        Move-Item -LiteralPath ($ccFile + '.tmp') -Destination $ccFile -Force
      }
    } catch { }
    return $v
  }
  $val = Read-List $first $old $keepPage ($first -ge $want) 1
  $o = $val | ConvertFrom-Json
  $kind = $(if ($query) { 'search' } elseif ($Pl) { 'playlist' } elseif ($chan -and $Tab) { 'channel playlists' } elseif ($chan) { 'channel' } elseif ($chip) { 'chip' } else { 'home' })
  if ($first -lt $want -and $o.signedIn -ne $null -and ($o.signedIn -or $query -or $chan -or $Pl) -and -not $o.ended -and [int]$o.added -ge $first -and [int]$o.added -lt $want) {
    Write-Log ('read ' + $kind + ' first ' + $o.added)
    $val = Read-List ($want - [int]$o.added) $val $true $true 2
    $o = $val | ConvertFrom-Json
  }
  elseif ($first -lt $want) {
    # 第一次就读完了（到底了 / 没登录 / 分类没打开）：标成最后一次
    $val = $val -replace '"partial":true', '"partial":false'
    Write-Out $val
    if ($cacheFile) { try { [System.IO.File]::WriteAllText($cacheFile, $val, $utf8) } catch { } }
  }
  Write-Log ('read ' + $kind + ' more=' + [bool]$More + ' signedIn=' + $o.signedIn + ' items=' + @($o.items).Count + ' added=' + $o.added + ' ended=' + $o.ended + ' chipOk=' + $o.chipOk + ' mainEnded=' + $o.mainEnded + ' chips=' + $o.chips + ' chipsDone=' + @($o.chipsDone).Count)
  if ($Keep) {
    # 4a. 留着浏览器：记下页面现在是哪个来源，把页面上在放的视频（首页顶上的广告片）停掉，省电脑；下次直接用
    #     （不用「冻住」页面：冻过的页面醒来后不再往下加载新视频）
    [System.IO.File]::WriteAllText($stateFile, (ConvertTo-Json -InputObject ([ordered]@{ chip = $chip; q = $query; upd = $Upd; cu = $chan; tab = $Tab; pl = $Pl }) -Compress), $utf8)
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
