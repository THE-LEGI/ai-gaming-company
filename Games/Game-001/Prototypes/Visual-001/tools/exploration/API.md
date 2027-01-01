# API

`require('tools/exploration')`. Time `now` = real seconds since the world was founded. All figures are EXPERIMENTAL.

`create(seed, { areas: [{ id, terrain, x, y }], start: [ids], home }, { people, mode })`, `load(text, people)` -> `{ ok, game }` or `damaged` / `newer_save`; `game.save()`.
`people` = the identity registry (`view`, `remember`).

| Call | Does |
|---|---|
| `view(area)`, `targets()`, `away()` | state, terrain (also of the fogged edge), finds |
| `plan(area, ids, { food, items }, now)` | food needed, missing equipment, travel time |
| `start(area, ids, supplies, now)` | 1-4 adults of 18-64; the host takes the supplies from its stores |
| `advance(now)` | everything due, also offline |
| `options(id)`, `decide(id, 'return' / 'fund' / 'continue', now)`, `recall(id, now)` | choices; no answer in 8 h = safe return |
| `collect(id)` | unused supplies, once |
| `claim(area)` | accessible -> owned; the price is the host's |
| `setMode('normal' / 'cozy')`, `cozyOrder({ party, food, items }, now)`, `cozyOrder(null, now)` | automatic expeditions from a deposited stock; never spends money |

## Rules
- States: unknown -> discovered (reached) -> accessible (searched) -> owned. Set out only next to accessible or owned ground.
- Terrain needs: mountain rope + warm clothes, marsh boots, dry water skins, water boat; winter adds warm clothes in hills and forest.
- Missing equipment or food: safe turn back. No dead ends: after two turn-backs for equipment a long way round (double time) is known; with no food a party forages (3x time, 4x in winter).
- The course is fixed on departure (seed, area, attempt). Frights 25 % (35 % with a cautious member); brave parties may go on free.
- History: 200 reports, those with rare discoveries kept longest. Memories `expedition` and `discovery` go to the residents.
