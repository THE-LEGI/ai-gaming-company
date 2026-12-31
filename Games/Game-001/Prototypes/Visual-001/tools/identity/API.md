# Identity and names (ALPHA 11A): API

Node: `const Id = require('tools/identity')`. Browser: load `rng.js`, `names.js`, `person.js`, `registry.js` (globals `EFIdentity`, `EFIdNames`, `EFIdPerson`).

## Registry
`Id.create(seed, { culture: 'de', mode: 'still' })`, `Id.load(text)` -> `{ ok, registry }` or `{ ok: false, error: 'damaged' | 'newer_save' }`; `registry.save()` -> text.
Actions answer `{ ok }` or `{ ok: false, error }`. `day` = whole days since the settlement was founded; a year has 360 days (12 x 30).

| Call | Does |
|---|---|
| `populate([{ key, size, workers, home }], { day, birthplace })` | gives the game's households their people; only adds |
| `addHousehold({ home })`, `addResident({ household, day, age, gender, family, culture, birthplace })` | by hand |
| `relate(type, a, b)`, `unrelate(type, a, b)` | `parent` (a of b), `partner`, `friend`; siblings and children are derived |
| `view(id, { now, season })` | the whole resident, with character and appearance |
| `rename(id, first, family)` / `rename(id, null)` | own name; the id never changes |
| `place(kind, placeId, culture)`, `renamePlace(kind, placeId, name)` | kinds in `Id.Names.KINDS`; made once, then stored |
| `remember(type, key, day, who)`, `memories(id)` | event id `type:key`, told once, shared; 24 per resident |
| `setJob`, `addExperience`, `favorite`, `likePlace`, `fulfilWish` | no economic effect |
| `check()`, `age(id, now)`, `birthDate(id)` | contradictions; age; date |

## Stored and derived
Stored: names, birth day, family, household, work, memories, favourites, renamed places. Derived from seed + id (generation 1, frozen): traits (2-4), interests, talents, preferences, wish, appearance.

## Cultures
`Id.Names.add({ id, label, first: { f, m, x }, family, roots, places: { <kind>: ['{r}see'] } })`. Independent of the biome. Built in: `de`, `de_alpine`.

## Appearance
Height in metres and tiles (1 tile = 2 m); adults 1.60-1.90 m and 5.75 heads (early-industry `scale-spec.js`). Children's proportions and growth are provisional. Skin, hair, build, clothing by season, work item, accessory. No graphics.

## Modes
`still` (default): no aging, no death. `natural`: age follows the day. Death is only a data field; nothing sets it.
