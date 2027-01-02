# Exploration art (ALPHA 11C.1): natural ground mist

Replaces the rejected 11C cloud overlay. Low mist lies on the terrain in world space: trunks fade, crowns and roofs stand out,
nearer things hide farther mist. No gameplay; explored areas, time and darkness are supplied. Open `demo.html` (offline,
German). Routes, discoveries and homes are invented example data.

## How it works
1. `visibility.js`, once per camera position: a small picture (half the CSS resolution) that holds, per pixel, the visible ground
   place and the height above it. Terrain comes from `site.height`, silhouettes from the renderer's own `draw` functions in its
   depth order.
2. `mist.js`, every frame: strength = unknown ground x height falloff x drifting irregular noise; thinner on hills.

    const mist = EFMist.create({ bounds, seed, height: site.height });
    const buffer = EFMistVisibility.build(mist, w, h, { sc, ox, oy });        // on camera change
    mist.draw(ctx, buffer, { areas, style: 'A'|'B'|'C', t, dark, reducedMotion }, canvasW, canvasH);
    EFExplore.draw(ctx, view, state, known, dpr);                             // markers, unchanged from 11C

`areas`: `{x, y, r, progress?}` (explored place) or `{way: [[x,y],..], r, progress}` (what a group has seen along its route).

## Styles
A light morning mist (reaches ~1.3 m), B ground fog (~2.3 m, **recommended**), C dense (~4 m, faint veil above; hides far
trees strongly, roads and rivers nearly disappear).

## Integration requirements for Claude 1
`build.cjs` adds these to the **built demo page only** (each must match once, otherwise the build fails):

| place | need |
|---|---|
| `landview.js` before `standing()` | expose `things` (sorted), `pen`, `site`, `withView` (`EFMistScene`) |
| `landview.js` `standing`, `live` loop, `lights`, `car` | skip buildings and resources whose place is unknown |
| `render.js` `water` ripples, `landview.js` `lakeLive` | no glints on unknown water |
| host | `land.invalidate()` when the set of hidden objects changes |

For the game, instead of the patches:
- a renderer call that yields the visibility picture (best as a further tile layer, built like `snow`);
- silhouettes of the works (drawn by `shell`/`bay` passes). Here they are cut out as softened `EFProgress.BOX` volumes, so
  explored land around the works must cover them;
- silhouettes of moving things (lorries, vans, people, animals): here they get the mist of the ground behind them;
- the bridge and power lines are not in the picture as raised things.

## Other limitations
Not integrated, no phone test. Up to ~2 px fringe at silhouettes. Camera change costs a rebuild (desktop: median 40–95 ms,
up to 180 ms); while moving, the last picture is shifted and scaled, so edges lag. Nature (trees, bushes) stays visible in
unknown land; boulders count as resources and are hidden. Circles and routes are not yet adapted to 10E cells.

## Build and test
`node build.cjs`; `node tests/check.cjs`; `node tests/pictures.cjs` (needs ffmpeg). Evidence: `a`–`r` stills, three per scene
in the order A, B, C with identical camera (industry, forest, river, industry at night, far, near); `s`, `t`, `u` moving A, B, C;
`results.json` pixel checks and timings.

## Alpha 12 G4: dynamic fog D (default in `demo.html`)
One mist whose strength follows the distance to explored land in world tiles, never the zoom: A up to 2 tiles from the
border, B from 9 to 14, C from 28, smooth in between. Denser among trees, by water and in hollows, thinner on heights
(0.78 to 1.22), on top of the drifting irregular grain. Darker warm grey by day, deeper blue-grey by night. A, B, C are
unchanged and remain for comparison.

    EFMist.create({ bounds, seed, height, trees: [{x, y}], water: (x, y) => bool });   // trees and water: optional, D only
    mist.draw(ctx, buffer, { areas, style: 'D', t, dark, reducedMotion }, w, h);

Pictures `evidence/d/a`–`h` (industry day/night, far day/night, forest, river, village, near) and `results.json`
(`node tests/pictures-d.cjs`): no mist on the works; frame 10.2 ms against 9.6 for B (headless desktop, not a phone).
The demo camera now stays on the painted land. Limits of 11C.1 below still apply; exploration cells and routes are G5.

