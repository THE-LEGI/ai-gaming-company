# Save format, schema 1

```json
{ "format": "ef-economy", "schema": 1, "catalog": 1, "revision": 7, "sum": "9k2-5f3a…", "state": { … } }
```
Connected to GameCore this object is the field `economy` inside the text of GameCore. About 6 to 12 KB.

`sum` is FNV-1a over `JSON.stringify(state)`. It finds accidents, not cheating.

| In `state` | |
|---|---|
| `t, ms, lastSeen` | second of the economy, rest in milliseconds, last visit |
| `seq, ids` | number of the last booking; last identifier given. Neither is ever used again |
| `connected, start, given` | with GameCore or not; starting condition; what counts as built |
| `purse` | money, only when not connected |
| `stores, facilities, stands` | inventories, facilities with their running batch, forests |
| `projects` | including `claims` (reservations), `built`, phase, priority, recovery |
| `ships` | loads and return journeys |
| `alloc, sent, credit` | mode, shares, overflow; what each destination has had; steel still owed by GameCore |
| `flow, runs` | totals of every entrance and exit, and of finished batches: with these the books can be checked without the journal |
| `journal, history, done` | last 60 bookings; what was built and demolished; last 200 command identifiers with their answers |

Bonuses, free room, commitments and totals are **not** saved. They are worked out, so they cannot disagree.

## Reading
`save.read(text)` gives `{ ok: true, state }` or `{ ok: false, reason, problems }`. Reasons: `none, not_a_save, unreadable, damaged, newer`. In this order: text, format, version, checksum, every field with its type and nothing unknown, references, then the whole books. Nothing is repaired: one wrong value and the text is refused. Tested with 18 forged states that have a correct checksum (more goods than the books, negative, fractions, claims on nothing, progress without material …).

## Interrupted writes
`save.keeper(storage, name)` writes in turn into two places and reads the newer one that is whole. A broken write costs at most what happened since the last good one. In the game this is not needed: there the economy lies in the text of GameCore, which `alpha08/store.js` already protects.

## Changing the format
Raise `SCHEMA` and add `MIGRATE[n]`, a function from schema n to n + 1; the result is checked like any other. A `newer` save is never overwritten. **Changed costs** do not touch running projects, which keep their own needs. Removing or shrinking a definition (a resource, a store limit, a number of phases) needs a migration, otherwise old saves are refused.
