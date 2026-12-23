# Building and Releasing

## Build the Windows app yourself
Needs Node.js 22+. Each system builds its own installers.
```
cd desktop
npm install
npm start            # run
npm run build:win    # Windows: Setup and Portable .exe into desktop/dist
npm run build:mac    # macOS: .dmg and .zip (Apple Silicon and Intel)
npm run build:linux  # Linux: .AppImage and .deb
```
`npm run sync` (runs automatically) copies the shared page scripts from the repository root into `desktop/inject`.

## Release (maintainer)
1. Set the same version in `manifest.json` and `desktop/package.json`; add a section to `CHANGELOG.md`.
2. Write the release notes in `docs/release-notes/vX.Y.Z.md`.
3. Push to `main`. The **Release** workflow creates the GitHub release for every notes file that has no release yet, attaches the extension zip, then builds the app on Windows, macOS and Linux machines at the same time and attaches the installers and one `SHA256SUMS.txt` (about 10 to 15 minutes). Watch it in the **Actions** tab.

If the upload fails, check Settings > Actions > General > Workflow permissions, then re-run: **Actions > Release > Run workflow**. Existing releases are skipped.
