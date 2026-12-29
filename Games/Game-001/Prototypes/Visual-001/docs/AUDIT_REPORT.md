---
title: "AUDIT_REPORT — TASK-003a retrospective world and object audit"
tags: [endless-factory, audit, handover]
---
# AUDIT_REPORT — TASK-003a · Complete retrospective world and object audit

Status: **READY FOR REVIEW**. TASK-004 not started. Nothing published; game 8.1, economy, saves, keys, release path, camera and truck untouched; no new runtime dependency; no cost.
Baseline for every "before": commit `cd04b18` (TASK-003). Repository THE-LEGI/ai-gaming-company, `Games/Game-001/Prototypes/Visual-001`.

> All numbers come from the fixed-step simulation (node) or a headless desktop Chromium with software rendering. **Nothing is verified on a phone.** Lengths are tiles, 1 tile = 2 m. "Measured" means a script printed the number.

## 1. Result
- 18 matrix rows (17 given, 1 added): 10 FIXED_RETESTED, 1 PASS, 7 OPEN with named remainders. No row is marked passed because a page opens. Matrix: `audit-matrix.csv`.
- Defect records: 17 in the mine, 16 in the conveyor, furnace, casting, warehouse and workers, 19 in landscape, light and weather, 9 in the older picture and app shell. Each has reproduction, cause, changed file, regression check and evidence: `prototype/docs/AUDIT_DEFECTS_TASK_003a.md`.
- The checks that guard them contain planted faults which must be found.
- Permanent object registry: 475 records, 819 objects of the level-40 mine with minted IDs, 141 runtime keys with one owner each, German and English index, test overlay `#ids=1`.
- What was inspected, how, and what was not: `prototype/docs/AUDIT_INVENTORY_TASK_003a.md`.

## 2. Shared causes (repaired before local symptoms)
| Cause | Seen as | Repair |
|---|---|---|
| Things drawn in one call after all buildings | elevator, workers, lamps and dust over walls; water over the bridge; lamp through a roof | parts painted in the slot of the building that covers them, found by a ray test; clips with the bridge solids |
| Positions typed by hand and never checked against solids | gatehouse in the casting line, lamps on lanes, route through a machine, conveyor head in the hopper | plan checks of all solids against each other at five stages and 129 sites |
| Heights not taken from the surface they stand on | chimney, hatch, arch, houses, fields, road at the bridge | one roof and terrain function for drawing and checks |
| Goods as places instead of bodies | ore through walls and ore, castings level on a slope | contact model from tub to belt and contacts in the charging hopper; casting follows the plate |
| Motion by time instead of by state | ram in the way of the cage, plate through ore, legs moving while halted | interlocks and travelled distance |
| Colours outside the light model | bright snow, foam and ground at night | one light for all of them |
| Cache keys without all inputs | old ground after a change of view, steps at dusk | view and finer light in the key |

## 3. Mine correction (original TASK-003a order)
1. **Tub load.** Two options were compared: larger irregular rocks do not fit (inner width 0.264, two lumps of the old size need 0.42); eight equal spheres do. Chosen: radius 0.064 (0.067 of the packing experiment needs 0.268 and does not fit between the real walls). Individual look by facets, vein, colour and rotation inside the sphere. The size is the same from shaft to furnace.
   Seat, from `tests/tub.check.js`: deepest in steel 3.6e-13, deepest pair 5.4e-14, highest point 0.277 under the rim at 0.300, 0.021 to the door.
