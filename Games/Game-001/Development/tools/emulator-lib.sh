# Shared by the emulator checks: read the screen, wait for a text, tap a text. Needs $pkg.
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
# Since 0.8: opens a section with the buttons at the bottom (they are the last matching texts of the page).
tab() {
  local xy
  screen
  xy=$(python3 - "$1" <<'PY'
import re, sys, xml.etree.ElementTree as E
hit = ''
for n in E.parse('dist/ui.xml').iter('node'):
    if (n.get('text') or n.get('content-desc') or '').startswith(sys.argv[1]):
        a = list(map(int, re.findall(r'\d+', n.get('bounds')))); hit = f'{(a[0] + a[2]) // 2} {(a[1] + a[3]) // 2}'
print(hit)
PY
)
  [[ -n "$xy" ]] || fail "No section: $1"
  adb shell input tap $xy
}
# New players are asked whether they want the introduction.
no_intro() { screen; if grep -qF 'Nein danke' dist/ui.xml; then tap 'Nein danke'; sleep 1; fi; }
# Buys a mine. On a small screen the button may lie further down, so the page is moved a little first.
buy_mine() {
  local size w h
  size=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); w=${size%x*}; h=${size#*x}
  adb shell input swipe $((w / 2)) $((h * 13 / 20)) $((w / 2)) $((h * 9 / 20)) 400; sleep 1
  wait_for 'Noch eins kaufen'; tap 'Noch eins kaufen'
}
