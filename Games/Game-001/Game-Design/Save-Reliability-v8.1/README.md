# Endless Factory 8.1 – save reliability

Assignment: "ENDLESS FACTORY – v0.8.1 SAVE RELIABILITY". Gameplay, economy, look, save format (5) and the Android part are unchanged.

## The version number is 8.1, not 0.8.1

Every published app (0.4 to 0.8) accepts a game only when its version has the form `number.number` and is higher than the one it runs (`GameFile.code`: major × 1000 + minor). "0.8.1" would be refused by all of them, and no number of that form lies between 0.8 and 0.9. So this release is **8.1**: every app accepts it, players see "Endless Factory 8.1".

Consequence: the numbering goes on as `N.P`. What was planned as "v0.9" is 9.0, a correction to it 9.1. Numbers that start with "0." cannot be used again.

## How it works

| | Save | Backup copy |
|---|---|---|
| Place | storage of the page (localStorage), key `endless-factory-save-5` | database of the browser (IndexedDB) `endless-factory-backup`, store `saves`, key `game` |
| On the phone | `app_webview/Default/Local Storage` | `app_webview/Default/IndexedDB` |
| Content | the save text | `{ format: 1, text, sum, settings }`: the same save text, its fingerprint, the settings |

- Both are written at every save (every 5 seconds, after every purchase, when the app goes to the background).
- **Revision.** Every save carries `revision: { game, generation, number }`. `game` is a random name of this game, `number` counts its saves, `generation` is 0 or the time of the last "Neu anfangen". Older versions ignore the field.
- **Which is newer** (`Saves.order`): the later generation; inside one game the higher number; where revisions say nothing (a save from before 8.1, or two different games of one generation) the one with more progress.
- **At the start** (`Saves.choose`) the game goes on with the newer of the two that is complete and undamaged. The copy is used only when its fingerprint matches, it carries a revision and the game reads it without having to repair a value.
- **Writing the copy** is one all-or-nothing step that first reads what is there. The copy is replaced only by a save that is at least as new. A game with a damaged value is never sent. A game that has not yet seen the copy in this start does not write to it.
- **"Neu anfangen"** starts a game of a later generation and notes it in `endless-factory-reset`. A copy from before that is never used, and saves of older versions are not read again (they stay untouched).
- The start waits at most 2 seconds for the copy. If it comes later, the running game compares itself with it then.
- A store that fails is asked again less and less often (twice at once, then after 5, 10, 20 … seconds, at most every 5 minutes); one that does not answer is asked only once. The save itself never waits for the copy.
- Code: `Development/web/saves.js` (rules, no screen access), `Development/web/ui.js` (section "The save lies in the storage of the page").

## Recovery behaviour

| Found at the start | The game goes on with | The player sees |
|---|---|---|
| Save missing, copy good | copy; save is written back; settings come back too | "Spielstand wiederhergestellt" with the time of the copy |
| Save unreadable or with a damaged value, copy good | copy; the bad text is kept as `endless-factory-save-unreadable` | the same message |
| Save is another game with less progress, copy good | copy; the other game is kept as a text | the same message |
| Save older than the copy (same game) | copy | nothing: no damage, only a save that did not reach the disk |
| Save from before a reset, copy from after | copy (the new game) | nothing |
| Copy missing, unusable or older | save; a new copy is written | nothing |
| Save damaged, no good copy | repaired save, as before 8.1 | nothing |
| Neither | save of an older version if there is one (not after a reset), else a new game | as before 8.1 |

The menu shows "Sicherungskopie um HH:MM:SS" or "Sicherungskopie ist hier nicht möglich". The game writes one more line into the phone's log at every start: which save it went on with and what the copy was.

## Limits

- **No protection against uninstalling the app, losing the phone, "Daten löschen" in the Android settings or any deletion of the whole app storage.** Both places lie inside the app's own data.
- Both places belong to the same browser part of Android. They are separate databases in separate folders; a fault that hits the whole browser data hits both.
- Android may delete the copy when the phone runs out of space. The game then makes a new one from the save.
- A reset made in an older version of the game is unknown to the copy: 8.1 would bring the richer copy back. This can only happen when an app falls back to its built-in older page.
- After "Neu anfangen": if the copy could not be written and the whole page storage is lost afterwards, the copy from before the reset is all that is left and is used.
- A save changed by hand loses against a newer copy.
- A backup database of another make (other version or without the store) is left alone; the game then runs without a copy.
- The copy is as old as the last save, at most about 5 seconds.
- A native file written by the Android part would be a third place but needs a new APK installed by hand. Not done here.

## Facts about the browser part (Chromium 124 sources)

