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
  [string]$VideoDir = '',      # 测试用：换一个放「我的视频」的文件夹
  [string]$ToolsDir = '',      # 测试用：换一个放视频工具的文件夹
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
# 「我的视频」：准备好的副本、封面和句子放在「视频\English Coach」；准备视频用的工具在软件文件夹的 media-tools 里
if (-not $VideoDir) { $VideoDir = Join-Path ([Environment]::GetFolderPath('MyVideos')) 'English Coach' }
if (-not $ToolsDir) { $ToolsDir = Join-Path $Root 'media-tools' }
$script:local = $null   # 「我的视频」小服务（localvid.py）：第一次用到时才启动
$script:fetchJob = $null
$script:fetchHelper = $null   # 后台取文稿的那个没有窗口的浏览器和它的小助手：一直留着用，5 分钟没用就关掉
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
  # 软件窗口就是一个普通的浏览器窗口，不要加 --remote-debugging-port：
  # 加了以后浏览器会标明自己由程序控制，YouTube 放大约 40 秒就停掉，报「播放器出错了」（代码 5）
  $a = @("--app=$url", "--user-data-dir=`"$ProfileDir`"", '--no-first-run', '--no-default-browser-check', '--window-size=1240,840')
  if ($Test) { $a += '--window-position=-3000,-3000' }
  Start-Process -FilePath $Edge -ArgumentList $a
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

function Stop-Fetch([switch]$All) {
  # 关掉取文稿的那个没有窗口的浏览器和它的小助手（交给后台去关，小服务器不用等）。
  # All：软件退出时，把这个资料夹开头的浏览器全部找出来关掉（要一两秒）
  $h = $script:fetchHelper
  $script:fetchHelper = $null
  $script:fetchJob = $null
  if ($h) {
    try { if ($h.proc -and -not $h.proc.HasExited) { Stop-Process -Id $h.proc.Id -Force -ErrorAction SilentlyContinue } } catch { }
    try { if ($h.edge -and -not $h.edge.HasExited) { Start-Process -FilePath 'taskkill.exe' -ArgumentList '/F', '/T', '/PID', $h.edge.Id -WindowStyle Hidden } } catch { }
  }
  if ($All) {
    Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
      Where-Object { $_.CommandLine -and $_.CommandLine -like "*$FetchProfileDir*" } |
      ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  }
}

function Start-FetchHelper {
  # 开一个没有窗口的浏览器（about:blank），再开一个小助手 fetchtx.ps1 通过本机调试连接控制它。两个同时启动，谁也不用等谁。
  # 每次都用一个全新的临时资料夹（上一次强制关掉的浏览器留下的资料夹可能会卡住），旧的顺手删掉。
  $parent = Split-Path -Parent $FetchProfileDir
  $leaf = Split-Path -Leaf $FetchProfileDir
  # 旧的临时资料夹交给后台去删（删一个浏览器资料夹要一两秒，别让小服务器卡着不回应软件）
  $old = @(Get-ChildItem -LiteralPath $parent -Directory -Filter "$leaf*" -ErrorAction SilentlyContinue)
  if ($old.Count) { Start-Process -FilePath $env:ComSpec -ArgumentList ('/c ' + (($old | ForEach-Object { 'rd /s /q "' + $_.FullName + '"' }) -join ' & ')) -WindowStyle Hidden }
  $dir = $FetchProfileDir + '-' + (Get-Date -Format 'HHmmssfff')
  # 用英文界面（--lang 和 hl=en）：文稿面板会跟着界面语言给英文文稿，有人工英文字幕的就是人工字幕，
  # 不会因为电脑是中文就先给中文翻译。--accept-lang 也要：不写的话，浏览器开着几秒以后会自己换成电脑的语言，
  # 再整页打开的视频，有多种字幕的就会给中文
  $a = @('--headless=new', "--user-data-dir=`"$dir`"", '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--lang=en-US', '--accept-lang=en-US,en', '--mute-audio', '--window-size=1280,900', 'about:blank')
  $h = @{ edge = $null; proc = $null; used = Get-Date }
  try { $h.edge = Start-Process -FilePath $Edge -ArgumentList $a -WindowStyle Hidden -PassThru } catch { }
  # 小助手从自己的输入里一行一行读「要取哪个视频」
  $si = New-Object System.Diagnostics.ProcessStartInfo
  $si.FileName = 'powershell.exe'
  $si.Arguments = "-NoProfile -ExecutionPolicy Bypass -InputFormat None -File `"$(Join-Path $Root 'fetchtx.ps1')`" -ProfileDir `"$dir`" -Port $Port -LogFile `"$LogFile`""
  $si.UseShellExecute = $false
  $si.CreateNoWindow = $true
  $si.RedirectStandardInput = $true
  try { $h.proc = [System.Diagnostics.Process]::Start($si) } catch { Write-Log ('fetch helper failed: ' + $_.Exception.Message) }
  $script:fetchHelper = $h
  Write-Log 'fetch helper started'
}

