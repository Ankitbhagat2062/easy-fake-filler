// The browser scripts and the icon live once, in the repository root (they are the Chrome extension's files).
// The desktop app uses the very same files, so copy them into desktop/inject before running or building.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "..");
const target = path.join(__dirname, "..", "inject");
fs.mkdirSync(target, { recursive: true });

for (const name of ["common.js", "filler.js", "ai-filler.js"]) {
  const from = path.join(root, name);
  if (!fs.existsSync(from)) {
    console.error("Cannot find " + from + ". Keep the desktop folder inside the easy-fake-filler repository.");
    process.exit(1);
  }
  fs.copyFileSync(from, path.join(target, name));
}

// The tray/window icon is the extension's own icon.
const assets = path.join(__dirname, "..", "assets");
fs.mkdirSync(assets, { recursive: true });
fs.copyFileSync(path.join(root, "icons", "icon128.png"), path.join(assets, "icon.png"));
console.log("Synced page scripts into desktop/inject and the icon into desktop/assets");
