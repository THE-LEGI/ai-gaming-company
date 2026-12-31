# Integration

Checked against GameCore 8.1 (`Development/web/game-core.js`), Alpha 08A (`641bcc3`) and, reading only, the Alpha 08C branch at `de790be`. 08C changes neither GameCore nor `alpha08/store.js`; it adds a landscape, which only matters for places.

## Who owns what
| | Owner |
|---|---|
| money, total earned, ore, steel in the works, machines, research, contracts, achievements, time of the last visit | **GameCore**, as today |
| logs, construction wood, stone, projects, stores, vehicles, steel that was handed over for building | the economy |

There is no second balance. With an adapter the module has no purse (a save with one is refused) and no own mine or smelter. `core-adapter.js` is the only file that touches a GameCore state.

**Steel.** GameCore makes and sells steel in the same second (`step`). The adapter runs `step`, decides how much steel buildings get, works the sale out again from the figures *before* the second as if that steel had never reached the depot, and only then calls `updateCompany`, which looks at stages and achievements. So money that is not really earned is never seen. The result equals a GameCore that holds the steel back itself (tested against one patched in memory). Automatic: at most half of the steel made, and only while a project lacks it. Contracts come first: what is held back for one is never touched.

**Compatibility mode.** With the adapter and an idle economy, GameCore is identical to the last byte after an hour, also with purchases, research and a contract. This is tested.

**What counts as income (decided by the owner).** Real sales of wood, stone and logs count for `totalEarned` and so for the achievements about earnings. Refunds, cancelled projects and returned material do not. An achievement once earned stays.

## Changes that would be needed, by owner
### GameCore (`Development/web/game-core.js`)
None is strictly required: `step`, `updateCompany`, `offlineCap` and `steelPrice` are public.
1. *Smallest useful change, one line:* in `step`, let the depot sell `Math.min(state.steel - reserved, …)` with an amount given by the caller, for example `step(state, dt, reserved)`. Then the adapter no longer works out the sale again; only that file changes.
2. *Recommended:* a condition "steelworks open" for new games. Today the module does not advance GameCore until the old mine is reopened, so purchase buttons, `mineByHand` and the figures of `flows()` must be hidden by the screen until then.
3. *Optional:* `deserialize` drops fields it does not know. The economy lies beside the state, so this does no harm, but the store must carry it (below).

### Alpha 08 (`alpha08/model.js`, `store.js`, `ui.js`)
1. The clock: `eco.advance(dt)` **instead of** `g.simulate(dt)`. The module advances GameCore itself. Both together would count the time twice.
2. Absence: `eco.absence(now)` **instead of** `g.applyOffline(state, now)`, and `eco.seen(now)` **instead of** `s.lastSeen = now` while the game runs. It uses the limit of GameCore (2 to 8 hours by research) and sets its `lastSeen`. The moment up to which time was credited lies in the economy and never moves back, although GameCore moves its own back when it loads. A save from before version 3 (`fromOldVersion`) must be passed through `applyOffline` once first, because of its old limit.
3. Saving: put `raw.economy = record` in the same place where `raw.alpha` is added, so both are **one text and one write** (`save.pack`, `save.unpack`). Two separate records could lose or double steel when a write breaks off. Around it `vault.js` keeps two whole copies of its own (SAVE_FORMAT.md). Smallest way: `const r = vault.save(coreText, eco.state(), { write: false })`, the store writes exactly `r.text`, then `vault.confirm(r.text)`.
4. Replacing the state (`replace`): call `adapter.use(state)` and open the matching economy part.
5. "Neu anfangen": both parts together, `vault.reset`. Import: `vault.bring`.
6. Contracts for wood and stone: the module has a destination `contract`; the offers belong to GameCore, whose contracts today know ore and steel only.

### Landscape (Alpha 08C and the generator)
A project has a place: a name from `catalog.PLACES`, or `{ x, y, ref }` in world tiles (1 tile = 2 m), `ref` for example `landmark.lookout.1`. The generator already gives `windmill`, `lookout`, `abandoned` and `bridge.*`. It has no old station, watermill or mine; these need objects there first. Do not save positions of generated objects as truth: keep the `ref`, the record of the country already allows building it again.

