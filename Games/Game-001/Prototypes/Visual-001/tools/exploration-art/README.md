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
