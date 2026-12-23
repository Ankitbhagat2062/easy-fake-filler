# Chrome Extension

## Install
1. Download `easy-fake-filler-extension-<version>.zip` from [Releases](https://github.com/Ankitbhagat2062/easy-fake-filler/releases/latest) and unzip it. (Or clone the repository.)
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder that contains `manifest.json`.
4. Click the puzzle icon and pin **Easy Fake Filler**.

## Use
- **Fill with fake data**: random names, emails, phone numbers (`Alt+Shift+F`).
- **Answer with AI**: reads the questions and writes the answers (`Alt+Shift+A`).

Change the shortcuts at `chrome://extensions/shortcuts`.

## Settings
Click the icon, then **AI settings**: provider, key, model, **About me**, answer length, and the **popup on the page** (message box, small colour-changing dot, or none). For a custom provider Chrome asks permission to contact its address.

## Updating
Unzip the new version over the old folder (or replace the folder) and press the reload button on the extension's card at `chrome://extensions`.

## Limits
Chrome does not allow extensions on `chrome://` pages or the Chrome Web Store. Pages inside cross-origin iframes, or questions drawn on a canvas, cannot be read.
