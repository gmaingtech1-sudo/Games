# NICKO for PC

NICKO on Windows, Mac and Linux. It's the same app as [`../nicko`](../nicko), opened in its own Microsoft Edge or Google Chrome window: no address bar, no tabs, its own icon. It needs one of those browsers, or Brave or Chromium. Edge comes with Windows.

**Download:** [`dist/NICKO-for-PC.zip`](dist/NICKO-for-PC.zip)

## Installing

**Windows**

1. Right-click the zip and choose **Extract All**.
2. In the folder that makes, double-click **Install NICKO (Windows)**.
3. If Windows shows "Windows protected your PC", click **More info**, then **Run anyway**.

NICKO opens, and it's in the Start menu and on the desktop. To keep it on the taskbar, right-click it in the Start menu and choose **Pin to taskbar**. No administrator rights are needed: everything goes in `%LOCALAPPDATA%\NICKO`.

To remove it, go to **Settings → Apps → Installed apps → NICKO → Uninstall**. That closes NICKO and deletes its files, along with the saved key, chats and lists.

**Start NICKO (Windows)** opens NICKO straight from the unzipped folder without installing it.

**Mac:** unzip, then right-click **Start NICKO (Mac)** and choose **Open**. The first time, macOS asks you to confirm, because the file isn't from the App Store.

**Linux:** run `Start NICKO (Linux).sh`.

## How it works

The launchers start the browser in app mode (`--app=file:///…/index.html`) with a browser profile that belongs to NICKO alone (`--user-data-dir`). That keeps NICKO's key, chats and lists apart from your normal browsing. Profiles live in:

- Windows: `%LOCALAPPDATA%\NICKO\profile`
- Mac: `~/Library/Application Support/NICKO`
- Linux: `~/.local/share/nicko`

Timers and reminders ring while NICKO's window is open, even minimised. They can't ring once it's closed, because nothing of NICKO keeps running then. A timer that came due while the window was closed rings the next time NICKO opens.

Opened from disk, some browsers don't offer desktop pop-ups. **Me → Settings** shows whether they're available. Hosting [`../nicko`](../nicko) on https, for example on GitHub Pages, gets around that. Chrome and Edge can then install NICKO from the page, with **Me → Install NICKO**.

| File | What it does |
| --- | --- |
| `launchers/nicko-windows.ps1` | Windows: finds Edge, Chrome or Brave, then opens, installs or uninstalls NICKO (`run`, `install`, `uninstall`) |
| `launchers/*.cmd` | Double-click starters for the PowerShell script |
| `launchers/Start NICKO (Mac).command`, `launchers/Start NICKO (Linux).sh` | Mac and Linux starters |
| `launchers/READ ME FIRST.txt` | The instructions that go in the zip |
| `launchers/nicko.ico` | The Windows icon, drawn by `../nicko/tools/make-icons.py` |
| `build.sh` | Builds `dist/NICKO-for-PC.zip` from `../nicko` and the launchers |

After changing the app in `../nicko`, run `./build.sh` to rebuild the zip.
