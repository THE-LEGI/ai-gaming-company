# procgen: generated country for Endless Factory (ALPHA 08B, 08B.1)

One small configuration (biome and seed, or a place on the earth) becomes one complete country around the unchanged works: ground, river, lakes and streams, roads, bridges, paths, settlements, landmarks, fields, woods, rocks and places to discover. The result is plain data. Nothing here draws, reads a page, a clock or the network, or touches the state of the game.

**Status:** foundation, not connected to any playable version. Baseline `bf36916` (Alpha 07). Nothing outside this folder was changed.

```js
const E = require('./procgen.js');                                  // in a page: window.EFProcGen
const result = E.tryGenerate(E.config({ biome: 'alpine', seed: 2 }));   // the same result, every time
if (result.ok) use(result.plan); else keepAlpha07(result.reason, result.request);
```

| Document | Content |
|---|---|
| [API.md](API.md) | calls, configuration, fields of the plan, coordinates, rules checked |
| [INTEGRATION.md](INTEGRATION.md) | what the integration owner does, file by file; registry proposals |
| [SAVE_FORMAT.md](SAVE_FORMAT.md) | what a save has to hold, and what happens to old saves |
| [FUTURE_LAYOUTS.md](FUTURE_LAYOUTS.md) | how other rivers, roads and works could follow |
| [KNOWN_ISSUES.md](KNOWN_ISSUES.md) | limits, stand-ins, seeds that needed another attempt |

## Files
| File | Content | In the game |
|---|---|---|
| `core.js` | seeded streams, own sine, noise, curves, search grid, route search | yes |
| `catalog.js` | footprint and height of every kind of object, subjects of discoveries | yes |
| `biomes.js` | numbers of the biomes | yes |
| `factory-contract.js` | frozen protected geometry of the works | yes |
| `generator.js` | the stages | yes |
| `validate.js` | 18 rules, working from the finished plan only | yes |
| `procgen.js` | public calls: `EFProcGen` | yes |
| `renderer-adapter.js` | lets the existing renderer draw a plan | yes, for drawing |
| `make-contract.cjs` | proves (or with `--write` rebuilds) `factory-contract.js` from the real modules | no |
| `preview/`, `tests/`, `example/` | pictures, checks, one configuration with its plan | no |

The first seven files are loaded in this order and need nothing else. No dependency was added.

## Order of the stages
1. check the configuration; 2. protected geometry; 3. river and branch road, then the ground; 4. lakes and streams; 5. roads to the edge; 6. settlements with their lanes and bridges, landmarks; 7. discovery places, then footpaths with their bridges; 8. fields, orchards, meadows; ground levelled under everything built; 9. woods, bushes, reeds, rocks; 10. lasting names; 11. check, repair, at most five further attempts; 12. plain data.

Two differences from the assignment, on purpose: the lines of river and branch road come before the ground, because the ground has to follow them; discovery places are chosen before the woods, so that a clearing exists before trees fill it.

## Biomes
| Id | Country |
|---|---|
| `alpine` | high rock behind the works, dense pine woods, brooks and mountain lakes, few fields |
| `lowland` | nearly flat, groves, canals, windmills, many farms and fields |
| `arid` | dry bed with a narrow stream, dry side valleys, mesas, sometimes an oasis; no conifers; green fields, orchards and most trees only beside water; low old trees, clay-coloured houses |

The other ids of `world/site.js` work, but only borrow a landscape and say so (`metadata.placeholder: true`): `boreal`, `highland` from alpine; `coast`, `delta` from lowland; `steppe` from arid. A new biome is a new entry in `biomes.js`.

## Pictures
`preview/pictures/`: a b c alpine (seeds 2, 6, 3), d e f lowland (2, 4, 5), g h i arid (1, 5, 6); j and k are the same configuration (alpine 4) built in two separate pages. They are drawn by the existing renderer of the game with its existing art; the works in them are the works of Alpha 07.
`preview/diagnostic/*.svg` are **diagnostic maps, not game art**, and carry that label.

```
node preview/pictures.cjs                                   all eleven pictures (needs playwright)
node preview/page.cjs arid 5 /tmp/arid-5.html               one page to open and explore
node preview/diagnostic.cjs arid 5 /tmp/arid-5.svg          one diagnostic map
```

## Tests
```
node tests/plan.check.cjs                 rules without many seeds, 30 planted faults, frozen sums of version 2
node tests/safe.check.cjs                 cache, forced failures, falling back to Alpha 07
node tests/seeds.check.cjs 120            120 seeds per biome, one process per biome
node tests/browser.check.cjs              the real page in Chromium (needs playwright)
node --expose-gc tests/measure.cjs 40 --browser      time and memory
```
Results of the last runs: `tests/results/`. Seeds that needed another attempt: `tests/failed-seeds-*.json`.
