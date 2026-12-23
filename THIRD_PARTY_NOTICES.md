# Third-party notices

Easy Fake Filler itself is released under the [MIT license](LICENSE). The desktop app (Windows, macOS, Linux) bundles the following open-source software. Each is used under its own license; the full license texts ship with the software (the Electron and Chromium licenses are included next to the `.exe` as `LICENSE.electron.txt` and `LICENSES.chromium.html`).

## Bundled runtime

| Software | License |
|---|---|
| [Electron](https://www.electronjs.org/) | MIT |
| [Chromium](https://www.chromium.org/) (inside Electron) | BSD-3-Clause and others, see `LICENSES.chromium.html` |
| [Node.js](https://nodejs.org/) (inside Electron) | MIT and others |

## JavaScript libraries (desktop app)

The Chrome extension itself uses no third-party libraries.

| Package | Version | License |
|---|---|---|
| @puppeteer/browsers | 3.3.3 | Apache-2.0 |
| ansi-regex | 6.6.0 | MIT |
| ansi-styles | 6.2.3 | MIT |
| chromium-bidi | 157.0.8090-0 | Apache-2.0 |
| cliui | 9.0.1 | ISC |
| devtools-protocol | 0.0.1756183 | BSD-3-Clause |
| emoji-regex | 10.6.0 | MIT |
| escalade | 3.2.0 | MIT |
| get-caller-file | 2.0.5 | ISC |
| get-east-asian-width | 1.7.0 | MIT |
| mitt | 3.0.1 | MIT |
| modern-tar | 0.8.7 | MIT |
| node-gyp-build | 4.8.4 | MIT |
| puppeteer-core | 26.3.0 | Apache-2.0 |
| string-width | 7.2.0 and 8.3.0 | MIT |
| strip-ansi | 7.2.0 | MIT |
| typed-query-selector | 2.12.4 | MIT |
| uiohook-napi | 1.5.5 | MIT |
| webdriver-bidi-protocol | 1.0.2 | Apache-2.0 |
| wrap-ansi | 9.0.2 | MIT |
| ws | 8.23.3 | MIT |
| y18n | 5.0.8 | ISC |
| yargs | 18.2.1 | MIT |
| yargs-parser | 22.0.1 | ISC |
| zod | 4.6.7 | MIT |

The list covers the production dependencies of the desktop app at the time of release. Packages marked Apache-2.0 (for example puppeteer-core) require that their notices are kept, which they are.
