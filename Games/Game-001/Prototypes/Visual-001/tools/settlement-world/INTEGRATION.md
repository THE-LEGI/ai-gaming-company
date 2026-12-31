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
