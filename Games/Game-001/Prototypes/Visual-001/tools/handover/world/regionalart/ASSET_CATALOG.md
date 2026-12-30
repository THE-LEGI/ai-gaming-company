# Asset catalog

Measures in tiles (1 tile = 2 m). "Ground" is the box of the original object, which the regional drawing keeps. Every drawing: day, night, rain, any zoom; far away fine lines are left out.

## Buildings (light in the windows at night; no movement except smoke)
| Drawing | Region | Replaces | Ground | Height | Variants |
|---|---|---|---|---|---|
| adobe | arid | house | 2.6 x 2.4 | 1.1 | 3 plans, 5 colours, earth or stone, awning, ladder, dome, painted base |
| stoneHut (smoke) | arid | cabin | 2.4 x 2.0 | 1.0 | - |
| adobeStore | arid | barn | 3.5 x 2.5 | 1.2 | 5 colours |
| adobeChapel | arid | church | 4.4 x 2.5 | 3.1 | - |
| aridWell, stoneWall | arid | well, fence | 1.1 x 1.1, line | 1.0, 0.3 | stones by place |
| chalet (smoke) | alpine | house | 2.6 x 2.4 | 1.9 | stone or plaster base, balcony, 5 timbers, 5 roofs, 5 shutters, flowers, mirrored |
| logHut (smoke), stadel | alpine | cabin, barn | 2.4 x 2.0, 3.5 x 2.5 | 1.6, 1.7 | 3 timbers, 3 roofs |
| brickFarm, thatched, canalHouse (smoke) | lowland | house | 2.6 x 2.4 | 1.7 - 2.1 | 5 bricks or plaster, 5 tiled and 4 thatched roofs, 5 shutters, dormer, mirrored; canal house within 3.2 tiles of water |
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
stone, outcrop (rock, boulders), log, stump; soil (patches across the facets of the ground), fieldRim (uneven edge of a field); cracked, salt (arid); mossGround, spring, bloomGround; crop (grain, green rows, furrows), ditch, railFence.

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
Headless Chromium without graphics card, 412 x 915 at two pixels per point, quality STANDARD, wind on, one page at a time, the three versions taking turns, middle of 4 page loads (`tests/speed.cjs`). **Not a phone.** Alpha 08B.1 / 08D (`e888b8a`) / 08D.1. The zoom is the camera's own factor.

| Region | View | Ground anew in one go, ms | Frame, ms | After a change: frames until sharp | Longest of them, ms |
|---|---|---|---|---|---|
| arid | whole country | 152.9 / 156.6 / 159.1 | 7.9 / 7.6 / 7.7 | 11 / 13 / 12 | 45.1 / 47.1 / 45 |
| arid | 200 % | 147.8 / 198.5 / 168.5 | 6.6 / 6.4 / 6.4 | 12 / 18 / 14 | 42.8 / 43.3 / 43.1 |
| arid | 450 % | 105.9 / 139.4 / 118.5 | 4.7 / 4.6 / 4.6 | 16 / 19 / 16 | 42.3 / 41.7 / 42.4 |
| alpine | whole country | 182.5 / 184.6 / 201.7 | 11.5 / 11.9 / 11.3 | 14 / 14 / 15 | 55.8 / 57.3 / 60.9 |
| alpine | 200 % | 149.4 / 283.9 / 197.4 | 9.1 / 10.2 / 9.6 | 16 / 26 / 20 | 60.9 / 55.8 / 58.4 |
| alpine | 450 % | 138.7 / 230 / 153.8 | 7.5 / 8.2 / 8.2 | 17 / 22 / 17 | 55.4 / 54.7 / 58.7 |
| lowland | whole country | 183.2 / 170.4 / 183.3 | 16.2 / 15 / 15.1 | 13 / 14 / 15 | 57.5 / 55.8 / 59 |
| lowland | 200 % | 206.1 / 530.1 / 279.1 | 12.4 / 13 / 14.4 | 15 / 26 / 21 | 55.4 / 55.5 / 56.9 |
| lowland | 450 % | 195.7 / 329.7 / 244.1 | 8.9 / 10.5 / 10 | 21 / 31 / 25 | 55.5 / 53 / 56.9 |

**What cost the time** (lowland, 200 %, measured by leaving one group out): of about 195 ms added by 08D, trees about 90 to 130, bushes about 65 to 100; everything else (houses, grass, fields, fences, stones) stayed within the scatter of the measurement. Reason: every crown was a heap of 7 to 10 full discs per ball, filled three times, no matter how small. Now a ball is one closed line whose number of bumps and leaves follows its size in pixels. Nothing is calculated twice for a frame: finished tiles are kept by the renderer.

**Wind memory.** Picture memory = width x height x 4 of the canvases made by this folder (calculated, not what the browser really uses). Four rounds or more through 14 places at four zooms (`tests/memory.cjs`).

| Quality | Upper limit 08D / 08D.1, MB | Highest measured 08D / 08D.1, MB |
|---|---|---|
| LOW | 3 / 1.5 | 1.4 / 0.7 |
| STANDARD | 10 / 5 | 7.8 / 3.2 (alpine), 7.3 / 3.5 (lowland) |
| HIGH | 20 / 10 | 15.1 / 6 (alpine), 12.9 / 6.1 (lowland) |

- Pictures are cut to the plant; what stands before it only as large as the overlap. Resolution is that of the screen, so nothing is lost. The number of moving plants is the same.
- Every round ends with the same picture memory; reduced motion or calm gives all of it back (0 MB). Canvases are used again (43 made in the lowland, STANDARD, for a whole run).
- JavaScript heap: 15.8 to 18.1 MB over five rounds with the art, 13.7 to 16 MB for Alpha 08B.1 alone. Both grow by about 2 MB; that growth is not from this folder.
- The kept ground tiles of the renderer (calculated the same way, about 60 to 88 MB) are the same with and without the art. Decoded images: none, there are no picture files.
