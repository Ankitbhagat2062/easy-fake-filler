# Easy Fake Filler desktop app (Windows, macOS, Linux)

The desktop version of [Easy Fake Filler](../readme.md). Press a key, and the AI fills the form on the page you are looking at.

## Use it (no coding)

1. Download the file for your system from the [latest release](https://github.com/Ankitbhagat2062/easy-fake-filler/releases/latest) and open it:
   - **Windows:** `Easy-Fake-Filler-Setup-<version>.exe`, or `Easy-Fake-Filler-Portable-<version>.exe` (no install). If Windows says "Windows protected your PC", click **More info**, then **Run anyway**.
   - **macOS:** the `.dmg` for your Mac (`arm64` = Apple Silicon, `x64` = Intel). Drag the app to Applications, then **right-click > Open > Open** the first time. If macOS says it is damaged: `xattr -dr com.apple.quarantine "/Applications/Easy Fake Filler.app"`. Allow the app under **System Settings > Privacy & Security > Accessibility** and **Input Monitoring** so the fill key works, then restart it.
   - **Linux:** the `.AppImage` (`chmod +x` it, then run) or the `.deb` (`sudo apt install ./file.deb`). Needs Chrome, Chromium, Edge or Brave.
2. A small icon appears in the tray (near the clock) or menu bar, a browser window opens, and **Settings** opens. Pick an AI company, click "Get a free key here", paste the key, click **Save and test my key**.
3. In the browser the app opened, go to a form, click on the page once, and press **CapsLock** (on a Mac: **F9**).

Right-click (or click) the tray icon for: Open browser, Fill this page with AI now, Fill with random data, Settings, Start with Windows / when I log in, Quit. No tray on your Linux desktop (for example GNOME)? Start the app again and its Settings window opens.

## Settings

| Setting | What it does |
|---|---|
| AI company, key, model | Who answers. Keys are saved on your computer, encrypted by Windows. |
| About me | Details used for personal questions. Without it, the AI invents fake details. |
| Length of long answers | Short, medium or detailed. |
| Key that starts the AI fill | CapsLock, ScrollLock, Insert, F8, F9, F10 or F12 (on a Mac: F8, F9, F10 or F12; default F9). |
| Wait after pressing | Seconds to wait before starting. |
| Pause between fields | Milliseconds between fields (0 = fastest; try 600 to watch it fill like a person). |
| Popup on the page | **Message box**, **small dot** (changes colour while working, green when done, red ! on a problem; click it to read the message) or **no popup**. With the dot or no popup, problems appear as a system notification. |
| Stop CapsLock from turning on capitals | Keeps CapsLock from shouting when it is used as the fill key. |
| Open the browser when the app starts / Start when I log in | Convenience options (the second one is not available on Linux). |
| Browser program, control port | Advanced: pick another Chrome/Edge, change port 9333. |

## Good to know

- Use the browser the app opens. It is your normal Chrome (Edge, Chromium or Brave) with its own profile, so you log in to your sites once in it. This is required for remote control.
- The fill key only acts while your cursor is on a web page in that browser. Everywhere else it behaves normally.
- Read what was filled in before you submit. AI answers can be wrong.
- Security notes, including the local control port: see [SECURITY.md](../SECURITY.md).

## Build it yourself

Needs [Node.js](https://nodejs.org/) 22 or newer. Each system builds its own installer.

```sh
npm install
npm start          # try it
npm run build:win    # on Windows: installer + portable .exe in the dist folder
npm run build:mac    # on a Mac: .dmg and .zip (Apple Silicon and Intel)
npm run build:linux  # on Linux: .AppImage and .deb
```

Or let GitHub build it: the [release workflow](../.github/workflows/release.yml) builds the app on Windows, macOS and Linux machines for every release.

## How it works

- `src/fill.js` connects to the browser through its remote-control port and injects the page scripts from the repository root (`common.js`, `ai-filler.js`, `filler.js`, copied by `npm run sync`).
- `src/ai.js` talks to Gemini / Groq / OpenRouter / custom services; the page never sees your key.
- `src/hotkey.js` listens for the chosen key (uiohook-napi).
- The popup (message box, dot, none) is drawn by the page script itself: `popup()` in `common.js`.
- `main.js` is the tray icon and settings window.
