# The player service on its VM. Run from anywhere on this PC:
#   powershell -File api\deploy\deploy.ps1              test, upload, switch
#   powershell -File api\deploy\deploy.ps1 -Setup       first time: prepare the VM
#   powershell -File api\deploy\deploy.ps1 -Status      what runs, and its last log lines
#   powershell -File api\deploy\deploy.ps1 -Rollback    back to the release before
#   powershell -File api\deploy\deploy.ps1 -Backup      a checked copy of who owns what, onto this PC
#   powershell -File api\deploy\deploy.ps1 -Restore FILE   puts such a copy back
# The VM's address and key are in api\deploy\target.local (not in git): server=... and key=...;
# backups=... names another folder for the copies than 'Koala backups' in the user's folder.
param([switch]$Setup, [switch]$Status, [switch]$Rollback, [switch]$Backup, [string]$Restore)
$ErrorActionPreference = 'Stop'
$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$set = @{}
Get-Content (Join-Path $PSScriptRoot 'target.local') | ForEach-Object { if ($_ -match '^\s*(\w+)\s*=\s*(.+?)\s*$') { $set[$Matches[1]] = $Matches[2] } }
$target = "koala@$($set.server)"
$options = '-i', $set.key, '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=accept-new', '-o', 'ConnectTimeout=10'
function Invoke-Vm([string]$Command) { & ssh @options $target $Command; if ($LASTEXITCODE) { throw "The VM answered with an error ($LASTEXITCODE)." } }
function Send-Vm([string]$Path, [string]$To) { & scp @options -q $Path "${target}:$To"; if ($LASTEXITCODE) { throw "Could not send $Path." } }

if ($Setup) {
    foreach ($name in 'setup-vm.sh', 'connect-tunnel.sh') { Send-Vm (Join-Path $PSScriptRoot $name) "/home/koala/$name" }
    Invoke-Vm 'sh setup-vm.sh'
    return
}
if ($Status) { Invoke-Vm 'sh /srv/koala-api/app/api/deploy/release.sh status'; return }
if ($Rollback) { Invoke-Vm 'sh /srv/koala-api/app/api/deploy/release.sh rollback'; return }

if ($Backup) {
    $folder = if ($set.backups) { $set.backups } else { Join-Path $env:USERPROFILE 'Koala backups' }
    New-Item -ItemType Directory -Force $folder | Out-Null
    $file = Join-Path $folder ('koala-{0}.db' -f (Get-Date).ToUniversalTime().ToString('yyyyMMdd-HHmmss'))
    $there = '/srv/koala-api/copy.db'
    try {
        Invoke-Vm "sh /srv/koala-api/app/api/deploy/release.sh copy $there"
        & scp @options -q "${target}:$there" "$file.new"
        if ($LASTEXITCODE) { throw 'Could not fetch the copy.' }
    }
    finally { & ssh @options $target "rm -f $there" }
    & node (Join-Path $root 'api\admin.ts') check "$file.new"
    if ($LASTEXITCODE) { Remove-Item "$file.new"; throw 'The copy is not in order. It was not kept.' }
    Move-Item "$file.new" $file
    Get-ChildItem $folder -Filter 'koala-????????-??????.db' | Sort-Object Name -Descending | Select-Object -Skip 60 | Remove-Item
    "Kept: $file"
    return
}
if ($Restore) {
    & node (Join-Path $root 'api\admin.ts') check $Restore
    if ($LASTEXITCODE) { throw 'The copy is not in order. Nothing was changed.' }
    Send-Vm $Restore '/srv/koala-api/restore.db'
    Invoke-Vm 'sh /srv/koala-api/app/api/deploy/release.sh restore /srv/koala-api/restore.db'
    return
}

Push-Location $root
try {
    & node --test api/server.test.ts api/cosmetics.test.ts api/ownership.test.ts api/disputes.test.ts api/shop.test.ts api/koala-admin.test.ts website/tests/presence.test.ts
    if ($LASTEXITCODE) { throw 'Tests failed. Nothing was sent.' }
    $name = '{0}-{1}' -f (Get-Date).ToUniversalTime().ToString('yyyyMMdd-HHmmss'), (& git rev-parse --short HEAD)
    $archive = Join-Path $env:TEMP "$name.tar.gz"
    & (Join-Path $env:SystemRoot 'System32\tar.exe') -czf $archive api/package.json api/server.ts api/content.ts api/cosmetics.ts api/ownership.ts api/disputes.ts api/database.ts api/backup.ts api/admin.ts api/made.ts api/names.ts api/wallet.ts api/rewards.ts api/shop.ts api/koala-admin.ts website/lib/presence.ts api/deploy/koala-api.service api/deploy/koala-tunnel.service api/deploy/release.sh api/deploy/copy-out.sh api/deploy/allow-backup.sh
    if ($LASTEXITCODE) { throw 'Could not pack the release.' }
    Send-Vm (Join-Path $PSScriptRoot 'release.sh') '/srv/koala-api/release.sh'
    Send-Vm $archive "/srv/koala-api/releases/$name.tar.gz"
    Remove-Item $archive
    Invoke-Vm "sh /srv/koala-api/release.sh install /srv/koala-api/releases/$name.tar.gz"
}
finally { Pop-Location }
