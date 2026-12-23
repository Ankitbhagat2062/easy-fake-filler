# Desktop App (Windows, macOS, Linux)

## What it is
A small program that lives in the tray (near the clock) or the menu bar. It opens your Chrome, Edge, Chromium or Brave with its own profile, waits for your key, then fills the page you are looking at.

Needs Windows 10/11 (64-bit), macOS 11 or newer (Apple Silicon or Intel), or a 64-bit Linux desktop, plus one of those browsers.

## Install
| System | File | Notes |
|---|---|---|
| Windows | `Easy-Fake-Filler-Setup-<version>.exe` or `Easy-Fake-Filler-Portable-<version>.exe` | Setup adds Start menu and desktop shortcuts; Portable is one file, nothing installed |
| macOS | `Easy-Fake-Filler-<version>-mac-arm64.dmg` (Apple Silicon) or `-mac-x64.dmg` (Intel) | Drag to Applications |
| Linux | `Easy-Fake-Filler-<version>-linux-x86_64.AppImage` or `-linux-amd64.deb` | `chmod +x` the AppImage; `sudo apt install ./file.deb` |

The apps are not code-signed, so the first start shows a warning:
- **Windows:** "Windows protected your PC" > **More info** > **Run anyway**.
- **macOS:** right-click the app > **Open** > **Open**. If it says the app is damaged, run `xattr -dr com.apple.quarantine "/Applications/Easy Fake Filler.app"` once in Terminal.
- **Linux:** none. If the AppImage does not start, run it with `--no-sandbox`.

Check a download against `SHA256SUMS.txt` in the release (Windows: `Get-FileHash .\file`; macOS/Linux: `shasum -a 256 file`).

## Daily use
1. Start the app. Use the browser it opens (log in to your sites once; the profile is remembered).
2. Open a form, click on the page once, press the fill key: **CapsLock** (on a Mac **F9**; change it in Settings).
3. The key only works as the fill button while your cursor is on a page in that browser. Elsewhere it behaves as usual.

Tray / menu bar icon: Open browser, Fill this page with AI now (works even if the page does not have focus), Fill with random data, Settings, Start with Windows / when I log in, Quit.

**macOS:** allow the app under System Settings > Privacy & Security > **Accessibility** and **Input Monitoring**, then restart it, or the fill key cannot work (the menu bar icon still does).

**Linux:** if your desktop shows no tray icon (for example GNOME), start the app again and its Settings window opens. On Wayland the app starts the browser through XWayland so the fill key can see it.

## Settings explained
See [Settings Explained](Settings-Explained.md).

## Updating
Download the new file and install or run it. Your settings are kept.

## Uninstall
Windows: Settings > Apps > Easy Fake Filler. macOS: delete the app from Applications. Linux: delete the AppImage or `sudo apt remove easy-fake-filler-desktop`. The app's data folder (settings and browser profile) can be deleted by hand.
