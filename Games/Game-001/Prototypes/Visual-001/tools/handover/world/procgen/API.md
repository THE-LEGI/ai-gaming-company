# API of EFProcGen (schema 1, generator 2)

## Calls
| Call | Result |
|---|---|
| **`tryGenerate(config)`** | **the entry for the game.** Never throws, never returns an invalid country, see below |
| `generate(config, options?)` | a new plan, for tools and tests. **Look at `plan.validation.ok`**: after six failed attempts the best invalid plan comes back with `false`. Throws `ConfigError` (`.problems`: list of texts) for a configuration it cannot use. `options.onStage(name)` is told `build` and `check`; `options.scale`, `spoil` and `obstruct` are for tests only |
| `once(config)` | the same, but the last three countries are kept as text. Every caller gets a plan of its own (about 1 ms), and `metadata.location` and `seedFrom` are always those of the request. The country depends only on seed, biome, bounds, factory and connections |
| `config(fields)` | complete configuration for the works of Alpha 07; `fields` are laid over it |
| `resolve(config)` | `{ key, seed, seedFrom, location, biome, profile }` without building anything |
| `location(latitude, longitude)` | `{ id, lat, lon, precision }` of the cell of the place |
| `seedOf(locationId)` | the seed of a place |
| `validate(plan)` | `{ ok, checks, violations }`; also for a plan that was loaded |
| `objects(plan)` | everything that stands, one list: `{ id, kind, x, y, z, r, h, o, owner? }` |
| `index(plan, cell = 240)` | `visible([x0, y0, x1, y1])` in design pixels, back to front; `near(x, y, r)` in tiles; `all`; `size` |
| `heightAt(plan)` | function `(x, y) → z` of the ground |
| `biomes()`, `factory()` | known biomes; copy of the protected geometry |
| `SCHEMA`, `VERSION` | 1, 2 |

## tryGenerate
```
{ ok: true,  plan, request }
{ ok: false, plan: null, fallback: "alpha07", reason, problems, advice, diagnostics, request }
```
| `reason` | Meaning | What to do |
|---|---|---|
| `config` | a field is missing or wrong, or id and coordinates name different places | correct the request |
| `version` | the request belongs to another schema or generator version | keep the record, load that version |
| `invalid` | six attempts, all broke a rule | keep the record, report the seed, offer another seed |
| `error` | the generator stopped with an error | keep the record, report it |

`problems`: short texts. `diagnostics`: `generator, schema, seed, seedFrom, biome, location, key, attempts, rejected` (reasons of every attempt) and `violations` (rule, id, place, value). `request` is a copy of the configuration as it was asked for, with the coordinates as given (null if it was no plain data). Everything is plain data and can be logged; it can contain the place of the player.

`EFProcGenAdapter.choose(result, base)` turns this into something to draw: `{ site, generated, reason }`. Without a valid plan, `site` is `base` itself, the untouched Alpha 07 country. `EFProcGenAdapter.site` refuses a plan that did not pass.

## Configuration
| Field | Needed | Meaning |
|---|---|---|
| `schema` | yes | 1 |
| `generator` | yes | 2. Another number is refused, never replaced |
| `biome` | yes | an id of `biomes()` |
| `seed` | one of the three | whole number 0 to 4294967295; wins over a place |
| `locationId` | one of the three | 1 to 64 characters of `a-z 0-9 : + . _ -` |
| `latitude`, `longitude` | one of the three | degrees; always both |
| `bounds` | yes | must be the size of Alpha 07: `x [-34, 52]`, `y [-36, 58]`, visible rectangle `[-1701.6, -778.573, 2133.6, 1726.573]` |
| `factory` | yes | protected geometry, see INTEGRATION.md |
| `connections` | yes | mandatory points; `branch` and `culvert` are required by name |

Unknown fields are refused. All problems are reported together. The size of the screen is not an input.

```js
EFProcGen.config({ biome: 'lowland', latitude: 52.6, longitude: 5.9 })   // complete form: example/config.json
```

## Places on the earth
- A place is a cell of **0.01 degrees** (about 1.1 km north to south). Both numbers are rounded to the nearest hundredth, halves upwards: `floor(v * 100 + 0.5)`.
- Longitude is wrapped to -180 (included) to 180 (excluded); at a pole it is 0. `-0.00` is `+0.00`.
- Name of the cell: `ef1:+4740:+01120` is 47.40 north, 11.20 east. Such an id gives its coordinates back in `metadata.location`; other spellings beginning with `ef1:` are refused.
- An own id (`my-place`) may be given together with coordinates: the id decides about the seed, the coordinates are only noted. An `ef1:` id with coordinates of another cell is refused.
- Seed: 32-bit hash of `endless-factory/world/` and the id. The generator version is not part of it.
- The biome is part of the configuration, not derived from the place: the same place in another biome is another country.
- Camera, purchases, date, time and weather are not inputs, so they can never change a country. **Save the generator version together with seed or place, and the biome.**