function Send-FetchHelper([string]$line) {
  $h = $script:fetchHelper
  if (-not $h -or -not $h.proc -or $h.proc.HasExited) { return $false }
  try { $h.proc.StandardInput.WriteLine($line); $h.proc.StandardInput.Flush(); return $true } catch { return $false }
}

function Start-Fetch([string]$v, [bool]$front) {
  # 后台取文稿：把视频编号告诉小助手。它打开这个视频，读出文稿交给收件箱（读不到就告诉原因）。
  # 它正在取别的视频的话，会马上放下，先取这个。小助手没开着（第一次用、闲着关掉了、意外退出）：先开一个
  if (-not $Edge) { return }
  if (-not (Send-FetchHelper "get $v")) {
    Stop-Fetch
    Start-FetchHelper
    [void](Send-FetchHelper "get $v")
  }
  $script:fetchHelper.used = Get-Date
  $script:fetchJob = @{ v = $v; started = Get-Date; doneAt = $null; front = $front; proc = $script:fetchHelper.proc }
  Write-Log ("fetch started $v" + $(if ($front) { ' (front)' } else { '' }))
}

function Add-Fetch([string]$v, [bool]$front, [bool]$force) {
  # 排队取文稿：正在取或已经在排队的不重复加；空闲就马上开始。
  # front：你正在等着看的视频——正在取的是别的视频（预先准备的、或者你刚才点开又退出的那个），先让开（放回队尾），马上取这个；
  # force：点了「重新获取」，正在取的这个也重新来
  $script:fetchFailed.Remove($v)
  $j = $script:fetchJob
  if ($force) {
    # 重新获取：换一个全新的浏览器再试。手上正在取别的视频的话，放回队尾
    if ($j -and $j.v -ne $v -and -not $j.doneAt -and -not $script:fetchQueue.Contains($j.v)) { $script:fetchQueue.Add($j.v) }
    [void]$script:fetchQueue.Remove($v)
    Stop-Fetch
    Start-Fetch $v $true
    return
  }
  if ($j -and $j.v -eq $v) {
    if ($front) { $j.front = $true }
    return
  }
  if ($front -and $j -and -not $j.doneAt) {
    $bg = $j.v
    [void]$script:fetchQueue.Remove($v)
    Start-Fetch $v $true
    if (-not $script:fetchQueue.Contains($bg)) { $script:fetchQueue.Add($bg) }
    Write-Log "fetch paused $bg for $v"
    return
  }
  if ($script:fetchQueue.Contains($v)) {
    if ($front) { [void]$script:fetchQueue.Remove($v); $script:fetchQueue.Insert(0, $v) }
    return
  }
  if (-not $j) { Start-Fetch $v $front; return }
  if ($front) { $script:fetchQueue.Insert(0, $v) } else { $script:fetchQueue.Add($v) }
  Write-Log "fetch queued $v"
}

