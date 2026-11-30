# 英语教练 · 启动器
# 在本机 127.0.0.1 上提供软件文件（YouTube 原声播放需要 http 地址，直接打开本地文件会被 YouTube 拒绝），
# 再用 Edge 应用窗口打开软件。软件窗口全部关掉后，这个小服务器会自己退出。
param(
  [switch]$Migrate,          # 第一次升级时：先打开旧版（本地文件）把学习记录搬到新地址
  [int]$Port = 47615,
  [switch]$NoOpen,           # 只启动服务器，不打开窗口（测试用）
  [string]$ProfileDir = '',    # 测试用：换一个浏览器资料夹
  [string]$YtProfileDir = '',  # 测试用：换一个看 YouTube 的浏览器资料夹
  [string]$FetchProfileDir = '',  # 测试用：换一个后台取文稿用的浏览器资料夹
  [switch]$Test                # 测试用：新打开的窗口放到屏幕外面
)
$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot
$Base = "http://127.0.0.1:$Port/"
$DataDir = Join-Path $env:LOCALAPPDATA 'EnglishCoach'
if (-not $ProfileDir) { $ProfileDir = Join-Path $DataDir 'EdgeProfile' }
# 看 YouTube 专用的浏览器资料夹：不登录账号，文稿助手小插件在这里才不会被 Edge 关掉
if (-not $YtProfileDir) { $YtProfileDir = Join-Path $DataDir 'YouTubeProfile' }
# 后台取文稿用的浏览器资料夹（没有窗口的浏览器）
if (-not $FetchProfileDir) { $FetchProfileDir = Join-Path $DataDir 'YouTubeFetch' }
$script:fetchJob = $null
$script:fetchQueue = New-Object System.Collections.Generic.List[string]   # 等着取文稿的视频，一个取完再取下一个
$script:fetchFailed = @{}   # 没取到的视频和原因（none 没有文稿 / zh 只有中文 / empty 没加载出来 / timeout 超时）
$LogFile = Join-Path $DataDir 'server.log'
$InboxDir = Join-Path $DataDir "inbox-$Port"   # 「发到英语教练」送来的文稿先放在这里，软件取走后删除
$HomeFile = Join-Path $DataDir "home-$Port.json"   # 「我的 YouTube 主页」上最近一次读到的视频列表
$FeedFile = Join-Path $DataDir "feed-$Port.json"   # 最近一次点的分类 / 搜索的结果
$script:homeJob = $null   # 后台读 YouTube 首页（用看 YouTube 的那个资料夹，没有窗口）
$script:homeKept = $null  # 读完留着的那个没窗口浏览器：最后一次用完的时间
$script:dictCache = @{}   # 查过的单词（有道词典的结果），同一个词不重复联网查
$Edge = @(
  (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
  (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe')
) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

function Write-Log([string]$msg) {
  try {
    if ((Test-Path -LiteralPath $LogFile) -and (Get-Item -LiteralPath $LogFile).Length -gt 200KB) { Remove-Item -LiteralPath $LogFile -Force }
    Add-Content -LiteralPath $LogFile -Value ((Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '  ' + $msg) -Encoding UTF8
  } catch { }
}

function Open-App([string]$url) {
  if ($NoOpen -or -not $Edge) { return }
  # --remote-debugging-port=0：开一个只有本机能连的调试接口（随机端口，写在资料夹的 DevToolsActivePort 里），
  # 用来给精听页里的 YouTube 视频框加一条隐藏样式，藏掉 YouTube 自己画在画面上的按钮（见 Invoke-YtClean）
  $a = @("--app=$url", "--user-data-dir=`"$ProfileDir`"", '--no-first-run', '--no-default-browser-check', '--window-size=1240,840', '--remote-debugging-port=0')
  if ($Test) { $a += '--window-position=-3000,-3000' }
  Start-Process -FilePath $Edge -ArgumentList $a
}

# 藏掉 YouTube 视频框里 YouTube 自己的按钮：中间的播放 / 暂停键、转圈、开始前的红色播放键、上下的标题栏和控制条。
# 只动软件精听页里的播放器（网址带 controls=0 和 enablejsapi=1 的那种）；「直接看视频」那个普通播放器不动。
$YtCleanCss = '.ytPlayerControlsContainerHost,player-middle-controls,.player-controls-background,.player-controls-spinner,.ytmCuedOverlayHost,.ytmCuedOverlayPlayButton,' +
  '.ytp-large-play-button,.ytp-cued-thumbnail-overlay,.ytp-bezel,.ytp-bezel-text-wrapper,.ytp-pause-overlay,.ytp-chrome-top,.ytp-chrome-bottom,.ytp-gradient-top,.ytp-gradient-bottom,' +
  '.ytp-spinner,.ytp-watermark,.ytp-show-cards-title,.ytp-ce-element,.ytp-paid-content-overlay,.ytp-impression-link,.ytp-cards-teaser,.ytp-cards-button{display:none!important}'
function Invoke-YtClean {
  $f = Join-Path $ProfileDir 'DevToolsActivePort'
  if (-not (Test-Path -LiteralPath $f)) { return 'nodebug' }
  $port = 0
  try { $port = [int](([System.IO.File]::ReadAllLines($f))[0]) } catch { return 'nodebug' }
  $list = $null
  try { $list = (Invoke-WebRequest "http://127.0.0.1:$port/json/list" -UseBasicParsing -TimeoutSec 2).Content | ConvertFrom-Json } catch { return 'nodebug' }
  $frames = @($list | Where-Object { $_.type -eq 'iframe' -and $_.url -like 'https://www.youtube.com/embed/*' -and $_.url -like '*controls=0*' -and $_.url -like '*enablejsapi=1*' -and $_.webSocketDebuggerUrl })
  $done = 0
  $js = "(()=>{if(document.getElementById('ec-clean'))return 'had';const s=document.createElement('style');s.id='ec-clean';s.textContent='$YtCleanCss';(document.head||document.documentElement).appendChild(s);return 'ok'})()"
  $msg = $utf8.GetBytes((@{ id = 1; method = 'Runtime.evaluate'; params = @{ expression = $js; returnByValue = $true } } | ConvertTo-Json -Compress -Depth 5))
  foreach ($t in $frames) {
    $ws = [System.Net.WebSockets.ClientWebSocket]::new()
    try {
      $ct = [Threading.CancellationToken]::None
      if (-not $ws.ConnectAsync([Uri]$t.webSocketDebuggerUrl, $ct).Wait(2000)) { continue }
      if (-not $ws.SendAsync([ArraySegment[byte]]::new($msg), [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $ct).Wait(2000)) { continue }
      $buf = New-Object byte[] 65536
      $deadline = (Get-Date).AddSeconds(2)
      while ((Get-Date) -lt $deadline) {
        $ms = New-Object System.IO.MemoryStream
        $ok = $true
        do {
          $rt = $ws.ReceiveAsync([ArraySegment[byte]]::new($buf), $ct)
          if (-not $rt.Wait(2000)) { $ok = $false; break }
          $ms.Write($buf, 0, $rt.Result.Count)
        } while (-not $rt.Result.EndOfMessage)
        if (-not $ok) { break }
        $o = $utf8.GetString($ms.ToArray()) | ConvertFrom-Json
        if ($o.id -eq 1) { if ($o.result.result.value -in 'ok', 'had') { $done++ }; break }
      }
    }
    catch { Write-Log ('ytclean failed: ' + $_.Exception.Message) }
    finally { try { $ws.Dispose() } catch { } }
  }
  return [string]$done
}

function Open-YouTube([string]$url) {
  # 用看 YouTube 专用的窗口打开，并带上文稿助手小插件（在 YouTube 页面读取「转写文稿」送回软件）
  if (-not $Edge) { return }
  # 后台正在读首页的话先停掉（同一个资料夹同时只能开一个浏览器，不然窗口会开到看不见的那个里面去）
  if ($script:homeJob -or $script:homeKept) { Stop-Home; Start-Sleep -Milliseconds 800 }
  $a = @("--app=$url", "--user-data-dir=`"$YtProfileDir`"", '--no-first-run', '--no-default-browser-check', '--hide-crash-restore-bubble', '--window-size=1200,800')
  $ext = Join-Path $Root 'extension'
  if (Test-Path -LiteralPath (Join-Path $ext 'manifest.json')) { $a += "--load-extension=`"$ext`"" }
  if ($Test) { $a += '--window-position=-3000,-3000', '--disable-features=CalculateNativeWinOcclusion' }
  Start-Process -FilePath $Edge -ArgumentList $a
}

function Stop-Fetch {
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine -like "*$FetchProfileDir*" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  $script:fetchJob = $null
}

function Start-Fetch([string]$v) {
  # 后台取文稿：开一个没有窗口的浏览器（带文稿助手）打开这个视频，文稿送到收件箱后就关掉。
  # 每次都用一个全新的临时资料夹（上一次强制关掉的浏览器留下的资料夹可能会卡住），旧的顺手删掉。
  if (-not $Edge) { return }
  if ($script:fetchJob) { Stop-Fetch }
  $parent = Split-Path -Parent $FetchProfileDir
  $leaf = Split-Path -Leaf $FetchProfileDir
  # 旧的临时资料夹交给后台去删（删一个浏览器资料夹要一两秒，别让小服务器卡着不回应软件）
  $old = @(Get-ChildItem -LiteralPath $parent -Directory -Filter "$leaf*" -ErrorAction SilentlyContinue)
  if ($old.Count) { Start-Process -FilePath $env:ComSpec -ArgumentList ('/c ' + (($old | ForEach-Object { 'rd /s /q "' + $_.FullName + '"' }) -join ' & ')) -WindowStyle Hidden }
  $dir = $FetchProfileDir + '-' + (Get-Date -Format 'HHmmssfff')
  $ext = Join-Path $Root 'extension'
  # 用英文界面打开 YouTube（--lang 和 hl=en）：文稿面板会跟着界面语言给英文文稿，有人工英文字幕的就是人工字幕，
  # 不会因为电脑是中文就先给中文翻译
  $a = @('--headless=new', "--user-data-dir=`"$dir`"", "--load-extension=`"$ext`"", '--no-first-run', '--no-default-browser-check',
    '--lang=en-US', '--mute-audio', '--window-size=1280,900', "`"https://www.youtube.com/watch?v=$v&hl=en#ecfetch`"")
  Start-Process -FilePath $Edge -ArgumentList $a -WindowStyle Hidden
  $script:fetchJob = @{ v = $v; started = Get-Date; doneAt = $null }
  Write-Log "fetch started $v"
}

function Add-Fetch([string]$v, [bool]$front, [bool]$force) {
  # 排队取文稿：正在取或已经在排队的不重复加；空闲就马上开始。
  # front：正在看的视频，排到最前面；force：点了「重新获取」，正在取的这个也重新来
  $script:fetchFailed.Remove($v)
  if ($script:fetchJob -and $script:fetchJob.v -eq $v) {
    if ($force) { Start-Fetch $v }
    return
  }
  if ($script:fetchQueue.Contains($v)) {
    if ($front) { [void]$script:fetchQueue.Remove($v); $script:fetchQueue.Insert(0, $v) }
    return
  }
  if (-not $script:fetchJob) { Start-Fetch $v; return }
  if ($front) { $script:fetchQueue.Insert(0, $v) } else { $script:fetchQueue.Add($v) }
  Write-Log "fetch queued $v"
}

function Step-Fetch {
  # 当前这个送到 1 秒后、或者 60 秒还没取到，就关掉那个没有窗口的浏览器，再开始排队里的下一个
  $j = $script:fetchJob
  if ($j -and (($j.doneAt -and ((Get-Date) - $j.doneAt).TotalSeconds -gt 1) -or ((Get-Date) - $j.started).TotalSeconds -gt 60)) {
    if (-not $j.doneAt) { Write-Log ('fetch timed out ' + $j.v); $script:fetchFailed[$j.v] = 'timeout' }
    Stop-Fetch
  }
  if (-not $script:fetchJob -and $script:fetchQueue.Count -gt 0) {
    $next = $script:fetchQueue[0]
    $script:fetchQueue.RemoveAt(0)
    Start-Fetch $next
  }
}

function Get-YtProcs {
  # 用户自己开着的 YouTube 窗口（不算后台留着的那个没窗口的浏览器）
  @(Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine -like "*$YtProfileDir*" -and $_.CommandLine -notlike '*--headless*' -and $_.CommandLine -notlike '*--type=*' })
}

function Start-Home([bool]$more, [string]$chip64, [string]$q64, [string]$lang) {
  # chip64 / q64：分类名或搜索词（软件那边已经转成 base64），有的话结果写进 $FeedFile
  # 后台读「我的 YouTube 主页」：另开一个 PowerShell 运行 homeread.ps1（它用看 YouTube 的资料夹开一个没有窗口的浏览器，
  # 读完首页的视频列表写进 $HomeFile，再正常关掉浏览器）。这样读的时候小服务器不会卡住。
  # YouTube 窗口开着的时候不开（同一个资料夹不能同时开两个浏览器）。
  if (-not $Edge) { return 'noedge' }
  if ($script:homeJob) { return 'running' }
  if ((Get-YtProcs).Count -gt 0) { return 'window' }
  $hr = Join-Path $Root 'homeread.ps1'
  $out = $(if ($chip64 -or $q64) { $FeedFile } else { $HomeFile })
  $a = "-NoProfile -ExecutionPolicy Bypass -File `"$hr`" -Edge `"$Edge`" -ProfileDir `"$YtProfileDir`" -Out `"$out`" -LogFile `"$LogFile`""
  if ($more) { $a += ' -More' }   # 「加载更多」：在之前的列表后面接着加新视频
  if ($chip64) { $a += " -Chip64 $chip64" }
  if ($q64) { $a += " -Query64 $q64" }
  $a += ' -Keep'   # 读完不关浏览器，下次直接用（10 分钟没用就关掉，见 Step-Home）
  if ($lang -eq 'en') { $a += ' -Lang en' }   # 软件是英文界面：YouTube 也用英文读
  $p = Start-Process -FilePath 'powershell.exe' -ArgumentList $a -WindowStyle Hidden -PassThru
  $script:homeJob = @{ started = Get-Date; proc = $p }
  Write-Log ('home refresh started' + $(if ($more) { ' (more)' } else { '' }))
  return 'started'
}

function Stop-Home {
  $j = $script:homeJob
  if ($j -and $j.proc) { try { Stop-Process -Id $j.proc.Id -Force -ErrorAction SilentlyContinue } catch { } }
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine -like "*$YtProfileDir*" -and $_.CommandLine -like '*--headless*' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  $script:homeJob = $null
  $script:homeKept = $null
}

function Step-Home {
  # homeread.ps1 结束了就算完成；100 秒还没结束就强制停掉（往下滚加载很多视频时要久一点）
  $j = $script:homeJob
  if (-not $j) {
    # 后台留着的浏览器 10 分钟没用：关掉，省内存
    if ($script:homeKept -and ((Get-Date) - $script:homeKept).TotalMinutes -gt 10) { Write-Log 'home browser idle, closing'; Stop-Home }
    return
  }
  if ($j.proc.HasExited) { $script:homeJob = $null; $script:homeKept = Get-Date; return }
  if (((Get-Date) - $j.started).TotalSeconds -gt 100) { Write-Log 'home refresh timed out'; Stop-Home }
}

function Test-AppOpen {
  # 软件窗口或者 YouTube 窗口还开着，就继续运行
  $p = Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and ($_.CommandLine -like "*$ProfileDir*" -or $_.CommandLine -like "*$YtProfileDir*") -and $_.CommandLine -notlike '*--headless*' -and $_.CommandLine -notlike '*--type=*' } | Select-Object -First 1
  return [bool]$p
}

New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add($Base)
try { $listener.Start() }
catch {
  # 服务器已经在运行（比如软件窗口已经开着）：直接再打开一个窗口
  Open-App $Base
  exit
}
Write-Log "server started on $Base (migrate=$Migrate)"

if ($Migrate) { Open-App ('file:///' + ($Root -replace '\\', '/') + '/index.html#migrate') }
else { Open-App $Base }

$types = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'
  '.ico' = 'image/x-icon'; '.svg' = 'image/svg+xml'; '.webp' = 'image/webp'; '.txt' = 'text/plain; charset=utf-8'
}
$rootFull = [System.IO.Path]::GetFullPath($Root).TrimEnd('\') + '\'
$utf8 = [System.Text.Encoding]::UTF8

function Send-Reply($ctx, [int]$code, [byte[]]$bytes, [string]$type) {
  $res = $ctx.Response
  $res.StatusCode = $code
  $res.Headers['Cache-Control'] = 'no-store'
  if ($type) { $res.ContentType = $type }
  if ($bytes) { $res.ContentLength64 = $bytes.Length; $res.OutputStream.Write($bytes, 0, $bytes.Length) }
  $res.Close()
}

$started = Get-Date
$lastCheck = Get-Date
while ($listener.IsListening) {
  $task = $listener.GetContextAsync()
  while (-not $task.AsyncWaitHandle.WaitOne(1000)) {
    Step-Fetch
    Step-Home
    # 每 15 秒看一下：软件窗口都关了（启动 1 分钟以后）就退出
    if (((Get-Date) - $lastCheck).TotalSeconds -ge 15) {
      $lastCheck = Get-Date
      if (((Get-Date) - $started).TotalSeconds -gt 60 -and -not (Test-AppOpen)) {
        Write-Log 'app closed, server exits'
        Stop-Fetch
        if ($script:homeJob -or $script:homeKept) { Stop-Home }
        $listener.Stop(); $listener.Close(); exit
      }
    }
  }
  try { $ctx = $task.GetAwaiter().GetResult() } catch { continue }
  try { Step-Fetch; Step-Home } catch { }
  try {
    $req = $ctx.Request
    $path = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath)
    if ($path.StartsWith('/__event')) {
      Write-Log ('event ' + $req.Url.Query)
      Send-Reply $ctx 204 $null $null
      continue
    }
    if ($path -eq '/__inbox') {
      if ($req.HttpMethod -eq 'POST') {
        # 只接收英语教练自己页面发来的（带 X-EC 头；别的网站跨域发不了这个头）
        if ($req.Headers['X-EC'] -ne '1' -or $req.ContentLength64 -gt 8MB) { Send-Reply $ctx 403 $null $null; continue }
        $sr = [System.IO.StreamReader]::new($req.InputStream, $utf8); $body = $sr.ReadToEnd(); $sr.Close()
        $o = $null
        try { $o = $body | ConvertFrom-Json } catch { }
        if (-not $o -or -not ($o.v -match '^[\w-]{11}$') -or -not $o.text) { Send-Reply $ctx 400 $null $null; continue }
        New-Item -ItemType Directory -Force -Path $InboxDir | Out-Null
        [System.IO.File]::WriteAllText((Join-Path $InboxDir ($o.v + '.json')), $body, [System.Text.UTF8Encoding]::new($false))
        Write-Log ('inbox received ' + $o.v)
        if ($script:fetchJob -and $script:fetchJob.v -eq $o.v) { $script:fetchJob.doneAt = Get-Date }
        Send-Reply $ctx 200 ($utf8.GetBytes('ok')) 'text/plain; charset=utf-8'
      }
      else {
        $items = @(Get-ChildItem -LiteralPath $InboxDir -Filter '*.json' -ErrorAction SilentlyContinue | ForEach-Object { [System.IO.File]::ReadAllText($_.FullName, $utf8) })
        Send-Reply $ctx 200 ($utf8.GetBytes('[' + ($items -join ',') + ']')) 'application/json; charset=utf-8'
      }
      continue
    }
    if ($path -eq '/__open') {
      # 只打开 YouTube 视频页和 YouTube 首页（登录用），别的网址一律不开
      $u = [string]$req.QueryString['url']
      $okUrl = ($u -match '^https://www\.youtube\.com/watch\?v=[\w-]{11}(&t=\d+s)?(#ec|#ecfetch)?$') -or ($u -eq 'https://www.youtube.com/')
      if ($req.HttpMethod -eq 'POST' -and $req.Headers['X-EC'] -eq '1' -and $okUrl) { Open-YouTube $u; Send-Reply $ctx 204 $null $null }
      else { Send-Reply $ctx 403 $null $null }
      continue
    }
    if ($path -eq '/__fetch') {
      # 后台取一个 YouTube 视频的文稿（不打开任何窗口），排队一个一个来
      $v = [string]$req.QueryString['v']
      if ($req.HttpMethod -eq 'POST' -and $req.Headers['X-EC'] -eq '1' -and $v -match '^[\w-]{11}$') {
        Add-Fetch $v ($req.QueryString['front'] -eq '1') ($req.QueryString['force'] -eq '1')
        Send-Reply $ctx 204 $null $null
      }
      else { Send-Reply $ctx 403 $null $null }
      continue
    }
    if ($path -eq '/__fetch/fail') {
      # 文稿助手说这个视频取不到（比如没有转写文稿）：记下原因，马上换下一个，不用干等 60 秒
      $v = [string]$req.QueryString['v']; $r = [string]$req.QueryString['r']
      if ($req.HttpMethod -eq 'POST' -and $req.Headers['X-EC'] -eq '1' -and $v -match '^[\w-]{11}$' -and $r -match '^[a-z]{1,12}$') {
        $script:fetchFailed[$v] = $r
        Write-Log "fetch failed $v ($r)"
        if ($script:fetchJob -and $script:fetchJob.v -eq $v) { $script:fetchJob.doneAt = (Get-Date).AddSeconds(-5) }
        Send-Reply $ctx 204 $null $null
      }
      else { Send-Reply $ctx 403 $null $null }
      continue
    }
    if ($path -eq '/__fetch/status') {
      # 软件用来画进度条：现在在取哪个、取了几秒、后面还排着哪些
      $j = $script:fetchJob
      $st = [ordered]@{
        running = $(if ($j) { $j.v } else { $null })
        elapsed = $(if ($j) { [math]::Round(((Get-Date) - $j.started).TotalSeconds, 1) } else { 0 })
        done = [bool]($j -and $j.doneAt)
        queue = [string[]]@($script:fetchQueue)
        failed = $script:fetchFailed
      }
      Send-Reply $ctx 200 ($utf8.GetBytes((ConvertTo-Json -InputObject $st -Compress))) 'application/json; charset=utf-8'
      continue
    }
    if ($path -eq '/__home') {
      # 软件来取「我的 YouTube 主页」：最近一次读到的列表，以及现在是不是正在后台读
      $data = 'null'
      if (Test-Path -LiteralPath $HomeFile) { $data = [System.IO.File]::ReadAllText($HomeFile, $utf8).Trim(); if (-not $data) { $data = 'null' } }
      $refreshing = $(if ($script:homeJob) { 'true' } else { 'false' })
      $feed = 'null'
      if (Test-Path -LiteralPath $FeedFile) { $feed = [System.IO.File]::ReadAllText($FeedFile, $utf8).Trim(); if (-not $feed) { $feed = 'null' } }
      Send-Reply $ctx 200 ($utf8.GetBytes('{"refreshing":' + $refreshing + ',"data":' + $data + ',"feed":' + $feed + '}')) 'application/json; charset=utf-8'
      continue
    }
    if ($path -eq '/__home/refresh') {
      if ($req.HttpMethod -eq 'POST' -and $req.Headers['X-EC'] -eq '1') {
        # 分类名、搜索词由软件转成 base64 发来；只接受 base64 字符，长度有限
        $c64 = [string]$req.QueryString['chip64']; $s64 = [string]$req.QueryString['q64']
        if ($c64 -notmatch '^[A-Za-z0-9+/=]{0,200}$') { $c64 = '' }
        if ($s64 -notmatch '^[A-Za-z0-9+/=]{0,400}$') { $s64 = '' }
        $r = Start-Home ($req.QueryString['more'] -eq '1') $c64 $s64 $(if ($req.QueryString['lang'] -eq 'en') { 'en' } else { '' })
        Send-Reply $ctx 200 ($utf8.GetBytes('{"result":"' + $r + '"}')) 'application/json; charset=utf-8'
      }
      else { Send-Reply $ctx 403 $null $null }
      continue
    }
    if ($path -eq '/__dict') {
      # 查词：替软件到有道词典查一个英文单词或短语（只接受英文字母，结果在内存里缓存，同一个词不重复查）
      $q = ([string]$req.QueryString['q']).Trim()
      if ($req.Headers['X-EC'] -ne '1' -or $q -notmatch "^[A-Za-z][A-Za-z' \-]{0,60}$") { Send-Reply $ctx 400 $null $null; continue }
      $key = $q.ToLower()
      if (-not $script:dictCache.ContainsKey($key)) {
        try {
          $u = 'https://dict.youdao.com/jsonapi_s?doctype=json&jsonversion=4&le=en&q=' + [uri]::EscapeDataString($q)
          $r = Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 6 -UserAgent 'Mozilla/5.0'
          if ($script:dictCache.Count -gt 400) { $script:dictCache.Clear() }
          $script:dictCache[$key] = $r.RawContentStream.ToArray()
        }
        catch {
          Write-Log ('dict failed ' + $q + ': ' + $_.Exception.Message)
          Send-Reply $ctx 502 $null $null
          continue
        }
      }
      Send-Reply $ctx 200 $script:dictCache[$key] 'application/json; charset=utf-8'
      continue
    }
    if ($path -eq '/__ytclean') {
      # 精听页的播放器准备好了：把 YouTube 自己的按钮藏起来（结果：藏好了几个播放器；nodebug = 不是用软件窗口打开的，做不了）
      if ($req.HttpMethod -eq 'POST' -and $req.Headers['X-EC'] -eq '1') {
        $r = Invoke-YtClean
        $body = $(if ($r -eq 'nodebug') { '{"result":"nodebug","done":0}' } else { '{"result":"ok","done":' + $r + '}' })
        Send-Reply $ctx 200 ($utf8.GetBytes($body)) 'application/json; charset=utf-8'
      }
      else { Send-Reply $ctx 403 $null $null }
      continue
    }
    if ($path -eq '/__inbox/done') {
      $v = $req.QueryString['v']
      if ($req.HttpMethod -eq 'POST' -and $req.Headers['X-EC'] -eq '1' -and $v -match '^[\w-]{11}$') {
        Remove-Item -LiteralPath (Join-Path $InboxDir ($v + '.json')) -Force -ErrorAction SilentlyContinue
      }
      Send-Reply $ctx 204 $null $null
      continue
    }
    if ($path -eq '/') { $path = '/index.html' }
    $full = [System.IO.Path]::GetFullPath((Join-Path $Root $path.TrimStart('/')))
    if ($req.HttpMethod -eq 'GET' -and $full.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $full -PathType Leaf)) {
      $ext = [System.IO.Path]::GetExtension($full).ToLower()
      $type = $types[$ext]
      if (-not $type) { $type = 'application/octet-stream' }
      Send-Reply $ctx 200 ([System.IO.File]::ReadAllBytes($full)) $type
    }
    else {
      Send-Reply $ctx 404 ($utf8.GetBytes('not found')) 'text/plain; charset=utf-8'
    }
  }
  catch {
    Write-Log ('error ' + $_.Exception.Message)
    try { $ctx.Response.Abort() } catch { }
  }
}
