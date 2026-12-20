# Windows App

## What it is
A small program that lives in the tray (near the clock). It opens your Chrome (or Edge) with its own profile, waits for your key, then fills the page you are looking at.

Needs Windows 10 or 11 (64-bit) and Google Chrome or Microsoft Edge.

## Install
- **Setup** (`Easy-Fake-Filler-Setup-<version>.exe`): installs for your user, adds a Start menu and desktop shortcut.
- **Portable** (`Easy-Fake-Filler-Portable-<version>.exe`): a single file, nothing is installed.

Windows SmartScreen may warn because the program is not signed. Click **More info**, then **Run anyway**. You can check the download against `SHA256SUMS.txt` in the release: in PowerShell run `Get-FileHash .\<file>.exe` and compare.

## Daily use
1. Start the app. Use the browser it opens (log in to your sites once; the profile is remembered).
2. Open a form, click on the page once, press **CapsLock**.
3. The key only works as the fill button while your cursor is on a page in that browser. Elsewhere CapsLock works as usual.

Tray menu: Open browser, Fill this page with AI now (works even if the page does not have focus), Fill with random data, Settings, Start with Windows, Quit.

## Settings explained
See [Settings Explained](Settings-Explained.md).

## Updating
Download the new Setup or Portable file and run it. Your settings are kept.

## Uninstall
Settings > Apps > Easy Fake Filler > Uninstall. The app's data folder under `%APPDATA%` (settings and the browser profile) can be deleted by hand.
