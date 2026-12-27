# Endless Factory – Development

Prototype v0.1 of Game-001. Concept: [../Concept/Concept.md](../Concept/Concept.md).

## What v0.1 contains

- Three machines in one chain: mine (ore) → smelter (2 ore → 1 steel) → sales depot (steel → money).
- Two resources: ore and steel. Money is the currency.
- Per machine type: buy one more (price ×1.15 each) or upgrade (speed ×2, price ×5 each).
- Autosave every 5 seconds, after each purchase and when the app goes to the background.
- Offline production, counted for at most 8 hours.
- No server, no internet permission, no ads, no purchases.
- Interface text is German only.

## Layout

| Path | Content |
|---|---|
| `web/game-core.js` | Game rules and save format. No screen code. |
| `web/ui.js`, `web/index.html`, `web/style.css` | Screen, input, saving. |
| `tests/core.test.js` | Tests of the rules. |
| `tests/ui.check.js` | Browser check of the real page (needs Playwright). |
| `android/` | Android app that shows the `web` folder in a WebView. |
| `tools/build-single.js` | Packs the game into one HTML file. |

All balance numbers are at the top of `web/game-core.js`.

## Commands

```
node --test tests/core.test.js
node tests/ui.check.js
cd android && gradle assembleDebug     # needs JDK 17, Android SDK 35, build-tools 35.0.0, ANDROID_HOME set
```

The game also runs by opening `web/index.html` in a browser.

## Known limits

- The APK was built and inspected, but not yet run on a phone or emulator.
- `assembleDebug` signs with a throwaway key. A build from another machine cannot be installed over it; uninstall first (this deletes the save).
- The app id `com.thelegi.endlessfactory` can still be changed. It becomes permanent with the first store release.