2. **Whole motion.** Contacts with floor, walls, wheel arches, door, chute, cheeks, hopper, slide plate, spoon and other lumps in every step of 1/120 s. Worst in 20 runs: 1.56e-7 at 124.7583 s: ore 56 (hopM) against hopper wall +x, phase down (limit 1e-6). Longest step 0.0265 of 0.032 tiles; two lumps on straight ways between two steps come 3.77e-4 closer than touching (allowed 6.4e-4 for lumps rolling round each other). 680 lumps in 85 loads.
   Faults of the first version of this contact model were found by the long suites of the final runs and corrected before delivery (M12 to M14, M16): lumps that stayed behind the start of the spoon for ever and kept the last castings on the mould chain after the ore had run out; a lump at rest that kept hanging when its support crept away; a heap that never came to rest and cost up to 80 ms per step. Also a lump that hung in the open outlet on friction alone while the charging hopper was full (plate open up to 2.3 s, limit 1.5 s). And two fast lumps that turned round each other during the fall cut the corner by 0.00069 on the straight way between two steps (limit 0.00064). Now: guide plate in the foot of the hopper, a knocker that shakes such a lump loose (it slides without friction until it is out; simulation only, no model part yet), lumps in contact come to rest together and wake when their support moves, two fast lumps are moved apart so that the straight way between two steps never cuts more than 0.0005, and the residual overlap is removed with over-relaxation (factor 1.5), at most about 2 ms per step in the slowest half second of 20 runs of 300 s. The dust of the impacts was painted over the walls of the hoppers (M15, also in the approved build); it now belongs to the place where it hangs.
3. **K-038.** Order at all four speeds: cage landed, gate open, ram starts, pawl up, tipping; back: pawl up, ram home, gate shut, cage leaves. Overrun 0.0000 (before 0.0011), no last step (before 0.0008).
4. **K-036.** Fittings moved, hose lengths unchanged. Smallest bend radius over 377 tilt angles: hose 1 5.0, hose 2 4.9 hose diameters (before 2.2 and 3.2). Target 4 diameters is an animation target, no industrial claim.
5. **Ropes.** Endpoints of all five stages measured through both reversals and an emergency stop (`tests/structure.check.js`); three planted rope faults are found.
6. **Gates.** Bank gate: leaf at least 0.135 from tub, load, door and ram over 5 stages x 4 speeds. Tub door: no lump through it; 0.051 to fixed steel. Slide plate: never inside a lump at the end of a step (contact allowed); between two steps the straight line of the test cuts the rolling path by at most 0.00017, allowed is the computed chord 0.00031. Held gate, backed-up hopper and nine stops tested; six planted faults found.
7. **Structure (model 006.2).** Every fixed solid has a path to the ground, every wall and line part ends on something. 220 component groups, 778 modelled objects, 37 swept helpers and 4 ground entries (819).
8. **Manifest.** The ten unregistered masters are registered: `bank_gate`, `brake_shoes`, `coupling`, `gate_rod`, `keps`, `sheave_1`, `sheave_2`, `tip_cylinder`, `tip_cylinder_rod`, `tub_ram`. Drawn by the game and therefore not in the manifest: ropes, rope turns, hoses, ore, belt and its furniture, sight-glass teeth.

9. **Changed measuring rules, stated openly.** (a) The monitor "ore support" also accepts a lump that lies in a pocket of at least three neighbours around it; before it wanted a steeper contact. (b) `gates.check` measured the slide plate on straight lines between two steps; ore now lies on the plate in contact, so the check demands no overlap at the end of every step and allows between steps only the computed chord of a rolling lump (3.05e-4). (c) The planted fault "tub through the shut bank gate" now also overrides the new interlock, which otherwise prevents it. (d) `mine.check` stops once at a fixed step (4600) at which the approved build loses a lump at the bucket elevator; the check no longer expects the mine to be in the phase "down" at that step, because the longer cycle has moved the phases. The limits (monitors clean, brake on, everything at rest, nothing lost) are unchanged; now nothing is lost there. (e) `tub.check` stops the plant in the middle of the discharge; the ore must then be completely still (movement below 1e-9) from 5 s after the stop on, for one second. The first version of this test, written in this round, demanded it after 3 s; in 60 stops the last lump came to rest after 0.8 to 4.1 s, always completely. (f) `world.check` looked into the closed warehouse at a fixed time (437 s), at which the crane now stands outside at the truck; it waits for the moment at which the crane is inside and at least four castings are in stock. The limit (0 changed pixels) is unchanged. (g) `world.check` measured frame times for 6 s after opening a page that first works off 380 s of plant; this took about 15 s with the first contact model of this round (approved build about 4 s, now about 10.5 s), so only the first cold frame was in the measurement. The 6 s now begin when the plant runs; limit 8 ms unchanged. (h) `loading.browser` reads parts from flat test colours; one soft edge between runway column and cab mixed to exactly the code of a jaw toe (20/111 and 164/167 give 92/139; 123 pixels in one column). A pixel that is the mix of its two neighbours is no longer read as a part; limit 3 % unchanged. Independent pages of this suite are opened four at a time; frame times are still measured alone. (i) `mine.browser` compares two pictures 0.35 s apart with the simulation standing. The page replaces its coarse copy of the ground by a sharp one when the computer has time; on a loaded computer that fell between the two pictures (1236 changed pixels, all from the ground copy: with the copy finished 0 pixels in 12 of 12 trials, before and after the last change). The test now lets the ground copy finish first; limit 0 pixels unchanged. Please confirm (d) to (i) or name other limits. Every planted fault is still found.

