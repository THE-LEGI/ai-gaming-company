# What a save needs to bring a country back

Proposal for the owner of the save file. Nothing of it is implemented. The plan itself (150 to 205 KB) is never saved; it is built again.

## The record
```json
{ "schema": 1, "generator": 2, "layout": "alpha07/1", "biome": "arid", "seed": 946472935,
  "seedFrom": "location", "locationId": "ef1:+3100:-11050", "place": { "latitude": 31.0012, "longitude": -110.4987 } }
```

| Field | Needed | From | Why |
|---|---|---|---|
| `schema` | yes | `plan.schema` | meaning of the configuration fields |
| `generator` | yes | `plan.version` | another version may build another country from the same seed |
| `layout` | yes | `plan.metadata.factory` | which protected works the country was built around; today always `alpha07/1` |
| `biome` | yes | `plan.metadata.biome` | part of the country; does not follow from the place |
| `seed` | yes | `plan.seed` | always the resolved number, also when a place gave it. So the country does not depend on how places are turned into seeds |
| `seedFrom` | useful | `plan.metadata.seedFrom` | `seed` or `location`; only information |
| `locationId` | when a place was chosen | `plan.metadata.location.id` | normalised cell of 0.01 degrees, about 1.1 km |
| `place` | only if the game has to show the exact point | the request (`result.request`) | not needed for the country. It can be the home of a player: save it only for a point the player picked on purpose, never from the position of the device without asking |

`schema`, `generator`, `layout`, `biome` and `seed` are the minimum. Camera, purchases, date and weather do not belong here.

## Loading
```js
const world = save.world                                                       // no record: do not call the generator at all
  ? EFProcGen.tryGenerate(EFProcGen.config({ schema: save.world.schema, generator: save.world.generator, biome: save.world.biome,
      seed: save.world.seed, ...(save.world.locationId ? { locationId: save.world.locationId } : {}) }))
  : null;
const site = EFProcGenAdapter.choose(world, alpha07Site).site;
```

| Save | Country |
|---|---|
| **no record (every save up to Alpha 07)** | the hand-made country of Alpha 07: `EFLand.plan`, alpine, seed 1000. Never convert it to a generated one, and never write a record into it without a decision of the player |
| record, result `ok` | the generated country |
| record, result not `ok` | Alpha 07 country for this session, **and the record stays in the save unchanged**, so that a later program can build it |
| `layout` other than the one of the program | treat like a failure: do not generate, keep the record |

A seed given together with a place wins. The country is the same as with the place alone; only `metadata.seedFrom` then says `seed`.

## Versions
Generator 1 (commit 3ce13c3) was never part of a playable version, so no save with it exists. Alpine and lowland countries of generator 2 are the same as those of generator 1; arid ones are not. As soon as a playable version writes records, a change of the output needs a new version number **and** the files of the old version beside the new ones, chosen by `generator`.
