#!/usr/bin/env bash
# The way real players take: the published app in $1 with a running game gets this build,
# first as its own update inside the app, then as a new APK. The save must stay both times.
set -euo pipefail
cd "$(dirname "$0")/.."
old=$1
pkg=com.thelegi.endlessfactory
number=$(sed -n "s/^ *var VERSION = '\(0\.\)\{0,1\}\([0-9.]*\)';.*/\2/p" web/game-core.js)
source tools/emulator-lib.sh
adb root >/dev/null; sleep 3; adb wait-for-device
adb uninstall "$pkg" >/dev/null 2>&1 || true
adb install "$old"
adb logcat -c
start
sleep 8
wait_for 'Noch eins kaufen'; tap 'Noch eins kaufen'
wait_for '2 Stück'
sleep 6
adb shell am force-stop "$pkg"
files=/data/data/$pkg/files
adb push dist/EndlessFactory.game /data/local/tmp/game.update >/dev/null
owner=$(adb shell stat -c %u /data/data/$pkg | tr -d '\r')
adb shell "mkdir -p $files && cp /data/local/tmp/game.update $files/game.update && chown -R $owner:$owner $files && restorecon -R $files"
start
wait_for "Endless Factory $number"
wait_for '2 Stück'
adb exec-out screencap -p > dist/upgrade-in-app.png
echo "The published app starts version $number by itself, the save stays."
sleep 6
adb shell am force-stop "$pkg"
adb install -r dist/EndlessFactory.apk
start
wait_for "Endless Factory $number"
wait_for '2 Stück'
adb exec-out screencap -p > dist/upgrade-apk.png
echo 'The new app installs over the published one, the save stays.'
python3 - <<'PY'
# The game must lie between the phone's bars.
import re, subprocess, xml.etree.ElementTree as E
web = next(n for n in E.parse('dist/ui.xml').iter('node') if n.get('class') == 'android.webkit.WebView')
l, t, r, b = map(int, re.findall(r'\d+', web.get('bounds')))
h = int(subprocess.run(['adb', 'shell', 'wm', 'size'], capture_output=True, text=True).stdout.split('x')[-1])
print(f'Game from {t} to {b} on a screen of {h} pixels.')
assert t > 0 and b < h, 'the game lies under the bars'
PY
if adb logcat -d | grep -E "FATAL EXCEPTION|Process: $pkg"; then fail 'The app crashed.'; fi
echo 'Upgrade check passed.'