## Existing players
| Save | Result |
|---|---|
| without an economy (every save up to today) | `unpack` says `none`. `make({ start: 'works', core })`: everything of GameCore stays, chapters 1 to 3 count as done, a forestry, a sawmill, a quarry and an empty yard are added. Nothing is taken or recalculated |
| with an economy | both parts are opened |
| economy damaged | refused with the reason; the steel factory still opens. Keep the text as it is, ask the player, do not overwrite silently |
| opened by an older program and saved again | that program drops the economy from the common text. Our own copy stays; on the next start its buildings are joined with the money and steel the old program has made since (`rejoined`) |

No step is destructive: the old text stays valid for GameCore the whole time.

## Country and places
The landscape of Alpha 08C (checked at `ad2a4aa`) is kept **outside** the save, in `ef-alpha-landscape`. A building at a point of country A must not appear in country B. Therefore the economy carries the identity itself:

- `eco.run('world', { record })` with the record of 08C (`schema, generator, layout, biome, seed, locationId?`), or `null` for the original country. Kept in the state as `world`, with `id` such as `world:alpha07/1:g2:alpine:6`. Generator and layout belong to the identity: another generator makes another country from the same seed. A position of the player is never taken over.
- Until something is planned at `{ x, y }` the country may be changed freely. After that `world_fixed`.
- At the start: `world.compare(eco.state().world, record)` gives `same`, `other` (offer the country of the save, do not move buildings), `unknown` (set it) or `unreadable`.
- The setting outside the save may stay as a wish for a **new** game. For a running game the save decides.
- A new version of the generator must keep the old one, or give a migration of places by their `ref`.

*Request to the owner of 08C:* call `world` after choosing a country, and compare before drawing buildings. No format of 08C changes.

## Extensions (Alpha 10D)
`make({ catalog })` with `catalog.extension` adds a system to the same state, second, purse and books. The only one today is `tools/settlements`. Without it every hook is passed over and the economy is that of 10B.1.

| Member | Asked when |
|---|---|
| `id, schema` | name of its part in `state.ext` and in the record; its version |
| `adopt(S, C, core)` | its part is missing: a new game, or an older save |
| `tick(S, C, X)` | at the end of every second, before the books are closed. `X`: `run, money, pay, emit, away` |
| `before(S, C, X, name, a)`, `after(…, r)` | around every command. `before` may refuse (`{ error, more }`) or complete the fields (`{ args }`) |
| `commands` | further commands, with the same identifiers against double taps |
| `pace(S, C, facility)` | steps of work this second: 0, 1, 2; −1 = nobody there (`no_workers`) |
| `crew(S, C)`, `slots(S, C, n)` | does the building crew work this second; how many of n vehicles have a driver |
| `shares(S, C, res, want)`, `urgent(S, C, res)` | automatic shares of its goods; whether a load goes first |
| `check(S, C, is)` | faults of its part when a save is read |

GameCore is never asked and never changed by an extension. The vault needs the same catalogue: `vault.make({ …, catalog })`.

## Prepared for later (design only, nothing of it is built)
| System | What exists | What is missing |
|---|---|---|
| Invisible grid and snapping | `at: { x, y }`; the module does not judge a place | a service `canPlace(type, x, y) → { ok, x, y, reasons }` with footprints, asked before `plan` |
| Terraforming | phases with free material shares; a project may have any effect type | soil as a resource (dug = stored, or driven away), height changes as a list of edits on top of the generated land, never a changed plan; unlocking by chapter |
| Regions | `regional` store, `export`, places by distance | an own list of stores and facilities per region, a gate that is opened by a project |
| Player-built roads and railways | road and railway effects, provider interface | a network of edges with a level each; the provider answers from it. Improvement then belongs to an edge, not to a key |
| Several factories, other countries | stores and facilities are separate by identifier, totals are only added up | one economy per country with the same source, and a transfer that is booked out of one and into the other under one identifier. GameCore knows one works only |
| Names | `rename`, kept in the save and the history | names for regions and roads |
| Environment | a forest that is cut and grows back (400 trees, one every 4 seconds, 600 at most) | a value per region that is worked out from what stands and goes back by itself when it is removed; noise, water, planted trees |
| Permanent history | `history`: built and demolished, with name, place and time, the last 500 | a chronicle on screen; for more entries a separate record |
| Renovation | phases "restore", `demolish` with own recovery | a project on an existing project (`target`), so that the old one stays until the new one begins |
| Ecology of machines, power | – | see "Electricity" in API.md |
