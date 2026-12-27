# Changelog

## 0.4

- The app fetches new game versions by itself (`GameUpdates.java`). They are signed with the owner's key; the app refuses anything else and falls back to the built-in version when a downloaded one does not start.
- Button "Nach Update suchen" at the bottom of the game: says whether there is a new version.
- When the phone is not online yet at the start, the app tries again after a few seconds.
- The app now needs the internet permission, for this only. The game still works offline.
- A save that cannot be read is set aside instead of being overwritten.
- No gameplay change.

## 0.3

- Added the research system: five permanent one-time purchases (R00 laboratory, R01 mining, R02 metallurgy, R03 trade, R04 industrialisation) with prerequisites.
- Research bonuses multiply with machine upgrades and apply to active and offline production alike.
- Save format 2 stores the bought research. Saves from 0.1 and 0.2 (format 1) load unchanged, with no research.
- New screen section "Forschung" with name, description, effect, price, prerequisite, status and progress 0/5 to 5/5.
- Rates below 100 now show up to two decimals (1,25 instead of 1,3).
- Added `tests/research.test.js`, research steps in `tests/ui.check.js`, and `tools/simulate-economy.js`.
- Machine prices, price growth, production rates, upgrade costs and the 8-hour offline limit are unchanged.

## 0.2

- Permanent signing key, emulator check and release workflow. One version source in `web/game-core.js`.
- No gameplay change.

## 0.1

- First prototype: mine, smelter and sales depot, buying and upgrading, autosave, offline production.
