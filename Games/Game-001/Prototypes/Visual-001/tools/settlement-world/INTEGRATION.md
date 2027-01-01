# Integration (requests to Claude 1 and the owner)

Nothing outside `tools/settlements`, `tools/economy` and `tools/settlement-world` was changed. No merge, no release.

## To use it in the game

1. Load after the economy and settlement modules: `src/ground, route, footprints, plots, place, capacity, text`, then `index.js` (order in `preview/build.cjs`).
2. Call `open` once per country when the world is built (about 0.5 to 1 s on a desktop, up to about 2 s for the slowest seeds under load). Cache it.
   `sites` costs up to about 2 s for all plots: ask lazily.
3. Draw borders, footprints and cards in the game's own layer. `preview/ui.js` shows the projection and the tap-to-ground step.
4. Save `place.save()` next to the village save. On load check `join(view).ok`.
5. Store a village's `region.world` when a country is chosen, so both saves name the same identity.

## Requests

| Request | Why |
|---|---|
| Real drawings for sawmill, forestry, warehouse, granary, bakery, fishing hut, watermill, quarry, station, apartment, garden, grain field | today provisional boxes (`src/footprints.js`); sizes are proposals |
| Roads and bridges the player builds must reach the renderer as `site.roads` / bridge entries | the adapter knows them, the renderer does not yet |
| Buildings from `place.list()` should be drawn as land objects | the page does this for the few types with drawings |
| Only if larger worlds are wanted: the generator's fixed world size, water flow in lowland at 2x/3x, stable centre | see WORLD_CAPACITY.md |

## Decision for the owner

The iron plot is the existing mine and furnace (no second ore body, no building ground). If a new iron site is wanted elsewhere, that is a design decision.

## Optional workforce interface

The settlement view already offers the number of free workers and jobs (`jobs`, `people`). Nothing in GameCore reads it; no influence on machines is active.

## Interfaces after 10E.4 (stable for Alpha 10G)

| What | Where | Form |
|---|---|---|
| Parcel / deposit id | `E.region.parcels[].id` | `<kind>:<first cell>` (`forest:`, `rock:`, `underground:`, `irrigable:`, `groundwater:`, `farmwell:`), `<plot>:<kind>` for plots, `legacy:<plot>` |
| Ownership and states | parcel `discovered, accessible, owned, price, access` | commands `region_discover / access / acquire` |
| Well and ground water | parcel `water: { source: 'surface' }` or `{ source: 'well', depth, at, cost, seconds, readyAt }` | `region_well`; `resources.find(ground).wellAt(cell), supply(x, y), water(cell), depth(cell)` |
| Construction state of a parcel | `readyAt` (planting, pit), `water.readyAt` (well) | `null` not started; second of the game when usable |
| Footprints and entrances | `early-industry/footprints.json` (read only), `Place.check(...).entrance`, `.connection.pts` | tiles; buildings without drawing have no drawn entrance |
| Forest growth | `forest.stage(hours)`: planted, sapling, young, mature (72), full (144) | model; the economy's stand is separate |
| Save migration | trade schema 3; `migrate(storage, key, region, approved)` | new parcel fields are optional, older saves load |
| World expansion | ids come from region cells of the current raster | saves keep their parcels as written; a changed generator or raster needs a contract |

Not drawn by the shared renderer: parcels, wells, pits, planted forests, growth.

## Quarry variants (10F.1 consumed)

- `Place.check('quarry', x, y, { variants, level })` reserves `quarryVariants[].ground`; result `variant`, `ground`. Without room: `no_quarry_ground`; never the old drawing.
- Pit: `a0..a1 / b0..b1` and the walking ramp are closed to every way and vehicle track.
- Parcels carry `variant` ('hill' | 'pit') and, where needed, `levelled: true`.
- Needed from the renderer (10G): draw the variant at its site; give levelled parcels flat ground; clip the pit to its opening (snow, shadows, people).
- Open: example-village quarry plots and the bonus "existing quarry" often have no room for a variant.

## Alpha 10G integration requirements (code reference b4e900b)

Figures are EXPERIMENTAL balancing; the rules are what 10G has to keep.

### Groundwater and wells
- Water classes per region cell: `surface`, `seasonal`, `groundwater` (to 20 m), `deep` (to 60 m), `none`. Derived from world seed and ground; no building needed; not saved.
- Parcel `water`: `{ source: 'surface' }` or `{ source: 'well', depth, at: [x, y], cost, seconds, readyAt }` (`readyAt`: `null` not begun, game second when usable).
- Command `region_well { site }` (shallow 80 money / 1 h, deep 160 / 4 h). Errors `unknown_site`, `needs_no_well`, `not_owned`, `no_money`. Planting without water: `no_water`.
- Well forest: way, land, well, `region_develop` (120 money), 72 h. Farms in dry country need surface water or a well.
- Renderer: draw the well at `water.at`; no drawing exists (art needed).

