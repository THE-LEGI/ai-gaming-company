# Graphics audit (Alpha 12 G5.2)

Diagnostics only: nothing here is part of the game. Every experiment patches a temporary copy of a built page.

    node ablate.cjs  <game.html> <village.json> [rounds]    # cost of each part of the picture (Android page)
    node front.cjs   <game.html> <village.json>             # which things are repainted in front of moving things
    node soak.cjs    <game.html> <village.json> [minutes]   # does memory keep growing?
    ONLY="base,turbo off" node ablate.cjs ...                  # only these variants
    node hitch.cjs   <game.html> <village.json> [slow] [idle s]  # where do halts come from?
    node pads.cjs    <export of the integration branch>          # levelled ground under the village drawings
    node probe.check.cjs                                         # the recorder's own check
    node village.cjs <page.html> [rounds]                   # with and without tools/village-art (integrated page)

`<game.html>` is `assets/index.html` of the APK; `village.json` is `alpha10p/tools/village.json` of the same branch.
All figures: headless desktop Chromium with software rasterising, 412x892 at 2.625. **Not phone measurements.**

## What was measured (2027-01-02)
Android 3.6 (`alpha10p-performance-36`, 6c659e5, APK sha256 096d0025…) is built on 10G.1. It holds neither
`village-art` (11H) nor the exploration fog. Small village of five buildings, fixed picture scale, ms per picture,
script / forced out, middle of three fresh pages:

| part switched off | day still | day pan | night still | night pan |
|---|---|---|---|---|
| nothing | 8.7 / 17.4 | 8.8 / 17.4 | 9.6 / 18.6 | 8.9 / 17.9 |
| "Dorf-Turbo" on instead | 11.8 / 20.1 | 8.6 / 17.0 | 10.6 / 18.3 | 8.4 / 17.3 |
| foreground repaint | 4.9 / 12.9 | 5.0 / 12.7 | 4.4 / 11.6 | 4.9 / 12.8 |
| all moving things | 2.6 / 8.3 | 2.9 / 9.5 | 2.9 / 9.5 | 3.0 / 10.0 |
| river | 8.3 / 14.6 | 8.6 / 15.5 | 8.2 / 14.7 | 8.3 / 15.6 |
| effects, lake, lamp pools: each | within about 1 ms of "nothing" | | | |

Foreground repaint: 11 moving things, 38 things repainted per picture (23 trees, 9 fence parts), one of them alone 25.

With the CPU slowed four times (same page, own loop, touch pans): frame gaps median 100-117 ms, p95 150-217 ms,
worst 250-333 ms; unslowed: median 17-33 ms, worst 67 ms. Software rasterising dominates these; read them as relative.

Integrated page (`integration/alpha12-i4-villages`), 21 buildings placed by the game's own search, about 6 in view,
forced ms, with / without village art: day still 16.7 / 16.4, day pan 10.2 / 10.6, night still 17.4 / 16.7, building the
village 760 / 683 ms. "Without" draws placeholder boxes, not the older art. No measurable cost worth a change.

Memory over 7 minutes of camera drives, zoom and day/night changes (3.6 page): JavaScript heap 34 -> 38-41 MiB, canvas
pictures 36 -> about 75 MiB within the first minute (about 105 canvases), then level, with no upward trend. Canvas memory
is counted as width x height x 4; GPU copies are not seen. No growth found on this desktop.

### The same on the integration page 3dd0991 (`alpha10/EF-Alpha10G.html`, base for the next phone build)
"Dorf-Turbo" is on by default there. Script / forced ms per picture:

| variant | day still | day pan | night still | night pan | rounds |
|---|---|---|---|---|---|
| as shipped | 5.3 / 11.2 | 4.7 / 10.8 | 4.2 / 9.8 | 4.7 / 11.3 | 5 |
| turbo off | 7.9 / 15.4 | 8.3 / 16.3 | 7.3 / 15.1 | 7.9 / 16.6 | 5 |
| no foreground repaint | 5.5 / 11.2 | 5.4 / 11.6 | 4.6 / 10.3 | 5.0 / 11.7 | 3 |
| no moving things | 3.1 / 7.9 | 3.1 / 8.2 | 2.7 / 7.3 | 3.2 / 8.9 | 3 |
| no river | 4.6 / 9.5 | 4.7 / 10.2 | 4.0 / 8.9 | 4.4 / 10.5 | 3 |

Removing the foreground repaint altogether gains nothing measurable there: GA-01 and GA-02 are answered by 20d08b4 in this
scene (small village, vans and animals as they happen to be). An earlier three-round run showed "turbo on" (the same
setting as shipped) 2-7 ms slower in pans; five rounds did not repeat it: read single differences under 2 ms as noise.

## Halts (`hitch.cjs`: probe plus CPU profile; 150 s session, unslowed, desktop)
| occasion | Android 3.6 | integration af25254 | what runs |
|---|---|---|---|
| one more building | 1.1-1.2 s | 1.1 s | `world10.js` rebuild: `setSite`, then `still()`; the overview of the whole country is painted in one go (`landview.js` `ensure`: `run(1e9)`, 0.33-0.5 s of script alone), plus drawing it out |
| jump day / night | 0.46-0.93 s | 0.47 s | the same synchronous paint |
| zooming | 60-90 ms | 60-120 ms | ground built in slices plus foreground |
| full screen on / off | 125-135 ms | not measured | new picture size |
| standing, 100 s | none over 65 ms | none over 65 ms | |

Removing `still()` from the rebuild alone leaves 0.93-1.0 s: it is not enough. Not a factor in these sessions: timers,
storage writes, data conversion (all under 1 ms), memory collection (no drop of 1 MiB or more, 0-10 % of samples in a halt),
canvas memory peaks (31-38 MiB, no spike when building). Not covered: start and loading, return after a long absence
(claude1 K-149), a large village, a phone.

