#!/usr/bin/env bash
# Runs the real signed app in an Android emulator: install, start, close, start again. Fails on any crash.
set -euo pipefail
cd "$(dirname "$0")/.."
pkg=com.thelegi.endlessfactory
source tools/emulator-lib.sh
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
if grep -F "Process: $pkg" dist/logcat.txt; then echo 'The app crashed.' >&2; exit 1; fi
# Real play: buy a machine, visit every section, close, start again. Every step must be seen on the screen.
wait_for 'Bergwerk'
no_intro
buy_mine
wait_for '2 Stück'
wait_for 'Du hast jetzt 2.'
adb exec-out screencap -p > dist/play-factory.png
echo 'A mine was bought and the game says so.'
tab 'Forschung'; wait_for 'Forschungslabor'; wait_for '0/10 erforscht'
adb exec-out screencap -p > dist/play-research.png
tab 'Aufträge'; wait_for 'Noch gesperrt'
adb exec-out screencap -p > dist/play-contracts.png
tab 'Unternehmen'; wait_for 'Kleinbetrieb'
adb exec-out screencap -p > dist/play-company.png
echo 'All sections open.'
sleep 6
adb shell am force-stop "$pkg"
start
wait_for '2 Stück'
if grep -qF 'Nein danke' dist/ui.xml; then fail 'The introduction was offered again.'; fi
echo 'After a restart the machine is still there and the introduction stays away.'
if adb logcat -d | grep -F "Process: $pkg"; then fail 'The app crashed while playing.'; fi
echo 'Emulator check passed.'
