# Starting regions and early trade (Alpha 10E.2)

What a country does not have is bought; what it has too much of is sold. An extension inside the economy: one purse, one set of stores, one clock, one
save. Selling is the economy's existing sale to the market. New is buying. Status: IMPLEMENTED in logic, tests
and a prototype page (`preview/EF-Trade-Preview.html`, German, offline).

## The start region (`../settlement-world/src/region.js`, `X.region(biome)`)
Grows from the works over the whole country, cheapest land first (rivers, steep ground and woods are dear to cross); the old picture's border means
nothing. About 25 % of the land is **discovered**, about 1 % is **owned**. Every site (`wood, stone, farm, fish, home`) exists only where its building
really fits. Owned at the start: building land, one working material (wood; stone in arid land or where wood is too far) and the farm, or a fishing
ground where there is no farm land. Discovered is not accessible, accessible is not owned, owned is not a working business.

| 61 countries | Start | Buys until it grows |
|---|---|---|
| 38 | forestry, farm | stone |
| 2 | forestry, fishing | stone |
| 19 | quarry, farm | logs |
| 1 | quarry, fishing | logs |
| 1 | quarry, gardens only (`arid 8`) | logs |

All 61 reach the first steel (simulated village, 19.9 to 25.3 min). Afterwards 33 open the second site and stop buying (2 to 5 min); **28 have no site of
the other material anywhere** and buy for good. Fallbacks: `alpine 4` starts with stone instead of wood, `arid 8` has neither farm nor fish,
`arid 14` has no further site in view. Numbers: `tests/countries-report.json`.

## Land register and resources (10E.3)

- One register of land: `settlements/src/parcels.js`. The sites of a region are parcels there (`E.region.parcels`); trade and village plots use the same ones. A forestry, quarry, farm or fishing hut needs its own owned, ready parcel; one of each type per parcel. A village plot of such a kind is bought as a parcel. Games without a region behave as before.
- Deposits come from the ground alone (`settlement-world/src/resources.js`), before any building; where a works can stand with a road is found by `sites.js`.
- Two prepared sites: a pit (stone below ground, 150 money, 30 minutes) and an irrigated forest (only with standing water nearby, 120 money, 72 hours). `region_develop` starts them; time away counts.
- World start: every world begins in spring. `first: true` demands the wood and farm start and gives nothing by chance. `first: false`: 7 % a sawmill already, 2 % a quarry (only on a real stone parcel), rolled once from the world's name. No `first` given: nothing by chance, recorded as unknown. `Tr.profile(storage, key)` keeps "has made a world" beside the saves.
- `settlement-world/src/forest.js`: forest model (72 hours to timber, natural seeding, replanting, protected). Not yet connected to the economy or the picture.

## What counts
- A works that lives off the land (`forestry, quarry, farm, grain_field, fishing_hut`) needs a free **owned** site of its kind (`no_site`).
- The automatic mode buys what a building site lacks and no **running** works of yours makes. A stopped, unstaffed or demolished works does not count.
- Loads already paid for arrive once, whatever happens afterwards; a full store leaves them waiting outside (`store_full`).

## Figures (EXPERIMENTAL)
| Good | Buy | Sell |
|---|---|---|
| logs | 5 | 2 |
| sawn wood | 7 | 3 |
| stone | 9 | 4 |

10 units per delivery, 2 deliveries at once, 45 s, cancelling returns 80 %. Buying to sell again always loses. Sawing bought logs earns a little
(5 -> 2 wood = 6), far less than sawing own logs.

## Use
```js
const region = X.region(biome);                          // X: world-expansion widened country
const game = Tr.make({ start: 'fresh', now, region });    // only for a new game
game.run('region_discover', { site });                    // the hook for Alpha 11 exploration
game.run('region_access', { site });                      // pays the way
game.run('region_acquire', { site });                     // pays the land; then plan the works as always
game.run('import', { res: 'logs', n: 10 }, tapId);        // paid now, arrives in 45 s
game.run('cancel_import', { order: 'o1' }, tapId);
game.run('trade_set', { auto: false, keep: 50 }, tapId);  // automatic buying, money it must not touch
game.trade();                                             // prices, supply per good, orders, blocked reasons, sites, history (last 100)
```
`Tr.make({ land: { wood, stone } })` of 10E.1 still works (no region). Errors: `not_traded, bad_amount, no_truck, no_money, arrived, unknown,
no_site, not_discovered, not_accessible, unknown_site, bad_region, other_world, ambiguous, not_in_this_land, land_fixed, no_start, bad_land`.

## Saves
The trade part is `state.ext.trade`, schema 2. A 10E.1 save loads unchanged (same land, stock, money, deliveries). Joining it to a region is a separate
step: `Tr.migrate(storage, key, region, approved)` writes only with `approved === true`, keeps the original at `key + '.before-10E2'`, and refuses
(`ambiguous`) if a standing works would have no site. A program without trade refuses a trade save and does not overwrite it.
Changed in `tools/economy`: an extension may have several parts and may bring an older part up to date (`upgrade`) when loading.

## Prototype page
`node preview/build.cjs` (six countries). Goods, prices, own production, what is missing, manual and automatic buying, reserve, deliveries, history,
reasons for waiting, a map of the region, way/land/works buttons, save and time away. The "Aufbauhelfer" is the simulated player of the tests and the
"Erkunden" button is a test stand-in; neither is game design.

## Limits

- 22 of 91 countries (all dry, no standing water) have no playable own route to wood yet. Import stays possible; it is not a solution of the owner's rule. Ideas, none built: world expansion, outside settlements, deep wells.
- Pits, irrigated forests and parcels are not drawn.
- Only logs, wood and stone are traded. Food is not. No international trade or price changes.
- Sites are whole plots; the price of way and land is a first guess. The economy's own plots (`claim`) are still separate from the sites of the region.
- The map is a plain grid, no fog graphics. Automatic buying does not step in when an own works runs but is too slow (buy by hand).
- Not tested on a real phone.

## Tests
`node tests/check.cjs`, `node tests/region.cjs`, `node tests/faults.cjs`, `node tests/countries.cjs report.json` (61 countries),
`node tests/preview.cjs` (the page in Chromium; screenshots in `screenshots/`).
