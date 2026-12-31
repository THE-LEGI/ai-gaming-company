# Resource economy and construction foundation (Alpha 10B, corrected in 10B.1)

A simulation module without a screen: wood, stone and steel are made, stored, driven, reserved and built in, and every unit is accounted for. It is not part of the game yet. Nothing outside this folder was changed, and no save of the game is read or written.

Alpha 10D added an interface for extensions (INTEGRATION.md) and save schema 3; the rules and figures of the economy are those of 10B.1. Its extension is `tools/settlements`. In the tests, the forged save of `unit` got the new field `ext`.

**All costs, rates and times are experimental** ([BALANCING.md](BALANCING.md)), except the few repeated from GameCore 8.1.

| Look at | For |
|---|---|
| `preview/EF-Economy-Preview.html` | trying it out: one file, offline, German. "Ausbau" shows bottlenecks, prices and what a purchase really brings, "Testen" has the development controls |
| [API.md](API.md) | commands, views, events, definitions |
| [INTEGRATION.md](INTEGRATION.md) | what the owners of the game would have to change, migration, preparation for later systems |
| [SAVE_FORMAT.md](SAVE_FORMAT.md) | the record, its checks, the common save with GameCore, older programs, recovery |
| [KNOWN_ISSUES.md](KNOWN_ISSUES.md) | what is missing or simplified |

## Parts
| File in `src/` | Task |
|---|---|
| `catalog.js` | data only: resources, recipes, facilities, stores, phases, blueprints, transport, starting conditions |
| `ledger.js` | the books. The only place where a quantity changes, and `audit()` |
| `stores.js` | room, reservations, commitments; worked out, never kept twice |
| `production.js` | facilities and batches |
| `transport.js` | journeys; the replaceable provider; the four improvements |
| `projects.js` | blueprint, building site, phases, cancelling, demolition |
| `distribution.js` | automatic and manual shares, who gets the next vehicle |
| `economy.js` | the front door: commands, clock, absence, view |
| `progression.js` | the three chapters, and whether steel can still be reached |
| `save.js` | writing, reading, checking |
| `core-adapter.js` | the border to GameCore 8.1 |
| `insight.js` | why something waits, where it is held up, what a purchase would bring. Only reads |
| `vault.js` | one save for GameCore, economy and country, with a second place that older programs do not touch |
| `world.js` | the identity of the country the buildings stand in |

`preview/ui.js` is the simple screen, `preview/dev.js` the development controls. Nothing in `src/` knows either.

## Rules of the books
A unit is in exactly one place: in a store, in a facility (`wip`), in a vehicle, built into a project, or gone through a named exit (used, sold, contract, waste, handed to GameCore). `post()` moves it from one place to another in one step, or refuses and changes nothing.

- **Reserved** is a claim on units in a store, not a place. So it cannot be counted twice.
- A load leaves its store at departure and enters the next one at the confirmed delivery. In between it is only in the vehicle.
- Material reaches a building site only by a journey, and leaves it only by a journey.
- Work and material go together: a second of work is only done when the material it needs lies on the site.
- Whole units and whole seconds only. No clock, no chance: same state and same commands give the same result.
- A command with an identifier works once, also after a reload.
- One second is one transaction: `open` (GameCore makes and sells) → `take` (steel for buildings, the sale is worked out again) → `close` → … → `commit` (only now achievements). Commands run only between two seconds and see only what is saved, so they give the same answer before and after loading.

## The four corrections of 10B.1
`node tests/defects.cjs` measures them; `node tests/defects.cjs out.json <folder with other sources>` measures other sources. With the sources of 10B (`45f68af`): 0 of 4 (`tests/evidence/defects-before.json`), now 4 of 4.

| | Before | Now |
|---|---|---|
| 60 seconds at 30 / 60 / 90 / 120 / 144 Hz | 59.4 / 61.2 / 59.4 / 57.6 / 60.48 | 60 each |
| absence at +60, +30, +60 s | 60, 0, 30 s credited | 60, 0, 0 |
| total earned 9984, steel wanted for a bridge | "10 000 earned" given at 9992 | given when 10 000 are really earned |
| one unit of steel by hand, all steel set to sale | accepted before loading, refused after | the same answer |

**Tolerance of time:** the sum of all calls and the counted time differ by less than one microsecond, however many calls there are (tested with ten million). A second counts as full from one microsecond before its end.

## Tests
`node tests/all.cjs` (about 50 seconds with four processes, needs Playwright only for `preview`). Reports: `tests/reports/`, figures of the version before: `tests/evidence/`.

| Test | Shows |
|---|---|
| `defects` | the four corrections, also measurable on older sources |
| `unit` | every rule by itself, 18 forged saves with a valid checksum, broken writes |
| `time` | frames from 30 to 240 Hz and irregular ones, saving within a second, absence, clock set back, achievements, and the same figures as a GameCore that really holds steel back (made in memory only) |
| `compat` | with the real, unchanged GameCore 8.1 |
| `vault` | the common save, with the real store of Alpha 08 as the older program; storage failing after 0, 1 and 2 writes; saves written by 10B itself |
| `logistics` | what each improvement is good for, forecasts that come true, reasons for waiting |
| `examples` | the six example projects |
| `reference` | four kinds of players (15 variations each) and nine ways to play, from nothing to steel |
| `fuzz` | 60 chance players, books checked after every second, over 4000 commands compared with a saved and loaded twin, afterwards steel must still be reachable |
| `faults` | 36 faults planted in the sources one at a time; each must be noticed |
| `preview` | the built page at three screen sizes, offline |
| `performance` | alone, after the others |

`tests/verify.cjs` is a second accountant, written apart from `ledger.js`: he rebuilds every pile from the journal alone. `node preview/build.cjs` builds the page, with `--check` it only compares.

**Tests that were changed in 10B.1, and why**
- `faults`: a planted fault whose text did not fit the source any more counted as "noticed". This was true for one of the 29 in the report of 10B ("work without material"). Now it stops the test; the fault fits again and is noticed. Seven faults for the four corrections were added.
- `reference`: new players and the new target times instead of "15 to 25 minutes".
- `unit`: prices are read from the catalogue; "shares below 100" gets more vehicles, because loading now takes time; "passes its share on" asks for more than 20 stones sold in 10 minutes instead of 50, and that none was stored: quarry and vehicles are slower than before.
- `compat`: the call `second()` is now `open()`.
- `fuzz`: compares GameCore without regard to the order of fields, which GameCore itself changes when it loads.
