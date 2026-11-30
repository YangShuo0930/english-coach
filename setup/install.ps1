# 英语教练 English Coach · 安装
# 把 app 文件夹复制到 %LOCALAPPDATA%\Programs\EnglishCoach，在桌面和开始菜单放「英语教练」图标，然后打开软件。
# 不需要管理员权限，不改系统设置；学习记录以后存在 %LOCALAPPDATA%\EnglishCoach（只在这台电脑上）。
param(
  [string]$Target = '',        # 测试用：装到别的文件夹
  [string]$ShortcutDir = '',   # 测试用：图标放到别的文件夹
  [switch]$NoLaunch            # 测试用：装好不打开
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
function Show-Msg([string]$text, [string]$icon = 'Information') {
  [void][System.Windows.Forms.MessageBox]::Show($text, '英语教练 English Coach', 'OK', $icon)
}
try {
  $src = Join-Path (Split-Path -Parent $PSScriptRoot) 'app'
  if (-not (Test-Path -LiteralPath (Join-Path $src 'launch.ps1'))) {
    Show-Msg "没找到软件文件。`n请先把整个 zip 解压（右键 → 全部解压缩），再双击解压出来的「安装 Install.cmd」。`n`nApp files not found. Please extract the whole zip first (right-click → Extract All), then run 'Install.cmd' from the extracted folder." 'Warning'
    exit 1
  }
  $edge = @((Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'), (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe')) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
  if (-not $edge) {
    Show-Msg "这台电脑上没有找到 Microsoft Edge 浏览器。英语教练需要 Edge（Windows 10 / 11 一般自带），请先安装 Edge 再试。`n`nMicrosoft Edge was not found. English Coach needs Edge (built into Windows 10 / 11)." 'Warning'
    exit 1
  }
  $dst = $(if ($Target) { $Target } else { Join-Path $env:LOCALAPPDATA 'Programs\EnglishCoach' })

  # 英语教练正开着的话先关掉（只关它自己的窗口和后台；测试时装到别的文件夹就不关）
  if (-not $Target) { Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and ($_.CommandLine -like '*EnglishCoach\EdgeProfile*' -or $_.CommandLine -like '*EnglishCoach\YouTube*' -or $_.CommandLine -like '*Programs\EnglishCoach\launch.ps1*') } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Milliseconds 500 }

  # 复制软件文件（覆盖旧版本；学习记录不在这里，不会受影响）
  New-Item -ItemType Directory -Force -Path $dst | Out-Null
  Copy-Item -Path (Join-Path $src '*') -Destination $dst -Recurse -Force
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'uninstall.ps1') -Destination (Join-Path $dst 'uninstall.ps1') -Force
  Get-ChildItem -LiteralPath $dst -Recurse -File | Unblock-File -ErrorAction SilentlyContinue

  # 桌面和开始菜单的图标：双击就打开（不弹出黑色命令行窗口）
  $launch = Join-Path $dst 'launch.ps1'
  $psArgs = "-NoProfile -ExecutionPolicy Bypass -File `"$launch`""
  $useConhost = [Environment]::OSVersion.Version.Build -ge 17763
  $exe = $(if ($useConhost) { Join-Path $env:WINDIR 'System32\conhost.exe' } else { Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe' })
  $args0 = $(if ($useConhost) { "--headless powershell.exe $psArgs" } else { "-WindowStyle Hidden $psArgs" })
  $dirs = $(if ($ShortcutDir) { @($ShortcutDir) } else { @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs')) })
  $sh = New-Object -ComObject WScript.Shell
  foreach ($d in $dirs) {
    if (-not $d) { continue }
    New-Item -ItemType Directory -Force -Path $d | Out-Null
    $l = $sh.CreateShortcut((Join-Path $d '英语教练.lnk'))
    $l.TargetPath = $exe
    $l.Arguments = $args0
    $l.WorkingDirectory = $dst
    $l.IconLocation = (Join-Path $dst 'app.ico') + ',0'
    $l.Description = 'English Coach · 英语教练'
    $l.Save()
  }
  if ($NoLaunch) { Write-Output "installed to $dst"; exit 0 }
  Start-Process -FilePath $exe -ArgumentList $args0 -WorkingDirectory $dst -WindowStyle Hidden
  Show-Msg "安装好了！桌面上有了「英语教练」图标，软件马上就会打开。`n以后直接双击桌面图标就行。`n`nInstalled! English Coach is opening now. Next time, just double-click the icon on your desktop."
}
catch {
  Show-Msg ("安装没有成功 Installation failed:`n" + $_.Exception.Message) 'Error'
  exit 1
}
