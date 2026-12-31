# Integration (for Claude 1 / Claude 2)
1. Include after the world sources, in this order: `src/spec.js, process.js, kit.js, common.js, forestry.js, sawmill.js, quarry.js, adapter.js`. Needs `EFRegionalKit` (regionalart/kit.js).
2. `EFEI.register()`; push `EFEI.object(...)` into `site.land.objects` before the renderer is created.
3. Each frame set `mode`/`stock` from the economy and call `EFEI.step` with simulation seconds; invalidate on `staticKey` change.
4. Placement (Claude 2): `footprints.json` — footprint, solids, movement envelopes, entrances, material ports, access lanes. Keep the lane side reachable. Vehicles may show up to about 2.5 tiles beyond the plot on the lane while fading.
5. Clear shared trees/decorations on the plot and a strip in front of it (preview does this in memory only, see `preview/ui.js` `taken`).
Assumptions to confirm: main road edge at world y 12.65 (`ROAD_EDGE`, adapter) — a generic access route must come from placement; economy IDs `forestry`, `sawmill`, `quarry` are reused; no footprints existed in the settlement module to compare with.
