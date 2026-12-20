# Building and Releasing

## Build the Windows app yourself
Needs Windows and Node.js 22+.
```
cd desktop
npm install
npm start        # run
npm run build    # Setup and Portable .exe into desktop/dist
```
`npm run sync` (runs automatically) copies the shared page scripts from the repository root into `desktop/inject`.

## Release (maintainer)
1. Set the same version in `manifest.json` and `desktop/package.json`; add a section to `CHANGELOG.md`.
2. Write the release notes in `docs/release-notes/vX.Y.Z.md`.
3. Push to `main`. The **Release** workflow creates the GitHub release for every notes file that has no release yet, attaches the extension zip, then builds the Windows installer, the portable `.exe` and `SHA256SUMS.txt` and attaches them (about 10 minutes). Watch it in the **Actions** tab.

If the upload fails, check Settings > Actions > General > Workflow permissions, then re-run: **Actions > Release > Run workflow**. Existing releases are skipped.
