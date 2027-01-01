# Alpha 10G - first complete playable integration

`EF-Alpha10G.html` is the whole game in one offline page: village, forestry, sawmill, quarry, land, trade, then the steelworks of Alpha 09A.
Baseline `837b3ef`; merged `469441d` (10E.4, economy and world) and `e237fe3` (10F.2, early industry and environment). No 11A.
Plan and rules: `PLAN.md`. Open points: `../docs/KNOWN_ISSUES.md` (K-120 and following).

## Build and test

    python3 build.py                        # EF-Alpha10G.html (also builds the world page from tools/)
    node tests/game.check.cjs               # one clock, one treasury, one save; four countries, older games
    node tests/play.browser.cjs             # new game to first steel by the page's buttons, then buying, contracts, research
    BIOME=arid node tests/play.browser.cjs  # the same from a quarry start
    node tests/save.browser.cjs             # saving, reopening, time away, Alpha 09A save (needs ../alpha09 built)
    node tests/world.browser.cjs [folder]   # four countries, ground, camera, night, four phone sizes, memory
    node tests/pictures.cjs <folder>        # review pictures and recording
    node tests/clock.check.cjs              # 11D: world clock GD-016, birthdays
    node tests/residents.check.cjs          # 11D: households and residents, save, 10G save, time away
    node tests/people.browser.cjs           # 11D: the resident views of the village panel
    node tests/daylight.browser.cjs         # 11D: daylight by the world clock, light chosen by hand
    node tests/start.browser.cjs            # 11D: start without freezing; worker and page give the same country

`tests/kit.cjs` and `tests/page.cjs` are helpers, not suites.

## Alpha 11D (residents and world clock)
`EF-Alpha10G.html` keeps its name. Added: residents of `tools/identity` (11A.2, unchanged), kept in the save as `g10.identity`; the world
clock `clock.js` (185 real minutes a day, 30 real days a year, spring first; a new world begins at 10 o'clock on the picture's 1 April), kept as `g10.clock`; a background worker for the country of a
new game (`world10.js`, code blocks marked by `build.py`). A 10G save gets both on its first load; a resident part that cannot be read is
kept as it is. The economy keeps its own offline limit; the calendar follows real time.

## What is in the page
- `game.js` economy, GameCore adapter, one save (`ef-alpha10-*`; Alpha 09A keys are only read).
- `village.js` village panel; `world10.js` the player's buildings in the expanded country; `ui.js`, `screen.html`, `style.css` from Alpha 09A.
- Camera, night, nature, door height and April start are patches in `build.py`; the shared sources in `tools/` are unchanged.

## Status of the drawings
IMPLEMENTED (own drawing): steelworks of 09A, forestry, sawmill, quarry (hill or pit), well, deep well, planted forest, levelling and excavation, construction site.
PLACEHOLDER (a drawing of the country stands in, at its own size, not the footprint's):

| building | stand-in |
|---|---|
| timber house, house, brick house, apartment | village houses |
| bakery, water mill, fishing hut | village houses (no wheel, no jetty) |
| farm, warehouse, granary, station | barn |
| windmill | landscape windmill |
| tower | simple tower |
| garden, grain field | field |

## Evidence (`evidence10g/`, desktop Chromium, not a phone)
a new game, b sawmill being built, c sawmill finished, d works open, e inside, f night, g alpine, h lowland, i arid, j quarry, k house and door,
l 320x568. `play.webm` 44 s; the test moves the clock in 5-minute steps, so the game's "welcome back" box appears in it.

## Measured (desktop Chromium, 412x915, not a phone)
Picture while panning: median 16 ms, 95 % under 18 ms, worst 25 ms (40, 70 and 200 %). JavaScript heap 25 to 31 MB over six zoom rounds;
ground pictures about 61 MB. New game to first steel by the test's choices: 90 to 125 game minutes. Save about 20,000 characters.