## Recorder for the phone (`probe.js`)
For claude1, test builds only. Load it in the game document before the game's scripts, then
`EFPerfProbe.start({ over: 50 })`; `EFPerfProbe.wrap(EF10World, 'set', 'village set')` and the like for game functions;
a button in Settings > Leistung shows `EFPerfProbe.report()` as text to copy. Memory only, nothing stored or sent, of
stored values only the length. "not in measured calls" includes the browser's drawing and memory collection. Its own cost
did not show above the noise of four runs (13-21 ms per forced picture with and without).

## Foundations on af25254 (`pads.cjs`: 917 village buildings, 91 countries, shore buildings not included)
| host rule | needs levelling (fall > 0.3) | drawing raised above its pad |
|---|---|---|
| as it is | 17 | 8 (up to 0.43 tiles) |
| nearest own ground decides | 4 | 0 |
| and no rounded margin on another building's ground | 2 | 0 |

The drawings seat as agreed (`EFVillage.seat` is called on the levelled height). The 17 are timber houses next to a sawmill or a
neighbour whose pad, rounded up to whole tiles, reaches onto their ground; the first pad in the list wins. The two that remain were
not traced. The proposed change is in `pads.cjs` (`keepSrc`), for claude1. Not judged: 216 of 572 pads step more than 0.3 tiles at
their edge (max 0.51); two houses on a slope looked at on the page showed nothing floating or sunk and no drawn edge.

## Visual check on af25254 (I4 page in headless Chromium; 320x568, 360x740, 412x915, 915x412; day and night; original, alpine, lowland, arid seed 1)
13 of 15 village types drawn per run (10-14 by country, as many as the game finds places for). Not covered: construction sites,
expeditions, reduced motion, low quality, fast zoom and pan by eye, a long run.
- GV-01, CONFIRMED_OPEN (claude1): 915x412, original country: moving river water is painted beside the end of the ground (`evidence/b.jpg`).
- GV-02, CONFIRMED_OPEN (claude1/claude2, country): lowland seed 1: poles of the power line stand in the river (`evidence/a.jpg`).
- GV-03, SUSPECTED (owner's judgement): the village is very dark at night; windows and lamps read, ground and trees hardly.
- GV-04, observation (claude1, layout): 915x412 leaves a strip of about 150 px for the village, partly under two buttons.

## Large village (forced rasterisation, 2 rounds, 26 buildings added)
Median per picture with village art, placeholder boxes and without the added buildings lies within about 2 ms in three of four
scenes and within 6 ms (noise, both directions) in the far pan. Building the ground costs about 0.3 s more than with boxes.
No LOD was added: a simpler far drawing would save nothing measurable per picture.

## For the integration (G5.2f)
- **Ready:** village art loads nothing (no images, fonts or requests); it is ready once its scripts have run. The ground that holds
  it is ready when `EFWorldPage.R.land.settled()`. The loading screen waits for every building to have a place (`efPlaying`, 6de59f9);
  whether it should also wait for `settled()` is claude1's call. Fog demo (not in the game yet): ready when `stats().building` is false.
- **Cache dependencies:** the static drawing is kept per id, type, axis, place, height, region, growth, shore, rail, stone course,
  scale, light and darkness (`village.js`). Occupancy and activity change only the moving layer, so `update()` needs no rebuild.
  Heights depend on the pads, pads on all items: any change of type, place or view must rebuild (it does, `shapeOf`).
- **Tests to map:** `graphics-audit/probe.check.cjs` (browser), `exploration-art/tests/check.cjs` and `slices.cjs`,
  `village-art/tests/check.cjs`, `records.cjs`, `placement.cjs`. The first two village tests need `settlement-world/src/footprints.js`
  and therefore run on the integration branch, not on this one (run there 2027-01-02: 639 passed, 0 failed; records exit 0).

## Findings
| id | severity | status | where / owner | finding |
|---|---|---|---|---|
| GA-01 | high | FIXED_RETESTED on 3dd0991, open on the phones (3.6) | `handover/world/landview.js` `over_` (claude1) | Foreground repaint costs about 4 of 9 ms script, 5 of 17 ms forced, in every picture. Proposal: keep one picture per tree/fence shape, or the whole front of a moving thing, also while the camera moves. |
| GA-02 | medium | FIXED_RETESTED on 3dd0991 | Android shell, settings (claude1) | "Dorf-Turbo" (`ef-dorf-fast`) is off by default and shows no measurable gain here. |
| GA-04 | high | CONFIRMED_OPEN (claude1, K-148) | every new building | 1.1 s halt on desktop. Proposal: on a new landscape or a light jump keep the old overview and tiles on screen and paint the new overview in slices instead of `run(1e9)`. |
| GA-05 | medium | CONFIRMED_OPEN on 3.6, fixed in I4 (claude1, K-147) | world clock step | halt every 46 s in the running game; not reproduced in this session, taken from claude1. |
| GA-06 | medium | CONFIRMED_OPEN (claude1) | `pads.cjs`, e.g. alpine6 house at -18.5/21.5 | a neighbour's pad takes part of a house's ground: 17 of 917 stand partly lower. |
| GA-03 | high | SUSPECTED | device | The owner's phone recording (14.5 s) has 25 gaps over 100 ms, up to 525 ms. Steady drawing cost does not explain them. Candidates, not verified: K-147 (3.6), start and full screen, the screen recorder itself. The recording has a variable frame rate. |

Not yet done: allocations and short peaks, cost of zoom and light changes on their own, smoke/figures/vehicles separately, a longer load test, other
landscapes, any device.
