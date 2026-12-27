# Endless Factory – Development

Prototype of Game-001. Concept: [../Concept/Concept.md](../Concept/Concept.md).

## What the prototype contains

- Three machines in one chain: mine (ore) → smelter (2 ore → 1 steel) → sales depot (steel → money).
- Two resources: ore and steel. Money is the currency.
- Per machine type: buy one more (price ×1.15 each) or upgrade (speed ×2, price ×5 each).
- Research (since 0.3): five permanent one-time purchases, see below.
- Autosave every 5 seconds, after each purchase and when the app goes to the background.
- Offline production, counted for at most 8 hours.
- No server, no ads, no purchases. Internet only for updates.
- Interface text is German only.

## Research

| Id | Name | Cost | Requires | Effect |
|---|---|---|---|---|
| R00 | Forschungslabor | 500 | – | Unlocks R01, R02, R03. No bonus. |
| R01 | Bergbau | 250 | R00 | Automatic ore production ×1.25. |
| R02 | Metallurgie | 400 | R00 | Smelting throughput ×1.25. Still 2 ore per steel. |
| R03 | Handel | 500 | R00 | Money per sold steel 5 instead of 4. |
| R04 | Industrialisierung | 1,500 | R01, R02, R03 | Automatic throughput of all three machine types ×1.20. |

Bonuses multiply with each other and with machine upgrades. Mining by hand is never changed. The definitions stand in `RESEARCH` in `web/game-core.js`; the German texts in `web/ui.js`.

## Layout

| Path | Content |
|---|---|
| `web/game-core.js` | Game rules and save format. No screen code. |
| `web/ui.js`, `web/index.html`, `web/style.css` | Screen, input, saving. |
| `tests/core.test.js` | Tests of the base rules. |
| `tests/research.test.js` | Tests of the research rules and of loading old saves. |
| `tests/ui.check.js` | Browser check of the real page (needs Playwright). |
| `android/` | Android app that shows the `web` folder in a WebView. |
| `tools/build-single.js` | Packs the game into one HTML file. |
| `tools/simulate-economy.js` | Plays fixed strategies and prints the time to each research milestone. |
| `tools/sign-apk.sh` | Signs the built app. |
| `tools/emulator-smoke.sh` | Starts the signed app in an emulator and fails on a crash. |
| `RELEASE_NOTES.md` | Text of the next release, German, for players. |
| `CHANGELOG.md` | What changed in each version. |

All balance numbers are at the top of `web/game-core.js`.

## Commands

```
node --test tests/core.test.js tests/research.test.js
bash tests/gamefile.sh
node tests/ui.check.js
node tools/simulate-economy.js
cd android && ./gradlew assembleRelease     # needs JDK 17, Android SDK 35, ANDROID_HOME set
bash tools/sign-apk.sh                      # writes dist/EndlessFactory.apk
```

The game also runs by opening `web/index.html` in a browser.

## Versions and download

- The version stands in one place: `VERSION` in `web/game-core.js`. The Android build and the release tag read it from there (0.2 → versionCode 2, 1.4 → 1004).
- Every push to `main` that touches this folder runs the workflow `Endless Factory build`: rule tests, release build, signing, start in an Android emulator.
- When `VERSION` is higher than the last published one, the workflow publishes the release `endless-factory-v<version>` with the file `EndlessFactory.apk`. Player-facing notes come from `RELEASE_NOTES.md`.
- Fixed download link for the newest version: https://github.com/THE-LEGI/ai-gaming-company/releases/latest/download/EndlessFactory.apk
- The app updates itself since 0.4: on opening (at most every 10 minutes) it loads `EndlessFactory.game` from the newest release. That is the whole game as one page, signed by `tools/pack-game.sh`. The player starts it at once or gets it at the next opening.
- A new APK is only needed when the Android part changes. Raise `GameFile.SHELL` and the shell number in `tools/pack-game.sh` only when a page relies on something new in the app; older apps then keep their version.
- The button "Nach Update suchen" checks at once and always answers: new version, no update, or no connection. It only shows inside the Android app.
- Without internet the app retries after 3, 10, 20, 30, 60 and 120 seconds while it is open.
- A published version is not replaced. The owner can order it by starting the workflow by hand with `replace_version` set to that version; apps that already have it will not notice.
- To run only the update test, start the workflow by hand with `only_update_check`.
- After each publish the job `update-check` lets an app labelled 0.1 update itself in an emulator and checks that the save stays.
- That link follows the newest release of the whole repository. When a second game publishes releases here, each game needs its own link or repository.

## Signing

- Every published app is signed with one permanent key, so a new version installs over the old one and the save stays.
- The private key is the repository secret `ENDLESS_FACTORY_SIGNING_KEY` (base64 of the PKCS#8 key). It is never stored in the repository.
- The matching public certificate is `android/signing/release-cert.pem`. `tools/sign-apk.sh` refuses a key that does not match it.
- Without the secret the workflow signs with a throwaway key, tests, and publishes nothing.
- If the key is lost, a new one is needed and players must uninstall once (the save is lost).

## Known limits

- The emulator check proves that the app installs, starts twice and does not crash. Touch feel and readability need a real phone.
- The only permission is internet access, for updates; `tools/sign-apk.sh` fails if another one appears.
- Players on 0.3 or older must install 0.4 by hand once.
- The app id `com.thelegi.endlessfactory` can still be changed. It becomes permanent with the first store release.
