# World capacity (measured, `tests/study.cjs`, `tests/countries.cjs`, `tests/extensions.cjs`)

## The present world

Visible: about 2500 tiles (1.0 ha). Phone view at 412 px shows 18.8 tiles across; the whole country is 3.4 screens wide.

Average tiles (original / alpine / lowland / arid):

| | original | alpine | lowland | arid |
|---|---|---|---|---|
| works (mine, furnace, carriers) | 291 | 292 | 292 | 292 |
| water | 166 | 177 | 279 | 136 |
| roads and paths | 197 | 216 | 248 | 214 |
| standing buildings + landmarks | 225 | 279 | 304 | 263 |
| too steep | 95 | 285 | 7 | 247 |
| free | 1346 | 1180 | 1235 | 1311 |
| free and level enough for a house | 1212 | 995 | 1173 | 1133 |
| hanging together in useful patches | 903 | 564 | 763 | 711 |
| used by the plots | 656 | 341 | 420 | 302 |

`free` still includes strips between roads and walls; only the patches row is building land.

**Residential capacity.** Placing family houses one after another with doors, ways and gaps (nothing else built): original 51, generated 18 to 45 houses
(about 16 to 29 tiles per house; 108 to 306 residents at 6 each). This is a theoretical ceiling: it leaves no room for farms, stores, fields or the rest of
the village. The estimate shown in the page counts plot ground only and is deliberately lower.

**Settlements.** One village of the present design fits; a second complete one does not. The generated countries' 2 to 3 villages are scenery and count as buildings.

**Missing plots.** Over 30 seeds: railway almost never in alpine and arid (no level strip), forestry never in arid (no trees), quarry in only 8 of 30 lowland
countries, fishing in only 4 of 30 arid ones. In seeds 1 to 6, widening the picture by up to 360 design pixels helps some: residential 3 of 3, railway 8 of 17,
forestry without trees 2 of 7, farmland 3 of 10, fishing 1 of 7, quarry 0 of 2. It does not solve railway or arid forestry.

## Larger worlds

The generator builds one size only and says so. For this study that one check was removed in a temporary copy; nothing of the game was changed. 9 countries
(3 per kind) were tried per factor.

| | 1x (today) | 2x width and height | 3x width and height |
|---|---|---|---|
| visible tiles | about 2500 | 10675 (4.3x) | 24019 (9.6x) |
| countries that generate | all asked | 7 of 9 | 7 of 9 |
| generation time, desktop | about 0.5 s | 0.7 to 2.9 s | 0.8 to 4.7 s (failures 5 to 11 s) |
| plan size | 0.13 to 0.22 MB | 0.45 to 0.8 MB | 1.0 to 1.7 MB |
| useful building patches | 564 to 903 | 2300 to 7600 | 5000 to 20000 |

* Both failing lowland countries end with a stream that stops on land (`water_flow`).
* **The middle is not preserved.** Trees kept: 0 to 95 percent; ground moved by up to 3.5 height units (about 7 m). A larger world is a *different* country.
  Existing saves, plots and buildings would not fit it.
* Renderer: measured picture memory in the page at 412 px is 10.8 to 13.6 MB and is bounded by the screen. The overview picture grows with area
  (about 1.5 MB per layer today, about 6 MB at 2x, 14 MB at 3x, computed). Painting cost with 4x to 10x objects was **not measured**; the existing dynamic
  level-of-detail module would have to be used. UNVERIFIED on phones.
* Camera: zoom out far enough to see a 3x world needs new limits; at today's zoom it is about 10 screens wide.

## Recommendation

1. Keep the present world for now; all seven village plots fit the original country.
2. When more land is needed, add **further regions** (`r2`, `r3`), each an ordinary country with its own identity, one loaded at a time. No coordinates move,
   memory stays as today, old saves stay valid. It also gives arid villages a place for wood and every village a railway region.
3. Offer a 2x world only to new games, and only after the generator allows the size, lowland water is fixed and a phone test of drawing time exists.
4. The earlier theoretical 144x area is not needed by anything measured here.
