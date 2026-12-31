# API

```js
const E = require('./index.js');                      // in a page: the files of src/ in the order of preview/build.cjs, then EFEconomy.make
const eco = E.make({ start: 'fresh', now: Date.now() });
const { project } = eco.run('plan', { type: 'bridge_wood' });
eco.run('begin', { project }, 'tap-17');              // the third value makes the command safe against repetition
eco.advance(1);                                       // seconds; fractions are kept for the next call
```

`make({ start, now, state, core, provider, catalog })`: `state` from `save.js`; `core` from `core-adapter.js`; without `core` the module has its own, isolated money and steelworks.

| On `eco` | |
|---|---|
| `run(name, args, id)` | `{ ok: true, … }` or `{ ok: false, error, … }`; a refused command changes nothing |
| `advance(seconds)` | any length; returns the whole seconds that were calculated |
| `seen(now)` | to be called while the game runs: time up to `now` is counted. Never moves back |
| `absence(now)` | time away, once, also if the clock was set back: `{ away, counted, cap, capped, money, change, completed, stopped }` |
| `view()` | everything for a screen: resources, stores, facilities, projects, vehicles, blueprints. A copy except `history`; do not change it |
| `on(f)` | events; returns a function that ends it |
| `audit()` | `[]` when every unit is accounted for |
| `fork()` | an independent copy, GameCore part included, to look ahead |
| `journal()` | the last 60 bookings: `[number, second, kind, resource, amount, from, to]` |
| `state()` | the state itself, for `save.js` and tests. Never change it from outside |

## Commands
| Command | Arguments | Notes |
|---|---|---|
| `plan` | `type, name?, at?, priority? 1–5, auto?` | a blueprint: costs, reserves and moves nothing |
| `begin` | `project` | takes the money, opens the site. `locked`, `no_money` |
| `reserve` / `release` | `project` | claims what lies free in the stores / gives it up |
| `contribute` | `project, res, n` | by hand; `{ got, ordered }`. `got`: free goods, up to `n` and up to the need. `ordered`: steel that is not there yet and is taken from the next seconds of the smelter, before the automatic share. Pausing or releasing ends the order |
| `auto` | `project, on` | whether the project helps itself |
| `pause` / `resume` | `project` | a pause frees reservations; goods on the site stay |
| `priority` | `project, value` | 5 is served first |
| `cancel` | `project` | unused material comes back whole, built-in material 80 percent, money for work not done |
| `demolish` | `project` | 50 percent of the material |
| `relocate` | `project, at` | 80 percent, and a new blueprint with the same name at the new place |
| `rename` | `kind: project/facility/store, id, name` | up to 40 characters; the screen must still escape it |
| `allocate` | `res?, shares?, overflow?, mode?` | see below |
| `facility` | `id, paused` | a batch that was begun stays |
| `upgrade` | `id` | one more line |
| `improve` | `what: vehicles/load/handling/yard` | see "Improvements". `highest_level`, `no_money` |
| `world` | `record` | which country this is (INTEGRATION.md). `world_fixed` once something is planned at a point of another one |
| `contract` | `res, need, reward` | isolated demand for goods; contracts of GameCore stay in GameCore |
| `region`, `roads` | `open` | region reachable / transport possible |
| `discard` | `store, res, n` | the only way to throw something away, booked as waste |

## Distribution
Destinations: `sell`, `store`, `build`, `process`, `contract`, `export`. Whole percent, 100 at most.

**Automatic** (default): processing and building first, the rest is stored and sold. A store that is nearly full sells. If a planned project only lacks money, more is sold. Facilities that run dry are supplied from the stores.

**Manual**, per resource: `allocate({ mode: 'manual', res: 'steel', shares: { sell: 30, store: 15, build: 25, process: 20, export: 10 } })`. Resources without own shares stay automatic. For a resource with own shares, projects no longer help themselves from the stores.

| Case | What happens |
|---|---|
| destination needs nothing, does not exist or is closed | its share goes to the `overflow` list in order (default `store`, `sell`), then to the other destinations that have a share, else the goods stay |
| shares below 100, with overflow | the rest goes to the overflow |
| shares below 100, `overflow: []` | that part of the store beside the facility stays filled; what is above it leaves by the shares |
| everything full, nobody wants it | the goods stay, the facility stops with `no_room`, and starts again by itself |
| several projects want the same | priority, then age |
| a load arrives and does not fit | another store; else the market, if `sell` is allowed; else it waits in the vehicle |
| shares changed during production | counts from the next load; goods on the way keep their destination |

Vehicles go to the pile that has waited longest; waiting for building, processing or a contract counts three times.

## Projects
`blueprint → active ⇄ paused → done → emptying → demolishing → clearing → gone`; cancelling: `→ clearing → cancelled`. In `clearing` the material is driven back; with full stores this waits and loses nothing.

`view().projects[i].res[r]`: `needed, reserved, transit, site, consumed, delivered (site + consumed), missing`. `waits`: `material`, `crew` or `null`.

Phases (`catalog.PHASES`) give for each step the share of the work and, separately, of the material. Bridges, ways, restorations and buildings have their own.

## Events
`planned, construction_started, departed, arrived, returned, no_room, diverted, phase_done (phase: foundation …), crew (workforce at work or gone), construction_paused, construction_resumed, completed, clearing, cancelled, emptying, demolition_started, gone, facility, upgraded, allocation, contract_done, transport_blocked, transport_open`. Each has `n`, `t`, `type`. For an animation of a delivery: `departed` … `arrived` carry the shipment. Events are not saved.

## Improvements
Four for the whole works, each with levels, a rising price and one figure it changes (`catalog.IMPROVEMENTS`); `view().improvements` has `now`, `next`, `cost`, `level`, `purpose`. They add to upgrades of facilities, roads, bridges and warehouses.

## Insight (reads only)
| `E.insight` | |
|---|---|
| `why(eco, project)` | reasons for waiting, nearest first: `[{ code, res?, facility?, input?, … }]`. Codes: `project_paused, needs_building, money, ready, clearing, crew, roads, on_the_way, arrived, by_hand, no_maker, steel_share, share, paused, vehicles, nature, input, goes_elsewhere, rate` |
| `traffic(state)` | last one to two minutes in percent: vehicles busy, time in which goods waited for a vehicle, each facility working / without input / full |
| `options(eco)` | everything that can be bought |
| `forecast(eco, option, seconds)` | plays ahead in two copies, with and without it: `{ gain, sooner, project }`. About 8 ms for 300 seconds in a small works |
| `advice(eco, seconds)` | the useful ones, best for the price first |

`gain` counts money and goods in stores, on sites and in buildings. Goods that nobody drives away do not count.

## Transport provider
`{ quote(S, C, from, to, res) → { capacity, seconds, back } }`. The simple one uses straight distances. A later one with real roads and vehicles answers the same question, and must give the same answer for the same state. Improvements are worked out from the projects that stand; one `key` counts once, and a demolished one stops at once.

## GameCore adapter
`made(resource)`: read only, how much of a resource GameCore has really produced (steel). Used by the steel milestone of the settlements.

## New definitions
A resource, recipe, facility or blueprint is an entry in `catalog.js`; `catalog.problems(c)` names mistakes, `catalog.describe(c, 'wood')` lists everything about one. Cement, glass, copper, aluminium, fuel and machinery fit this way. **Electricity does not**: it cannot be stored and driven, and needs its own small balance per second.
