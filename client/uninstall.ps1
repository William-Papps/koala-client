# Removes Koala Client from this Windows user. Worlds and settings in %APPDATA%\koala-client stay.
$app = Join-Path $env:LOCALAPPDATA 'Programs\Koala Client'
$exe = Join-Path $app 'koala-client.exe'
$start = Join-Path $app 'koala-launcher.exe'
if (Get-Process koala-client, koala-launcher -ErrorAction SilentlyContinue | Where-Object { $_.Path -in $exe, $start }) {
    Write-Host 'Koala Client is open. Close it, then try again.'
    Start-Sleep 5
    exit 1
}
Set-Location $env:TEMP
if (Test-Path $exe) { Remove-Item -LiteralPath $app -Recurse -Force }
Remove-Item -LiteralPath (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Koala Client.lnk') -ErrorAction SilentlyContinue
Remove-Item -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\KoalaClient' -Recurse -ErrorAction SilentlyContinue
Write-Host 'Koala Client is removed. Your worlds and settings are still in %APPDATA%\koala-client.'
