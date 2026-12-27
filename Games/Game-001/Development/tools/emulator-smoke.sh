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
# The page text only shows up here when Android exposes the WebView content, so these are hints, not gates.
dump() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb exec-out cat /sdcard/ui.xml > "dist/$1" || true; }
dump ui-top.xml
if grep -q 'Bergwerk' dist/ui-top.xml 2>/dev/null; then echo 'Machines are on the screen.'; else echo '::warning::Machine text was not found in the screen dump; look at the screenshots.'; fi
# The research section is further down: scroll by touch, then look again.
size=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); w=${size%x*}; h=${size#*x}
for i in 1 2 3; do adb shell input swipe $((w / 2)) $((h * 3 / 4)) $((w / 2)) $((h / 4)) 300; sleep 1; done
adb exec-out screencap -p > dist/screen-research.png
dump ui-research.xml
if grep -q 'Forschungslabor' dist/ui-research.xml 2>/dev/null; then echo 'Research is on the screen after scrolling.'; else echo '::warning::Research text was not found after scrolling; look at the screenshots.'; fi
if adb logcat -d | grep -E "FATAL EXCEPTION|Process: $pkg"; then echo 'The app crashed while scrolling.' >&2; exit 1; fi
echo 'Emulator check passed.'
