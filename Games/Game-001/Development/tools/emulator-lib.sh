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
