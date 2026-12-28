#!/usr/bin/env bash
# Runs the real signed app in an Android emulator: install, start, close, start again, then play. Fails on any crash.
set -euo pipefail
cd "$(dirname "$0")/.."
pkg=com.thelegi.endlessfactory
source tools/emulator-lib.sh
adb install -r dist/EndlessFactory.apk
fresh_log
# The game runs in the browser part of Android (WebView). Its version decides how a page gets its storage.
echo "This emulator: Android $(adb shell getprop ro.build.version.release | tr -d '\r'), $(adb shell dumpsys webviewupdate | grep -m1 -i 'current webview package' | sed 's/^ *//' | tr -d '\r')"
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
# Real play. Every step must be seen on the screen.
# (Messages that go away after two seconds are checked in tests/experience.check.js: reading the screen here takes longer than that.)
echo '1. The introduction is offered, can be started and can be left at any step.'
wait_for 'Zeig es mir'; tap 'Zeig es mir'
wait_for 'Schritt 1 von 6'
adb exec-out screencap -p > dist/play-introduction.png
tap 'Weiter' exact; wait_for 'Schritt 2 von 6'
tap 'Überspringen'
sleep 1; screen
if grep -qF 'Schritt 2 von 6' dist/ui.xml; then fail 'The introduction did not close.'; fi
echo '2. With the movement of the picture switched on, a mine is bought.'
# The game follows the phone: with the phone's animations off (as in this emulator) "Weniger Bewegung" is ticked at
# the first start. The check takes the tick away, so everything after this runs with the moving picture.
wait_for 'Menü'; tap 'Menü'; wait_for 'Weniger Bewegung'
scale=$(adb shell settings get global animator_duration_scale | tr -d '\r')
[[ $scale == 0 || $scale == 0.0 ]] && phone=ticked || phone=empty
before=$(box_state 'Weniger Bewegung')
[[ $before == unclear || $before == "$phone" ]] || fail "The game does not follow the phone: its animations are at \"$scale\", but \"Weniger Bewegung\" is $before."
if [[ $before != empty ]]; then tap 'Weniger Bewegung'; sleep 1; fi
after=$(box_state 'Weniger Bewegung')
echo "   The phone's animations are at \"$scale\". \"Weniger Bewegung\" was $before and is $after now."
[[ $after != ticked ]] || fail 'The movement could not be switched on.'
tap 'Schließen'
buy_mine
wait_for '2 Stück'
adb exec-out screencap -p > dist/play-factory.png
echo '3. Every section opens.'
tab 'Forschung'; wait_for 'Forschungslabor'; wait_for '0/10 erforscht'
adb exec-out screencap -p > dist/play-research.png
tab 'Aufträge'; wait_for 'Noch gesperrt'
adb exec-out screencap -p > dist/play-contracts.png
tab 'Unternehmen'; wait_for 'Kleinbetrieb'
adb exec-out screencap -p > dist/play-company.png
tab 'Fabrik'; wait_for '× 2'
echo '4. The update button in the menu reaches the app.'
wait_for 'Menü'; tap 'Menü'; wait_for 'Nach Update suchen'
adb exec-out screencap -p > dist/play-menu.png
still=$(box_state 'Weniger Bewegung')
[[ $still != ticked ]] || fail 'The movement is not switched on any more.'
echo "   \"Weniger Bewegung\" is still $still."
tap 'Nach Update suchen'
wait_for_any 'Kein Update' 'Suche nicht möglich'
tap 'OK'
echo "   The app answered: $seen."
echo '5. After a restart the mine is still there and the introduction is not offered again.'
sleep 6
adb shell am force-stop "$pkg"
start
wait_for '× 2'
adb exec-out screencap -p > dist/play-restart.png
if grep -qF 'Zeig es mir' dist/ui.xml; then fail 'The introduction was offered again.'; fi
echo '6. The game finds its save at every start.'
more_starts 10 '× 2'
if adb logcat -d | grep -F "Process: $pkg"; then fail 'The app crashed while playing.'; fi
echo 'Emulator check passed.'
