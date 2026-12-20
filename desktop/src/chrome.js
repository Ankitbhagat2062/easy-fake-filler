// Finds Chrome (or Edge) and starts it in a way the app can talk to.
"use strict";
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

function candidatePaths() {
  const env = process.env;
  const roots = [env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA].filter(Boolean);
  const list = [];
  for (const r of roots) list.push(path.join(r, "Google", "Chrome", "Application", "chrome.exe"));
  for (const r of roots) list.push(path.join(r, "Microsoft", "Edge", "Application", "msedge.exe"));
  // Handy for testing on other systems
  list.push("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser");
  return list;
}

function findBrowser(custom) {
  if (custom && fs.existsSync(custom)) return custom;
  return candidatePaths().find((p) => fs.existsSync(p)) || "";
}

async function isPortUp(port) {
  try {
    const res = await fetch("http://127.0.0.1:" + port + "/json/version", { signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch (e) {
    return false;
  }
}

// Starts the browser with its own profile folder (Chrome requires this for remote control).
async function launchBrowser({ exe, port, profileDir }) {
  if (await isPortUp(port)) return { started: false };
  if (!exe) throw new Error("I could not find Google Chrome or Microsoft Edge. Set the browser path in Settings.");
  fs.mkdirSync(profileDir, { recursive: true });
  const child = spawn(
    exe,
    [
      "--remote-debugging-port=" + port,
      "--remote-debugging-address=127.0.0.1",
      "--user-data-dir=" + profileDir,
      "--no-first-run",
      "--no-default-browser-check",
    ],
    { detached: true, stdio: "ignore" }
  );
  child.unref();
  for (let i = 0; i < 40; i++) {
    if (await isPortUp(port)) return { started: true };
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("The browser did not start in time. Try again.");
}

module.exports = { findBrowser, launchBrowser, isPortUp };
