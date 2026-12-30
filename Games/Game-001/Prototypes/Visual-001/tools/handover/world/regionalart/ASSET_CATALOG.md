# Asset catalog

Measures in tiles (1 tile = 2 m). "Ground" is the box of the original object, which the regional drawing keeps. Every drawing: day, night, rain, any zoom; far away fine lines are left out.

## Buildings (light in the windows at night; no movement except smoke)
| Drawing | Region | Replaces | Ground | Height | Variants |
|---|---|---|---|---|---|
| adobe | arid | house | 2.6 x 2.4 | 1.1 | 3 plans, 5 colours, earth or stone, awning, ladder, dome |
| stoneHut (smoke) | arid | cabin | 2.4 x 2.0 | 1.0 | - |
| adobeStore | arid | barn | 3.5 x 2.5 | 1.2 | 5 colours |
| adobeChapel | arid | church | 4.4 x 2.5 | 3.1 | - |
| aridWell, stoneWall | arid | well, fence | 1.1 x 1.1, line | 1.0, 0.3 | stones by place |
| chalet (smoke) | alpine | house | 2.6 x 2.4 | 1.9 | stone or plaster base, balcony, 3 timbers, 3 roofs, shutters, flowers |
| logHut (smoke), stadel | alpine | cabin, barn | 2.4 x 2.0, 3.5 x 2.5 | 1.6, 1.7 | 3 timbers, 3 roofs |
| brickFarm, thatched, canalHouse (smoke) | lowland | house | 2.6 x 2.4 | 1.7 - 2.1 | 3 walls, roofs, shutters, dormer; canal house within 3.2 tiles of water |
| lowBarn | lowland | barn | 3.5 x 2.5 | 1.9 | 3 colours, moss |

## Plants (all trees, grass and reeds sway, except dead ones)
| Drawing | Region | Replaces | Height |
|---|---|---|---|
| acacia, olive, palm (water within 2.2; as orchard within 4), tamarisk | arid | trees | 0.4 - 3 |
| spruce, fir, pine, larch, birch, rowan, apple, snag | alpine | trees | 0.4 - 3 |
| oak, linden, birch, pine, willow (water within 1.7), apple | lowland | trees | 0.4 - 3 |
| dryBush, sage, succulent / dwarfPine, alpenrose, greenBush / greenBush, bloomBush | arid / alpine / lowland | shrub, bush | 0.2 - 0.5 (still) |
| dryGrass, grass (with flowers), reed (with cattails), hedge | all | tuft, reed; hedge is new | 0.1 - 0.4 |

Each tree has its own height, width, trunk, lean, density and leaf colour.

## Stones, ground, fields (still)
stone, outcrop (rock, boulders), log, stump; cracked, salt (arid); mossGround, spring, bloomGround; crop (grain, green rows, furrows), ditch, railFence.

## Discoveries
| Drawing | Subject of the generator | Replaces |
|---|---|---|
| adit, oreCart, winch, boiler, pumpHouse, fieldRailway, stampMill, dryPump | mine_adit, ore_cart, winch_frame, steam_boiler, pump_house, field_railway, stamp_mill, dry_pump | boulders |
| erratic, needle, folded, terrace, fossil, balanced, strata | erratic_boulder, rock_needle, folded_strata, gravel_terrace, fossil_bank / fossil_bed, balanced_rock, red_strata | boulders |
| greatOak, splitOak, lightningTree, greatOlive, greatAcacia | old_oak, split_oak, lightning_oak / lightning_tree, old_olive, umbrella_acacia | oak |
| viewSeat, fishingSeat | viewpoint, fishing | bench |

## Suggested registry entries
Class `part_type`, system `S site`, status `pending`: `S.regional.<region>.<drawing>`, for example `S.regional.arid.adobe`, source `tools/handover/world/regionalart/buildings.js`, anchor = place of the object, bounds = `EFRegionalArt.bounds(object, context).box`. The wind: class `effect`, `S.regional.wind`. The registry itself was not touched.

## Performance
Alpha 08B.1 / regional art. Headless Chromium without graphics card, 412 x 915 at two pixels per point, quality STANDARD, wind on, one page at a time (`tests/speed.cjs`). **Not a phone.**

| Region | View | Ground anew, ms | Frame, ms | Slowest 5 %, ms | Moving plants | Heap, MB |
|---|---|---|---|---|---|---|
| arid | whole country | 133.5 / 125.4 | 6 / 7.2 | 7.7 / 8.9 | 0 | 13.6 / 15 |
| arid | 200 % | 159.9 / 235 | 6.8 / 6.5 | 10.2 / 7.6 | 2 | 13.6 / 15 |
| arid | 450 % | 104.5 / 131.5 | 5.1 / 5.3 | 6.7 / 7.4 | 4 | 13.6 / 15 |
| alpine | whole country | 187 / 178.7 | 11.4 / 9.8 | 16.1 / 13.5 | 0 | 16 / 18 |
| alpine | 200 % | 165 / 243.5 | 8.9 / 7.9 | 10.5 / 9 | 24 | 16 / 18 |
| alpine | 450 % | 137.7 / 158.9 | 7.6 / 6.7 | 10.2 / 9.1 | 24 | 16 / 18 |
| lowland | whole country | 167.3 / 175.4 | 15.3 / 14.7 | 16.6 / 17.6 | 0 | 15.5 / 18.1 |
| lowland | 200 % | 206.7 / 424.5 | 11.9 / 12.9 | 13.6 / 13.9 | 24 | 15.5 / 18.1 |
| lowland | 450 % | 182.9 / 327.8 | 7.2 / 10 | 9.3 / 12 | 24 | 15.5 / 18.1 |

Limits of the wind per quality (trees, tufts, picture memory): LOW 8, 12, 3 MB; STANDARD 24, 36, 10 MB; HIGH 44, 70, 20 MB. That memory comes on top of the heap. Reduced motion: none of it.
