# Integration

Checked against GameCore 8.1 (`Development/web/game-core.js`), Alpha 08A (`641bcc3`) and, reading only, the Alpha 08C branch at `de790be`. 08C changes neither GameCore nor `alpha08/store.js`; it adds a landscape, which only matters for places.

## Who owns what
| | Owner |
|---|---|
| money, total earned, ore, steel in the works, machines, research, contracts, achievements, time of the last visit | **GameCore**, as today |
| logs, construction wood, stone, projects, stores, vehicles, steel that was handed over for building | the economy |

There is no second balance. With an adapter the module has no purse (a save with one is refused) and no own mine or smelter. `core-adapter.js` is the only file that touches a GameCore state.

**Steel.** GameCore sells its steel in the second in which it is made. The adapter therefore takes steel from the stock, and what is missing from the sales of that same second, for exactly the money they brought, also in `totalEarned`. The result is the same as if the depot had not sold it. Automatic: at most half of the steel made, and only while a project lacks it. Contracts come first: what is held back for one is never touched.

**Compatibility mode.** With the adapter and an idle economy, GameCore is identical to the last byte after an hour, also with purchases, research and a contract. This is tested.

**Money from wood and stone** goes into `money` and `totalEarned`, so it counts for the achievements about earnings. *Decision needed*: if they are to stay "steel only", GameCore needs a second counter.

## Changes that would be needed, by owner
### GameCore (`Development/web/game-core.js`)
1. *Recommended:* `holdForConstruction(state, share)` beside the holding back for contracts, and a function to withdraw it. Then the taking back of sales in the adapter goes away; only that file changes.
2. *Recommended:* a condition "steelworks open" for new games. Today the module does not advance GameCore until the old mine is reopened, so purchase buttons, `mineByHand` and the figures of `flows()` must be hidden by the screen until then.
3. *Optional:* `deserialize` drops fields it does not know. The economy lies beside the state, so this does no harm, but the store must carry it (below).

### Alpha 08 (`alpha08/model.js`, `store.js`, `ui.js`)
1. The clock: `eco.advance(dt)` **instead of** `g.simulate(dt)`. The module advances GameCore itself. Both together would count the time twice.
2. Absence: `eco.absence(now)` **instead of** `g.applyOffline(state, now)`. It uses the limit of GameCore (2 to 8 hours by research) and sets its `lastSeen`. A save from before version 3 (`fromOldVersion`) must be passed through `applyOffline` once first, because of its old limit.
3. Saving: put `raw.economy = record` in the same place where `raw.alpha` is added, so both are **one text and one write** (`save.pack`, `save.unpack`). Two separate records could lose or double steel when a write breaks off.
4. Replacing the state (`replace`): call `adapter.use(state)` and open the matching economy part.
5. "Neu anfangen": both parts together.
6. Contracts for wood and stone: the module has a destination `contract`; the offers belong to GameCore, whose contracts today know ore and steel only.

### Landscape (Alpha 08C and the generator)
A project has a place: a name from `catalog.PLACES`, or `{ x, y, ref }` in world tiles (1 tile = 2 m), `ref` for example `landmark.lookout.1`. The generator already gives `windmill`, `lookout`, `abandoned` and `bridge.*`. It has no old station, watermill or mine; these need objects there first. Do not save positions of generated objects as truth: keep the `ref`, the record of the country already allows building it again.

## Existing players
| Save | Result |
|---|---|
| without an economy (every save up to today) | `unpack` says `none`. `make({ start: 'works', core })`: everything of GameCore stays, chapters 1 to 3 count as done, a forestry, a sawmill, a quarry and an empty yard are added. Nothing is taken or recalculated |
| with an economy | both parts are opened |
| economy damaged | refused with the reason; the steel factory still opens. Keep the text as it is, ask the player, do not overwrite silently |
| opened by an older program and saved again | that program drops the economy. Buildings and steel already handed over are then lost; the steel factory is not. Do not go back to an older version after release |

No step is destructive: the old text stays valid for GameCore the whole time.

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
| Permanent history | `history`: built and demolished, with name, place and time, up to 5000 | a chronicle on screen; for more entries a separate record |
| Renovation | phases "restore", `demolish` with own recovery | a project on an existing project (`target`), so that the old one stays until the new one begins |
| Ecology of machines, power | – | see "Electricity" in API.md |
