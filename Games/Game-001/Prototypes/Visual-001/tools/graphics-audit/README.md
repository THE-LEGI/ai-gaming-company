# Graphics audit (Alpha 12 G5.2)

Diagnostics only: nothing here is part of the game. Every experiment patches a temporary copy of a built page.

    node ablate.cjs  <game.html> <village.json> [rounds]    # cost of each part of the picture (Android page)
    node front.cjs   <game.html> <village.json>             # which things are repainted in front of moving things
    node soak.cjs    <game.html> <village.json> [minutes]   # does memory keep growing?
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

## Findings
| id | severity | status | where / owner | finding |
|---|---|---|---|---|
| GA-01 | high | CONFIRMED_OPEN | `handover/world/landview.js` `over_` (claude1) | Foreground repaint costs about 4 of 9 ms script, 5 of 17 ms forced, in every picture. Proposal: keep one picture per tree/fence shape, or the whole front of a moving thing, also while the camera moves. |
| GA-02 | medium | CONFIRMED_OPEN | Android shell, settings (claude1) | "Dorf-Turbo" (`ef-dorf-fast`) is off by default and shows no measurable gain here. |
| GA-03 | high | SUSPECTED | device | The owner's phone recording (14.5 s) has 25 gaps over 100 ms, up to 525 ms. Steady drawing cost does not explain them. Candidates, not verified: building landscape tiles (260-360 ms here), the recorder itself, memory. The recording has a variable frame rate. |

Not yet done: allocations and short peaks, cost of zoom and light changes on their own, smoke/figures/vehicles separately, a longer load test, other
landscapes, any device.
