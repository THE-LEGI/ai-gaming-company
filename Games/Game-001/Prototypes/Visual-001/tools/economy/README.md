# Resource economy and construction foundation (Alpha 10B)

A simulation module without a screen: wood, stone and steel are made, stored, driven, reserved and built in, and every unit is accounted for. It is not part of the game yet. Nothing outside this folder was changed, and no save of the game is read or written.

**All costs, rates and times are experimental** ([BALANCING.md](BALANCING.md)), except the few repeated from GameCore 8.1.

| Look at | For |
|---|---|
| `preview/EF-Economy-Preview.html` | trying it out: one file, offline, German. The tab "Testen" has the development controls |
| [API.md](API.md) | commands, views, events, definitions |
| [INTEGRATION.md](INTEGRATION.md) | what the owners of the game would have to change, migration, preparation for later systems |
| [SAVE_FORMAT.md](SAVE_FORMAT.md) | the record, its checks, interrupted writes |
| [KNOWN_ISSUES.md](KNOWN_ISSUES.md) | what is missing or simplified |

## Parts
| File in `src/` | Task |
|---|---|
| `catalog.js` | data only: resources, recipes, facilities, stores, phases, blueprints, transport, starting conditions |
| `ledger.js` | the books. The only place where a quantity changes, and `audit()` |
| `stores.js` | room, reservations, commitments; worked out, never kept twice |
| `production.js` | facilities and batches |
| `transport.js` | journeys; the replaceable provider |
| `projects.js` | blueprint, building site, phases, cancelling, demolition |
| `distribution.js` | automatic and manual shares, who gets the next vehicle |
| `economy.js` | the front door: commands, clock, absence, view |
| `progression.js` | the three chapters, and whether steel can still be reached |
| `save.js` | writing, reading, checking |
| `core-adapter.js` | the border to GameCore 8.1 |

`preview/ui.js` is the simple screen, `preview/dev.js` the development controls. Nothing in `src/` knows either.

## Rules of the books
A unit is in exactly one place: in a store, in a facility (`wip`), in a vehicle, built into a project, or gone through a named exit (used, sold, contract, waste, handed to GameCore). `post()` moves it from one place to another in one step, or refuses and changes nothing.

- **Reserved** is a claim on units in a store, not a place. So it cannot be counted twice.
- A load leaves its store at departure and enters the next one at the confirmed delivery. In between it is only in the vehicle.
- Material reaches a building site only by a journey, and leaves it only by a journey.
- Work and material go together: a second of work is only done when the material it needs lies on the site.
- Whole units and whole seconds only. No clock, no chance: same state and same commands give the same result.
- A command with an identifier works once, also after a reload.

## Tests
`node tests/all.cjs` (about 20 seconds, needs Playwright only for `preview`). Reports: `tests/reports/`.

| Test | Shows |
|---|---|
| `unit` | every rule by itself, 18 forged saves with a valid checksum, broken writes |
| `compat` | with the real, unchanged GameCore 8.1 |
| `examples` | the six example projects |
| `reference` | five reference players from nothing to steel |
| `fuzz` | 60 chance players, books checked after every second, afterwards steel must still be reachable |
| `faults` | 29 faults planted in the sources one at a time; each must be noticed |
| `preview` | the built page at three screen sizes, offline |

`tests/verify.cjs` is a second accountant, written apart from `ledger.js`: he rebuilds every pile from the journal alone. `node preview/build.cjs` builds the page, with `--check` it only compares.

Three faults the tests found during the work and that are fixed: the event "completed" lost its name; the starting condition "stocked" held more than fits; and a forest that made more than could be driven away took every vehicle, so that stone waited for over an hour.
