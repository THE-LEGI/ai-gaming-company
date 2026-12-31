# World logic audit (Alpha 10E.3)

Run: `node tests/audit.cjs` (writes `tests/audit-report.json`: every finding with country, thing and tile coordinates). 91 countries: the original and 30 generated ones per biome. A country is named `biome seed`.

## Measured

| Rule | Findings / asked | Affected system | Example (country, thing, tiles) | Correction by |
|---|---|---|---|---|
| Quarry without rock | 0 / 136 | extraction sites | | |
| Forestry without woodland | 0 / 119 | extraction sites | | |
| Fishing without water | 0 / 61 | village plots | | |
| Building on water or past the edge | 0 / 1606 | placement | | |
| Overlapping buildings or sites | 0 / 9586 | placement | | |
| Vehicle area runs into a building | 0 / 15056 | footprints | | |
| Way of a building ends nowhere | 0 / 1334 | roads | | |
| Farm in dry country without field or water | 29 / 144 | country generator, farm parcels | arid 1, r1.field, -13/38.6 | Claude 2 after an owner decision; generator Claude 1 |
| No free track from the drawn gate | 30 / 365 (10 in the first 31 countries, as before) | drawings, placement | original 0, r1.quarry.0, -0.5/-11.5 | Claude 3 (gate side) and Claude 2 |
| Building type without drawing, so without physical entrance | 969 / 1334 (house, timber_house, farm, fishing_hut, station) | art | original 0, r1.lake.5, -1.5/15.5 | Claude 3 |
| Village plot the country cannot give | 78 / 829 (27 no trees, 17 no water, rest no room or no building) | example village | alpine 2, r1.home | Claude 2 (documented fallback); not a fault of the land register |
| Deposit with no room and road for a works | 9 / 152 (quarry only) | extraction sites | lowland 3, 10/-21 | Claude 2 (stone comes from a pit there) |

Rules changed while the audit was built, because they measured wrongly (all kept in the script): a way may end on an earlier building's way or on the road with a bridge; grass is soil outside dry country. One real defect was found and fixed: works of a deposit could stand several tiles away from its rock or trees; a site now has to touch it (`settlement-world/src/sites.js`).

## Not measured by the script (read from the code)

| Finding | Systems | Correction by |
|---|---|---|
| The shared renderer draws neither pits, irrigated forests, parcels nor forest growth: simulation and picture differ there | renderer | Claude 1 (integration), Claude 3 (art) |
| The world page shows an example village (buildings the player does not own); the register, not the picture, says what is owned | world page | Claude 1 |
| Iron works hill and rail valley are village plots without a parcel; iron is not tied to a deposit in the register | economy, register | Claude 2, later step |
| Houses and other buildings that do not live off the land have a village plot, but no exact position in the economy (legacy location) | economy, register | Claude 1 with Claude 2 (placement in the game) |
| Stored wood of a forest is the economy's own stand; `forest.js` (growth, replanting) is a model only and not connected | economy, forest | Claude 2, later step |
| Desert ground counts as stone, so dry countries show very large quarry deposits | generator colours, resources | Claude 2 / Claude 1 |
| World expansion: parcel ids come from region cells; a change of the cell raster or of the generator changes ids. Saves keep their parcels as written and are not regenerated | saves, expansion | Claude 1 (contract) |

Claude 3's footprints at `931eb67` were used; `feature/alpha10f-visual-study` at `d6bc89a` has the same `footprints.json`.