### Quarry variants
- Parcel `variant`: `'hill'` | `'pit'`. Ground: `quarryVariants[].ground` relative to the plot's low corner; reserve all of it.
- Draw with `EFEI.object('quarry', { x, y, variant })`. Never without `variant`.
- Pit: excavation and walking ramp take no vehicle track and no other way; clip the pit to its opening (snow, shadows, people).
- All 61 quarry and pit sites of the 61-country run chose `pit`; `hill` needs level ground that the country seldom has.

### Terrain levelling
- Parcel `levelled: true`: the renderer (or generator) must give the whole variant ground one height; measured spans before levelling are up to 1.2 tiles. Nothing outside the ground changes.
- Required in 22 of 91 countries. Not drawn today.

### Free pre-developed starting pits
- A dry village with neither a ready stone nor a ready wood site brings its pit already dug: `develop 0`, `seconds 0`, owned.
- 24 of 91 countries, all dry: arid 1-6, 8, 9, 12-20, 22, 23, 25, 26, 28-30.
- Four of them (arid 3, 17, 18, 29) are also levelled; there levelling is free too and the ground is level from the start.

### Forest growth
- `forest.stage(hours)`: planted 0, sapling 8, young 36, mature 72 (first timber), full 144. Model for the picture; hours count from planting. The economy's stand stays the source of truth.

### Quarry bonus (forced-success test, 91 countries)
- 6 granted, 30 already present, 55 unavailable (`no_place`). The effective chance is therefore far below the 2 % roll. Sawmill: 91 granted.

### Village plots and mandatory places
- Mandatory (home with sawmill, a first stone or wood works, food): present in 91 of 91 countries.
- The 153 of 836 `plot_unavailable` findings belong to the example village of the world page, not to the game's required places: quarry 89, lake 30, forest 29, field 3, home 2.

### Save compatibility
- Trade schema stays 3. New optional parcel fields `water`, `variant`, `levelled`; new method values `well_forest`, `well_farm`; bonus result `already`. Older saves load.
- Saves written by this code are not expected to load in earlier code.
- Saved parcels are kept as written. A quarry parcel from an earlier save has no `variant`: 10G must decide how to show it (not as the old wall without a decision).
- First-world record: damaged or unreadable counts as first world (no random bonus); the damaged text is kept under `<key>.damaged`.

### Unmapped test scripts (for `dev/test-map.json`, Claude 1)
- `tools/settlement-world/tests/resources.cjs`
- `tools/trade/tests/land.cjs`
- `tools/world-expansion/tests/audit.cjs`
- `tools/trade/tests/prove.cjs` (helper of `countries.cjs`, not run on its own)

## Alpha 10G.2 (K-127, land integrity)
- `region.find` and the site search now agree on which standing buildings become land (`Reg.built`); forests and quarries keep off their plots, lanes and ways.
- `EFWorldSites.footprint(site, footprints, catalog)` and `conflicts(things)` check any list of land, also a saved game's. `tests/integrity.cjs` uses them.
- Saved games keep their parcels: nothing is moved. A game started before 10G.2 can still show the old overlaps; new games do not.
- Site ids (`<plot>:<kind>`, deposit ids) are unchanged in form; a new game may have a forest or quarry elsewhere than before for the same country.
- A third party of the generator (a new kind of land) must pass its standing buildings as `standing` to `EFWorldSites.find`.

### Village drawings (village-art 1e821f1, read only)
`EFWorldSites.inspect(things, { water(x, y), roadDist(x, y), rail?(x, y) })` -> `[{ id, type, axis, problems }]`; `conflicts()` keeps the windmill's sail plane (0.79 tiles beyond the parcel) free of anything higher than 1.68.
Footprints are unchanged; nothing is moved to fit. The host has to call both for the buildings it places itself (water mill, windmill, warehouse, station and the other village buildings).
- `on_road`, `entrance_blocked`: none in generated land of the 121 countries.
- Assumed: the warehouse cart strip is 0.9 tiles deep beyond +b. Rail ends are checked only when `env.rail` is given.

## Alpha 10G.3: shoreline buildings (`EFWorldSites.SHORE`, `shoreCheck`, `shoreFind`)
`shoreCheck(type, at, axis, { water, things?, ground?, height? })` -> `{ ok, problems, box, areas: { dry, wet, clear, walk } }`; `waterOf(ground)` gives `water`.
Areas in local [a, b] (axis 'x': world = at + (a, b); 'y': at + (b, a)): `dry` foundation, never water; `wet` water of the kind, everywhere; between them the shoreline, either; `walk` dry and free; `clear` jetty/boat or wheel, nothing else there. Vehicle strips of land buildings stay in `inspect`.
- Only types listed in `SHORE` may reach into water; every other type gets `not_a_shoreline_building`, and `place.js` is unchanged and still refuses water.
- A new shoreline building is one entry in `SHORE`.
- New games: the standing fishing hut is moved to the nearest valid shore of its plot or unclaimed land, same id. Where there is none, it stays as before: nothing is dropped. Saved games keep their stored positions.
- The host must use `shoreCheck` (not `place.check`) when it lets a player place a hut or a water mill, and take `axis` from the result when drawing.
