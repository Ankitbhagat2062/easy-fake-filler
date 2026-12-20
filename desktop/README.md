# Easy Fake Filler for Windows

The desktop version of [Easy Fake Filler](../readme.md). Press a key, and the AI fills the form on the page you are looking at.

## Use it (no coding)

1. Download the installer (`Easy-Fake-Filler-Setup-<version>.exe`) or the portable file (`Easy-Fake-Filler-Portable-<version>.exe`) from the [latest release](https://github.com/Ankitbhagat2062/easy-fake-filler/releases/latest), and run it.
   Windows may warn "Windows protected your PC" because the program is not signed. Click **More info**, then **Run anyway**.
2. A small icon appears near the clock (the tray), a browser window opens, and **Settings** opens. Pick an AI company, click "Get a free key here", paste the key, click **Save and test my key**.
3. In the browser the app opened, go to a form, click on the page once, and press **CapsLock**.

Right-click the tray icon for: Open browser, Fill this page with AI now, Fill with random data, Settings, Start with Windows, Quit.

## Settings

| Setting | What it does |
|---|---|
| AI company, key, model | Who answers. Keys are saved on your computer, encrypted by Windows. |
| About me | Details used for personal questions. Without it, the AI invents fake details. |
| Length of long answers | Short, medium or detailed. |
| Key that starts the AI fill | CapsLock, ScrollLock, Insert, F8, F9, F10 or F12. |
| Wait after pressing | Seconds to wait before starting. |
| Pause between fields | Milliseconds between fields (0 = fastest; try 600 to watch it fill like a person). |
| Stop CapsLock from turning on capitals | Keeps CapsLock from shouting when it is used as the fill key. |
| Open the browser when the app starts / Start with Windows | Convenience options. |
| Browser program, control port | Advanced: pick another Chrome/Edge, change port 9333. |

## Good to know

- Use the browser the app opens. It is your normal Chrome (or Edge) with its own profile, so you log in to your sites once in it. This is required for remote control.
- The fill key only acts while your cursor is on a web page in that browser. Everywhere else it behaves normally.
- Read what was filled in before you submit. AI answers can be wrong.
- Security notes, including the local control port: see [SECURITY.md](../SECURITY.md).

## Build it yourself

Needs Windows and [Node.js](https://nodejs.org/) 22 or newer.

```sh
npm install
npm start          # try it
npm run build      # installer + portable .exe in the dist folder
```

Or let GitHub build it: the [release workflow](../.github/workflows/release.yml) builds the installer and the portable `.exe` for every release.

## How it works

- `src/fill.js` connects to the browser through its remote-control port and injects the page scripts from the repository root (`common.js`, `ai-filler.js`, `filler.js`, copied by `npm run sync`).
- `src/ai.js` talks to Gemini / Groq / OpenRouter / custom services; the page never sees your key.
- `src/hotkey.js` listens for the chosen key (uiohook-napi).
- `main.js` is the tray icon and settings window.
