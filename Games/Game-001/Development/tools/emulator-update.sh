#!/usr/bin/env bash
# Proves the real update way: an app that thinks it is version 0.1 fetches the published version $1 by itself.
set -euo pipefail
cd "$(dirname "$0")/.."
want=$1
pkg=com.thelegi.endlessfactory
screen() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true; adb exec-out cat /sdcard/ui.xml 2>/dev/null > dist/ui.xml || true; }
fail() { echo "$1" >&2; echo 'Texts on the screen:' >&2; grep -oE 'text="[^"]+"' dist/ui.xml | head -20 >&2 || true
  echo 'App messages:' >&2; adb logcat -d -s EndlessFactory AndroidRuntime chromium | tail -30 >&2 || true; adb exec-out screencap -p > dist/update-failed.png || true; adb logcat -d -t 300 > dist/logcat.txt || true; exit 1; }
wait_for() { for _ in $(seq 1 30); do screen; if grep -qF -- "$1" dist/ui.xml; then return 0; fi; sleep 2; done; fail "Not on the screen: $1"; }
tap() { # taps the middle of the first element whose text contains $1 (any letter case)
  local xy
  xy=$(python3 - "$1" <<'PY'
import re, sys, xml.etree.ElementTree as E
for n in E.parse('dist/ui.xml').iter('node'):
    if sys.argv[1].lower() in (n.get('text') + ' ' + n.get('content-desc')).lower():
        a = list(map(int, re.findall(r'\d+', n.get('bounds')))); print((a[0] + a[2]) // 2, (a[1] + a[3]) // 2); break
PY
)
  [[ -n "$xy" ]] || fail "Nothing to tap: $1"
  adb shell input tap $xy
}
start() { adb shell am start -W -n "$pkg/.MainActivity" >/dev/null; }

adb install -r dist/EndlessFactory.apk
adb logcat -c
echo '1. Later: play on, the update comes with the next start, the save stays.'
start
wait_for "Neue Version $want"
tap 'Beim nächsten'
wait_for 'v0.1'
sleep 8
wait_for 'Noch eins kaufen'; tap 'Noch eins kaufen'
wait_for '2 Stück'
adb shell am force-stop "$pkg"
start
wait_for "v$want"
wait_for '2 Stück'
adb exec-out screencap -p > dist/update-done.png
echo '2. No internet: the downloaded version still starts.'
adb shell am force-stop "$pkg"
adb shell svc wifi disable; adb shell svc data disable
start
wait_for "v$want"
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
wait_for "v$want"
wait_for '2 Stück'
if adb logcat -d | grep -E "FATAL EXCEPTION|Process: $pkg"; then fail 'The app crashed.'; fi
echo "Update check passed: 0.1 -> $want."
