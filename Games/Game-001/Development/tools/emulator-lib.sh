# Shared by the emulator checks: read the screen, wait for a text, tap a text. Needs $pkg.
# The old description is removed first: when the phone cannot describe its screen, nothing is read, never the screen
# of before. Then it is asked again; after three times dist/ui.xml stays empty and whoever waits for a text goes on waiting.
screen() {
  for _ in 1 2 3; do
    adb shell 'rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml' >/dev/null 2>&1 || true
    adb exec-out cat /sdcard/ui.xml 2>/dev/null > dist/ui.xml || true
    if [[ -s dist/ui.xml ]]; then return 0; fi
    sleep 1
  done
}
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
  echo 'App messages:' >&2; adb logcat -d -s EndlessFactory chromium AndroidRuntime:E | tail -30 >&2 || true; adb exec-out screencap -p > dist/failed.png || true; adb logcat -d -t 300 > dist/logcat.txt || true; exit 1; }
wait_for() { for _ in $(seq 1 30); do screen; if grep -qF -- "$1" dist/ui.xml; then return 0; fi; sleep 2; done; fail "Not on the screen: $1"; }
# Waits until a text has left the screen. A screen that could not be read does not count as one without the text.
wait_gone() { for _ in $(seq 1 15); do screen; if [[ -s dist/ui.xml ]] && ! grep -qF -- "$1" dist/ui.xml; then return 0; fi; sleep 1; done; fail "Still on the screen: $1"; }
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
# Taps the middle of the first element on the screen whose text contains $1 (any letter case); with "exact" as $2 the
# text must be $1. What is scrolled out of sight is described without a place ([0,0][0,0]) and is passed over:
# a tap on it would go to the corner of the screen.
tap() {
  local xy
  xy=$(python3 - "$1" "${2:-}" <<'PY' || true
import re, sys, xml.etree.ElementTree as E
try: nodes = list(E.parse('dist/ui.xml').iter('node'))
except Exception: nodes = []   # the phone did not describe its screen this time
for n in nodes:
    text, desc = n.get('text') or '', n.get('content-desc') or ''
    if sys.argv[1] in (text, desc) if sys.argv[2] == 'exact' else sys.argv[1].lower() in (text + ' ' + desc).lower():
        l, t, r, b = map(int, re.findall(r'\d+', n.get('bounds')))
        if r > l and b > t: print((l + r) // 2, (t + b) // 2); break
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
  local xy=
  for _ in 1 2 3 4 5; do
    screen
    xy=$(python3 - "$1" <<'PY' || true
import re, sys, xml.etree.ElementTree as E
hit = ''
try: nodes = list(E.parse('dist/ui.xml').iter('node'))
except Exception: nodes = []   # the phone did not describe its screen this time
for n in nodes:
    if (n.get('text') or n.get('content-desc') or '').startswith(sys.argv[1]):
        a = list(map(int, re.findall(r'\d+', n.get('bounds')))); hit = f'{(a[0] + a[2]) // 2} {(a[1] + a[3]) // 2}'
print(hit)
PY
)
    if [[ -n "$xy" ]]; then break; fi
    sleep 2
  done
  [[ -n "$xy" ]] || fail "No section: $1"
  adb shell input tap $xy
}
# Whether the box in front of the text $1 is ticked: prints ticked, empty or unclear. Needs a fresh screen().
# The browser part of the emulator does not say it in its description of the screen, so the picture is read:
# inside a ticked box there are two colours, the filling and the tick; inside an empty one there is one.
box_state() {
  local raw
  raw=$(mktemp)
  adb exec-out screencap > "$raw" || true
  python3 - "$1" "$raw" <<'PY' || echo unclear
import collections, re, struct, sys, xml.etree.ElementTree as E
try:
    nodes = [n for n in E.parse('dist/ui.xml').iter('node') if (n.get('text') or n.get('content-desc') or '').startswith(sys.argv[1])]
    area = lambda n: list(map(int, re.findall(r'\d+', n.get('bounds'))))
    node = min(nodes, key=lambda n: (area(n)[2] - area(n)[0]) * (area(n)[3] - area(n)[1]))   # the box is the smallest of them
    l, t, r, b = area(node)
    print(f'   (The phone describes the box as {node.get("class")}, checkable={node.get("checkable")}, checked={node.get("checked")}.)', file=sys.stderr)
    raw = open(sys.argv[2], 'rb').read()
    w, h = struct.unpack('<II', raw[:8])
    head = len(raw) - w * h * 4   # 12 or 16 bytes stand in front of the points of the picture
    assert head in (12, 16) and r - l >= 12 and b - t >= 12, f'picture of {w}x{h} with {len(raw)} bytes, box {l},{t},{r},{b}'
    inset = max(4, (r - l) // 5)   # keeps away from the frame of the box
    seen = collections.Counter()
    for y in range(t + inset, b - inset):
        for x in range(l + inset, r - inset):
            o = head + 4 * (y * w + x)
            seen[tuple(c >> 4 for c in raw[o:o + 3])] += 1
    share = seen.most_common(1)[0][1] / sum(seen.values())
    print('empty' if share > 0.97 else 'ticked' if share < 0.9 else 'unclear')
except Exception as e:
    print('   (The box could not be read:', e, ')', file=sys.stderr)
    print('unclear')
PY
  rm -f "$raw"
}
# New players are offered the introduction, players from before 0.8 are told once what has moved. Says no to either.
# The page must be described first: right after the page has changed, the phone can describe an empty window, and the
# card would be overlooked. Afterwards the card must be gone.
no_intro() {
  wait_for 'Geld'
  if grep -qF 'Nein danke' dist/ui.xml; then tap 'Nein danke'; wait_gone 'Nein danke'; fi
}
# Buys a mine. The page is moved until the first "Noch eins kaufen" (it belongs to the mine) lies in the middle part of
# the screen, clear of the lines that stay on top and of the section buttons at the bottom. Only there it is tapped.
buy_mine() {
  local size w h xy
  size=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); w=${size%x*}; h=${size#*x}
  wait_for 'Noch eins kaufen'
  for _ in $(seq 1 10); do
    xy=$(python3 - "$h" <<'PY' || true
import re, sys, xml.etree.ElementTree as E
h = int(sys.argv[1])
try: nodes = list(E.parse('dist/ui.xml').iter('node'))
except Exception: nodes = []   # the phone did not describe its screen this time
for n in nodes:
    if 'noch eins kaufen' in ((n.get('text') or '') + ' ' + (n.get('content-desc') or '')).lower():
        l, t, r, b = map(int, re.findall(r'\d+', n.get('bounds')))
        y = (t + b) // 2
        if r > l and b > t and y < h * 7 // 20: print('above')            # moved too far
        elif r > l and b > t and y <= h * 3 // 4: print((l + r) // 2, y)  # in the middle part
        break   # only the first one counts
PY
)
    if [[ $xy == above ]]; then adb shell input swipe $((w / 2)) $((h * 9 / 20)) $((w / 2)) $((h * 11 / 20)) 400
    elif [[ -n "$xy" ]]; then adb shell input tap $xy; return 0
    else adb shell input swipe $((w / 2)) $((h * 13 / 20)) $((w / 2)) $((h * 9 / 20)) 400; fi
    sleep 1; screen
  done
  fail 'The button "Noch eins kaufen" of the mine did not come into the middle part of the screen.'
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
# Since 8.1 the game keeps its save in one place of the browser part ("Local Storage") and a backup copy in another
# ("IndexedDB"). Prints the folder of one of them inside the app's data. Needs adb root.
kept_in() { adb shell "find /data/data/$pkg -type d -name '$1' 2>/dev/null" | tr -d '\r' | head -1; }
# Stops the app and takes one of the two places away, the way a damage to that place would. The game writes its save
# every five seconds and the browser part puts it on the disk a second later, so the check waits before it stops the app.
lose() {
  local dir
  sleep 8
  adb shell am force-stop "$pkg"; sleep 1
  dir=$(kept_in "$1")
  [[ -n "$dir" ]] || fail "The app's data has no folder \"$1\"."
  echo "   Removing $dir ($(adb shell "du -sk '$dir'" | cut -f1 | tr -d '\r') KB)."
  adb shell "rm -rf '$dir'"
  [[ -z "$(kept_in "$1")" ]] || fail "The folder \"$1\" could not be removed."
}
# What the game said in the log about the save it went on with at its last start.
said_loaded() { adb wait-for-device; adb logcat -d | grep -oE 'Endless Factory [0-9.]+ loaded [^"]*' | tail -1 || true; }
# Waits until the last such line contains $1; $2 is said when it does not come. The phone's log can be read a moment
# too early or, right after its network was switched, not at all: so it is read again before the check gives up.
expect_loaded() {
  local said=
  for _ in $(seq 1 10); do said=$(said_loaded); if [[ $said == *"$1"* ]]; then echo "   $said"; return 0; fi; sleep 2; done
  echo "   $said"; fail "$2"
}
# The game must have gone on with its backup copy and must say so on the screen. Closes the message.
restored() {
  wait_for 'Spielstand wiederhergestellt'
  adb exec-out screencap -p > "dist/$1.png"
  tap 'Weiter' exact
  wait_gone 'Spielstand wiederhergestellt'
  expect_loaded 'loaded the backup copy, the save was missing' 'The game did not say in the log that it went on with the backup copy.'
}
