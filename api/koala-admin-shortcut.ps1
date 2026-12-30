# Puts "Koala Admin" on this computer's desktop: a double-click opens the window, with no console behind it.
#   powershell -ExecutionPolicy Bypass -File api\koala-admin-shortcut.ps1
$app = Join-Path $PSScriptRoot 'koala-admin-app.ts'
$node = (Get-Command node -ErrorAction Stop).Source
$link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Koala Admin.lnk'))
$link.TargetPath = Join-Path $env:SystemRoot 'System32\conhost.exe'
$link.Arguments = "--headless `"$node`" --disable-warning=ExperimentalWarning `"$app`""
$link.WorkingDirectory = $PSScriptRoot
$link.IconLocation = Join-Path $PSScriptRoot '..\brand\favicon.ico' | Resolve-Path | Select-Object -ExpandProperty Path
$link.Description = 'Leaves, cosmetics and the store of Koala Client'
$link.Save()
"Koala Admin is on the desktop."
