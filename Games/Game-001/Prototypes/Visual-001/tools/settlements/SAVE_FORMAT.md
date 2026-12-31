# Save format

There is no save of its own. The village is the part `ext.settlements` in the state of the economy, under the same checksum, in the same write. Record of the economy: schema 3, with a new field:

```json
{ "format": "ef-economy", "schema": 3, "ext": { "settlements": 1 }, … "state": { … "ext": { "settlements": { "schema": 1, … } } } }
```
`ext` in the record names the extensions a program must know. One that lacks them answers `newer` and leaves the save alone.

| In `ext.settlements` | |
|---|---|
| `region` | `id` (`r1`), name, `world` (identity of the country), `owned` (plot → second of purchase), `protected`, `policy` |
| `towns.t1` | name, region, `households` (`id, size, workers, home, since`), limit, pause, satisfaction, points to the next arrival, hunger, what was eaten when |
| `place` | project → plot |
| `given` | buildings that were there from the beginning |
| `replace` | new home → the home it replaces |
| `work` | who works where, fixed places, priorities, rest of partial speed |
| `auto` | settings of the assistant, its projects, its last 12 decisions |
| `topics` | subjects the player has met |
| `ids, adopted, schema` | last identifier; second of taking over; version |

Food is in the stores and journeys of the economy, not here. Capacity, workforce, supply and prices are **not** saved but worked out, so they cannot disagree.

The steel milestone is kept as `topics.steel` once steel was really produced; selling or using it does not take it away. A save from 10D that had produced steel keeps the milestone; one that only finished the mine loses it until the first unit is made. In a GameCore game the counter `steelMade` of the company is read; saves older than GameCore 0.7 without it count from the first unit produced after loading.

## Reading
All checks of the economy, then: every field with type and nothing unknown; nobody lives where nobody can live; no home too full; not more people at work than there are; no household twice; the country of the village is the country of the economy. One wrong value refuses the whole save; nothing is repaired silently and nothing is overwritten.

## Saves of Alpha 10B.1 (schema 2)
Opened with everything in them: goods, money, buildings, running projects and levels are the same to the unit. Then a village is added once:
- so many people, houses and farm levels that every existing works has all its workers and everybody eats. What stood on the last day goes on working;
- the plots under existing buildings are owned;
- one cart more, so that food does not take the place of ore on the road;
- a finished windmill gets its grinding part, paused.

Measured with a save written by 10B.1 itself: the old works make at least 90 percent of what they made before in 15 minutes. 10B.1 does not open the new save (`newer`) and does not overwrite it.

A save from before the economy (Alpha 08) starts as in 10B.1 with `start: 'works'`, with a village added.

## Common save with GameCore
`vault.js` as in 10B.1, with one more option: `catalog: EFSettlements.catalog`. Size: about 14 KB for a works; 300 people in 90 houses stay below 120 000 characters, the limit is 200 000.

Checked in a real browser (`tests/browser.cjs`): storage full, storage refused altogether, broken off between the two places, a save cut in half, Alpha 08 playing in between, a save of 10B.1, two tabs.

## Time
One clock: `advance` for playing, `absence(now)` for the time away (2 hours, with GameCore its own limit), both of the economy. The village has none. While away hunger does not grow, nobody leaves, building goes on. The same moment is never counted twice.

## Parcels (10E.3)

`ext.settlements.region.parcels` is optional: `[{ id, kind, method, discovered, accessible, owned, access, price, develop, seconds, readyAt, at, works, legacy? }]`. Trade schema 3 no longer stores sites. A schema 2 save moves them into the register when loaded; a village plot bought there without a site stays owned as `legacy` (no location, nothing can be worked on it). Loading changes nothing on disk. `migrate(storage, key, region, approved)` writes the new form only with `approved === true` and first keeps the unchanged original under `<key>.before-10E3`; if the move is not possible the save is refused and nothing is written.

Optional parcel fields since 10E.4, older saves load without them: `water` (`{source:'surface'}` or `{source:'well', depth, at, cost, seconds, readyAt}`), `variant` (`'hill'`/`'pit'`), `levelled` (`true`). The sawmill bonus result may also be `'already'`.
