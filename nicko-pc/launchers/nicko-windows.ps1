# NICKO for Windows: opens NICKO in its own window, or installs it for this user.
#
#   nicko-windows.ps1 run         open NICKO from the folder this script is in
#   nicko-windows.ps1 install     copy NICKO to %LOCALAPPDATA%\NICKO, add Start menu and
#                                 desktop shortcuts, list it in Settings > Apps, and open it
#   nicko-windows.ps1 uninstall   remove all of that again, including NICKO's saved data
#
# No administrator rights are needed. NICKO runs in Microsoft Edge (or Chrome or Brave)
# in app mode: a window with no address bar or tabs. It gets a browser profile of its
# own, so your API key and chats are kept apart from your normal browsing.
param([string]$Mode = 'run')
$ErrorActionPreference = 'Stop'

$Here = Split-Path -Parent $PSCommandPath
$InstallDir = Join-Path $env:LOCALAPPDATA 'NICKO'
$DataDir = Join-Path $InstallDir 'profile'
$UninstallKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\NICKO'
$Shell = New-Object -ComObject WScript.Shell

function Say([string]$Text, [int]$Icon = 64) {
    [void]$Shell.Popup($Text, 0, 'NICKO', $Icon)
}

# This runs with no console window, so any error is shown in a box instead.
trap {
    Say ("Something went wrong:`n`n" + $_.Exception.Message) 16
    exit 1
}

# Edge comes with Windows 10 and 11; Chrome or Brave work just as well.
function Find-Browser {
    foreach ($exe in 'msedge.exe', 'chrome.exe', 'brave.exe') {
        foreach ($root in 'HKCU:', 'HKLM:') {
            $key = "$root\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\$exe"
            if (Test-Path $key) {
                $path = (Get-ItemProperty $key).'(default)'
                if ($path -and (Test-Path $path)) { return $path }
            }
        }
    }
    $guesses = @(
        (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
        (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
    )
    foreach ($path in $guesses) { if ($path -and (Test-Path $path)) { return $path } }
    return $null
}

function Need-Browser {
    $browser = Find-Browser
    if (-not $browser) {
        Say "NICKO needs Microsoft Edge or Google Chrome, and neither was found.`n`nInstall one of them, then try again." 48
        exit 1
    }
    return $browser
}

function App-Arguments([string]$AppDir) {
    $url = ([System.Uri](Join-Path $AppDir 'index.html')).AbsoluteUri
    return "--app=`"$url`" --user-data-dir=`"$DataDir`" --no-first-run --no-default-browser-check --window-size=1120,820"
}

function Open-Nicko([string]$Browser, [string]$AppDir) {
    New-Item -ItemType Directory -Force -Path $DataDir | Out-Null
    Start-Process -FilePath $Browser -ArgumentList (App-Arguments $AppDir)
}

function Shortcut-Paths {
    return @(
        (Join-Path ([Environment]::GetFolderPath('Programs')) 'NICKO.lnk'),
        (Join-Path ([Environment]::GetFolderPath('Desktop')) 'NICKO.lnk')
    )
}

function Install-Nicko {
    $browser = Need-Browser
    New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
    $appDir = Join-Path $InstallDir 'app'
    if ($Here -ne $InstallDir) {
        if (Test-Path $appDir) { Remove-Item -Recurse -Force $appDir }
        Copy-Item -Recurse -Force (Join-Path $Here 'app') $appDir
        Copy-Item -Force (Join-Path $Here 'nicko.ico') (Join-Path $InstallDir 'nicko.ico')
        Copy-Item -Force $PSCommandPath (Join-Path $InstallDir 'nicko-windows.ps1')
    }
    $icon = Join-Path $InstallDir 'nicko.ico'

    foreach ($path in Shortcut-Paths) {
        $link = $Shell.CreateShortcut($path)
        $link.TargetPath = $browser
        $link.Arguments = App-Arguments $appDir
        $link.WorkingDirectory = $InstallDir
        $link.IconLocation = "$icon,0"
        $link.Description = 'NICKO, your AI assistant'
        $link.Save()
    }

    # Listed in Settings > Apps > Installed apps, with an Uninstall button.
    $powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    $script = Join-Path $InstallDir 'nicko-windows.ps1'
    New-Item -Path $UninstallKey -Force | Out-Null
    Set-ItemProperty -Path $UninstallKey -Name DisplayName -Value 'NICKO'
    Set-ItemProperty -Path $UninstallKey -Name DisplayVersion -Value '1.0'
    Set-ItemProperty -Path $UninstallKey -Name Publisher -Value 'NICKO'
    Set-ItemProperty -Path $UninstallKey -Name DisplayIcon -Value $icon
    Set-ItemProperty -Path $UninstallKey -Name InstallLocation -Value $InstallDir
    Set-ItemProperty -Path $UninstallKey -Name UninstallString -Value "`"$powershell`" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`" uninstall"
    Set-ItemProperty -Path $UninstallKey -Name NoModify -Value 1 -Type DWord
    Set-ItemProperty -Path $UninstallKey -Name NoRepair -Value 1 -Type DWord

    Open-Nicko $browser $appDir
    Say "NICKO is installed.`n`nOpen it any time from the Start menu or the NICKO icon on your desktop. To pin it, right-click NICKO in the Start menu and choose Pin to taskbar."
}

# Closes NICKO's window: every browser process started with NICKO's own profile.
function Close-Nicko {
    $running = @(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($DataDir) })
    foreach ($p in $running) { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue }
    if ($running.Count) { Start-Sleep -Seconds 2 }
}

function Uninstall-Nicko {
    Close-Nicko
    foreach ($path in Shortcut-Paths) { if (Test-Path $path) { Remove-Item -Force $path } }
    if (Test-Path $UninstallKey) { Remove-Item -Recurse -Force $UninstallKey }
    if (Test-Path $InstallDir) {
        try {
            Remove-Item -Recurse -Force $InstallDir
        } catch {
            Say "Some of NICKO's files are in use. Close the NICKO window, then remove the folder $InstallDir yourself." 48
            exit 1
        }
    }
    Say 'NICKO has been removed from this PC, along with its saved key, chats and lists.'
}

switch ($Mode.ToLowerInvariant()) {
    'install' { Install-Nicko }
    'uninstall' { Uninstall-Nicko }
    default { Open-Nicko (Need-Browser) (Join-Path $Here 'app') }
}