function Step-Fetch {
  # 当前这个送到了 / 说了取不到：开始排队里的下一个。小助手意外退出、或者 50 秒还没取到：关掉浏览器，下一个用新的
  $j = $script:fetchJob
  if ($j) {
    $exited = $true
    try { $exited = -not $j.proc -or $j.proc.HasExited } catch { }
    $late = ((Get-Date) - $j.started).TotalSeconds -gt 50
    if ($j.doneAt) { $script:fetchJob = $null; if ($script:fetchHelper) { $script:fetchHelper.used = Get-Date } }
    elseif ($exited -or $late) {
      $why = $(if ($late) { 'timeout' } else { 'error' })
      Write-Log ("fetch $why " + $j.v)
      $script:fetchFailed[$j.v] = $why
      Stop-Fetch
    }
  }
  if (-not $script:fetchJob -and $script:fetchQueue.Count -gt 0) {
    $next = $script:fetchQueue[0]
    $script:fetchQueue.RemoveAt(0)
    Start-Fetch $next $false
  }
  elseif (-not $script:fetchJob -and $script:fetchHelper -and ((Get-Date) - $script:fetchHelper.used).TotalMinutes -gt 5) {
    Write-Log 'fetch helper idle, closing'
    Stop-Fetch
  }
}

function Get-YtProcs {
  # 用户自己开着的 YouTube 窗口（不算后台留着的那个没窗口的浏览器）
  @(Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine -like "*$YtProfileDir*" -and $_.CommandLine -notlike '*--headless*' -and $_.CommandLine -notlike '*--type=*' })
}

function Start-Home([bool]$more, [string]$chip64, [string]$q64, [string]$lang, [int]$ci = -1, [int]$ct = 0, [string]$upd = '', [string]$cu64 = '', [string]$tab = '', [string]$pl = '') {
  # chip64 / q64 / cu64：分类名、搜索词或频道地址（软件那边已经转成 base64）；tab = 'pl' 读频道的合集；pl：某个合集。有的话结果写进 $FeedFile
  # 后台读「我的 YouTube 主页」：另开一个 PowerShell 运行 homeread.ps1（它用看 YouTube 的资料夹开一个没有窗口的浏览器，
  # 读完首页的视频列表写进 $HomeFile，再正常关掉浏览器）。这样读的时候小服务器不会卡住。
  # YouTube 窗口开着的时候不开（同一个资料夹不能同时开两个浏览器）。
  if (-not $Edge) { return 'noedge' }
  if ($script:homeJob) { return 'running' }
  if ((Get-YtProcs).Count -gt 0) { return 'window' }
  $hr = Join-Path $Root 'homeread.ps1'
  $out = $(if ($chip64 -or $q64 -or $cu64 -or $pl) { $FeedFile } else { $HomeFile })
  $a = "-NoProfile -ExecutionPolicy Bypass -File `"$hr`" -Edge `"$Edge`" -ProfileDir `"$YtProfileDir`" -Out `"$out`" -LogFile `"$LogFile`""
  if ($more) { $a += ' -More' }   # 「加载更多」：在之前的列表后面接着加新视频
  if ($chip64) { $a += " -Chip64 $chip64"; if ($ci -ge 0 -and $ct -gt 0) { $a += " -ChipIdx $ci -ChipTotal $ct" } }
  if ($q64) { $a += " -Query64 $q64"; if ($upd) { $a += " -Upd $upd" } }   # 搜索可以按发布时间筛
  elseif ($cu64) { $a += " -Chan64 $cu64"; if ($tab -eq 'pl') { $a += ' -Tab pl' } }   # 某个频道的视频（点了视频下面的频道名）/ 它的合集
  elseif ($pl) { $a += " -Pl $pl" }   # 某个合集里的视频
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

function Get-LocalPython {
  # 「我的视频」要用的 Python；没装工具（media-tools）的电脑上没有这个功能，软件里那一栏会自动藏起来
  $t = $ToolsDir
  if (-not (Test-Path -LiteralPath (Join-Path $t 'model\model.bin')) -or -not (Test-Path -LiteralPath (Join-Path $t 'lib'))) { return $null }
  $f = Join-Path $t 'python.txt'
  if (Test-Path -LiteralPath $f) { $p = [System.IO.File]::ReadAllText($f, [System.Text.Encoding]::UTF8).Trim(); if ($p -and (Test-Path -LiteralPath $p)) { return $p } }
  $c = Get-Command python.exe -ErrorAction SilentlyContinue | Where-Object { $_.Source -notlike '*WindowsApps*' } | Select-Object -First 1
  if ($c) { return $c.Source }
  return $null
}

function Start-Local {
  # 启动「我的视频」小服务，返回它的端口和口令。口令从它的输入里给（不写在命令行上）；
  # 软件退出时这条输入断开，它就自己退出。端口由它自己挑，写在输出的第一行
  $h = $script:local
  if ($h -and $h.proc -and -not $h.proc.HasExited) {
    if (-not $h.port -and $h.line.Wait(4000) -and ([string]$h.line.Result) -match '^port (\d+)$') { $h.port = [int]$Matches[1] }
    return $h
  }
  $py = Get-LocalPython
  if (-not $py) { return $null }
  $si = New-Object System.Diagnostics.ProcessStartInfo
  $si.FileName = $py
  $si.Arguments = "-X utf8 -B `"$(Join-Path $Root 'localvid.py')`" --lib `"$VideoDir`" --tools `"$ToolsDir`" --origin `"http://127.0.0.1:$Port`" --log `"$LogFile`""
  $si.UseShellExecute = $false
  $si.CreateNoWindow = $true
  $si.RedirectStandardInput = $true
  $si.RedirectStandardOutput = $true
  $token = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
  try {
    $p = [System.Diagnostics.Process]::Start($si)
    $p.StandardInput.WriteLine($token); $p.StandardInput.Flush()
  }
  catch { Write-Log ('video service failed: ' + $_.Exception.Message); return $null }
  $script:local = @{ proc = $p; token = $token; port = 0; line = $p.StandardOutput.ReadLineAsync() }
  if ($script:local.line.Wait(4000) -and ([string]$script:local.line.Result) -match '^port (\d+)$') { $script:local.port = [int]$Matches[1] }
  return $script:local
}

function Stop-Local {
  $h = $script:local
  $script:local = $null
  if (-not $h) { return }
  try { $h.proc.StandardInput.Close() } catch { }   # 它自己会停掉正在准备的视频再退出
  try { if (-not $h.proc.WaitForExit(3000)) { $h.proc.Kill() } } catch { }
}

function Test-AppOpen {
  # 软件窗口或者 YouTube 窗口还开着，就继续运行
  $p = Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and ($_.CommandLine -like "*$ProfileDir*" -or $_.CommandLine -like "*$YtProfileDir*") -and $_.CommandLine -notlike '*--headless*' -and $_.CommandLine -notlike '*--type=*' } | Select-Object -First 1
  return [bool]$p
}

