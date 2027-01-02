# Endless Factory Android Alpha 1 (APK build 9, Dorf 3.6)

Isolated test package de.endlessfactory.alpha for Android 8+ with a current system WebView. Portrait. The only requested permission is INTERNET. The base is the offline 10G.1 HTML from 28102279e33e47c0884e174e98ecd71cc572996a. No production keys or storage. The Android package and the game have separate signing keys.

[APK](https://raw.githubusercontent.com/THE-LEGI/ai-gaming-company/alpha10p-performance-36/Games/Game-001/Prototypes/Visual-001/alpha10p/EndlessFactory-Alpha.apk)

APK SHA-256 096d00251843c796eabd9c437fabc55fb537bc7ad536b6c64d9a2dc3f76de593

## Trial

Start offline, create a village, build, close and reopen. Check settings > Alpha 10G.1 · Updates online and offline. Opening the app can request the public GitHub manifest after eight seconds, with a ten-minute cooldown after success. No save is sent. The update needs Web Crypto, IndexedDB and localStorage. Export the save before switching. App data is device-local and can be lost when clearing storage or uninstalling.

Only signed HTML updates for this branch are supported. Android shell upgrades require a separately installed APK with a higher version code and the original Android key. Downloaded game code is trusted as fully as the bundled game. Review it before signing. An accepted update copies the current save to a separate namespace and retains the preceding build and its old save. Reverting discards access to newer progress. No automatic import from other apps. This version does not guarantee recovery from a game script that hangs on boot.

## Build from this directory

Python 3 with cryptography and Node 24. Keep the two distinct RSA test keys outside Git. Only the update public key belongs here. The private keys must be retained separately by the operator to preserve continuity.

    python tools/pack.py ../alpha10/EF-Alpha10G.html
    node tools/test.cjs ../alpha10/EF-Alpha10G.html
    python tools/build_apk.py "$ANDROID_ALPHA_KEY"
    python tools/verify.py

The small SDK-free builder emits binary XML, DEX and a v2 signing block. Local checks cover payload, checksums and signing, not Android platform verification. APK build 1 failed Android dexdump verification on the constructor (outs_size 6, registers_size 1). Build 2 uses one outgoing argument there. Verified with Android dexdump and apksigner. No device, emulator or live update test of build 2 yet.

## Update channel

Use a reviewed self-contained game at an immutable public commit. Preserve the save and UI hooks in channel.js. For example, with GAME pointing at the exact bytes from that commit and GAME_PATH relative to Visual-001, after building the baseline host above:

    python tools/pack.py "$GAME" --key "$UPDATE_ALPHA_KEY" --commit "$COMMIT" --path "$GAME_PATH" --build 2 --label "$LABEL" --notes "$NOTES"
    node tools/test.cjs "$GAME"

Increase the build for every publication. Check save transfer, rollback and offline restart on a test device. Publish only the reviewed channel/latest.json to alpha10p-android after authorization. No workflow or GitHub release required.

## Dorf build 3

Optional APK trial of the first five steps. The guarded UI patch in tools/clarity.py is applied to the exact original HTML before bundling. No changes to the economics, time steps, or save keys. Only the visible village section is prepared before the steelworks unlocks. Periodic early UI refreshes are limited to roughly two per second, with immediate updates on actions. No changes to the common Android game update feed. A future signed HTML update can replace this UI.

Offline Chromium test (Python Playwright, CHROME set to browser executable, run python tools/dorf_test.py after building) checks three viewport sizes, five village tabs, planning the sawmill and reloading the project. No physical phone test or full progression regression. Screenshots from the test in evidence/.

## Dorf 3.1 performance experiment

Install over the previous Dorf APK. Same Android test certificate, package and save namespace. The Android versionCode is 4. Superseded by Dorf 3.2. The HTML feed is unchanged. This patch targets only the bundled Dorf game. A separately installed newer HTML build takes precedence.

tools/optimize.py requires the exact Dorf 3 source. Static terrain samples are cached by site and exact coordinates with a 96 KiB typed array limit per site. The initial depth pass reuses its occluders. Water clipping paths are reused only at the identical transform. Candidate reflections and constant wave parameters are scoped to a site. Screen resolution, motion, simulation, view controls and quality levels stay unchanged.

From the build directory with Python Playwright and CHROME set, after building, use these commands.

    python tools/compare.py ../alpha10/EF-Alpha10G.html
    python tools/bench.py ../alpha10/EF-Alpha10G.html
    python tools/bench.py ../alpha10/EF-Alpha10G.html --fixed
    python tools/counts.py ../alpha10/EF-Alpha10G.html

48 matched RGBA hashes and simulation timestamps in software Chromium, 360 x 316 viewport. Five factory scenarios with four zoom settings plus two start village scenarios with two zoom settings, two snapshots each. A seeded demo fixture in tools/village.json provides the village objects. The packaged browser test also passed tab navigation, sawmill construction and reload. Android dexdump and apksigner passed, with no physical phone test.

Across 20 instrumented warm start village frames the counts for roadDist, occluders and transformed clip paths were respectively 3360/200/100 in build 3 and 40/20/0 here. These are counts of operations, not frame rates.

Alternating Chromium software renderer benchmark, fixed redraw median 24.0 to 20.3 ms. Synthetic advancing simulation median 19.35 to 20.15 ms and 25.35 to 27.1 ms in a repeat. These are script times from tight batches with occasional raster stalls. They do not show an overall speedup. Android performance remains unverified. For live callback intervals run python tools/live.py ../alpha10/EF-Alpha10G.html. A callback is not proof of a displayed frame.

## Dorf 3.2 Android trial

Install directly over Dorf 3 or 3.1. Same package, certificate and browser storage. Android versionCode 5, versionName 10G.1-3.2. Preserve certificate and increment the Android version code for the next trial. Bundled game only. No change to the shared update feed.

- Ported the background country and placement calculations from alpha10/world10.js at f76d88c to the pinned 10G.1 page. The worker uses the same scripts as the page. Unavailable worker or processing error falls back to the existing calculation. Placements for the starting village are resolved in sequence before normal saving begins. A pending manual placement guards against duplicate taps and a change of game.
- Reuse the camera centre result only for the same projection, target coordinates, design and mine hull. Pointer queries continue to use the original function. Skip redundant zoom control DOM writes. Retain two small sorted lists of ground tile coordinates keyed by view and scale. Skip river work only outside conservative bounds of the clip, still drawing the near layer.
- No new balance, art, calendar, simulation step or quality setting. A proposed correction to stop the machinery while the steelworks is closed changed four images and was excluded. The earlier stop flag behaviour remains.
- Chromium desktop software tests only. 48 matching canvas and timestamp samples across the seven scenarios versus Dorf 3. Upgrade smoke test using the Dorf 3 HTML under the same test origin retained an ongoing sawmill project. 54 camera hit comparisons and a pan succeeded. First harness attempt queried the iframe before it was ready. The harness now waits for EFWorldPage.
- Build with the commands above. Run python tools/upgrade32.py /path/to/old/out/index.html for migration, python tools/measure32.py /path/to/3.1/out/index.html for a smoke comparison. The first launch includes country placement. Longest browser main-thread task and time to ready are different metrics. Animation callbacks are not presented frames. Browser comparisons cannot establish device performance, battery life or thermal behaviour.

One sequential 360 x 740 Chromium comparison at device scale factor 2 produced the following numbers. New game, Dorf 3.1 to 3.2, longest observed browser task 7453 to 3614 ms, time to village with five objects 13.94 to 19.34 seconds. With Worker unavailable 3.2 reached the same placements in 16.55 seconds with a longest task of 7629 ms. 6.5 seconds of callbacks after startup, 33.81 to 31.31 callbacks/s, p95 interval 50 ms for both, worst 100 to 200 ms. Single samples, no sustained performance win established. Keep optional until measured on Android.

## Dorf 3.3 Android trial

Install directly over a Dorf test APK with the same certificate. Version code 6, version name 10G.1-3.3. Keep the existing app and its data when updating. This is an APK update to the bundled game. An independently installed game feed can override the bundled page.

- Background world preparation now uses selected geometry optimizations from feature/alpha10g4-performance. Retains the 10G.1 game rules, placement search caps and save format. Bounded caches reuse projection work for leaves and ground height. Skip offscreen foreground queries.
- Settings > Leistung reports recent animation callback intervals locally. Reset the measurement after startup. It counts callbacks and can include pauses. It cannot measure actual screen deliveries.
- Dorf-Turbo is optional and off by default. It reuses stable foreground layers while the camera is stationary. Resolution stays the same. Intermediate compositing can slightly change edge colours. Up to 3 MiB additional foreground pixel buffers per land view. Falls back to direct drawing without OffscreenCanvas.
- Run python tools/dorf33.py from this directory after building, with CHROME set to Chromium. Desktop software Chromium 360 x 740, scale factor 2, same start village after reload, four consecutive samples of about 5.2 seconds. Off 28.8, on 36.6, on 38.0, off 25.7 animation callbacks per second. 95th percentile intervals about 67 ms off and 50 ms on. Worst single pauses between 200 and 250 ms, including 250 ms with Turbo. Short test, no physical Android measurements. No guarantee of sustained frame rate or of shorter individual stalls.
- Smoke tests passed for the previous Dorf 3 save with a sawmill under construction, 54 camera hit comparisons, drag, Turbo persistence through reload, and return to normal mode. APK v2 signature verified with apksigner.

## Dorf 3.4 lighting correction

Version code 7. A sudden change of darkness above 0.42 between draws invalidates old tiles and replaces the fallback map immediately. Applies to both terrain renderers. Rebuilding the overview at that moment can add a pause. No changes to the game rules or save format.

Run python tools/night.py after preparing out/fast.html with tools/pair.py. The test samples ten vertical strips in the terrain layer during a pan right after a day/night switch and compares with the settled view. In 3.3 the maximum difference in strip average green was 96 in the regular renderer and 95 with dynamic detail. This is a desktop Chromium diagnostic, not a physical phone test.
The largest difference after the fix was 1 in both modes.

## Dorf 3.5 mobile trial

Version code 8. The initial camera uses 78% below 380 CSS pixels and 65% elsewhere. Maximum zoom is 200%, above the building inspection threshold. Small conifers use fewer branch tiers. No economy changes.

Settings > Leistung > Bildautomatik is enabled by default, stored separately from saves. Two successive 2.5 s windows below 27 drawn frames/s allow a drop in world canvas resolution from 100% to 84%, then 68% on a later sustained slowdown. Recovery requires six windows above 46 per second per step. A 6.5 second cooldown follows a change. Skips manual low quality, gestures, gliding and camera animations. Menus are independent. Changing resolution can briefly stall or soften the world. The optional Dorf-Turbo setting is separate.

Run tools/mobile_test.py for injected timing and camera checks, tools/mobile_ui.py for touch settings, tools/upgrade32.py with a prior shell for migration, tools/mobile_bench.py with the 3.4 out/fast.html for a short desktop diagnostic. The previous pixel comparisons have different camera and detail expectations.

Desktop software Chromium in a single night village at 360 x 316, median per frame over five batches of 12 draws including readback. 3.4 29.0 ms, wider 3.5 33.0 ms at full resolution, wider 3.5 18.9 ms at 68%. Landscape buffers reported 25.8, 25.8, 28.1 MiB respectively. Not a phone benchmark. Actual FPS, sustained load, memory pressure and thermal behaviour on Galaxy A54 5G are unverified.

## Dorf 3.6 launch and local landscape storage

Android version code 9. Install over 3.5 using the same test app and certificate. The loading illustration and activity bar remain visible until the bundled game reports a populated scene or needs input. The indicator shows activity, not an estimated percentage. After 20 seconds the player may dismiss the cover manually. Android can suspend the app if it is sent to the background.

IndexedDB ef-dorf-land holds disposable landscape data in four bounded slots for the procedural plan, surrounding terrain objects and two vegetation layouts. Keys include generation inputs and layout where applicable. A checksum catches accidental damage. On missing, stale or unreadable cache data the original generator runs. Bump the stamp in tools/localmap.js when changing generator, footprint or vegetation rules. The save remains the authority for buildings and production. No storage permission, removable card, cloud service or new dependency. The cache is not a backup. A saved village can provide its footprint before the first render, avoiding a redundant empty scene.

After building, run python tools/launch_test.py and repeat with --alpine. Run python tools/upgrade32.py with the 3.5 shell for the migration test. Tests use desktop Chromium. One original-world session took 15.9 s to create a new village and 3.7 s to reopen it. A later reopen with the cache unavailable took 5.4 s. Different work and timing variability prevent interpreting these numbers as a guaranteed speedup. No Galaxy A54 measurements or full game regression.
