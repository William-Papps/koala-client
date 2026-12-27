# Run as administrator on the server. Downloads the website from GitHub, builds it,
# and keeps it running on port 80 from start-up. Run it again to update the site.
# Add -Pause to stop the site and keep it stopped; run without it to start again.
param([switch]$Pause)
$ErrorActionPreference = 'Stop'

$repo = 'https://github.com/William-Papps/koala-client.git'
$root = 'C:\koala-site'
$task = 'Koala website'

if ($Pause) {
    Stop-ScheduledTask -TaskName $task
    Disable-ScheduledTask -TaskName $task | Out-Null
    Disable-NetFirewallRule -DisplayName $task
    Write-Host 'Website paused. It will not start again until this script is run without -Pause.'
    return
}

# Programs installed a moment ago may not be on this window's PATH yet.
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')

function Assert-Ok($what) { if ($LASTEXITCODE -ne 0) { throw "$what failed (exit code $LASTEXITCODE)" } }

if (Get-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue) { Stop-ScheduledTask -TaskName $task }

if (Test-Path "$root\.git") { git -C $root pull --ff-only; Assert-Ok 'git pull' }
else { git clone --depth 1 $repo $root; Assert-Ok 'git clone' }

Set-Location "$root\website"
npm.cmd ci; Assert-Ok 'npm ci'
npm.cmd run build; Assert-Ok 'npm run build'

# The site runs as Local Service, a built-in account with very few rights.
# It may read the site, and write only to the page cache.
icacls $root /grant '*S-1-5-19:(OI)(CI)RX' /q | Out-Null; Assert-Ok 'icacls'
icacls "$root\website\.next" /grant '*S-1-5-19:(OI)(CI)M' /q | Out-Null; Assert-Ok 'icacls'

if (-not (Get-NetFirewallRule -DisplayName $task -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -DisplayName $task -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow | Out-Null
}
Enable-NetFirewallRule -DisplayName $task

$node = (Get-Command node.exe).Source
$action = New-ScheduledTaskAction -Execute $node -Argument 'node_modules\next\dist\bin\next start -p 80' -WorkingDirectory "$root\website"
$trigger = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId 'NT AUTHORITY\LOCAL SERVICE' -LogonType ServiceAccount
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 99 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName $task -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
Start-ScheduledTask -TaskName $task

Start-Sleep -Seconds 8
$status = (Invoke-WebRequest http://localhost/changelog -UseBasicParsing -TimeoutSec 60).StatusCode
Write-Host "Website is running. Change log page answered with status $status."
