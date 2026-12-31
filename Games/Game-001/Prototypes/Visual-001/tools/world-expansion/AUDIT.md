# World logic audit (Alpha 10E.3)

Run: `node tests/audit.cjs` (writes `tests/audit-report.json`: every finding with country, thing and tile coordinates). 91 countries: the original and 30 generated ones per biome. A country is named `biome seed`.

## Measured

| Rule | Findings / asked | Affected system | Example (country, thing, tiles) | Correction by |
|---|---|---|---|---|
| Quarry without solid rock within 2 tiles (dug pits exempt) | 0 / 12 | extraction sites | | |
| Forestry without woodland | 0 / 119 | extraction sites | | |
| Quarry whose chosen variant lacks its ground | 0 / 91 | placement, art | | |
| Farm parcel in dry country without water or well | 0 / 52 | land register | | |
| Example farm of the picture in dry country without water | 0 / 51 | world page | | |
| Fishing without water | 0 / 61 | village plots | | |
| Building on water or past the edge | 0 / 1510 | placement | | |
| Overlapping buildings or sites | 0 / 8599 | placement | | |
| Vehicle area runs into a building | 0 / 12444 | footprints | | |
| Way of a building ends nowhere | 0 / 1270 | roads | | |
| Quarry that needs levelled ground first (no error) | 22 / 91 | renderer must show it | alpine 1, underground:751, -23.5/6 | Claude 1 / Claude 2 |
| No free track from the drawn gate | 19 / 292 | drawings, placement | original 0, r1.forest.0 | Claude 3 and Claude 2 |
| Building type without drawing, so without physical entrance | 978 / 1270 | art | | Claude 3 |
| Village plot the country cannot give | 153 / 836 (78 / 829 before the quarry variants) | example village | original 0, r1.quarry | Claude 2 (documented fallback) |
| Rock deposit with no room and road for a quarry | 79 / 152 (9 / 152 before) | extraction sites | original 0 | stone comes from a pit there |

**Effect of the quarry variants (10F.1).** Their ground (hill 10 x 8.8, pit 8.6 x 5.5 tiles, flat within 0.2) takes far more room than the old plot of 6.2 x 5.2. The sites reserve the whole ground; almost every chosen quarry is a pit. In 22 of 91 countries (22 sites, one each; an earlier figure of 13 counted only the first 61) no level place was found for either variant: there the ground is levelled first (parcel `levelled: true`; 150 money and 4 hours, EXPERIMENTAL, waived where the pit is a free starting pit). The old free-standing wall is never used.

Rules changed while the audit was built, because they measured wrongly (all kept in the script): a way may end on an earlier building's way or on the road with a bridge; grass is soil outside dry country. One real defect was found and fixed: works of a deposit could stand several tiles away from its rock or trees; a site now has to touch it (`settlement-world/src/sites.js`).

## Not measured by the script (read from the code)

| Finding | Systems | Correction by |
|---|---|---|
| The shared renderer draws neither pits, irrigated forests, parcels nor forest growth: simulation and picture differ there | renderer | Claude 1 (integration), Claude 3 (art) |
| The world page shows an example village (buildings the player does not own); the register, not the picture, says what is owned | world page | Claude 1 |
| Iron works hill and rail valley are village plots without a parcel; iron is not tied to a deposit in the register | economy, register | Claude 2, later step |
| Houses and other buildings that do not live off the land have a village plot, but no exact position in the economy (legacy location) | economy, register | Claude 1 with Claude 2 (placement in the game) |
| Stored wood of a forest is the economy's own stand; `forest.js` (growth, replanting) is a model only and not connected | economy, forest | Claude 2, later step |
| Ground classes (rock, gravel, sand, clay, soil) come from the generator's cover letters and the slope; there is no real soil map | generator, resources | Claude 2 / Claude 1 |
| World expansion: parcel ids come from region cells; a change of the cell raster or of the generator changes ids. Saves keep their parcels as written and are not regenerated | saves, expansion | Claude 1 (contract) |

Claude 3's footprints at `931eb67` were used; `feature/alpha10f-visual-study` at `d6bc89a` has the same `footprints.json`.
