# Endless Factory – Development

Prototype of Game-001. Concept: [../Concept/Concept.md](../Concept/Concept.md).

## What the prototype contains

- Three machines in one chain: mine (ore) → smelter (2 ore → 1 steel) → sales depot (steel → money).
- Two resources: ore and steel. Money is the currency.
- Per machine type: buy one more (price ×1.2 each) or upgrade (speed ×2, price ×4 each).
- Research (since 0.3): ten permanent one-time purchases, see below.
- Autosave every 5 seconds, after each purchase and when the app goes to the background.
- At the start the game waits for an answer from the browser before it reads its save (since 0.8, `whenStorageIsReady` in `web/ui.js`): a page that asks too early can be given an empty storage.
- Offline production, counted for at most 2 hours, with research 4, 6 or 8.
- No server, no ads, no purchases. Internet only for updates.
- Interface text is German only.

## Research

| Id | Name | Stage | Cost | Requires | Effect |
|---|---|---|---|---|---|
| R00 | Forschungslabor | 1 | 1,500 | – | Unlocks R01–R03. Offline limit 4 h. |
| R01 | Bergbau | 1 | 2,500 | R00 | Mine ×1.5 |
| R02 | Metallurgie | 1 | 10,000 | R00 | Smelter ×1.5 |
| R03 | Handel | 1 | 20,000 | R00 | +1 money per steel |
| R04 | Industrialisierung | 1 | 600,000 | R01, R02, R03 | All machines ×1.2. Offline limit 6 h. |
| R05 | Tiefbau | 2 | 1,000,000 | R04 | Mine ×1.2 |
| R06 | Hochofen | 2 | 1,500,000 | R04 | Smelter ×1.2 |
| R07 | Logistik | 2 | 1,500,000 | R04 | Depot ×1.2 |
| R08 | Edelstahl | 3 | 6,000,000 | R05, R06, R07 | +1 money per steel |
| R09 | Automatik | 3 | 12,000,000 | R08 | All machines ×1.2. Offline limit 8 h. |

Speed bonuses multiply with each other and with machine upgrades, money bonuses add up. Mining by hand is never changed. The definitions stand in `RESEARCH` in `web/game-core.js`; the German texts in `web/ui.js`.

## Contracts

Since 0.6, opened by R00. Rules in `CONTRACTS` in `web/game-core.js`, formulas and simulation in [Contracts-v0.6](../Game-Design/Contracts-v0.6/README.md).

## Company

Since 0.7. Stages and achievements in `COMPANY` and `ACHIEVEMENTS` in `web/game-core.js`, thresholds and simulation in [Company-v0.7](../Game-Design/Company-v0.7/README.md).

## Screen

Since 0.8. Pictures in `web/art.js`, screen in `web/ui.js`. Reasons and measurements in [Experience-v0.8](../Game-Design/Experience-v0.8/README.md).

## Layout

| Path | Content |
|---|---|
| `web/game-core.js` | Game rules and save format. No screen code. |
| `web/ui.js`, `web/index.html`, `web/style.css` | Screen, input, saving. |
| `web/art.js` | All pictures, drawn as SVG in code. |
| `tests/core.test.js` | Tests of the base rules. |
| `tests/research.test.js` | Tests of the research rules and of loading old saves. |
| `tests/contracts.test.js` | Tests of the contracts. |
| `tests/company.test.js` | Tests of company stages and achievements. |
| `tests/experience.check.js` | Browser check of sections, picture, messages, introduction, settings, small phones and the app of version 0.4 (needs Playwright). |
| `tests/ui.check.js` | Browser check of the real page (needs Playwright). |
| `tests/storage.check.js` | Opens the game 456 times in 38 tabs at once; every start must see the save. `WEB=<folder>` checks another build. |
| `tests/packed.sh` | All browser checks with the game packed into one page, the form an update has. |
| `android/` | Android app that shows the `web` folder in a WebView. |
| `tools/build-single.js` | Packs the game into one HTML file. |
| `tools/emulator-upgrade.sh` | Gives a published app this build, inside the app and as an APK; the save must stay, also over 10 more starts, and the game must lie between the phone's bars. Runs with the newest app and with the app of version 0.4. The app of 0.4 first fetches the published game by itself and starts it in place of its own page, as on phones that never installed a newer app; that game must find the save of the old page. |
| `tools/sign-apk.sh` | Signs the built app. |
| `tools/emulator-smoke.sh` | Starts the signed app in an emulator, plays it (introduction, motion setting, purchase, sections, update button, restart, 10 more starts that must show the save) and fails on a crash. |
| `tools/emulator-update.sh` | After publishing: an older app fetches the published version by itself and keeps the save, also over 5 more starts. |
| `tools/emulator-lib.sh` | Shared by the emulator checks: read the screen, wait for a text to come or go, tap a text that has a place on the screen, move the page to a button, read from the picture whether a box is ticked, start the app again and again and read what the game logged about its starts. |
| `RELEASE_NOTES.md` | Text of the next release, German, for players. |
| `CHANGELOG.md` | What changed in each version. |