## 4. Reviewer scripts
`tub.cjs`, unchanged: commit cd04b18 2760 of 2760 lumps through a side wall and 2716 pairs (exit 1). This delivery: exit 0; 20 runs, 323 loads, 2584 lumps: 0 through a wall, 0 intersecting pairs.

## 5. Tests on the final files
| Command | Exit | Result | Time |
|---|---|---|---|
| `node tests/mine.check.js --report <out>` | 0 | 21 of 21 checks passed in 916 s | 917 s |
| `node tests/tub.check.js --report <out>` | 0 | 15 of 15 checks passed in 121.9 s | 122 s |
| `node tests/gates.check.js` | 0 | 28 of 28 checks passed | 47 s |
| `node tests/physics.check.js` | 0 | 40 lines ok, 0 failed | 1580 s |
| `node tests/visual.check.js` | 0 | visual check passed | 61 s |
| `node tests/camera.regression.cjs` | 0 | pass 7 fail 0 | 0 s |
| `node tests/audit.legacy.js` | 0 | 35 of 35 checks passed (planted faults included: each of them must make its check fail) | 246 s |
| `node tests/registry.check.js` | 0 | 39 of 39 checks passed | 57 s |
| `node tests/audit.flow.js` | 0 | 20 of 20 checks passed in 40 s. | 40 s |
| `node tests/audit.world.js` | 0 | 82 of 82 checks passed in 40 s. | 40 s |
| `node tests/structure.check.js` | 0 | 12 of 12 checks passed | 13 s |
| `node tests/mechanism.check.js` | 0 | 17 lines ok, 0 failed | 25 s |
| `node tests/audit.landscape.js` | 0 | 87 lines ok, 0 failed | 376 s |
| `node tests/gates.browser.js` | 0 | 32 of 32 checks passed in 249 s (headless desktop browser) | 249 s |
| `node --test tests/sim.test.js` | 0 | pass 8 fail 0 | 0 s |
| `node tests/mine.browser.js` | 0 | 65/65 checks passed, 0 failed, 130 s (headless desktop browser) | 131 s |
| `node tests/loading.check.js` | 0 | 65 lines ok, 0 failed | 1244 s |
| `node tests/camera.check.js` | 0 | camera checks passed (93 checks) | 605 s |
| `node tests/world.check.js` | 0 | 69 lines ok, 0 failed | 359 s |

Not run, and why:
- `camera.check.js --regression`: hangs in this environment since TASK-001a; the reviewer's seven camera regressions run as `camera.regression.cjs`.
- Phone, touch by fingers, sound, battery, heat: no device available here.
- Mixed building stages in the picture (simulation only), stage changes 19/20 and 79/80 in the picture.

