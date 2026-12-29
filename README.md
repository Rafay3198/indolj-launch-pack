# LaunchPack

Makes app icons, splash screens and store screenshots for a new brand, and exports them as ZIPs with the same folders, file names and sizes as `assets-bonfire-pizza` and `screenshots-bonfire-pizza`. Everything runs in the browser; images are never uploaded.

## Run

```sh
npm install
npm run dev        # open the printed address
npm run phone      # also reachable from a phone on the same Wi-Fi (open the Network address)
npm run build      # static site in dist/, can be hosted anywhere
```

Hosted over https, LaunchPack can be installed on a phone (Android: Install app; iPhone: Share, then Add to Home Screen). It then opens full screen and works offline.

## Test

```sh
npm test           # compares names and sizes with the Bonfire folders next to this project
npm run test:e2e   # real exports in a browser (first time: npx playwright install chromium)
```

The Bonfire folders are not in this repository. Without them, the comparison and browser tests are skipped.

## Change things

- **File names, sizes, logo placement:** `src/lib/manifest.ts`.
- **New screenshot template:** copy `src/templates/straight.ts`, return the phone positions for each of the five frames, and add it to the list in `src/templates/index.ts`. It then appears in the gallery.
- **LaunchPack logo:** replace `logo-launchpack.png` and run `node scripts/make-logo.mjs`.
- **Built-in footers:** replace `indoljcolorfooter.png` or `indoljwhitefooter.png` in this folder, keeping the name. Use a transparent PNG with no empty margin.

`node scripts/measure.mjs` prints the logo and footer positions in the Bonfire files.

Before committing, read the git rules in [CONTRIBUTING.md](CONTRIBUTING.md).
