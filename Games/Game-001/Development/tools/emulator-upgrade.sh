#!/usr/bin/env bash
# The ways real players take to this build. $1 is an app that is already published, $2 a short name for it.
#  1. The game inside that app is replaced by this build: the app's own update. The app itself stays the old one.
#  2. This build's app is installed over it.
# The save must stay both times, the update button must answer, and the game must never lie under the phone's bars.
# "offers-update" as $3: the app is older than the newest published game. It then offers that game first, and players take
# it: the app replaces the page inside the same window. With the app of version 0.4 this is the owner's phone. That app
# lets the page run under the phone's bars, and the page has to keep clear of them by itself.
set -euo pipefail
cd "$(dirname "$0")/.."
old=$1
name=$2
offers=${3:-}
pkg=com.thelegi.endlessfactory
number=$(sed -n "s/^ *var VERSION = '\(0\.\)\{0,1\}\([0-9.]*\)';.*/\2/p" web/game-core.js)
source tools/emulator-lib.sh
adb root >/dev/null; sleep 3; adb wait-for-device
adb uninstall "$pkg" >/dev/null 2>&1 || true
adb install "$old"
fresh_log
start
if [[ $offers == offers-update ]]; then
  wait_for 'Neue Version'
  # The old page saves every five seconds. After this wait it has saved, so the fetched game must find a save.
  sleep 8
  tap 'Jetzt starten'
  # The fetched game says in the log that it has started (since 0.8). With a save from before 0.8 it shows the note
  # about the new screen, without one the offer for new players.
  fetched=
  for _ in $(seq 1 30); do
    fetched=$(adb logcat -d | grep -oE 'Endless Factory [0-9.]+ started after [^"]*' | tail -1 || true)
    if [[ -n "$fetched" ]]; then break; fi
    sleep 2
  done
  [[ -n "$fetched" ]] || fail 'The fetched game did not say that it started.'
  wait_for_any 'Neue Ansicht' 'Neu hier?'
  adb exec-out screencap -p > "dist/upgrade-$name-fetched.png"
  [[ $seen == 'Neue Ansicht' ]] || fail 'The fetched game did not find the save of the page before: it started as a new game.'
  echo "$name: the published app fetched the newest published game and started it in place of its own page."
  echo "   $fetched. It found the save of the page before."
fi
sleep 8
no_intro
buy_mine
wait_for '2 Stück'
sleep 6
adb shell am force-stop "$pkg"
files=/data/data/$pkg/files
adb push dist/EndlessFactory.game /data/local/tmp/game.update >/dev/null
owner=$(adb shell stat -c %u /data/data/$pkg | tr -d '\r')
adb shell "mkdir -p $files && cp /data/local/tmp/game.update $files/game.update && chown -R $owner:$owner $files && restorecon -R $files"
start
wait_for "Endless Factory $number"
adb exec-out screencap -p > "dist/upgrade-$name-first-look.png"
no_intro   # players coming from before 0.8 are told once what has moved
wait_for '× 2'
adb exec-out screencap -p > "dist/upgrade-$name-in-app.png"
edges=$(page_edges "$number") || fail 'The first line or the section buttons of the game are missing.'
echo "$name: the published app starts version $number by itself, the save stays. The game lies from $edges on the screen."
press_update
wait_for_any 'Kein Update' 'Suche nicht möglich'
tap 'OK'
echo "$name: the update button of version $number reaches the published app. It answered: $seen."
# Inside the published app this build is one page that the app hands to its browser part: the form it has on the phones
# of players who update inside the app.
echo "$name: version $number finds its save at every start inside the published app."
more_starts 10 '× 2'
# Since 8.1: inside the published app the game keeps a backup copy as well. The save is taken away; the copy brings it back.
echo "$name: the save is removed from the published app's data."
lose 'Local Storage'
start
restored "upgrade-$name-restored"
wait_for '× 2'
echo "$name: inside the published app version $number went on with its backup copy."
sleep 6
adb shell am force-stop "$pkg"
adb install -r dist/EndlessFactory.apk
start
wait_for "Endless Factory $number"
wait_for '× 2'
adb exec-out screencap -p > "dist/upgrade-$name-apk.png"
echo "$name: the new app installs over the published one, the save stays."
python3 - $edges <<'PY'
# This build's app keeps the game between the phone's bars, so its place shows where the bars end.
# The game must lie between them in the published app as well.
import re, subprocess, sys, xml.etree.ElementTree as E
web = next(n for n in E.parse('dist/ui.xml').iter('node') if n.get('class') == 'android.webkit.WebView')
l, t, r, b = map(int, re.findall(r'\d+', web.get('bounds')))
h = int(subprocess.run(['adb', 'shell', 'wm', 'size'], capture_output=True, text=True).stdout.split('x')[-1])
top, bottom = map(int, sys.argv[1:3])
print(f'New app: game from {t} to {b} on a screen of {h} pixels. Published app: game from {top} to {bottom}.')
assert t > 0 and b < h, 'in the new app the game lies under the bars'
assert top >= t and bottom <= b, 'in the published app the game lies under the bars'
PY
if adb logcat -d | grep -F "Process: $pkg"; then fail 'The app crashed.'; fi
echo "Upgrade check passed: $name."
