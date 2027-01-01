# Endless Factory Android Alpha 1 (APK build 4, Dorf 3.1)

Isolated test package de.endlessfactory.alpha for Android 8+ with a current system WebView. Portrait. The only requested permission is INTERNET. The base is the offline 10G.1 HTML from 28102279e33e47c0884e174e98ecd71cc572996a. No production keys or storage. The Android package and the game have separate signing keys.

[APK](https://raw.githubusercontent.com/THE-LEGI/ai-gaming-company/alpha10p-performance-31/Games/Game-001/Prototypes/Visual-001/alpha10p/EndlessFactory-Alpha.apk)

APK SHA-256 e6fd1e1146b1c78c5a967b84c9c12bed5d05aa196ed25a966a93ef8f37db7005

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

Install over the previous Dorf APK. Same Android test certificate, package and save namespace. The Android versionCode is 4. Future APKs need versionCode 5 or higher. The HTML feed is unchanged. This patch targets only the bundled Dorf game. A separately installed newer HTML build takes precedence.

tools/optimize.py requires the exact Dorf 3 source. Static terrain samples are cached by site and exact coordinates with a 96 KiB typed array limit per site. The initial depth pass reuses its occluders. Water clipping paths are reused only at the identical transform. Candidate reflections and constant wave parameters are scoped to a site. Screen resolution, motion, simulation, view controls and quality levels stay unchanged.

From the build directory with Python Playwright and CHROME set, after building, use these commands.

    python tools/compare.py ../alpha10/EF-Alpha10G.html
    python tools/bench.py ../alpha10/EF-Alpha10G.html
    python tools/bench.py ../alpha10/EF-Alpha10G.html --fixed
    python tools/counts.py ../alpha10/EF-Alpha10G.html

48 matched RGBA hashes and simulation timestamps in software Chromium, 360 x 316 viewport. Five factory scenarios with four zoom settings plus two start village scenarios with two zoom settings, two snapshots each. A seeded demo fixture in tools/village.json provides the village objects. The packaged browser test also passed tab navigation, sawmill construction and reload. Android dexdump and apksigner passed, with no physical phone test.

Across 20 instrumented warm start village frames the counts for roadDist, occluders and transformed clip paths were respectively 3360/200/100 in build 3 and 40/20/0 here. These are counts of operations, not frame rates.

Alternating Chromium software renderer benchmark, fixed redraw median 24.0 to 20.3 ms. Synthetic advancing simulation median 19.35 to 20.15 ms and 25.35 to 27.1 ms in a repeat. These are script times from tight batches with occasional raster stalls. They do not show an overall speedup. Android performance remains unverified. For live callback intervals run python tools/live.py ../alpha10/EF-Alpha10G.html. A callback is not proof of a displayed frame.
