# 英语教练 English Coach · 卸载
# 关掉软件，删掉软件文件和桌面、开始菜单的图标。学习记录默认保留（会先问一下要不要一起删）。
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
$title = '英语教练 English Coach'
$dst = Join-Path $env:LOCALAPPDATA 'Programs\EnglishCoach'
$data = Join-Path $env:LOCALAPPDATA 'EnglishCoach'
$ok = [System.Windows.Forms.MessageBox]::Show("要卸载英语教练吗？`nUninstall English Coach?", $title, 'YesNo', 'Question')
if ($ok -ne 'Yes') { exit 0 }
try {
  Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and ($_.CommandLine -like '*EnglishCoach\EdgeProfile*' -or $_.CommandLine -like '*EnglishCoach\YouTube*' -or $_.CommandLine -like '*Programs\EnglishCoach\launch.ps1*') } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Milliseconds 800
  foreach ($d in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))) {
    $l = Join-Path $d '英语教练.lnk'
    if (Test-Path -LiteralPath $l) { Remove-Item -LiteralPath $l -Force }
  }
  if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Recurse -Force }
  $msg = "英语教练已经卸载。`nEnglish Coach has been uninstalled."
  if (Test-Path -LiteralPath $data) {
    $del = [System.Windows.Forms.MessageBox]::Show("要不要把学习记录（精听进度、收藏、学习时间、YouTube 登录）也一起删掉？`n删掉以后就找不回来了。选「否」会保留，以后重新安装还能接着用。`n`nAlso delete your learning records (progress, saved items, study time, YouTube sign-in)? This cannot be undone. Choose 'No' to keep them.", $title, 'YesNo', 'Warning', 'Button2')
    if ($del -eq 'Yes') { Remove-Item -LiteralPath $data -Recurse -Force; $msg += "`n学习记录也删掉了。Learning records deleted too." }
    else { $msg += "`n学习记录保留在 Learning records kept in:`n$data" }
  }
  [void][System.Windows.Forms.MessageBox]::Show($msg, $title, 'OK', 'Information')
}
catch {
  [void][System.Windows.Forms.MessageBox]::Show("卸载没有完成 Uninstall failed:`n" + $_.Exception.Message, $title, 'OK', 'Error')
}