Further runs on the final files:
- `node tests/mine.check.js --baseline003a` (writes the declared trace of section 6): exit 0.
- Model pipeline 006.2 (`mine_s3.py`, `post_mine.py`, `mine_runtime.py`, `inventory_mine.py`, `structure_check.py`, `compose_check.py`, `export_mine.py`, `export_mine.py --selftest`, `reference_sheets.py`): all exit 0; motion test 88 states, 0 collisions; structure check 0 findings.
- `handover/tools/validate_assets.py --geometry handover/GEOMETRY.json --assets handover/3d/mine_s3 --step 1`: 27 checks, 0 failed; `--selftest` exit 0.
- Both packed pages opened offline with every outside request blocked: 0 requests, 0 errors.
- Batch of 43 long runs with all monitors (`logs/stress-43-runs.log`): 0 findings. It ran before the last three corrections (straight way between steps, charging hopper coming to rest, contacts in the charging hopper); all suites of the table ran after them.
- `audit.flow` failed once in the final run: the ceiling 0.04 of the open item "falling lump in the charging hopper" was exceeded (0.0423). The ceiling was not raised. Cause and repair: B-O2; the item is closed and the limit is now 0.002 for lumps and 1e-4 for the walls. This changed the feed of the furnace slightly, so the declared trace was written again.
- `mine.check` then reported one contact in 20 runs of 600 s (0.00029 for two steps, M16). The limit was not changed; the cause is repaired, and all suites of the table ran again.
- `landscape` once stopped with an error in the final run, because lumps at rest pointed at each other and the state could no longer be written as text. The working lists are now kept beside the lumps. Old and new simulation were stepped side by side over 20 pairs x 100 s: 48,000 compared states bit-identical (`logs/plain-state-equivalence.log`, before the change of the charging hopper). All suites of the table ran again afterwards.
- `loading` failed twice in the final run. First, a wrong reading of one soft edge (item 9 (h) of section 3). Second, a real one: simulation and drawing together took 1.90 times the time of the benchmark 001a (limit 1.5), because the contact model was too slow (M17). The limit was not changed. The contact model now works on plain number arrays and leaves out lumps that nothing has touched; the drawing keeps colour texts, wheel rims and bank distances instead of working them out in every picture. Now: 1.36 / 1.27 / 1.26 times at 100 / 250 / 300 % (3.00 / 2.80 / 2.90 ms against 2.20 / 2.20 / 2.30 ms; first TASK-002 delivery 2.60 / 2.70 / 2.90 ms). Proof that nothing else changed: 20 pairs x 100 s, 20,000 compared states bit-identical (`logs/faster-same-result.log`); trace of 20 pairs x 600 s written again and byte-identical; 32 pictures (8 settings x 4 views) compared, 0 changed pixels (`logs/same-pixels.log`, with the same page twice as control). All suites of the table ran again afterwards. The brief keeps the rendering pipeline stable; this touches five small helpers of `world/render.js` (colour text, outline of a face, tower member, wheel rim, tree reflections) and no layer, cache size, picture or order. Please say if even that should wait: without it the ratio stays between 1.52 and 1.62.
- `camera.check` failed once on its frame-time item, because three other suites ran on the same computer at that moment. It ran again alone; the table shows that run.

## 6. Regression contract
The old comparator and its trace (`tests/baseline/mine-trace-002a.json`) are kept unchanged. The new trace `mine-trace-003a.json` was written on purpose after this declared change. First event that differs in all 20 pairs: a lump leaves the tub. In the approved build this is lump 2 at 8.142 s at normal speed, now lump 5 at 9.392 s. Causes: the ram waits for the landed cage (later) and lumps leave in the order in which they lie (other ID).

**Material change, flagged for review:** the mine cycle is about 1.9 s longer.

