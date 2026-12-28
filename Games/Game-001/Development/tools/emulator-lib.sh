# Shared by the emulator checks: read the screen, wait for a text, tap a text. Needs $pkg.
screen() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true; adb exec-out cat /sdcard/ui.xml 2>/dev/null > dist/ui.xml || true; }
# Every text on the screen with its place, so a failed check can be understood from the log alone.
texts() {
  python3 - <<'PY'
import xml.etree.ElementTree as E
try:
    for n in E.parse('dist/ui.xml').iter('node'):
        t = n.get('text') or n.get('content-desc')
        if t: print(' ', n.get('bounds'), t)
except Exception as e:
    print('  the screen could not be read:', e)
PY
}
fail() { echo "$1" >&2; echo 'Texts on the screen:' >&2; texts >&2 || true
  echo 'App messages:' >&2; adb logcat -d -s EndlessFactory AndroidRuntime chromium | tail -30 >&2 || true; adb exec-out screencap -p > dist/failed.png || true; adb logcat -d -t 300 > dist/logcat.txt || true; exit 1; }
wait_for() { for _ in $(seq 1 30); do screen; if grep -qF -- "$1" dist/ui.xml; then return 0; fi; sleep 2; done; fail "Not on the screen: $1"; }
# Waits for one of several texts. Afterwards $seen holds the one that came.
wait_for_any() {
  local t
  for _ in $(seq 1 30); do
    screen
    for t in "$@"; do if grep -qF -- "$t" dist/ui.xml; then seen=$t; return 0; fi; done
    sleep 2
  done
  fail "None of these on the screen: $*"
}
tap() { # taps the middle of the first element whose text contains $1 (any letter case); with "exact" as $2 the text must be $1
  local xy
  xy=$(python3 - "$1" "${2:-}" <<'PY'
import re, sys, xml.etree.ElementTree as E
for n in E.parse('dist/ui.xml').iter('node'):
    text, desc = n.get('text') or '', n.get('content-desc') or ''
    if sys.argv[1] in (text, desc) if sys.argv[2] == 'exact' else sys.argv[1].lower() in (text + ' ' + desc).lower():
        a = list(map(int, re.findall(r'\d+', n.get('bounds')))); print((a[0] + a[2]) // 2, (a[1] + a[3]) // 2); break
PY
)
  [[ -n "$xy" ]] || fail "Nothing to tap: $1"
  adb shell input tap $xy
}
start() { adb shell am start -W -n "$pkg/.MainActivity" >/dev/null; }
# Empties the phone's log and gives it room for a whole check.
fresh_log() { adb logcat -G 16M >/dev/null 2>&1 || true; adb logcat -c; }
# Starts the app $1 more times. Every start must show $2, a text that only the saved game shows: a page that touches its
# storage too early can be given an empty one (whenStorageIsReady in web/ui.js) and then looks like a new game.
# The game says in the log how long each start took and which answer of the browser it waited for.
more_starts() {
  local log unanswered
  for _ in $(seq 1 "$1"); do adb shell am force-stop "$pkg"; start; wait_for "$2"; done
  log=$(adb logcat -d | grep -oE 'Endless Factory [0-9.]+ started after [^"]*' || true)
  [[ -n "$log" ]] || fail 'The game did not log its starts.'
  echo "   $1 more starts, each showed the save. All starts the game logged in this check:"
  python3 - "$log" <<'PY'
import collections, re, sys
seen = collections.defaultdict(list)
for line in sys.argv[1].splitlines():
    m = re.match(r'Endless Factory ([0-9.]+) started after (\S+) ms \(the browser answered: (.*)\)$', line.strip())
    seen[(m.group(1), m.group(3)) if m else ('?', line)].append(m.group(2) if m else '?')
for (version, answer), ms in sorted(seen.items()):
    print(f'   version {version}, the browser answered "{answer}": {len(ms)} starts, after {" ".join(ms)} ms')
PY
  unanswered=$(echo "$log" | grep -vE 'the browser answered: (lock list|database)\)$' || true)
  [[ -z "$unanswered" ]] || fail "The game read its save without an answer from the browser: $unanswered"
}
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
# Since 0.8 the update button lies in the menu. The app answers in a window of its own.
press_update() { wait_for 'Menü'; tap 'Menü'; wait_for 'Nach Update suchen'; tap 'Nach Update suchen'; }
# Where the game itself starts and ends on the screen: the top of its first line and the bottom of its section buttons.
page_edges() {
  python3 - "$1" <<'PY'
import re, sys, xml.etree.ElementTree as E
box = lambda n: list(map(int, re.findall(r'\d+', n.get('bounds'))))
name = lambda n: n.get('text') or n.get('content-desc') or ''
nodes = list(E.parse('dist/ui.xml').iter('node'))
# The page as a whole carries the same name as its first line; the line is the lowest of them.
first = [n for n in nodes if name(n) == 'Endless Factory ' + sys.argv[1]]
last = [n for n in nodes if name(n).startswith('Unternehmen')]
assert first and last, 'the first line or the section buttons are missing'
line = min(first, key=lambda n: box(n)[3] - box(n)[1])
print(box(line)[1], max(box(n)[3] for n in last))
PY
}