## Alpha 12 G5: real exploration areas ("Gebiete" button in the demo, or `#land=1`)
`cells.js` takes claude2's geography (`world-expansion/src/geography.js`, W3: 8-tile squares with real neighbours) plus the
state of each square from `tools/exploration`, and the rectangles that are built on:

    const land = EFMistCells.land({ size, home, areas: [{ id, x, y, links, state }] }, [[x0, y0, x1, y1]]);
    land.shape          // an entry for the mist's `areas`: known squares as one shape, no seams, soft irregular border
    land.known(x, y)    // exact: use this (not the soft mist) to decide what may be drawn
    land.route(id)      // way over real neighbours from home, or null
    { x, y, r, sight: true }   // what a walking group sees: clears the mist, reveals nothing, does not move the distance bands

`data/areas-original.json`: areas and states of the original country, generated from `feature/alpha12-expedition-supplies`
(1aea59c): 226 areas, 1 owned, 3 accessible. The demo invents which land is built on and which two squares are visited.

Evidence `evidence/g5/a`-`i` and `results.json` (`node tests/pictures-g5.cjs`): trees at the edge, halls, bridge, hill, people,
day and night, far. No mist on known land (70 samples), unknown ground covered (2349 samples), 0 unknown buildings or
resources drawn, reduced motion still, land shape not recomputed while groups walk. Median frame with the game 14 ms; the
95th percentile of about 100 ms is headless Chromium rasterising its queue in batches (not measured on a phone).

Open for the integration (claude1, claude2):
- a route through square middles is not a walkable path: it runs through buildings and water. The host needs to supply real ways.
- `tools/exploration` gives no position or progress of a party; the demo derives it.

## Alpha 12 G5.1: bridge, nothing hinting at resources, performance
- Bridge: the deck takes the mist of its road. Clear from a known end over the water, over its last half it fades into the
  land at the other end (`visibility.js`).
- Unknown land shows no bushes, loose stones or shrubs of the terrain (renderer hooks in `build.cjs`; trees stay as
  silhouettes, river bank stones of unknown land were already hidden).
- Mist: worked out 15 times a second instead of every picture (it drifts 0.22 tiles a second), only on pixels over
  unknown ground, not at all when none is in view, scaled up bilinearly. Camera pictures use small working canvases.

Measured on headless desktop Chromium, before (497e124) and after; not a phone:

| | before | after |
|---|---|---|
| mist per picture, mean (`tests/perf.cjs`) | 8.5-10 ms | 3.7-4.7 ms |
| new camera picture, median / worst | 48 / 147 ms | 31 / 102 ms |
| whole frame, forced out, median / p95 / worst (`tests/perf-game.cjs`) | 18.5 / 21 / 29 ms | 12.9 / 16 / 21 ms |
| 10 s of the demo's own loop: frames over 50 ms / worst (one run) | 2 / 67 ms | 0 / 50 ms |

The 100 ms figures in queued (unforced) timings are headless Chromium rasterising several pictures at once; they are
unchanged (22 in 360) and did not show up between presented frames in the last row.
Picture differences: small working canvases change anti-aliasing on 0.04-0.2 % of mist pixels; bilinear scaling
differs by more than 8/255 in 0.3-1 % of pixels (at most 38/255). No difference seen in the pictures compared.
Before/after pictures: `evidence/g51` (`node tests/compare.cjs <demo.html of 497e124>`), pairs a/b bridge day, c/d night,
e/f unknown land, g/h far.

For claude1: the new hooks need, at integration, the same test in the renderer where `site.rocks` and `site.shrubs` are
drawn, and the ground picture repainted when knowledge changes.
Open: a new camera picture still stalls up to about 100 ms at the far zoom (mostly drawing every standing thing's
silhouette); not split over several frames yet.

## Alpha 12 G5.2b: camera changes in pieces
A new camera picture is made in pieces of about 8 ms per shown picture (`visibility.js` `steps`); the last one stays on
screen, shifted and scaled, until it is ready. A camera that moves on drops the unfinished one. Unknown things are not
drawn by the renderer at all, so nothing can show in between. The first picture and `still()` are made at once.
Headless desktop, eight camera moves (`tests/perf-move.cjs`), before (c7b17d7) and after: worst picture 92 -> 22 ms
(median of moves 75 -> 18), new picture ready after 5-7 shown pictures instead of 1. Same pixels as made at once
(`tests/slices.cjs`). The earlier "stalls up to about 100 ms" is this. Not checked on a phone.

