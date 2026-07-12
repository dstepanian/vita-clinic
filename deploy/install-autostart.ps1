# Registers Vita Clinic as a Windows Scheduled Task that starts at boot
# and restarts if it crashes. Run ONCE from an elevated (Administrator)
# PowerShell in the project folder:
#
#   powershell -ExecutionPolicy Bypass -File deploy\install-autostart.ps1
#
# Before running:
#   1) npm run build          (production build)
#   2) review .env            (SESSION_SECRET, BACKUP_DIR, COOKIE_SECURE)

$ErrorActionPreference = "Stop"

$projectDir = Split-Path $PSScriptRoot -Parent
$taskName = "VitaClinic"
$port = 3000

$npmCmd = (Get-Command npm.cmd).Source
$action = New-ScheduledTaskAction `
  -Execute $npmCmd `
  -Argument "run start -- -p $port" `
  -WorkingDirectory $projectDir

$trigger = New-ScheduledTaskTrigger -AtStartup
$settings = New-ScheduledTaskSettingsSet `
  -RestartCount 10 `
  -RestartInterval (New-TimeSpan -Minutes 1) `
  -ExecutionTimeLimit (New-TimeSpan -Days 3650) `
  -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries

$principal = New-ScheduledTaskPrincipal `
  -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest

Unregister-ScheduledTask -TaskName $taskName -Confirm:$false -ErrorAction SilentlyContinue
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger `
  -Settings $settings -Principal $principal | Out-Null

Start-ScheduledTask -TaskName $taskName

Write-Host ""
Write-Host "Task '$taskName' installed and started."
Write-Host "App URL on this machine:  http://localhost:$port"
Write-Host "From the clinic LAN:      http://<this-computer-ip>:$port"
Write-Host ""
Write-Host "Manage: Start-ScheduledTask / Stop-ScheduledTask -TaskName $taskName"
