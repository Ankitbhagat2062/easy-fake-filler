# Contributing to Easy Fake Filler

Thanks for helping! You do not need to be an expert. Good first contributions: a form that does not fill correctly (with a test page), a typo in the docs, a small fix.

## Report a bug

Open an [issue](https://github.com/Ankitbhagat2062/easy-fake-filler/issues/new/choose) and tell us:

- extension or desktop app, and the version (shown on `chrome://extensions`, or in the release file name);
- which AI provider and model you used;
- what you expected and what happened;
- for a wrong answer: the **HTML around the question and its boxes** (right-click, Inspect, copy the element) or a link to a public page. Remove private information first.

Security problems: do not use issues, see [SECURITY.md](SECURITY.md).

## Run it locally

**Extension:** open `chrome://extensions`, enable Developer mode, **Load unpacked**, choose the repository folder. After editing a file, press the reload button on the extension card.

**Desktop app** (Windows, macOS or Linux, Node.js 22+):

```sh
cd desktop
npm install
npm start
```

## How the code is organised

- `common.js`, `filler.js`, `ai-filler.js` are the scripts injected into web pages. They live **once**, in the repository root, and are used by both the extension and the desktop app. `npm run sync` (it runs automatically before `start`, `test` and `build`) copies them into `desktop/inject/`, which is git-ignored. Edit the root files, never the copies.
- `ai-filler.js` reads the form (`collectFields`), builds questions (labels, the text above a field, option texts), asks the AI, and writes answers into the page.
- `background.js` (extension) and `desktop/src/ai.js` (app) contain the same AI code: providers, prompts, retries. **If you change a prompt, change both files.** Merging them into one shared module is a welcome contribution.
- `desktop/src/fill.js` connects to the browser and injects the scripts; `desktop/src/hotkey.js` listens for the key; `desktop/main.js` is the tray icon and settings window.

## Test your change

Quick checks (also run by CI on every push):

```sh
for f in *.js desktop/main.js desktop/preload.js desktop/src/*.js desktop/renderer/*.js desktop/scripts/*.js; do node --check "$f"; done
```

Try the extension on `practice-form.html` and on `desktop/test/merged-form.html` (one question split across several boxes, separate numbered questions, and a multiple-choice question).

Automatic desktop tests use a fake AI server and a remote-controlled browser window, so no API key is needed. In one terminal start the test browser, in another run the tests:

```sh
cd desktop
npx electron test/browser-host.js                               # opens practice-form.html
npm test                                                        # fills it with a fake AI and checks the result
```

The three popup styles (with a slow fake AI so the dot's colour changes can be watched) are tested by `node test/popup.js` while the test browser is open.

To see exactly what the AI would receive for the merged-question page:

```sh
# PowerShell
$env:TEST_PAGE="merged-form.html"; npx electron test/browser-host.js
# other terminal
node test/prompts.js
```

When you fix a form that was answered wrongly, add a small HTML example of it to `desktop/test/` if you can.

## Pull requests

- Keep each pull request about one thing, and describe what changed and how you tested it.
- No new tracking, analytics or network calls except to the AI provider the user chose.
- Never commit API keys, `.env` files or personal data.
- Update `CHANGELOG.md` for changes people will notice.
- By contributing you agree that your work is released under the [MIT license](LICENSE).

## Releases (maintainer)

1. Set the same version in `manifest.json` and `desktop/package.json` (CI checks they match) and add a section to `CHANGELOG.md`.
2. Write the release notes in `docs/release-notes/vX.Y.Z.md`.
3. Push to `main`. The **Release** workflow notices the new notes file, creates the GitHub release `vX.Y.Z` with the extension zip, builds the desktop app on Windows, macOS and Linux machines (installer, portable `.exe`, `.dmg`, `.zip`, `.AppImage`, `.deb`) and `SHA256SUMS.txt`, and attaches them. Watch it in the **Actions** tab. Releases that already exist are skipped, so it is safe to run again (**Actions > Release > Run workflow**).
4. A notes file for an older version can start with `<!-- target: <commit sha> -->` to release that exact commit.
