# Changelog

## 8.1

- The save gets a backup copy in a second place of the browser part (IndexedDB). Every save carries a revision; at its start the game goes on with the newer of the two that is complete and undamaged. Rules, recovery behaviour, limits and tests: `../Game-Design/Save-Reliability-v8.1/README.md`.
- "Neu anfangen" notes itself (`endless-factory-reset`), so nothing from before it comes back.
- The game saves once at the end of its start and writes a second line into the phone's log: which save it went on with.
- Menu: a line about the backup copy.
- The number is 8.1 because the published apps accept only `number.number` and nothing fits between 0.8 and 0.9. Numbering goes on as 9.0, 9.1 …
- Rules, economy, look, save format (5) and the Android part are unchanged. No new permission.
- A first publishing run stopped in the new emulator check: after the network was switched back on, the check read the phone's log while the connection to the emulator was being set up again and got an old line. The game was right (it had loaded its save). The check now waits for the phone and reads again before it gives up. Nothing was published by that run.
- New: `web/saves.js`, `tests/saves.test.js` (in the workflow), `tests/backup.check.js` (also in `tests/packed.sh`), `tools/emulator-backup.sh`; the upgrade check restores from the copy inside the published apps.

## 0.8

- New screen: four sections, balances always on top, picture of the factory (`web/art.js`), messages after every action, optional introduction, setting for less movement. Audit and measurements: `../Game-Design/Experience-v0.8/README.md`.
- The stock on top also counts goods already delivered to an open contract and says why it rises or falls.
- "Nach Update suchen" and "Neu anfangen" moved into the menu at the top right. Players with a game from before 0.8 are told so once.
- Rules, economy, save format (5) and the Android part are unchanged. Settings are stored apart from the save (`endless-factory-settings`).
- Fixed, in every version so far: the game could start without seeing its save, as a new game, and lose what was done in that session (the old save came back at the next start). Chromium gives a page that asks for its storage too early an empty one. The game now waits for an answer from the browser before it touches its storage (`whenStorageIsReady` in `web/ui.js`). Found by a browser check that failed now and then; measurements in the Experience report.
- The game writes one line into the phone's log at every start: how long the start took and what it waited for.
- Until the game has started the page shows nothing. It is shown also when the start fails half way, as before.
- The emulator check now plays: introduction, buy a machine, open all sections, update button, restart. The upgrade check also runs with the published app of version 0.4, which is still on phones that only updated the game inside it.
- New checks: `tests/experience.check.js`, `tests/storage.check.js` (456 starts, each must see the save), `tests/packed.sh` (all browser checks with the game packed into one page). The emulator checks start the app 10 more times, as the new app and with this build as the game inside the published apps of 0.7 and 0.4; each start must show the save and must have waited for the browser's answer. The workflow can run with `test_only`: it builds and tests but publishes nothing.
- A first build of 0.8 was not published: the emulator check waited for a message that had already gone.
- The emulator checks never take an old description of the screen for the present one, and they read the motion setting from the picture of the screen: the browser part of the emulator does not report whether a box is ticked. A test-only run failed on that question before; the game itself was right.
- After publishing, a test-only run stopped in the check with the app of 0.4. With 0.8 as the published game that app fetches 0.8, which shows the note for players from before; the check did not close the note and then tapped a button that was scrolled out of sight. The game was right. The checks now wait for the page before they look for the note, make sure it closes, never tap what has no place on the screen, and move the page until the button lies in the middle. The check with the app of 0.4 now proves the way of such phones: the app fetches the published game and starts it in place of its own page, and the game must find the save of that page.

## 0.7

- Section "Unternehmen": four company stages and twelve achievements, without bonus. Thresholds: `../Game-Design/Company-v0.7/README.md`.
- Save format 5 in its own place (`endless-factory-save-5`). Formats 1 to 4 are read; older saves stay untouched.
- The stock on top now counts goods reserved for a contract and says how many are reserved. Before, it stayed at 0 while everything was reserved.
- Rules and economy are unchanged.

## 0.6

- Production contracts: ore or steel, three sizes, reservation, ranks. Formulas: `../Game-Design/Contracts-v0.6/README.md`.
- Save format 4 in its own place (`endless-factory-save-4`). Formats 1 to 3 are read; older saves stay untouched.
- Economy, offline limits and the Android part are unchanged.

## 0.5

- New economy, see `../Game-Design/Economy-v0.5/README.md`: machine prices of model D, ten research entries in three stages.
- Offline limit 2 h, with R00 4 h, R04 6 h, R09 8 h. The absence that ends with the update still counts up to 8 h.
- Save format 3 in its own place (`endless-factory-save-3`). Formats 1 and 2 are read; the old save stays untouched. Damaged saves are copied before anything is written.
- The game stays clear of the status and navigation bar (Android 15 and newer).
- The version is part of the name: "Endless Factory 5" in the game and under the icon.
- A downloaded version is only used after the player agrees; new answer "Nicht jetzt".
- New emulator check: the published app gets the new version in both ways and keeps its save.
- Removed `tools/simulate-economy.js`, replaced by `Economy-v0.5/final.js`.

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
