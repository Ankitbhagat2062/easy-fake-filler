# Changelog

All notable changes to this project are written here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [1.0.2] - 2026-12-19

### Added
- **Windows desktop app** (first release). Press CapsLock (or another key) in the app's browser to fill the page with AI. Settings window with API key, wait before starting, pause between fields, answer length, "About me", browser path and start with Windows. Installer and single-file portable `.exe`, plus `SHA256SUMS.txt`.
- Open-source project files: MIT license, security policy, contributing guide, issue and pull request templates, third-party notices, release workflow and CI.
- Optional "pause between fields" support in the page script (used by the desktop app; has no effect in the extension unless set).

### Fixed
- **Merged questions.** When one question was split across several answer boxes (for example "a) name and age, b) degree, c) job experience"), the AI only received each box's own label plus the page title and placeholder, so it could answer something unrelated or repeat one answer in every box. The AI now also receives the question text printed above the boxes, the list of boxes under it, and which box it is answering. The same text-above-the-field fix applies to separately numbered questions and to multiple-choice questions whose question text sits outside the field's wrapper.

### Changed
- The AI instructions now treat the page title and placeholder text as background only, never as the topic of an answer, and tell the AI never to repeat one box's answer in another.

### Security
- The desktop app's page helper uses a one-time pass per fill and is removed afterwards.
- `.env` files and `results.jsonl` are git-ignored so keys and personal data are not committed by accident.

## [1.0.1]

- Answer short text boxes, multiple-choice questions and long written answers with an AI, using your own API key (Gemini, Groq, OpenRouter or a custom OpenAI-style service).
- Options page with provider, model list, "About me" and answer length.
- Keyboard shortcuts `Alt+Shift+F` (random fake data) and `Alt+Shift+A` (AI answers).
- **Known issue:** merged questions (one question, several boxes) were not answered reliably. Fixed in 1.0.2.

## [1.0.0]

- First version: fill form fields with random fake data.
