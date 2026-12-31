# API

```js
const X = EFWidened.widen({ site, record, areas, catalog, footprints, factor });   // as EFSettlementWorld.open, plus footprints.json and factor (default 2)
X.core          // the settlement world of the old picture
X.wide          // the same country with the land around it (same `world` identity)
X.land          // EFWorldExpansion.expand: site, core, bounds, rect, chunks, chunk(i, j), inCore(x, y), ways, streams
X.supply()      // { world, level: 'local'|'expansion'|'trade', goods, imports, steel }
X.areas()       // { protected, corridors, parcels, futureDeposits }
X.showcase(w)   // example buildings on the plots of w (X.core or X.wide); nothing is saved
```

- `EFWorldExpansion.expand(site, { world, factor })` alone needs no settlement module. `X.land.site` is a site as the renderer takes it (built when first asked);
  inside `core` every height, object, tree and way is the old one.
- A chunk `chunk(i, j)` has `id` (`<world>/chunk:i:j`), `box`, `trees`, `shrubs`, `rocks`, `tufts`. It depends only on the world identity and (i, j).
  Height and river are functions of world coordinates, so neighbouring chunks fit without stitching.
- Ids: plots `r1.<key>` (kept ones keep id, number and border), further areas `r2.<key>`; resources `<world>/res:<good>:<plot id>`, the mine
  `<world>/res:iron:works`; later deposits `<world>/res:iron:<i>:<j>` (scheme only, none exist).
- `goods[g].source`: `works`, `core`, `expansion` (explore, road, money), `import` (nowhere; planned trade), `none` (homes: no plot holds the sawmill).
- Minimum interface a later economy has to fill, in `imports`: `{ good, via: 'road:main', status: 'planned', perMinute: null, price: null }`.

New in `EFSettlementWorld.open` (without them it behaves as before): `footprints` (parsed footprints.json), `keep` (a world opened before, same country),
`outer(x, y)` (where further areas are searched), `more` (their roles). `Place.check` then answers also `art` (type and back corner for the drawing), `lanes`,
`doors`, and the conflicts `lane_blocked` and `fixed_orientation`. `at` stays the middle of the footprint.
