// Easy Fake Filler desktop app (Windows, macOS, Linux)
// Lives in the tray / menu bar. Opens your browser, listens for the hotkey, and fills the page with AI.
"use strict";
const path = require("path");
const {
  app, BrowserWindow, Tray, Menu, ipcMain, nativeImage, Notification, shell, dialog, safeStorage, systemPreferences,
} = require("electron");

const PROVIDERS = require("./src/providers");
const ai = require("./src/ai");
const { createStore } = require("./src/store");
const { Filler } = require("./src/fill");
const { findBrowser, launchBrowser } = require("./src/chrome");
const { createHotkey, HOTKEYS } = require("./src/hotkey");

app.setAppUserModelId("com.ankitbhagat.easyfakefiller");

// The AppImage cannot use Chromium's sandbox helper on some Linux systems (for example Ubuntu 24.04).
// This app only shows its own settings page, so it is safe to run without it there.
if (process.platform === "linux" && process.env.APPIMAGE) app.commandLine.appendSwitch("no-sandbox");

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

let store, filler, hotkey, tray, settingsWin;
let readyAt = 0;

const settings = () => store.get();
const profileDir = () => path.join(app.getPath("userData"), "browser-profile");

function notify(body) {
  console.log("[notice]", body);
  try {
    if (Notification.isSupported()) new Notification({ title: "Easy Fake Filler", body }).show();
  } catch (e) { /* ignore */ }
}

/* ---------------- the browser ---------------- */

async function openBrowser(quiet) {
  const s = settings();
  try {
    const result = await launchBrowser({ exe: findBrowser(s.chromePath), port: s.debugPort, profileDir: profileDir() });
    if (!result.started && !quiet) notify("The browser is already open.");
  } catch (error) {
    notify(error.message);
  }
}

/* ---------------- filling ---------------- */

function showResult(result) {
  if (!result) return;
  const text = result.message || (result.report && result.report.ok === false ? result.report.error : "");
  if (!text) return;
  // With the "full" popup the page already shows the message; otherwise tell the person with a system notification.
  if (settings().popupStyle === "full" && result.onPage) return;
  notify(text);
}

// Called by the hotkey. Answers true as soon as it knows the key press is ours.
function hotkeyPressed() {
  return new Promise((resolve) => {
    filler
      .aiFill({ strict: true, onClaimed: () => resolve(true) })
      .then((result) => { resolve(!!result.handled); showResult(result); })
      .catch((error) => { resolve(false); notify(error.message); });
  });
}

async function fillFromMenu() {
  showResult(await filler.aiFill({ strict: false }));
}

async function randomFromMenu() {
  showResult(await filler.randomFill());
}

/* ---------------- tray ---------------- */

function buildMenu() {
  const s = settings();
  return Menu.buildFromTemplate([
    { label: "Open browser", click: () => openBrowser(false) },
    { label: "Fill this page with AI now", click: fillFromMenu },
    { label: "Fill this page with random data", click: randomFromMenu },
    { type: "separator" },
    { label: hotkey && hotkey.available ? "Press " + s.hotkey + " in the browser to fill with AI" : "Hotkey not available on this computer", enabled: false },
    { label: "Settings...", click: openSettings },
    ...(process.platform === "linux"
      ? []
      : [{
          label: process.platform === "win32" ? "Start with Windows" : "Start when I log in", type: "checkbox", checked: !!s.autoStart,
          click: (item) => { store.set({ autoStart: item.checked }); applyAutoStart(); },
        }]),
    { type: "separator" },
    { label: "Quit", click: () => app.quit() },
  ]);
}

function refreshTray() {
  if (!tray) return;
  tray.setContextMenu(buildMenu());
  tray.setToolTip("Easy Fake Filler - press " + settings().hotkey + " in the browser");
}

function applyAutoStart() {
  if (!app.isPackaged || process.platform === "linux") return; // do not register the development copy; Linux has no such setting
  app.setLoginItemSettings({ openAtLogin: !!settings().autoStart });
}

