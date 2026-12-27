# Installs Koala Client for this Windows user: the launcher, the game, a Start menu entry and an entry in
# Settings > Apps. Run it again to update; leave out a part to keep the installed one. Worlds and
# settings are never overwritten.
param(
    [string]$Launcher = '',       # koala-launcher.exe
    [string]$Program = '',        # koala-client.exe
    [string]$GameFiles = '',      # the folder horizon-prepare made
    [string]$FirstSettings = ''   # settings and worlds for a first install
)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$app = Join-Path $env:LOCALAPPDATA 'Programs\Koala Client'
$data = Join-Path $env:APPDATA 'koala-client'
$exe = Join-Path $app 'koala-client.exe'
$start = Join-Path $app 'koala-launcher.exe'
$resources = Join-Path $app 'resources'
$link = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Koala Client.lnk'

# The game has to be closed to replace it. An open launcher keeps running from its old file.
if (($Program -or $GameFiles) -and (Get-Process koala-client -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe })) {
    throw 'Koala Client is open. Close it, then install again.'
}
# Everything needed must be given now or installed already, before anything changes.
foreach ($part in @(@($Launcher, $start), @($Program, $exe))) {
    $file = if ($part[0]) { $part[0] } else { $part[1] }
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing: $file" }
}
$files = if ($GameFiles) { $GameFiles } else { $resources }
if (-not (Test-Path (Join-Path $files 'horizon-resources.json'))) { throw "No game files in $files" }

New-Item -ItemType Directory -Force -Path $app, $data | Out-Null
$old = "$start.old"
$open = $false
if (Test-Path -LiteralPath $old) { Remove-Item -LiteralPath $old -Force -ErrorAction SilentlyContinue }
if ($Launcher) {
    $open = [bool](Get-Process koala-launcher -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $start })
    if ($open) { Move-Item -LiteralPath $start $old -Force }
    try { Copy-Item -LiteralPath $Launcher $start -Force }
    catch {
        if ($open) { Move-Item -LiteralPath $old $start -Force }
        throw
    }
}
if ($Program) { Copy-Item -LiteralPath $Program $exe -Force }
Copy-Item (Join-Path $here 'uninstall.ps1') $app -Force
Copy-Item (Join-Path $here 'test-build\LICENSE'), (Join-Path $here 'test-build\THIRD_PARTY_NOTICES.md') $app -Force
if ($GameFiles) {
    robocopy $GameFiles $resources /E /MT:8 /NFL /NDL /NJH /NJS /NP /R:1 /W:1 | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Copying the game files failed ($LASTEXITCODE)" }
}

# Only what is not there yet.
if ($FirstSettings) {
    robocopy $FirstSettings $data /E /XC /XN /XO /XD logs crash-reports .horizon-cache koala-themes /NFL /NDL /NJH /NJS /NP /R:1 /W:1 | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Copying the settings failed ($LASTEXITCODE)" }
}

$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
$shortcut.TargetPath = $start
$shortcut.WorkingDirectory = $data
$shortcut.IconLocation = "$start,0"
$shortcut.Description = 'Koala Client'
$shortcut.Save()

$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\KoalaClient'
New-Item -Force -Path $key | Out-Null
Set-ItemProperty $key DisplayName 'Koala Client'
Set-ItemProperty $key DisplayVersion '0.2.0'
Set-ItemProperty $key Publisher 'Koala Client'
Set-ItemProperty $key DisplayIcon $start
Set-ItemProperty $key InstallLocation $app
Set-ItemProperty $key UninstallString "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$app\uninstall.ps1`""
Set-ItemProperty $key NoModify 1 -Type DWord
Set-ItemProperty $key NoRepair 1 -Type DWord

Write-Host "Installed: $start"
Write-Host "Worlds and settings: $data"
if ($open) { Write-Host 'The launcher is open: close it and open it again to get the new one.' }
Write-Host 'KOALA-INSTALL-DONE'