## Coordinates
World tiles of the prototype: 1 tile = 2 m, x to the lower right, y to the lower left, z up, origin of the works. Design pixels: `X = (x - y) * 60`, `Y = (x + y) * 30 - z * 73.485`. Terrain nodes lie on whole tiles.

## Plan
Plain JSON; `JSON.parse(JSON.stringify(plan))` is equal to `plan`. About 150 to 205 KB as text. Full example: `example/plan.json`.

| Field | Content |
|---|---|
| `schema`, `kind`, `version`, `seed` | 1, `ef-world`, generator version, seed |
| `metadata` | `key` (hash of the configuration), `biome`, `profile`, `placeholder`, `location`, `seedFrom`, `factory`, `factoryHash`, `maxGrade`, `attempt`, `notes`, `stats` |
| `bounds`, `factory`, `connections` | as in the configuration |
| `terrain` | `x0, y0, nx, ny`; `heights` row by row in units of `unit` (0.001 tile); `cover`: one string per row, letters in `classes`; `palette` |
| `water` | `surface`; `river`: middle line `c` and half width `half` at `x0 + i * step`, `bed` `water` or `seasonal`; `lakes`: centre, half axes, `bays`, `shore`, `z`; `streams`: `kind` brook, canal or wadi, `pts [x, y, z]`, `half`, `dry` |
| `roads` | `id, kind` asphalt, concrete or gravel, `use, w, pts, fixed` (belongs to the works), `from, to` |
| `bridges` | `id, kind` road, lane, foot or ford, `road` (id of the way), `water`, ends `a, b`, `w`; for the road bridge also `z, ramp, piers` |
| `paths` | footpaths: `id, w, pts, from, to` |
| `vegetation` | `trees`, `shrubs`, `reeds`, `fields` (corner `x, y`, size `w, d`, turn `a`, `irrigated` in dry countries), `orchards`, `meadows` |
| `rocks` | single stones; with `kind` boulders, stump or log |
| `settlements` | `id, kind` village, hamlet or farm, `x, y, r, sector, road, buildings, props`, for farms `pasture` |
| `landmarks` | lookout, windmill, old oak: `object`, `path`, `sector` |
| `discoveries` | see below |
| `utilities.poles` | the power line, moved out of the way of roads and water |
| `exclusions` | protected works, areas that must stay visible, ways, settlements |
| `validation` | `ok`, `checks` (number of violations per rule), `violations`, `repairs` (single things left out), `rejected` (earlier attempts and why) |

Shortened example (alpine, 47.40 / 11.20):
```
seed 2811114771 · metadata.key c2e4a1868600ca76 · attempt 0
bridges[0]      { id: "bridge.branch", kind: "road", road: "branch", water: "river", a: [21.376, -1.4], b: [21.384, -4.8], w: 1.3, z: 0.42, ramp: 3.2, … }
settlements[0]  { id: "village.1", kind: "hamlet", x: 29, y: 0, r: 5, sector: "east", road: "lane.1", buildings: [ 4 ], props: [ 8 ] }
trees[0]        { id: "tree.-2.-34", x: -1.487, y: -33.212, h: 2.229, kind: "pine", s: 0.38, age: 0.981, z: 7.642 }
```

### Discoveries
`{ id, type, subject, x, y, z, radius, sector, access, path, water, art, standIn, objects }`. Types: `viewpoint`, `habitat`, `unusual_tree`, `cabin`, `abandoned`, `geology`, `rare_feature`, `fishing`. A country has 5 to 13; not every type is in every country. The id holds type and tile (`discovery.cabin.m11p3` is the cabin at x -11, y 3). `access` says how it is reached (`path`, `open_ground`, …). `art: null` with `standIn` means that no picture of its own exists yet. There are no rewards and no game rules in them.

## Repeatability
- Only `+ - * /`, `Math.sqrt`, `floor`, `round`, `min`, `max`, `abs`, `imul` decide; sine and noise are own code. Node and Chromium give the same bytes.
- Every stage has streams of its own name. Another number of trees moves no road, river, house or discovery (tested).
- `validation.rejected` is part of the result: a seed that needed a second attempt needs it every time.
- `tests/golden.json` holds the sums of 16 worlds. Alpine and lowland countries are those of generator 1; arid ones changed. Any wanted change of the output needs a new `VERSION`; to keep old worlds, the old files have to stay available beside the new ones.

## Rules checked in every plan
`finite`, `identifiers`, `bounds`, `factory`, `connections`, `network` (every way joined, no unplanned crossing), `road_water`, `bridges`, `grade`, `works_clear`, `buildings`, `floating`, `vegetation`, `rocks`, `settlements`, `water_flow`, `view_of_works`, `discoveries`.
Steepest road: 0.30 alpine, 0.16 lowland, 0.26 arid (rise per length). Six failed attempts have not happened in any tested seed; `tryGenerate` handles the case.

## Time and memory
See `tests/results/measure.txt`. On the development computer about 120 to 140 ms in the middle, 360 ms at most; in Chromium with the processor slowed down four times about 0.55 s, 1.7 s at most. A real phone was not measured. Generate once, at loading time or in a worker.