- Android WebView writes localStorage to the disk about 1 second after the page wrote it (`kEnableAggressiveDOMStorageFlushing` in `aw_main_delegate.cc`). An app killed inside that second loses that save. The copy is usually on its way earlier, so it also narrows this gap.
- WebView has no file system API (`kDisableFileSystem`). IndexedDB is the independent mechanism that exists without changing the app.
- IndexedDB cannot be asked "too early" like localStorage (the problem fixed in 0.8): its requests are ordered after the page is in place.

## Tests

| Required test | Where |
|---|---|
| Missing primary save | `tests/backup.check.js`, `tests/saves.test.js`, emulator (`tools/emulator-backup.sh`, `tools/emulator-upgrade.sh`) |
| Corrupted primary save | `backup.check.js` (3 unreadable, 4 damaged forms, damaged without a copy), `saves.test.js` |
| Corrupted backup | `backup.check.js` (12 forms, each with and without a save; empty store; two foreign databases), `saves.test.js` (19 bad records); emulator: copy removed |
| Interrupted save | `backup.check.js`: copy write cut off; save lost but copy written; page closed 20 times while saving; `saves.test.js`: cut-off visit |
| Intentional reset | `backup.check.js` (5 losses after a reset, cancel), emulator |
| Migration from previous versions | `backup.check.js` (0.8 save, formats 1–4), `saves.test.js`, emulator upgrade checks from the published apps |
| Offline startup | `backup.check.js` (no request leaves the page), emulator in airplane mode |
| In-app update | emulator: `emulator-upgrade.sh` (game replaced inside the published apps, then restore from the copy there), `emulator-update.sh` |
| Android emulator | `emulator-smoke.sh`, `emulator-backup.sh`, `emulator-upgrade.sh` ×2, `emulator-update.sh` |

Also checked: copy arrives late or never, store fails and recovers, no database at all (3 ways), two pages at once, a running game that turns damaged, the real 0.8 page reading an 8.1 save and back.

The browser check was itself checked: 25 faults were built into the game one at a time; it noticed 24. The one left is a guard that the game cannot reach by design (a save without a revision is never sent to the copy).

## Results

Local, 2026-12-28 (Chromium 159 with Playwright; Node 22):

- Rule tests: 64 of 64 pass (16 of them in `saves.test.js`).
- `backup.check.js`: 62 checks pass, with the folder and with the game packed into one page.
- `ui.check.js`, `experience.check.js` (48 phones), `storage.check.js` (0 of 456 starts without the save), `packed.sh`, `gamefile.sh`: pass.
- The real 0.8 page reads an 8.1 save, writes it without a revision, and 8.1 goes on with it as the same game.

Android emulator (GitHub run 27, test only, commit 4be4596; Android 15, WebView 124.0.6367.219, signed with the owner's key):

- `emulator-smoke.sh`: passed.
- `emulator-backup.sh`: passed. Save folder removed → "Spielstand wiederhergestellt", 2 mines, settings back, the next start ordinary; the same in airplane mode; copy folder removed → the save goes on and a new copy is made (proved by removing the save again); after "Neu anfangen" and a removed save the old factory does not come back; both removed → a new game.
- `emulator-upgrade.sh` with the published app of 0.8 and of 0.4: 8.1 as the game inside the old app keeps the save, 10 more starts each see it, and after the save folder was removed it went on with its copy there too. Then the new app installed over it, the save stayed.
- The copy was read 15 to 156 ms after the page asked for it; no start had to go on without it.

Not tested: a real phone. Real damage to the storage files was imitated by removing folders and, in the browser, by changing what they hold.

The results of the publishing run are in `Development/CHANGELOG.md` only if something differed.


## Publishing (2026-12-28)

- Run 28 (commit bd1c316): failed in the new backup check on the emulator, step 4. Cause: the test read the log while the
  emulator was reconnecting after flight mode and got an old line; the game had logged the correct result. Test script
  corrected (b199524). Nothing was published.
- Run 29, first attempt (commit b199524): the emulator dropped the connection in the old, unchanged start check (exit code
  255, no message). Not caused by the game. Nothing was published.
- Run 29, second attempt: all jobs passed. Emulator Android 15: start check, backup check (6 steps), upgrade from the
  published 0.8 app and from 0.4 including a restore from the copy, then the update check 0.1 → 8.1.
- Release `endless-factory-v8.1`, published 2026-12-28 10:36 UTC, marked latest. Verified after publishing: versionCode
  8001, versionName 8.1, only permission INTERNET, signer certificate SHA-256
  82b85ec184f37f8689b115439356fa0c18b1fe4d5786a7245a653b7011445bed (unchanged), checksums of APK and `.game` match
  `SHA256SUMS.txt`.
- Not tested on a physical phone.
