# Integration

Nothing outside `tools/settlements` and `tools/economy` was changed.

## The extension of the economy
`catalog.extension` (see `economy/INTEGRATION.md`). Every hook is empty without it, and the economy is then the accepted one.

| To add to the game | |
|---|---|
| Files | those of `preview/build.cjs` without `map.js` and `ui.js` |
| Instead of `EFEconomy.make` | `EFSettlements.make`, same options |
| `vault.make` | `catalog: EFSettlements.catalog` |
| Everything else | as in `economy/INTEGRATION.md`: one `advance`, one `absence`, one text |

## Workers and the production game (GameCore)
GameCore is not changed, and its machines make exactly the same with a settlement (tested). The mines and smelters counted there therefore need no people today.

Proposal, `EFSettlements.effect(state, machines, research)`:
- `need`: `2 · √machines`, less by up to half through research. 4 machines need 4 people, 100 machines 20. Existing players with many machines are not overwhelmed.
- `have`: people without another job.
- `percent`: 75 to 105 of the usual speed. Never nothing.

To use it, GameCore would need one public factor that `step` multiplies into production, set from outside before `simulate`. **Consequences to decide first:** it changes income and offline time of all players; the tested figures of 8.1 no longer hold; the factor must be part of the save or be worked out before `applyOffline`. Recommended: only for games that begin with a settlement, and only as a bonus (100 to 105) for older ones.

Real plots in the generated country are now found by `../settlement-world` (its INTEGRATION.md). The description below was written before and remains for the shape of the data.

## Landscape and plots (Alpha 08C, read at `ad2a4aa`)
The map in the preview is a drawing. The module knows a plot only by name, kind, area and neighbours. A generated country has to deliver, for each region:

```js
{ region: 'r1', world: 'world:alpha07/1:g2:alpine:6',
  plots: [{ key: 'lake', kinds: ['water', 'build'], area: 8, resources: [...], outline: [[x, y], …], anchor: { x, y, ref } }],
  links: [{ a: 'home', b: 'quarry', by: 'bridge_wood', ref: 'bridge.1' }] }
```
1. The generator divides the land along what is there: rivers, slopes, edges of woods. A river between two plots is a link with a bridge, a steep slope one with a road.
2. `kinds` come from the ground: `rock`, `ore`, `water`, `forest`, `field`, `rail` (long and level), `build` (level and dry). `area` is the number of level building places.
3. Checks before a country is offered: `home` has room for 12; every kind that the way to steel needs exists; from `home` everything can be reached with what can be built by then.
4. Keys must be the same for the same generator, layout, biome and seed. A new generator version keeps the old one or brings a table old key → new key.

Today `land.js` holds one fixed set (`PLOTS`, `LINKS`). It would become the default, with the set of the country handed in by the caller; the state does not change, because it stores keys only.

**Changing the test landscape.** The village carries the identity of its country. When something is owned or built, another country is refused (`world_fixed`) and nothing is changed. The screen must then show the country of the save, or begin a new game with an own save. Buildings are never moved, lost or doubled. *Requests to 08C:* call `run('world', { record })` when a country is chosen; compare with `world.compare` before drawing; do not store the choice for a running game outside its save.

## Several settlements, regions, countries
The state already has `towns` by identifier with `region`, and plot names with their region (`r1.lake`). Not built yet:

| Step | What to do |
|---|---|
| Second settlement in the region | `towns.t2`; `place` leads from building to plot, and a plot needs the field `town`. Work is given out per town; stores stay common until transport between towns is wanted |
| Second region | `regions` instead of `region`, each with plots, links and resources. The hall of a region opens the link |
| Countries | one state per country with its own identity, and a transfer that is booked out of one and into the other under one identifier |
| Single residents | a household has an identifier, size, workers and home. Names, professions and history become a list in the household, drawn from its identifier, so old saves get them without a migration |

## Play styles
| | Normal | Gemütlich | later: demanding | later: "Meine Welt" |
|---|---|---|---|---|
| Work given out | by itself, priorities if wanted | by itself | as Normal | off or by itself |
| Homes, food | the player | the assistant, each can be switched off | the player | optional |
| Money, material, land | needed | the same | the same | off |
| People leave | never | never | possible | never |

Normal and Gemütlich are one rule book; the assistant only presses buttons. "Meine Welt" should be a **catalogue**, not a second program: same state, blueprints without needs, plots without requirements, `growth` optional, and extensions left out where the player does not want people or economy. It gets its own save and its own start; a game never changes from one to the other, so nobody is tempted to free a factory of its costs. Changes to the terrain are a list of edits on top of the generated country: in Normal they are projects with material, work and limits of the ground, in "Meine Welt" they are free.

The five policies are stored without effect. They are meant as weights for the assistant (what it builds) and for later parts of the satisfaction, not as bonuses.

## Further parts of the satisfaction
One entry in `FACTORS` of `people.js`: `[id, (S, C, town, food) → points, most]`, and a sentence in `text.js`. Nature, pollution, noise, schools, health and leisure fit in. When parts are added, the largest possible sum must stay 100 (a test checks it), so existing parts have to give up points.
