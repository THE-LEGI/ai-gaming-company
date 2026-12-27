#!/usr/bin/env bash
# Proves the real update way: an app that thinks it is version 0.1 fetches the published version $1 by itself.
set -euo pipefail
cd "$(dirname "$0")/.."
want=${1#0.}   # players see 0.5 as "5"
pkg=com.thelegi.endlessfactory
source tools/emulator-lib.sh

adb install -r dist/EndlessFactory.apk
adb logcat -c
echo '0. Not now: the old version stays, also after the next start.'
start
wait_for "Neue Version $want"
tap 'Nicht jetzt'
adb shell am force-stop "$pkg"
start
wait_for "Neue Version $want"
tap 'Nicht jetzt'
wait_for 'Endless Factory 1'
adb shell am force-stop "$pkg"
echo '1. Later: play on, the update comes with the next start, the save stays.'
start
wait_for "Neue Version $want"
tap 'Beim nächsten'
wait_for 'Endless Factory 1'
sleep 8
wait_for 'Noch eins kaufen'; tap 'Noch eins kaufen'
wait_for '2 Stück'
adb shell am force-stop "$pkg"
start
wait_for "Endless Factory $want"
wait_for '2 Stück'
adb exec-out screencap -p > dist/update-done.png
echo '2. No internet: the downloaded version still starts.'
adb shell am force-stop "$pkg"
adb shell svc wifi disable; adb shell svc data disable
start
wait_for "Endless Factory $want"
wait_for '2 Stück'
echo '3. Button in the newest version: no update.'
bottom() { local size w h; size=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); w=${size%x*}; h=${size#*x}; for _ in 1 2 3 4 5; do adb shell input swipe $((w / 2)) $((h * 4 / 5)) $((w / 2)) $((h / 5)) 200; done; sleep 1; }
press_update() { bottom; wait_for 'Nach Update suchen'; tap 'Nach Update suchen'; }
press_update
wait_for 'Suche nicht möglich'
tap 'OK'
adb shell svc wifi enable; adb shell svc data enable
for i in 1 2 3 4 5 6; do
  sleep 5; press_update; sleep 4; screen
  if grep -qF 'Kein Update' dist/ui.xml; then break; fi
  if [[ $i = 6 ]]; then fail 'The button did not say that there is no update.'; fi
  tap 'OK'
done
echo '4. Button in an old version: finds the update, starts it at once, the save stays.'
adb shell pm clear "$pkg" >/dev/null
adb shell am force-stop "$pkg"
start
wait_for "Neue Version $want"
tap 'Beim nächsten'
sleep 8
wait_for 'Noch eins kaufen'; tap 'Noch eins kaufen'
wait_for '2 Stück'
press_update
wait_for "Neue Version $want"
adb exec-out screencap -p > dist/update-found.png
tap 'Jetzt starten'
wait_for "Endless Factory $want"
wait_for '2 Stück'
if adb logcat -d | grep -E "FATAL EXCEPTION|Process: $pkg"; then fail 'The app crashed.'; fi
echo "Update check passed: 0.1 -> $1."