| Stage | Speed | Raised before/now | Charged | Cast | Sold | First divergence: approved → now |
|---|---|---|---|---|---|---|
| 1 | 0 | 240/216 | 215/194 | 35/32 | 16/8 | 10.133 s own ore 2 tub>flight → 11.392 s own ore 5 tub>flight |
| 1 | 1 | 280/264 | 254/242 | 42/40 | 16/16 | 8.142 s own ore 2 tub>flight → 9.392 s own ore 5 tub>flight |
| 1 | 2 | 312/280 | 289/263 | 48/43 | 16/16 | 7.775 s own ore 2 tub>flight → 9.017 s own ore 5 tub>flight |
| 1 | 3 | 312/280 | 289/263 | 48/43 | 16/16 | 7.775 s own ore 2 tub>flight → 9.017 s own ore 5 tub>flight |
| 2 | 0 | 232/216 | 211/200 | 34/33 | 16/16 | 10.133 s own ore 2 tub>flight → 11.392 s own ore 5 tub>flight |
| 2 | 1 | 264/264 | 240/238 | 39/39 | 16/16 | 8.142 s own ore 2 tub>flight → 9.392 s own ore 5 tub>flight |
| 2 | 2 | 296/280 | 273/264 | 45/43 | 16/16 | 7.775 s own ore 2 tub>flight → 9.017 s own ore 5 tub>flight |
| 2 | 3 | 296/280 | 273/264 | 45/43 | 16/16 | 7.775 s own ore 2 tub>flight → 9.017 s own ore 5 tub>flight |
| 3 | 0 | 224/216 | 200/191 | 33/31 | 16/8 | 10.133 s own ore 2 tub>flight → 11.392 s own ore 5 tub>flight |
| 3 | 1 | 264/264 | 238/237 | 39/39 | 16/16 | 8.142 s own ore 2 tub>flight → 9.392 s own ore 5 tub>flight |
| 3 | 2 | 296/280 | 272/260 | 45/43 | 16/16 | 7.775 s own ore 2 tub>flight → 9.017 s own ore 5 tub>flight |
| 3 | 3 | 296/280 | 272/260 | 45/43 | 16/16 | 7.775 s own ore 2 tub>flight → 9.017 s own ore 5 tub>flight |
| 4 | 0 | 224/216 | 198/194 | 32/32 | 8/8 | 10.133 s own ore 2 tub>flight → 11.392 s own ore 5 tub>flight |
| 4 | 1 | 256/248 | 233/224 | 38/37 | 8/8 | 8.142 s own ore 2 tub>flight → 9.392 s own ore 5 tub>flight |
| 4 | 2 | 280/280 | 258/254 | 42/42 | 16/16 | 7.775 s own ore 2 tub>flight → 9.017 s own ore 5 tub>flight |
| 4 | 3 | 280/280 | 258/254 | 42/42 | 16/16 | 7.775 s own ore 2 tub>flight → 9.017 s own ore 5 tub>flight |
| 5 | 0 | 216/208 | 188/185 | 31/30 | 8/8 | 10.133 s own ore 2 tub>flight → 11.392 s own ore 5 tub>flight |
| 5 | 1 | 248/240 | 222/220 | 36/36 | 8/8 | 8.142 s own ore 2 tub>flight → 9.392 s own ore 5 tub>flight |
| 5 | 2 | 272/264 | 250/242 | 41/40 | 16/16 | 7.775 s own ore 2 tub>flight → 9.017 s own ore 5 tub>flight |
| 5 | 3 | 272/264 | 250/242 | 41/40 | 16/16 | 7.775 s own ore 2 tub>flight → 9.017 s own ore 5 tub>flight |
| all | | 5360/5120 (-4.5 %) | 4883/4691 (-3.9 %) | 801/771 (-3.7 %) | 288/272 (-5.6 %) | spilled now: 0 |

Worst single run: created -10.3 % (stage 1, speed 2), charged -9.8 % (stage 1, speed 0), cast -10.4 % (stage 1, speed 2), sold -50.0 % (stage 1, speed 0).

Delivery timing, simulation seconds, approved build / now (`tools/handover/task003a.delivery.js`). A dash means after the 600 s mark.

