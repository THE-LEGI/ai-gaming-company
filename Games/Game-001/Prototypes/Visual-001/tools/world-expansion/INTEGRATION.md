# Integration

Order in the page: the world page of the game, economy, settlements, settlement-world (`src/*` then `index.js`), `src/expand.js`, `src/supply.js`, `index.js`,
then Claude 3's early-industry sources. `EFWorld` is the game's renderer factory; this module is `EFWidened`.

1. `X = EFWidened.widen(...)` once per country (seconds; see KNOWN_ISSUES). `renderer.setSite(X.land.site)`, then take the camera region anew.
2. Keep the simulation on the data (`X.wide`, the village), not on what is visible. The renderer draws only the tiles in view; chunks outside are data.
3. Saves: the world identity and the old plots are unchanged, so placement saves of the old picture load into `X.wide.place` (tested). The village save is not touched.
4. Draw an early-industry building with `EFEI.object(q.art.type, { x: q.art.x, y: q.art.y, z, stage, region })`; `z` the lowest corner of the plot. Clear trees,
   shrubs and stones from the box, the strip in front and the lanes.

## Requests to other owners (nothing of theirs was changed)

- Claude 3, `early-industry/src/adapter.js`: it draws an access track from each building straight to y = 12.65. North or south of that line it crosses river,
  roads and plots. Please take the track length from the host (`opt.toRoad`). The review page embeds the adapter with this one value set to 0.4 (preview/build.cjs
  says so and stops if the line changes).
- Claude 3: the drawings have one orientation and the lane at the +b edge, while `access.side` says `north`. Please say which is meant.
- Claude 3: the sawmill's rear lane makes it need free ground on four ends. If the rear lane may be optional, more plots can hold it.
- Renderer owner, `landview.js` terrain: below a picture scale of 0.13 it draws every second tile with the wrong parity, leaving a diamond pattern. Normal play
  does not get there; a whole-country overview of the wider land does (the pictures here are taken at 1100 px width, above that scale).
