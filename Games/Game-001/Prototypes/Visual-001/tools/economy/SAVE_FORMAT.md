# Save format, schema 3

```json
{ "format": "ef-economy", "schema": 3, "catalog": 2, "ext": {}, "revision": 7, "sum": "9k2-5f3a…", "state": { … } }
```
Connected to GameCore this object is the field `economy` inside the text of GameCore. About 6 to 12 KB.

`sum` is FNV-1a over `JSON.stringify(state)`. It finds accidents, not cheating.

| In `state` | |
|---|---|
| `t, rest, lastSeen` | second of the economy, rest of a second (a debt of up to a microsecond is possible), moment up to which time was credited (never moves back) |
| `seq, ids` | number of the last booking; last identifier given. Neither is ever used again |
| `connected, start, given` | with GameCore or not; starting condition; what counts as built |
| `purse` | money, only when not connected |
| `stores, facilities, stands` | inventories, facilities with their running batch, forests |
| `projects` | including `claims` (reservations), `order` (steel ordered by hand), `built`, phase, priority, recovery |
| `ships` | loads and return journeys |
| `tech, use` | levels of the four improvements; short tallies for the display of bottlenecks |
| `world` | identity of the country, or `null` (INTEGRATION.md) |
| `alloc, sent, credit` | mode, shares, overflow; what each destination has had; steel still owed by GameCore |
| `flow, runs` | totals of every entrance and exit, and of finished batches: with these the books can be checked without the journal |
| `journal, history, done` | last 60 bookings; what was built and demolished; last 200 command identifiers with their answers |
| `ext` | parts of extensions, by name (Alpha 10D: `settlements`). Empty for the economy alone |

Bonuses, free room, commitments and totals are **not** saved. They are worked out, so they cannot disagree.

## Reading
`save.read(text)` gives `{ ok: true, state }` or `{ ok: false, reason, problems }`. Reasons: `none, not_a_save, unreadable, damaged, newer`. In this order: text, format, version, checksum, every field with its type and nothing unknown, references, then the whole books. Nothing is repaired: one wrong value and the text is refused. Tested with 18 forged states that have a correct checksum (more goods than the books, negative, fractions, claims on nothing, progress without material …).

## Interrupted writes
`save.keeper(storage, name)` writes in turn into two places and reads the newer one that is whole. A broken write costs at most what happened since the last good one. This is for the module alone (preview). Together with GameCore use the vault.

## The common save (`vault.js`)
**Problem.** The economy lies in the text of the game, so that both are always of the same moment. But Alpha 08 passes over the field `economy` and writes the save back without it.

**Solution.** Every save is written whole (GameCore, economy, country) into one of two places of our own (`<name>.a`, `.b`) *first*, then into the save of the game, then a mark (`.ok`) that it arrived there. Older programs do not know these places.

`load()` answers with `how`:

| `how` | When | What is opened |
|---|---|---|
| `new` | nothing there | – |
| `adopt` | save from before the economy | GameCore as it is; begin with `start: 'works'` |
| `loaded` | normal | the save of the game |
| `restored` | the last write broke off, or the save of the game is broken or older | our copy; the broken text is put aside |
| `rejoined` | an older program went on from exactly our last save | its GameCore (money, steel, progress) **and** our buildings. Steel handed over before was already missing in its text, so it is counted once |
| `reset` | the player began anew in the older program | the new game; the old one is put aside |
| `choice` | it cannot be known (`other_game`, `unsure`, `no_revision`, `economy_damaged`, `slots_damaged`, `unreadable`) | nothing. Both sides are described; the player decides, `decide(id)`. Nothing is written before, and the other side is put aside |
| `blocked` | written by a newer program | nothing is ever written |

`save()` refuses: before `load()`, during a choice, when a newer save lies there (`stale`, a second window), above 200 000 characters (`too_large`, the limit of `alpha08/store.js`).

**Put aside** (`<name>.aside`, `.aside.1` …): never removed by the module. The screen should offer to export and delete them; without room for one, `decide`, `reset` and `bring` do nothing.

**Import** (`bring`): the whole text or nothing, checked first. It replaces the game and never adds to it, so nothing can be doubled by importing twice.

**Recovery by hand:** `<name>.a` and `.b` hold `{ format, schema, sum, text }`; `text` is a complete save that also Alpha 08 opens.

**Size:** 8 KB for a small works, 73 KB with 100 buildings standing. Finished projects that are gone: the last 20; history: the last 500.

**Not covered:** the IndexedDB copy of `alpha08/store.js` is not read by the vault. If the browser deletes all storage, only an exported text helps.

## Changing the format
**Schema 1 → 2** happens when reading: `ms` becomes `rest`; improvements start at level 0; tallies, orders and country empty. Goods, projects and bookings are not touched. Tested with saves written by 10B itself (`tests/fixtures/`). 10B refuses a save of schema 2 as `newer` and leaves it alone.

**Schema 2 → 3** (Alpha 10D): `ext: {}` is added, nothing else changes. `ext` in the record names the extensions with their version that the state needs; a program without them answers `newer` and overwrites nothing. An extension takes over an older state itself. 10B.1 refuses schema 3 as `newer`.

Raise `SCHEMA` and add `MIGRATE[n]`, a function from schema n to n + 1; the result is checked like any other. A `newer` save is never overwritten. **Changed costs** do not touch running projects, which keep their own needs. Removing or shrinking a definition (a resource, a store limit, a number of phases) needs a migration, otherwise old saves are refused.
