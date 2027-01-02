# I4 regression (2027-01-02, headless desktop Chromium; nothing of this was tried on a phone)

| Run | Commit | Result |
|---|---|---|
| All suites (`--all --slow`) | `d019363` | 120 run, **118 passed, 2 failed**, 0 not run |
| Suites of both pages (alpha09, alpha10) after the two fixes | `6de59f9` | 59 run, 59 passed |
| Suites of the game page (alpha10) after the roof fix | `34be29c` | 19 run, 19 passed |
| Suites of the game page (alpha10) after the halt fix | `613d9d0` | 19 run, 19 passed |

`economy:all` passed on its own after its fix (`2ded7bd`). The runner also names one script that no suite runs:
`tools/village-art/tests/compare.cjs`. It makes before/after pictures and is not a check (owner of the file: claude3).

## The two failures of the full run

- `inside.browser` (the 09A page against 08C, outside the mask). Cause: fewer layers on small firs had been put into
  the shared drawing code. Fix: the change is in the game page only (`alpha10/build.py`).
- `economy:all`. Cause: a test file of claude2's expedition economy had been copied without that economy. Fix: the
  file of this branch is back; it comes with I5.

## Found while making the pictures (both fixed, each with a check that failed first)

- A saved village opened again: the loading screen left while only 2 of 8 places stood. It now waits until every
  building has its place (`android.browser`).
- The wider start view of the 3.x builds left fine detail out on some phone widths (flat warehouse roof). In the game
  page the detail limit is lowered to match (`world.browser`: spread of brightness on the roof 0 before, 13.7 after).
  The shared drawing code and the older pages are unchanged. Android 3.6 as it is very likely shows the same flat roof
  (same start size and limit); not seen on a phone.

## Halts (long stops of the picture) on the I4 page

Measured with the CPU slowed four times: a played village, about two minutes of idle, panning, zoom, buying, building,
a jump to night. Every stretch over 150 ms was listed with the functions in it.

| Halt | Desktop, not slowed | Since | State |
|---|---|---|---|
| Each step of the world clock painted the whole ground at once, every 46 s | 0.22–0.36 s | ALPHA 11D | fixed (K-147; `daylight.browser`: 4 halts before, 0 after) |
| Building in the village paints the whole ground at once | 0.4–0.5 s | 3.6 and before | open (K-148) |
| Opening again after a long absence: the absence is counted at once | about 0.45 s for 1.8 h | economy | open (K-149, I5) |
| First picture of the country | behind the loading screen | | no change |

The halts of the owner's recording of 3.6 (up to 525 ms) were not traced on that recording; what is found here is on
the I4 page, on a desktop.

## Checks that changed (old, new, why)

| Check | Old | New | Why |
|---|---|---|---|
| `world.browser`: start size | 70 % (narrow screen 85 %) | 65 % (78 %) | keeps the view of Android 3.x |
| `world.browser`: largest size | 300 % | 200 % | keeps the limit of Android 3.x |
| `world.browser`: home button | 0.7 | 0.65 | same |
| `save.browser`: damaged village part | damaged from a second page | damaged before the new page's scripts run | a late last save of the closed page could undo the damage (K-145) |

Risk of the first three: the largest zoom is smaller than in the reviewed 11D.1 page. Owner and ChatGPT can set it back.

## Pictures

`a.jpg`–`l.jpg`: before (11D.1) and after (I4), the same saved game, three landscapes, two screen sizes. Odd letters
before, even letters after: a–d mountains, e–h lowland, i–l dry land. `b`, `d`, `f`, `h`, `j`, `l` were retaken after
the two fixes above.
