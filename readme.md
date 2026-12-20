# Easy Fake Filler

[![License: MIT](https://img.shields.io/github/license/Ankitbhagat2062/easy-fake-filler)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/Ankitbhagat2062/easy-fake-filler)](https://github.com/Ankitbhagat2062/easy-fake-filler/releases/latest)
[![CI](https://github.com/Ankitbhagat2062/easy-fake-filler/actions/workflows/ci.yml/badge.svg)](https://github.com/Ankitbhagat2062/easy-fake-filler/actions/workflows/ci.yml)

An AI assistant for filling in web forms. Save your details once, and it reads each question on the page and types the right answer into the right box, so you stop typing the same things again and again. It can also fill any form with random fake data for testing.

It comes in two forms, with the same brain:

| | Chrome extension | Windows desktop app |
|---|---|---|
| Best for | Everyday use inside Chrome | One key press, no clicking |
| Start a fill | Click the icon, or `Alt+Shift+A` | Press **CapsLock** (or another key you pick) |
| Settings | Options page | Settings window with timing controls (wait before starting, pause between fields) |
| Get it | [Releases](https://github.com/Ankitbhagat2062/easy-fake-filler/releases/latest) or load this folder | [Releases](https://github.com/Ankitbhagat2062/easy-fake-filler/releases/latest) (`Setup` or `Portable` .exe) |

Current version: **1.0.2**. See the [changelog](CHANGELOG.md).

## What it can do

- Answer **short text boxes**, **multiple-choice questions** (radio buttons, checkboxes, dropdowns), and **long written answers**.
- Handle **one question that has several boxes** (for example "a) your name, b) your degree, c) your job experience"), giving each box only its own part. This is new in 1.0.2.
- Use **your own free API key** from Google Gemini, Groq or OpenRouter, or any OpenAI-style service.
- Use an optional **"About me"** text for personal questions (name, email, address). Without it, the AI makes up plausible fake details.
- Choose how long the long answers should be: short, medium or detailed.
- **Password boxes are never sent to the AI.** A random password is generated on your computer and typed in (the same one in every password box on the page, so "confirm password" matches). It is not saved anywhere, so **write it down before you submit a sign-up form**, or type your own.
- Fill everything with **random fake data** (names, emails, phone numbers) for testing forms.

## Install

### Windows desktop app

1. Download `Easy-Fake-Filler-Setup-<version>.exe` (installer) or `Easy-Fake-Filler-Portable-<version>.exe` (no install) from the [latest release](https://github.com/Ankitbhagat2062/easy-fake-filler/releases/latest).
2. Run it. The first time, Windows may show **"Windows protected your PC"** because the app is not code-signed. Click **More info**, then **Run anyway**. You can compare the file with `SHA256SUMS.txt` from the release, or [build it yourself](#build-from-source).
3. Settings opens. Choose an AI company, paste your key, click **Save and test my key**.
4. Use the browser window the app opened (your normal Chrome or Edge with its own profile, so log in to your sites once). Open a form, click on the page once, press **CapsLock**.

More details: [desktop/README.md](desktop/README.md).

### Chrome extension

1. Download `easy-fake-filler-extension-<version>.zip` from the [latest release](https://github.com/Ankitbhagat2062/easy-fake-filler/releases/latest) and unzip it (or clone this repository).
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and pick the folder that contains `manifest.json`.
3. Pin **Easy Fake Filler** to the toolbar.

## Set up the AI

1. Click the extension icon, then **AI settings** (desktop app: it opens by itself).
2. Choose a provider and create a key on its website. Free plans and limits change, so check the provider's page.
3. Paste the key, keep the suggested model (or click **Load models**), optionally fill in **About me**, then **Save and test my key**.

![Easy Fake Filler AI settings](docs/images/ai-settings.png)

## Privacy in short

- Your key stays on your computer and is sent **only** to the AI company you chose. The extension stores it in Chrome's local extension storage; the desktop app encrypts it with Windows.
- To get answers, the **questions on the page** and your **"About me"** text are sent to that AI company. Free plans may use submitted data, so keep private information out.
- There is no analytics, no tracking and no server run by this project.

Full details and how to report a problem: [SECURITY.md](SECURITY.md).

## Responsible use

This tool is for saving time on forms you are allowed to fill with automation: sign-ups, surveys, job and admissions applications, test data for developers. Do not use it to cheat on exams or graded work, or to break a website's rules; your school, employer and the sites you use set their own policies, and you are responsible for following them. AI answers can be wrong, so **always read what it filled in before you submit**.

## Known issues and history

- **1.0.1 and earlier: merged questions.** When one question was split across several boxes (for example "a) name and age, b) degree, c) job experience"), the AI only saw each box's short label and the page title. It sometimes answered something unrelated, such as the page's topic, or repeated the same answer in every box. Single questions and multiple choice worked fine. **Fixed in 1.0.2**: the AI now also receives the full question text printed above the boxes, the list of boxes, and which box it is answering. Please [open an issue](https://github.com/Ankitbhagat2062/easy-fake-filler/issues/new/choose) if you find a layout that still goes wrong, ideally with the page's HTML around the boxes.
- Very unusual page layouts (answers drawn on a canvas, or inside a cross-origin iframe) cannot be read.
- The Windows app is unsigned, so Windows SmartScreen warns on first run.
- Free AI models can be slow, rate-limited, or wrong.

More guides (settings, troubleshooting, FAQ, how it works): [docs/wiki](docs/wiki/Home.md). Release notes for every version: [docs/release-notes](docs/release-notes).

## Build from source

Extension: no build step. Load the repository folder in Chrome as described above.

Desktop app (Windows, Node.js 22 or newer):

```sh
cd desktop
npm install
npm start          # run it
npm run build      # makes the installer and the portable .exe in desktop/dist
```

You can also let GitHub build it: the release workflow builds the Windows app for every release.

## Project layout

```
manifest.json, background.js, popup.*, options.*   Chrome extension
common.js, filler.js, ai-filler.js, providers.js   page scripts shared by the extension and the desktop app
desktop/                                           Windows app (Electron)
practice-form.html                                 a form to try things on
docs/                                              images, guides and release notes
```

## Contributing

Bug reports, test pages and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Ankitbhagat2062. Third-party software included in the Windows app is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

The idea of one-click form filling was inspired by the open-source [Fake Filler](https://github.com/FakeFiller/fake-filler-extension) extension (MIT). Easy Fake Filler is an independent project and is not affiliated with it.
