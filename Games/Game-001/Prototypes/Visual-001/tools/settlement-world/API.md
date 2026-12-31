# API

All lengths are in tiles (1 tile = 2 m). Positions are `[x, y]` of the game world. Nothing is random: the same country gives the same answers.

## Open

```js
const W = EFSettlementWorld.open({ site, record, areas, catalog, owned, region });
```

`site`: the country as the renderer gets it. `record`: its world record, `null` for the original one; a record that does not fit the site throws.
`areas`: `EFProcGen.factory().factory.areas`. `catalog`: `EFProcGenCatalog`. `owned(plot)`: optional; without it nobody is asked. `region`: default `r1`.

| Member | Meaning |
|---|---|
| `world`, `identity` | `original:alpha07/1` or `world:alpha07/1:g2:<biome>:<seed>`, the same as the economy uses |
| `plots`, `plot(id)` | the eight plots, see below |
| `place` | placement, roads, saving |
| `sites(id)` | places that fit on a plot, worked out when first asked |
| `at(x, y)` | `{ plot, ground }` |
| `join(view)` | settlement view + plots: `{ ok, reason, plots: [{ id, plot, village, owned, state }] }`; `other_world` if the village belongs elsewhere |
| `report()` | tiles by kind, good ground, coherent patches |
| `extension(role)` | for a missing plot: smallest widening of the picture that gives it room, or `side: null` |

## Plot

`id` (`r1.home`, `r1.forest`, `r1.lake`, `r1.field`, `r1.quarry`, `r1.rail`, `r1.mountain`, `r1.residential`), `role`, `key` (the village's plot, `null` for the
extra building land), `name`, `purpose`, `world`, `region`, `state` (`placed`, `small`, `unavailable`, `existing`), `reason`, `polygon`, `area`, `tiles`
(free tiles), `units`, `centre`, `access.foot`/`access.cart` (`at`, `meets`, `length`, `pts`, `bridges`, `grade`), connection `needs`, `neighbours`,
`resources`, `ground` rules, `protected` (only iron works), `missing` (`tiles`, `best`, `least`), `instead` (`{ kind: 'outside', road: 'main' }`).
An unavailable plot has no polygon and nothing can be built on it.

## Placement

```js
const q = W.place.check(type, x, y, { axis: 'x' | 'y' });
```

Answers `{ valid, type, at, axis, snapped, plot, occupied: { box, yard, tiles, height }, entrance: { at, side }, connection: { kind, length, pts, meets },
conflicts: [{ code }], clears, provisional, remaining: { tiles, houses } }`. Positions snap to half tiles. `check` changes nothing; `add(id, ...)` builds if valid.

Conflict codes: `outside, works, water, road, path, building, landmark, slope, field, occupied, not_owned, wrong_land, other_plot, across_border, no_plot,
no_road, no_way, blocks_way, hides_works, no_water, no_stone, no_trees, exists_already, unknown_type, no_position, bad_id`. German texts: `EFWorldText`.

`road(from, to?, { kind: 'foot'|'cart', bridge })` shows a way as it would run and names new bridges; `addRoad(id, ...)` lays it. `remove(id)`, `list()`,
`roads()`, `spots(plotId, types, { any, most })`, `remaining(plotId)`.

`remaining.houses` is an estimate (free level tiles x 0.45 / one house). `Capacity.fill` really places houses and is the measured figure.

## Saving

`save()` gives `{ schema: 1, world, plots, row: [...] }`, only what was chosen. `load(d)` is all or nothing: wrong format, another country, another plot
version or a building that no longer fits refuses the whole save and leaves the present buildings. Ownership stays in the village save (`join`).

## ALPHA 10E

`open` also takes `footprints`, `keep`, `outer`, `more` (world-expansion/API.md). Without them nothing changes.
