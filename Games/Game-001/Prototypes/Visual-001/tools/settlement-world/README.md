# Settlement world (Alpha 10D.1)

The bridge between the village (`../settlements`) and the country of the game (Alpha 08C, commit `ad2a4aa`). It reads a finished country, finds real places for
the village plots, says where a building may stand, and keeps what was built. It contains no generator and no renderer and changes neither.

| Folder | Content |
|---|---|
| `src/` | ground (raster of what is where), route (ways), footprints, plots, place (rules, saving), capacity, German text |
| `index.js` | `EFSettlementWorld.open(...)`, see [API.md](API.md) |
| `preview/` | `EF-Settlement-World.html`, the German offline review page with the game's own renderer |
| `screenshots/clean/` | the country only, one letter in the corner. `screenshots/diagnostic/` with lines, footprints and cards |
| `tests/` | `world.cjs`, `countries.cjs`, `faults.cjs`, `study.cjs`, `extensions.cjs`; reports in `tests/reports/` |

Documents: [API.md](API.md), [INTEGRATION.md](INTEGRATION.md), [WORLD_CAPACITY.md](WORLD_CAPACITY.md), [KNOWN_ISSUES.md](KNOWN_ISSUES.md).

## Run

The world is read from the accepted commit (`git fetch origin feature/alpha08c-integration` first if it is missing).

```
node preview/build.cjs            # builds the page     (--check: is the committed page up to date?)
node preview/test.cjs             # the page in Chromium, offline     (--pictures: screenshots)
node tests/world.cjs              # rules, saving, ownership
node tests/countries.cjs          # original country + 30 seeds of each kind
node tests/faults.cjs             # planted faults must be noticed
node tests/study.cjs              # capacity and larger-world numbers
node tests/extensions.cjs         # how much wider the picture would have to be
```

## What a player sees in the page

Choose a country, tap a plot (state, size, resources, ways, ownership and conditions), switch borders, building places, closed ground and example houses on
and off, try a building at any spot, look at the whole country, open a schematic map as a control view. Pictures with a drawing of the game are only used where
one exists; every other building is a hatched box marked as provisional.
