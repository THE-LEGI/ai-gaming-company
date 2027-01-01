# Integration (for claude1; footprints for claude2)

## Load order
`early-industry/src/scale-spec.js`, `figure.js`, `kit.js` (needs `EFRegionalKit`), then `village-art/src/kit.js`, `village.js`,
`residential.js`, `food.js`, `infra.js`. No other dependency.

## Use
    EFVillage.register();                       // fills EFLandArt['vl_<type>']
    const o = EFVillage.object('house', { id: 'settlement1.house3', x, y, z: 0, axis: 'x', region: 'alpine', state: {...} });
    site.land.objects.push(o);
Replaces the placeholder mapping in `alpha10/world10.js` (apartment, farm, windmill, warehouse, granary, bakery, watermill,
fishing_hut, station, tower, ...). Types: see `ASSET_MANIFEST.json`.

## Host states (`o.env`, written by the host, nothing is stored here)
| Field | Meaning | Repaint |
|---|---|---|
| `t` | animation time in seconds (supplied, deterministic) | per frame |
| `occupied` 0..1 | share of lit windows at night, smoke, laundry; 0 = dark and still | per frame |
| `active` | work runs: wheel, sails, hoist, oven, hens, passengers, signal | per frame |
| `notify` `'news'`, `'return'`, `'wish'` | marker above a home | per frame |
| `reducedMotion` | every moving part holds still | per frame |
| `growth` 0..1 | grain field | standing part: call `site.land.invalidate()` |
Lamps come from `EFLandArt[type].lights(o)`.

## Placement
`EFVillage.check(o, { height, water, roadDist, others })` returns the reasons against a place (empty = fine): level ground
(0.15 tiles), no overlap, no road, required water.

## Footprint compatibility (claude2, `settlement-world/src/footprints.js`)
All 15 footprints equal the existing parcel boxes; no building was shrunk. Points to settle:
1. **Heights**: 14 of 15 are taller than the provisional values (see `ASSET_MANIFEST.json`), mostly by chimneys and roofs.
2. **Watermill**: wheel and water point at local +a (0.82, 0). With `axis 'x'` the stream must be on the +x side, with
   `'y'` on the +y side, flowing along the other axis. Water north or west of the mill is not supported: the wheel would
   be behind the house.
3. **Fishing hut**: jetty at local +b. Still water must lie on the +y side (`'x'`) or +x side (`'y'`).
4. **Windmill**: sails reach 0.85 tiles beyond the parcel, only above 1.2 tiles height.
5. **Station**: its own track runs along local a at b = +0.92 across the whole parcel; rail lines must meet both short sides.
6. **Grain field** needs 6 x 6 tiles of level ground; **farm** draws only the barn box, the 6 x 4 yard stays free ground.
7. Road check: the test world's works road covers y = 11.55 to 13.05; parcels must keep off it.

## Notes for the renderer owner
- The painted land (`land.RECT`) ends at x + y = -26 in the north of the test world; a tall portrait camera beyond it shows
  stale picture strips. The demo holds its camera inside `RECT`.
- The works road is not part of `land.blocked`; use `site.roadDist` when placing.
- Standing parts are baked into the ground tiles. The renderer also repaints whatever stands in front of a moving thing
  in every picture (`landview.js`, `over_`); for that the art keeps one sprite per building (at most 16 MB, oldest first
  out). `EFVillage.memory()` reports it. Moving parts are drawn live.
