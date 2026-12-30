# Regional environment art (ALPHA 08D, 08D.1)

Optional drawings that give the three regions of a generated country their own houses, plants, rocks and discoveries. Canvas 2D, no dependency, no picture files, no network. Built on `55e7ae0` (Alpha 08B.1). Nothing outside this folder was changed.

| Region | Houses | Plants | Ground and details |
|---|---|---|---|
| arid | flat roofed houses of earth or field stone with shaded doors, roof beams, ladders, domes; stone hut, storehouse with granary, chapel, well, stone walls | acacia, olive, date palm and tamarisk only near water, dry bushes, sage, succulents, dry grass | sandstone with bands, outcrops, cracked mud, salt |
| alpine | chalet with balcony and stones on the shingles, log hut with wood store, hay barn on stone feet | spruce, fir, pine, larch, birch, rowan, dead trees, dwarf pine, alpenrose | grey rock with moss, logs, stumps, rail fences |
| lowland | brick farmhouse, thatched cottage, canal house with stepped gable, tarred barn | oak, linden, birch, willow at the water, apple trees, reeds, flowering bushes | crops in rows, hedges, rail fences, ditches |

## Files
- `variants.js`: which drawing an object gets, and its measures. Data only; everything follows from the id of the object.
- `kit.js`: drawing tools (walls, windows, roofs, stones). `plants.js`, `buildings.js`, `finds.js`: the drawings.
- `regionalart.js`: `EFRegionalArt`, the only entry point; also the wind.
- `preview/index.html`: open it in a browser. Buttons for before/after, region, seed, day/night. Made by `node preview/page.cjs review`.
- `preview/pictures/`: a b alpine, c d lowland, e f arid (original, regional; same place, hour and seed), g h i nights, j buildings, k plants, l discoveries, m phone view at 300 %, `wind.webm` the movement. Made by `pictures.cjs` and `wind.cjs`.
- `preview/compare/`: 08D against 08D.1, same place: a b lowland 100 %, c d lowland 200 %, e f lowland 300 %, g h alpine, i j arid. Made by `compare.cjs`.
- `tests/check.cjs` (behaviour), `tests/safety.cjs` (differences of its own, switching off, fallback, seeds), `tests/speed.cjs`, `tests/memory.cjs`; results in `tests/reports/`.

Further: INTEGRATION.md, ASSET_CATALOG.md, KNOWN_ISSUES.md.