function Stop-OldServer {
  # 小服务器已经在运行：如果它是软件更新以前启动的（版本对不上），就关掉它，好让新版接上；就是现在这一版的话不动它。
  # 不然更新以后只要旧窗口没关，再点桌面图标打开的还是旧版
  try { $v = [string](Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 -Uri ($Base + '__ver')).Content }
  catch {
    # 404 = 还没有「版本」这个功能的旧版；别的情况（正忙、没回应）不动它
    if (-not $_.Exception.Response -or [int]$_.Exception.Response.StatusCode -ne 404) { return $false }
    $v = 'old'
  }
  if ($v -eq $AppVer) { return $false }
  $n = 0
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.IndexOf($PSCommandPath, [StringComparison]::OrdinalIgnoreCase) -ge 0 -and
      $(if ($Port -eq 47615) { $_.CommandLine -notmatch '-Port \d' } else { $_.CommandLine -match "-Port $Port\b" }) } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue; $n++ }
  if (-not $n) { return $false }
  Stop-Fetch -All
  Stop-Home
  Write-Log "older server replaced ($v -> $AppVer)"
  return $true
}

New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
$AppVer = (Get-FileHash -LiteralPath $PSCommandPath -Algorithm SHA256).Hash.Substring(0, 16)
$listener = $null
for ($i = 0; $i -lt 20 -and -not $listener; $i++) {
  $l = [System.Net.HttpListener]::new()
  $l.Prefixes.Add($Base)
  try { $l.Start(); $listener = $l }
  catch {
    # 服务器已经在运行（比如软件窗口已经开着）：直接再打开一个窗口
    if ($i -eq 0 -and -not (Stop-OldServer)) { break }
    Start-Sleep -Milliseconds 250
  }
}
if (-not $listener) {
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

# 「BBC 6 分钟英语」：替软件读两种公开网页，只认这两个固定地址：
#   what=bbc         BBC 学习英语网站上「6 Minute English」的节目列表
#   what=yt&q=...    YouTube 的公开搜索页（找 BBC Learning English 频道上传的同一集视频）
#   what=watch&q=编号 YouTube 的公开视频页（标题对不上时，看发布日期是不是 BBC 播出的那天）
# 在后台读，不耽误别的请求：第一次问回 202（正在读），读好了再问回 200 和网页内容；读不到回 502。
$script:webJobs = @{}
$script:webHttp = $null
function Get-WebUrl($qs) {
  $what = [string]$qs['what']
  if ($what -eq 'bbc') { return 'https://www.bbc.co.uk/learningenglish/english/features/6-minute-english' }
  $q = ([string]$qs['q']).Trim()
  if ($what -eq 'yt' -and $q.Length -ge 2 -and $q.Length -le 200) { return 'https://www.youtube.com/results?hl=en&search_query=' + [uri]::EscapeDataString($q) }
  if ($what -eq 'watch' -and $q -match '^[\w-]{11}$') { return 'https://www.youtube.com/watch?hl=en&v=' + $q }
  return $null
}
function Get-Web([string]$u, [bool]$fresh) {
  if (-not $script:webHttp) {
    Add-Type -AssemblyName System.Net.Http
    $h = [System.Net.Http.HttpClientHandler]::new()
    $h.AutomaticDecompression = [System.Net.DecompressionMethods]::GZip -bor [System.Net.DecompressionMethods]::Deflate
    $script:webHttp = [System.Net.Http.HttpClient]::new($h)
    $script:webHttp.Timeout = [TimeSpan]::FromSeconds(20)
    $script:webHttp.DefaultRequestHeaders.Add('Accept-Language', 'en')
  }
  $now = Get-Date
  $bbc = $u.StartsWith('https://www.bbc.co.uk/')
  # 读好的节目列表留 3 小时，搜索结果留 30 分钟
  foreach ($k in @($script:webJobs.Keys)) {
    $o = $script:webJobs[$k]
    if ($o.task.IsCompleted -and ($now - $o.at).TotalMinutes -gt $(if ($k.StartsWith('https://www.bbc.co.uk/')) { 180 } else { 30 })) { $script:webJobs.Remove($k) }
  }
  $j = $script:webJobs[$u]
  if ($j -and $fresh -and $j.task.IsCompleted) { $script:webJobs.Remove($u); $j = $null }
  if (-not $j) {
    if ($script:webJobs.Count -ge 12) { return @{ code = 503; body = $null } }
    $script:webJobs[$u] = @{ task = $script:webHttp.GetByteArrayAsync($u); at = $now }
    return @{ code = 202; body = $null }
  }
  if (-not $j.task.IsCompleted) {
    if (($now - $j.at).TotalSeconds -gt 30) { $script:webJobs.Remove($u); return @{ code = 504; body = $null } }
    return @{ code = 202; body = $null }
  }
  if ($j.task.Status -ne 'RanToCompletion') {
    $script:webJobs.Remove($u)   # 下次再问就重新读
    $m = $(if ($j.task.Exception) { $j.task.Exception.GetBaseException().Message } else { 'cancelled' })
    Write-Log ('web failed ' + $u + ': ' + $m)
    return @{ code = 502; body = $null }
  }
  $body = $j.task.Result
  if (-not $bbc) { $script:webJobs.Remove($u) }   # 搜索结果软件拿到就记下了，不用留着占内存
  return @{ code = 200; body = $body }
}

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
        Stop-Fetch -All
        if ($script:homeJob -or $script:homeKept) { Stop-Home }
        Stop-Local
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
        # 后台小助手送来的（{"ok":true,"v":"…",…}）开头就能看出是哪个视频，不用把很长的文稿整个解析一遍
        $vid = $null
        if ($body -match '^\{"ok":true,"v":"([\w-]{11})","title":' -and $body.Contains('"text":"')) { $vid = $Matches[1] }
        else {
          $o = $null
          try { $o = $body | ConvertFrom-Json } catch { }
          if ($o -and ($o.v -match '^[\w-]{11}$') -and $o.text) { $vid = $o.v }
        }
        if (-not $vid) { Send-Reply $ctx 400 $null $null; continue }
        New-Item -ItemType Directory -Force -Path $InboxDir | Out-Null
        # 先写到临时文件再改名：软件来取的时候不会读到写了一半的文稿
        $dest = Join-Path $InboxDir ($vid + '.json')
        [System.IO.File]::WriteAllText($dest + '.tmp', $body, [System.Text.UTF8Encoding]::new($false))
        Move-Item -LiteralPath ($dest + '.tmp') -Destination $dest -Force
        Write-Log ('inbox received ' + $vid)
        if ($script:fetchJob -and $script:fetchJob.v -eq $vid) { $script:fetchJob.doneAt = Get-Date }
        [void]$script:fetchQueue.Remove($vid)   # 刚被打断、又正好取完了的：不用再取一遍
        Send-Reply $ctx 200 ($utf8.GetBytes('ok')) 'text/plain; charset=utf-8'
        Step-Fetch   # 马上开始下一个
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
    if ($path -eq '/__fetch/cancel') {
      # 软件换了列表：还在排队、预先准备的视频不用取了（正在取的那个让它取完）
      $v = [string]$req.QueryString['v']
      if ($req.HttpMethod -eq 'POST' -and $req.Headers['X-EC'] -eq '1' -and $v -match '^[\w-]{11}$') {
        if ($script:fetchQueue.Remove($v)) { Write-Log "fetch cancelled $v" }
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
        if ($script:fetchJob -and $script:fetchJob.v -eq $v) { $script:fetchJob.doneAt = Get-Date }
        Send-Reply $ctx 204 $null $null
        Step-Fetch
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
        $ci = -1; $ct = 0
        if ([string]$req.QueryString['ci'] -match '^\d{1,3}$' -and [string]$req.QueryString['ct'] -match '^\d{1,3}$') { $ci = [int]$req.QueryString['ci']; $ct = [int]$req.QueryString['ct'] }
        $upd = [string]$req.QueryString['upd']
        if ($upd -notmatch '^(day|week|month|year)$') { $upd = '' }
        $u64 = [string]$req.QueryString['cu64']
        if ($u64 -notmatch '^[A-Za-z0-9+/=]{0,300}$') { $u64 = '' }
        $tab = $(if ($u64 -and $req.QueryString['tab'] -eq 'pl') { 'pl' } else { '' })
        $pl = [string]$req.QueryString['pl']
        if ($pl -notmatch '^[\w-]{10,64}$') { $pl = '' }   # 合集编号：只有字母、数字、- 和 _
        $r = Start-Home ($req.QueryString['more'] -eq '1') $c64 $s64 $(if ($req.QueryString['lang'] -eq 'en') { 'en' } else { '' }) $ci $ct $upd $u64 $tab $pl
        Send-Reply $ctx 200 ($utf8.GetBytes('{"result":"' + $r + '"}')) 'application/json; charset=utf-8'
      }
      else { Send-Reply $ctx 403 $null $null }
      continue
    }
    if ($path -eq '/__web') {
      $u = $(if ($req.Headers['X-EC'] -eq '1') { Get-WebUrl $req.QueryString } else { $null })
      if (-not $u) { Send-Reply $ctx 403 $null $null; continue }
      $r = Get-Web $u ($req.QueryString['fresh'] -eq '1')
      Send-Reply $ctx $r.code $r.body 'text/html; charset=utf-8'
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
    if ($path -eq '/__local') {
      # 「我的视频」：GET 看看这台电脑能不能用；POST 启动小服务（已经开着就直接用），告诉软件端口和口令
      if ($req.Headers['X-EC'] -ne '1') { Send-Reply $ctx 403 $null $null; continue }
      if ($req.HttpMethod -ne 'POST') { $r = '{"ok":' + $(if (Get-LocalPython) { 'true' } else { 'false' }) + '}' }
      else {
        $h = Start-Local
        if ($h -and $h.port) { $r = '{"ok":true,"port":' + $h.port + ',"token":"' + $h.token + '"}' } else { $r = '{"ok":false}' }
      }
      Send-Reply $ctx 200 ($utf8.GetBytes($r)) 'application/json; charset=utf-8'
      continue
    }
    if ($path -eq '/__ver') {
      Send-Reply $ctx 200 ($utf8.GetBytes($AppVer)) 'text/plain; charset=utf-8'
      continue
    }
    if ($path -eq '/__alive') {
      # 只有 Mac 版需要；204 = 告诉页面不用再连
      Send-Reply $ctx 204 $null $null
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