| Stage | Speed | First charge | First casting | First truck load | Second truck load |
|---|---|---|---|---|---|
| 1 | 0 | 26.5 / 29.6 | 39.7 / 45.6 | 425.3 / 444.6 | 587.2 / – |
| 1 | 1 | 21.8 / 24.3 | 34.3 / 36.8 | 411.6 / 415.4 | 525.1 / 529.6 |
| 1 | 2 | 20.3 / 23 | 31.4 / 34.7 | 393.6 / 411.9 | 496.9 / 515.2 |
| 1 | 3 | 20.3 / 23 | 31.4 / 34.7 | 393.6 / 411.9 | 496.9 / 515.2 |
| 2 | 0 | 27.2 / 29.6 | 40.3 / 43.4 | 435.9 / 438.9 | 599.9 / 592.4 |
| 2 | 1 | 22.4 / 24.3 | 35.4 / 37.4 | 420.2 / 422.1 | 539.5 / 541.5 |
| 2 | 2 | 20.8 / 23.2 | 32.4 / 34.7 | 401.5 / 416 | 510.4 / 514.5 |
| 2 | 3 | 20.8 / 23.2 | 32.4 / 34.7 | 401.5 / 416 | 510.4 / 514.5 |
| 3 | 0 | 27 / 30.1 | 40.7 / 44.6 | 436.9 / 457.4 | 593 / – |
| 3 | 1 | 22.8 / 24.7 | 35.4 / 37.3 | 425.1 / 427 | 536 / 537.9 |
| 3 | 2 | 21.2 / 23.9 | 32.4 / 35.2 | 407.5 / 411.8 | 518.4 / 522.8 |
| 3 | 3 | 21.2 / 23.9 | 32.4 / 35.2 | 407.5 / 411.8 | 518.4 / 522.8 |
| 4 | 0 | 27.9 / 31.1 | 41.7 / 44.3 | 450.2 / 456.6 | – / – |
| 4 | 1 | 22.9 / 25.5 | 35.7 / 38.3 | 424.3 / 439.2 | – / – |
| 4 | 2 | 21.2 / 24.1 | 32.6 / 35.5 | 422.6 / 427.2 | 532.4 / 536.9 |
| 4 | 3 | 21.2 / 24.1 | 32.6 / 35.5 | 422.6 / 427.2 | 532.4 / 536.9 |
| 5 | 0 | 28.8 / 31.2 | 41.9 / 45 | 453.2 / 459.1 | – / – |
| 5 | 1 | 23.6 / 25.6 | 36.5 / 38.6 | 444.9 / 448.9 | – / – |
| 5 | 2 | 21.9 / 24.8 | 33.4 / 36.3 | 428.6 / 437.4 | 532.1 / 555.1 |
| 5 | 3 | 21.9 / 24.8 | 33.4 / 36.3 | 428.6 / 437.4 | 532.1 / 555.1 |
| mean change | | +2.6 s (from +1.9 to +3.2) | +2.9 s (from +1.9 to +5.9) | +9.1 s (from +1.9 to +20.5) | +7.8 s (from -7.5 to +23.0) |

"Sold" counts finished truck loads of 8 at the end of the 600 s. Nothing is lost in any run.

## 7. File size, memory, drawing time
Matched frames of the running plant from t = 40 s, 120 per row, software renderer, median / 95th percentile in ms. "Script" is the time of the drawing call; "with raster" also waits until the picture is finished.

| View | Zoom | Build | Simulation, two steps | Script | With raster |
|---|---|---|---|---|---|
| 412x915@2.625 | 100 % | before | 0.1 | 2.3 / 3.1 | 8.7 / 9.9 |
| 412x915@2.625 | 100 % | after | 0.2 | 1.9 / 2.8 | 8.6 / 10.4 |
| 412x915@2.625 | 250 % | before | 0.1 | 2.2 / 2.8 | 12.5 / 13.8 |
| 412x915@2.625 | 250 % | after | 0.2 | 1.8 / 2.4 | 12.2 / 13.4 |
| 412x915@2.625 | 300 % | before | 0.1 | 2.3 / 2.9 | 13.8 / 15.5 |
| 412x915@2.625 | 300 % | after | 0.2 | 1.8 / 2.5 | 13.1 / 14.2 |
| 1280x800@1 | 100 % | before | 0.2 | 2.4 / 3.6 | 10.3 / 11.5 |
| 1280x800@1 | 100 % | after | 0.2 | 1.9 / 2.6 | 9.8 / 11.2 |
| 1280x800@1 | 250 % | before | 0.2 | 2.6 / 3.8 | 16.6 / 18.5 |
| 1280x800@1 | 250 % | after | 0.2 | 2.2 / 3.2 | 16.4 / 18 |
| 1280x800@1 | 300 % | before | 0.2 | 2.8 / 3.6 | 16.7 / 18.2 |
| 1280x800@1 | 300 % | after | 0.2 | 1.9 / 2.6 | 14.8 / 16.5 |