/* ---------------- settings window ---------------- */

function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) {
    settingsWin.show();
    settingsWin.focus();
    return settingsWin;
  }
  settingsWin = new BrowserWindow({
    width: 720, height: 860, title: "Easy Fake Filler - Settings", autoHideMenuBar: true,
    icon: path.join(__dirname, "assets", "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  settingsWin.setMenu(null);
  settingsWin.loadFile(path.join(__dirname, "renderer", "settings.html"));
  return settingsWin;
}

function saveSettings(incoming) {
  const saved = store.set(incoming || {});
  applyAutoStart();
  refreshTray();
  return saved;
}

ipcMain.handle("settings:load", () => ({
  settings: settings(),
  providers: PROVIDERS,
  hotkeys: HOTKEYS,
  browserFound: findBrowser(settings().chromePath),
  hotkeyAvailable: hotkey ? hotkey.available : false,
  platform: process.platform,
}));
ipcMain.handle("settings:save", (e, incoming) => { saveSettings(incoming); return { ok: true }; });
ipcMain.handle("settings:test", async (e, incoming) => {
  saveSettings(incoming);
  return ai.handle({ type: "ai-test" });
});
ipcMain.handle("settings:models", (e, info) => ai.handle({ type: "ai-models", ...info }));
ipcMain.handle("settings:open-key-page", (e, provider) => {
  const url = PROVIDERS[provider] && PROVIDERS[provider].keyUrl;
  if (url) shell.openExternal(url);
});
ipcMain.handle("settings:pick-browser", async () => {
  const result = await dialog.showOpenDialog(settingsWin, {
    title: "Pick your Chrome, Edge or Chromium program", properties: ["openFile"],
    ...(process.platform === "win32" ? { filters: [{ name: "Programs", extensions: ["exe"] }] } : {}),
  });
  return result.canceled ? "" : result.filePaths[0];
});

/* ---------------- start up ---------------- */

app.on("window-all-closed", () => { /* stay alive in the tray */ });
app.on("second-instance", () => openSettings());
app.on("activate", () => { if (app.isReady() && Date.now() - readyAt > 3000) openSettings(); }); // macOS: click on the Dock icon
app.on("will-quit", () => {
  if (hotkey) hotkey.stop();
  if (filler) filler.disconnect();
});

app.whenReady().then(async () => {
  readyAt = Date.now();
  store = createStore(app.getPath("userData"), safeStorage);
  ai.setSettingsSource(async () => store.get());
  filler = new Filler({ getSettings: settings, say: notify });
  hotkey = createHotkey({ getSettings: settings, onPress: hotkeyPressed });
  // macOS only lets an app listen for keys after the person allows it (this shows the system prompt).
  const macAllowed = process.platform !== "darwin" || systemPreferences.isTrustedAccessibilityClient(true);
  const hotkeyOk = macAllowed && hotkey.start();
  if (!macAllowed) {
    notify("To use the fill key, allow Easy Fake Filler in System Settings > Privacy & Security > Accessibility (and Input Monitoring), then restart the app. The menu bar icon works meanwhile.");
  } else if (!hotkeyOk) {
    console.warn("Hotkey could not start:", hotkey.loadError && hotkey.loadError.message);
  }

  const icon = nativeImage.createFromPath(path.join(__dirname, "assets", "icon.png")).resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  tray.on("click", () => tray.popUpContextMenu());
  refreshTray();

  // Debug helper used by the automatic tests only.
  if (process.env.EFF_SMOKE_SHOT) {
    const win = openSettings();
    win.webContents.once("did-finish-load", () => {
      setTimeout(async () => {
        const image = await win.webContents.capturePage();
        require("fs").writeFileSync(process.env.EFF_SMOKE_SHOT, image.toPNG());
        app.exit(0);
      }, 1500);
    });
    return;
  }

  if (!settings().apiKey) openSettings();
  if (settings().openChromeOnStart) openBrowser(true);
});
