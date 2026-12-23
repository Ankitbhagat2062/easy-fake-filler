// Listens for one key anywhere on the computer (not just inside this app).
"use strict";

let hook = null;
let Keys = null;
let loadError = null;
try {
  ({ uIOhook: hook, UiohookKey: Keys } = require("uiohook-napi"));
} catch (error) {
  loadError = error;
}

// The keys offered in Settings. (Names match uiohook-napi.)
// Mac keyboards have no ScrollLock/Insert, and CapsLock only reports every other press there.
const HOTKEYS =
  process.platform === "darwin" ? ["F8", "F9", "F10", "F12"] : ["CapsLock", "ScrollLock", "Insert", "F8", "F9", "F10", "F12"];

// onPress() must answer quickly with true ("I used this key press") or false ("not for me").
function createHotkey({ getSettings, onPress }) {
  let ignoreUntil = 0;
  let isDown = false;

  function start() {
    if (!hook) return false;
    hook.on("keydown", async (e) => {
      const s = getSettings();
      if (e.keycode !== Keys[s.hotkey]) return;
      if (Date.now() < ignoreUntil) return; // our own CapsLock tap
      if (isDown) return;                   // key held down = repeat
      isDown = true;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      let used = false;
      try { used = await onPress(); } catch (error) { console.error(error); }
      // CapsLock flips the caps state when pressed. Flip it back so typing is not shouted.
      if (used && s.hotkey === "CapsLock" && s.keepCapsOff) {
        ignoreUntil = Date.now() + 600;
        hook.keyTap(Keys.CapsLock);
      }
    });
    hook.on("keyup", (e) => {
      if (e.keycode === Keys[getSettings().hotkey]) isDown = false;
    });
    try {
      hook.start();
    } catch (error) {
      loadError = error; // for example macOS has not been given permission yet
      return false;
    }
    return true;
  }

  function stop() {
    try { if (hook) hook.stop(); } catch (e) { /* ignore */ }
  }

  return { start, stop, available: !!hook, loadError };
}

module.exports = { createHotkey, HOTKEYS };