| File | cd04b18 | now |
|---|---|---|
| `handover/world-preview.html` | 1,037,510 bytes | 1,166,222 bytes |
| `dist/EndlessFactory-Visual-001.html` | 1,586,285 bytes | 1,780,674 bytes |
| `handover/3d/mine_s3/runtime/mine_s3_static.webp` | 107,394 bytes | 107,278 bytes |
| `handover/3d/mine_s3/runtime/mine_s3_parts.webp` | 167,632 bytes | 171,066 bytes |
| `handover/3d/mine_s3/runtime/mine_s3_fronts.webp` | 70,144 bytes | 69,816 bytes |
| `handover/3d/mine_s3/runtime/mine_s3_masks.webp` | 40,830 bytes | 40,816 bytes |
| `handover/3d/mine_s3/runtime/mine_s3_ground.webp` | 42,036 bytes | 41,976 bytes |

The pack stays at 2x, quality 90. Decoded pictures: static 737x923, fronts 2048x867, parts 2048x545, masks 369x462, ground 799x333 = 15.3 MiB as RGBA.
Live allocation of the mine at the end of each row (graded and prepared copies; plus the visible canvas):

| View | Zoom | Build | Graded | Prepared | Visible canvas |
|---|---|---|---|---|---|
| 412x915@2.625 | 100 % | before | 2.0 MiB | 8.8 MiB | 3.2 MiB |
| 412x915@2.625 | 100 % | after | 2.1 MiB | 8.7 MiB | 3.2 MiB |
| 412x915@2.625 | 250 % | before | 10.2 MiB | 8.8 MiB | 3.2 MiB |
| 412x915@2.625 | 250 % | after | 10.3 MiB | 8.7 MiB | 3.2 MiB |
| 412x915@2.625 | 300 % | before | 10.2 MiB | 8.8 MiB | 3.2 MiB |
| 412x915@2.625 | 300 % | after | 10.3 MiB | 8.7 MiB | 3.2 MiB |
| 1280x800@1 | 100 % | before | 2.0 MiB | 8.8 MiB | 3.9 MiB |
| 1280x800@1 | 100 % | after | 2.1 MiB | 8.7 MiB | 3.9 MiB |
| 1280x800@1 | 250 % | before | 10.2 MiB | 8.8 MiB | 3.9 MiB |
| 1280x800@1 | 250 % | after | 10.3 MiB | 8.7 MiB | 3.9 MiB |
| 1280x800@1 | 300 % | before | 10.2 MiB | 8.8 MiB | 3.9 MiB |
| 1280x800@1 | 300 % | after | 10.3 MiB | 8.7 MiB | 3.9 MiB |
Price of the contact model: a simulation step takes 0.089 ms on average over 440 s of plant at normal speed (approved build 0.015 ms, first contact model of this round 0.202 ms). In play that is two steps per picture. A page opened with `#t=380` first works off that time and is ready after about 10.5 s (approved build about 4 s; desktop) (K-064).

The budgets of 1 MB page, 4 ms mine drawing and 48 MiB stay open (K-030, K-031). No budget was raised.

## 8. Open
K-046 to K-064 in `prototype/docs/KNOWN_ISSUES.md`. The most important ones: older factory picture (K-047), feed gate and prescribed places of the charging hopper (K-053, K-051), casting corner on the slide plate (K-052), rain over an opened hall (K-005), pending registry records outside the mine (K-060).

## 9. Coverage gaps
- No phone, no touch by fingers, no sound, no battery or heat.
- Mixed building stages were run in the simulation (`physics.check`), not in the picture. Boundaries 39/40 and 59/60 were run in the picture; 19/20 and 79/80 were not.
- Browser sweeps are sampled pairwise (16 projection combinations, 12 worlds, 129 sites), not exhaustive.
- Crane, tongs, stacks and truck rely on the existing suites; no new independent measurement.
- Biomes other than alpine, lowland and arid do not exist yet.
- The art of the mine, truck and crane is provisional.

## 10. Proposed next step (idea of the owner)
Draw only what can be seen: skip what is outside the frame or fully hidden behind a building, give the zoomed area priority, keep simulating everything. See Q12. Not started because the pipeline is to stay stable this round.

Questions: `QUESTIONS_FOR_CHATGPT.md`.
