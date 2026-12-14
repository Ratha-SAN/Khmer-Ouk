# KhmerOuk

## Licence

All rights reserved. © 2026 Ouk Khmer. See [LICENSE](LICENSE): the code, art, models, sounds and text may not be copied,
modified or hosted without written permission. Third-party components (three.js, React, Firebase, Noto Sans Khmer, the pixelfx skill) keep
their own licences.

## Removing a feature

Players keep what the game saved on their devices (save slots, settings, a profile's default theme, cached files), so a
removal has to leave nothing behind that breaks:

1. A removed theme: delete it from `THEMES`, the `#themeSel` options, `THEME_CATEGORIES` and `THEME_MUSIC_TRACK`. Saved
   games and profiles that name it open in Classic Wood by themselves (`knownThemeKey` in `index.html`).
2. A removed setting stored in `localStorage`: add its key to `RETIRED_STORAGE_KEYS` in `index.html`.
3. Removed files: nothing to do; each new version gets a fresh service-worker cache (`sw.js`), so old files are dropped.
4. Bump `APP_VERSION` and say in the new What's New entry what was taken out and which versions had it (the removed
   feature's own entries can then go).
5. Run the check: `node tools/checks/saved-data.js` (how to run it is at the top of the file).

## Upgrading three.js

1. Change the version in `index.html` (the import map and the `modulepreload` links; all must match).
2. Read three.js's migration guide (github.com/mrdoob/three.js/wiki/Migration-Guide) for every version in between.
3. Run `node tools/checks/three-version.js`, then `bash tools/promo/setup.sh` (it fetches the version `index.html`
   names) and `node tools/checks/saved-data.js`.
4. Compare every theme before and after: lighting changes in three.js show up as boards that are suddenly lighter or
   darker (the 0.160 -> 0.187 upgrade needed `syncSceneEnvironment` for exactly that).
5. Look at the pieces' shadows close up too (a phone-sharp screenshot, zoomed in): sharper shadow filtering can
   reveal shadow-bias artefacts, like the hollow ring the flat pawns cast in Realistic Wood after that upgrade.
