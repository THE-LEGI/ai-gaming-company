# Endless Factory Android Alpha 1 (APK build 2)

Isolated test package de.endlessfactory.alpha for Android 8+ with a current system WebView. Portrait. The only requested permission is INTERNET. The base is the offline 10G.1 HTML from 28102279e33e47c0884e174e98ecd71cc572996a. No production keys or storage. The Android package and the game have separate signing keys.

[APK](https://raw.githubusercontent.com/THE-LEGI/ai-gaming-company/alpha10p-android/Games/Game-001/Prototypes/Visual-001/alpha10p/EndlessFactory-Alpha.apk)

APK SHA-256 bb6a62da00b041bb08961ee54bcdcc6187e5553400854c1f11e55d17af6675e6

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
