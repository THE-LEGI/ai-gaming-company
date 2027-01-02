# API

`require('tools/exploration')`. Time `now` = real seconds since the world was founded. All figures are EXPERIMENTAL.

`create(seed, { areas: [{ id, terrain, x, y, links?, distance?, detour? }], start: [ids], home }, { people, mode, host })`, `load(text, people, host)` -> `{ ok, game }` or `damaged` / `newer_save` / `older_save` (schema 2; the unreleased schema 1 is not converted); `game.save()`.
Geography: `links` = neighbouring area ids (both ways; else the grid), `distance` = steps from home, `detour = { avoids: [items], factor }` only where the land has a way round; never for a boat.
`host.canLeave(id)` = false while a resident is needed elsewhere.
`people` = the identity registry (`view`, `remember`).

| Call | Does |
|---|---|
| `view(area)`, `targets()`, `away()` | state, terrain (also of the fogged edge), finds |
| `plan(area, ids, { food, items }, now)` | food needed, missing equipment, travel time |
| `start(area, ids, supplies, now)` | 1-4 adults of 18-64; the host takes the supplies from its stores |
| `advance(now)` | everything due, also offline |
| `options(id)`, `decide(id, 'return' / 'fund' / 'continue', now)`, `recall(id, now)` | choices; no answer in 8 h = safe return |
| `collect(id)` | unused supplies and their owner (`manual` / `cozy`), once |
| `expeditions()` | what the village may know of journeys under way |
| `notices()`, `acknowledge(n)` | home notifications: `decision`, `returned`, `rare` |
| `absent()` | away residents, and how many per game household |
| `needed()` | equipment without which a place in reach stays shut |
| `claim(area)` | accessible -> owned; the price is the host's |
| `setMode('normal' / 'cozy')`, `cozyOrder({ key?, party, food, items }, now)`, `cozyOrder(null, now)` | automatic expeditions from a deposited stock; never spends money |

## Rules
- States: unknown -> discovered -> accessible -> owned; learned when the party is home (a call for a decision reveals the place earlier). Set out only next to accessible or owned ground.
- Terrain needs: mountain rope + warm clothes, marsh boots, dry water skins, water boat; winter adds warm clothes in hills and forest.
- Missing equipment: safe turn back. A declared way round is known after two turn-backs. Missing food is gathered: time factor 1 + share lacking x (terrain forage - 1), forage 2 (meadow, forest) to 4 (dry), +1 in winter.
- Supplies stay with their owner: cozy journeys return into the cozy stock (or wait for `collect`), manual ones only to `collect`. Only cozy journeys decide by themselves.
- The course is fixed on departure (seed, area, attempt). Frights 25 % (35 % with a cautious member); brave parties may go on free.
- History: 200 reports, those with rare discoveries kept longest. Memories `expedition` and `discovery` go to the residents.
