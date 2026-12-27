#!/usr/bin/env bash
# Runs the real signed app in an Android emulator: install, start, close, start again. Fails on any crash.
set -euo pipefail
cd "$(dirname "$0")/.."
pkg=com.thelegi.endlessfactory
adb install -r dist/EndlessFactory.apk
adb logcat -c
alive() { adb shell pidof "$pkg" >/dev/null || { echo "The app is not running ($1)." >&2; adb logcat -d -t 200 >&2; exit 1; }; }
adb shell am start -W -n "$pkg/.MainActivity"
sleep 20
alive 'first start'
adb exec-out screencap -p > dist/screen-first-start.png
adb shell am force-stop "$pkg"
adb shell am start -W -n "$pkg/.MainActivity"
sleep 10
alive 'second start'
adb exec-out screencap -p > dist/screen-second-start.png
adb logcat -d > dist/logcat.txt
if grep -E "FATAL EXCEPTION|Process: $pkg" dist/logcat.txt; then echo 'The app crashed.' >&2; exit 1; fi
# The page text only shows up here when Android exposes the WebView content, so this is a hint, not a gate.
adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb exec-out cat /sdcard/ui.xml > dist/ui.xml || true
if grep -q 'Bergwerk' dist/ui.xml 2>/dev/null && grep -q 'Forschung' dist/ui.xml; then echo 'Game text is on the screen (machines and research).'; else echo '::warning::Game text was not found in the screen dump; look at the screenshots.'; fi
echo 'Emulator check passed.'
