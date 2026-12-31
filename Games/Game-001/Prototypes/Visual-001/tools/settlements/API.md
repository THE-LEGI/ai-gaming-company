# API

```js
const E = require('.');                         // in a page: EFSettlements, after the files of preview/build.cjs
const game = E.make({ start: 'fresh', now: Date.now() });
game.advance(seconds);                          // the one clock, for economy and village
game.run('claim', { plot: 'forest' }, 'tap-17'); // { ok, … } or { ok: false, error, … }; the same id twice acts once
game.settlement();                              // everything a screen needs about the village
E.write(game.state());  E.read(text);
```
`make` takes the options of the economy (`start`: `fresh`, `works`, `stocked`; `core`, `state`, `now`) and `settlement: false` for plain Alpha 10B.1. Everything in `economy/API.md` stays valid.

## Commands
A refused command changes nothing.

| Command | Fields | Errors |
|---|---|---|
| `claim` | `plot`: `forest` or `r1.forest` | `unknown, owned, no_access {missing}, not_ready, no_money {cost}` |
| `renew` | `project` (a home), `to` (blueprint) | `wrong_project, unknown_type, locked, no_area, exists` and those of `begin` |
| `growth` | `on` | |
| `limit` | `people`: number or `null` | `bad_amount` |
| `work` | `job`, `priority` 1–5, `fixed`: number or `null` (automatic) | `unknown, bad_priority, bad_amount, no_workers` |
| `assist` | `mode`: `cozy`/`normal`, or `on`, `homes`, `food`, `keep` (money it must leave) | `bad_mode, bad_amount` |
| `protect` | `plot`, `on`: the assistant does not build there | `unknown` |
| `policy` | `nature, rural, industrial, urban, individual`: kept, without effect today | `unknown` |
| `town` | `name` | `bad_name` |

Commands of the economy that behave differently:
- `plan` also takes `plot`; without it a suitable plot is chosen. `wrong_land` if the type cannot stand there. One may plan on land one does not own yet.
- `begin`: `no_land {plot}`, `no_area {plot}`.
- `demolish`, `relocate` of a home in use: `occupied {residents, places}` unless the other homes have room, or `shelter: true` is given.
- `world`: `world_fixed` when the village already belongs to another country.

`assist({ mode: 'cozy' })` clears fixed places of work; priorities stay.

## View: `settlement()`
| Field | |
|---|---|
| `town, region, policy` | identity and name |
| `people, households, capacity, free, sheltered` | `sheltered`: people without a home at the moment |
| `workforce, employed, unemployed, workplaces` | three different figures: of working age, at work, places of work |
| `jobs[]` | `id, name, need, staff, fixed, priority` |
| `homes[]` | `id, name, type, capacity, quality, residents, renew[]` |
| `food` | `stock, makes, eats, surplus` (portions, per minute), `feeds` (people the harvest can feed for good), `lasts` (seconds), `kinds, short, by` |
| `satisfaction, mood.parts[]` | 0–100, and each part with `points` and `most` |
| `growth` | `ok, stops[], next` (seconds), `size, speed, open` |
| `emergency, loss, speed` | empty stores; percent lost by hunger (at most 15); speed of everybody |
| `coming` | homes and food being built: `homes, places, food, portions` |
| `remedy`, `blocked`, `lift` | what would end a food shortage; the one thing that has stopped (no road, missing material); a better works |
| `plots[]` | `id, key, name, owned, area, used, resources, use, natural, access, levels, needs, price, free, protected, buildings` |
| `plots[].levels` | `known, foot, owned, build, heavy, works`: each stage of access by itself |
| `assistant` | settings, current projects, `log[]` of decisions with reasons |
| `topics` | subjects the player has met, with the second: what a screen may show |

`growth.stops`: `paused, limit, shelter, homes, reserve, food, jobs, mood, roads`.

## Requirements of a plot
`{ all: […] }`, `{ any: […] }`, `{ pay }`, `{ people }`, `{ built }`, `{ done: task }`, `{ milestone }`, nested as needed. Besides, a plot must be a neighbour of owned land over an open link; a link may need a bridge or a road (`LINKS[].by`). `needs` in the view has the same shape with `have, need, ok, cost`. With `any`, the cheapest open way is used.

## Events (`game.on`)
`arrived_people {household, size}`, `food_short`, `food_back`, `claimed {plot, cost}`, and all of the economy.

## Text
`E.text.hint(view, step)`: the one most useful hint, or `null` (the first of `EFSetAdvice.list(view, step)`; order: 1 food and recovery, 2 stopped production, 3 workers, 4 homes, 5 better works, 6 new land, 7 remark); `access(plot)`: the six access lines; `arrival, why, mood, needs, plot, log`: German sentences for codes.

## Workforce for the production game
`E.effect(state, machines, research)` → `{ need, have, percent }`. A proposal, not applied anywhere: see INTEGRATION.md.
