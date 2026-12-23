// Saves the app's settings in one small file on this computer.
// The API key is encrypted with the system's own protection (Windows DPAPI, macOS Keychain,
// Linux secret service) through Electron's safeStorage when that is available.
"use strict";
const fs = require("fs");
const path = require("path");

const isMac = process.platform === "darwin";

const DEFAULTS = {
  provider: "gemini",
  apiKey: "",
  model: "",
  baseUrl: "",
  aboutMe: "",
  longStyle: "detailed",
  hotkey: isMac ? "F9" : "CapsLock", // which key starts the AI fill (CapsLock does not behave on macOS)
  popupStyle: "full",        // progress popup in the page: "full" message box, "dot" colour-changing dot, "none"
  keepCapsOff: true,         // stop CapsLock from really turning on caps when it was used as the button
  startDelaySec: 1,          // wait this long after the key press before starting
  fieldDelayMs: 0,           // pause between fields (0 = as fast as possible)
  openChromeOnStart: true,   // open the browser together with the app
  autoStart: false,          // start the app when the person logs in
  chromePath: "",            // leave empty to find Chrome (or Edge) automatically
  debugPort: 9333,
};

function createStore(dir, safe) {
  const file = path.join(dir, "settings.json");
  const canScramble = () => {
    try { return !!(safe && safe.isEncryptionAvailable()); } catch (e) { return false; }
  };

  function readRaw() {
    try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { return {}; }
  }

  function get() {
    const raw = readRaw();
    const out = { ...DEFAULTS };
    for (const key of Object.keys(DEFAULTS)) if (raw[key] !== undefined) out[key] = raw[key];
    if (raw.apiKeyScrambled && canScramble()) {
      try { out.apiKey = safe.decryptString(Buffer.from(raw.apiKeyScrambled, "base64")); } catch (e) { out.apiKey = ""; }
    }
    return out;
  }

  function set(changes) {
    const next = { ...get(), ...changes };
    const clean = {};
    for (const key of Object.keys(DEFAULTS)) clean[key] = next[key];
    clean.startDelaySec = Math.min(60, Math.max(0, Number(clean.startDelaySec) || 0));
    clean.fieldDelayMs = Math.min(10000, Math.max(0, Number(clean.fieldDelayMs) || 0));
    if (![ "full", "dot", "none" ].includes(clean.popupStyle)) clean.popupStyle = "full";
    clean.debugPort = Math.min(65535, Math.max(1024, Number(clean.debugPort) || DEFAULTS.debugPort));
    if (canScramble() && clean.apiKey) {
      clean.apiKeyScrambled = safe.encryptString(clean.apiKey).toString("base64");
      clean.apiKey = "";
    }
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(clean, null, 2), { mode: 0o600 }); // only you can read it
    return get();
  }

  return { get, set, file };
}

module.exports = { createStore, DEFAULTS };