All balance numbers are at the top of `web/game-core.js`.

## Commands

```
node --test tests/*.test.js
bash tests/gamefile.sh
node tests/ui.check.js
node tests/experience.check.js              # FONT=Roboto in front uses the font of Android phones
node tests/backup.check.js                  # ONLY=<part of a name> in front runs only those checks
node tests/storage.check.js
bash tests/packed.sh
node ../Game-Design/Economy-v0.5/final.js   # plays the economy
cd android && ./gradlew assembleRelease     # needs JDK 17, Android SDK 35, ANDROID_HOME set
bash tools/sign-apk.sh                      # writes dist/EndlessFactory.apk
```

The game also runs by opening `web/index.html` in a browser.

## Versions and download

- The version stands in one place: `VERSION` in `web/game-core.js`. The Android build and the release tag read it from there (0.2 → versionCode 2, 8.1 → 8001). Since 8.1 the numbers have the form N.P: the published apps accept only `number.number`, and 0.x cannot be used again.
- Every push to `main` that touches this folder runs the workflow `Endless Factory build`: rule tests, release build, signing, start in an Android emulator.
- When `VERSION` is higher than the last published one, the workflow publishes the release `endless-factory-v<version>` with the file `EndlessFactory.apk`. Player-facing notes come from `RELEASE_NOTES.md`.
- Fixed download link for the newest version: https://github.com/THE-LEGI/ai-gaming-company/releases/latest/download/EndlessFactory.apk
- The app updates itself since 0.4: on opening (at most every 10 minutes) it loads `EndlessFactory.game` from the newest release. That is the whole game as one page, signed by `tools/pack-game.sh`. It is used only after the player agrees: at once or at the next opening. "Nicht jetzt" keeps the old version.
- A new APK is only needed when the Android part changes. Raise `GameFile.SHELL` and the shell number in `tools/pack-game.sh` only when a page relies on something new in the app; older apps then keep their version.
- The button "Nach Update suchen" checks at once and always answers: new version, no update, or no connection. It only shows inside the Android app.
- Without internet the app retries after 3, 10, 20, 30, 60 and 120 seconds while it is open.
- A published version is not replaced. The owner can order it by starting the workflow by hand with `replace_version` set to that version; apps that already have it will not notice.
- To run only the update test, start the workflow by hand with `only_update_check`.
- To build and test without publishing, start the workflow by hand with `test_only`. It also prints the emulator pictures into the log (base64 between `PICTURE-START` and `PICTURE-END`). A push whose message contains `[skip ci]` starts nothing.
- Version 0.4 was the last app that had to be installed by hand. Phones that only updated the game since then still run that app, so every build is also checked inside it. It lets the page run under the phone's bars; the page keeps clear of them by itself (`under-bars` in `web/style.css`).
- After each publish the job `update-check` lets an app labelled 0.1 update itself in an emulator and checks that the save stays.
- That link follows the newest release of the whole repository. When a second game publishes releases here, each game needs its own link or repository.

## Signing

- Every published app is signed with one permanent key, so a new version installs over the old one and the save stays.
- The private key is the repository secret `ENDLESS_FACTORY_SIGNING_KEY` (base64 of the PKCS#8 key). It is never stored in the repository.
- The matching public certificate is `android/signing/release-cert.pem`. `tools/sign-apk.sh` refuses a key that does not match it.
- Without the secret the workflow signs with a throwaway key, tests, and publishes nothing.
- If the key is lost, a new one is needed and players must uninstall once (the save is lost).

## Known limits

- The emulator checks prove that the app installs, starts, can be played through its main steps and does not crash, on one Android version (15) and one screen (320×640). Touch feel, readability and battery use need a real phone.
- The browser checks (`ui.check.js`, `experience.check.js`, `backup.check.js`, `storage.check.js`, `packed.sh`) need Playwright and do not run in the workflow. They are run before every push.
- Since 8.1 the save has a backup copy in a second place of the app's browser part. Both lie in the app's own data: uninstalling, losing the phone or deleting the app's data takes both. More limits: `../Game-Design/Save-Reliability-v8.1/README.md`.
- A browser check that fails only sometimes is a finding, not noise: the storage problem of 0.1–0.7 showed itself that way.
- The only permission is internet access, for updates; `tools/sign-apk.sh` fails if another one appears.
- The name under the app icon belongs to the APK. After an update inside the app it still shows the number of the installed APK; the name inside the game is always right.
- Players on 0.3 or older must install the APK by hand once.
- The app id `com.thelegi.endlessfactory` can still be changed. It becomes permanent with the first store release.
