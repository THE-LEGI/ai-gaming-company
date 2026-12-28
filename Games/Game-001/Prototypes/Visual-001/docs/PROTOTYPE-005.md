# Visual Prototype 005 — the whole visible world

Scope: brief `START_HERE.md` (ChatGPT, 11 sections) on top of Prototype 004 (`c742f11`). Everything stays inside the prototype.
The published game 8.1, its saves, keys, release path and economy are untouched. Nothing was published or bought.

Status words used below: **implemented** (runs in the build, evidence named), **placeholder** (runs, but simple stand-in),
**planned** (not built), **failed** (tried, does not meet the brief), **device-unverified** (not measured on a phone).

## 1 What you can open

| What | File |
|---|---|
| Prototype app (menu → "Welt 005 (neu)" and "Bauplan") | `dist/EndlessFactory-Visual-001.html` |
| World page alone, self-contained, offline | `handover/world-preview.html` |
| Blueprint (test mode, same world data) | `handover/mechanism-preview.html` |
| The four game screens on in-memory storage | `handover/screens-harness.html` |
| Videos | `handover/demo-005-loading-cycle.mp4`, `demo-005-closeups-slow.mp4`, `demo-005-world-normal.mp4` |
| Comparison sheets | `handover/diagnostics/005/*.jpg` |
| Test logs | `handover/diagnostics/world-check.log`, `handover/PHYSICS_VALIDATION.md` |
| 3D mine (rebuilt), exports, motion test | `handover/3d/mine_s3/` |
| Source ZIP | `dist/EndlessFactory-Visual-005-Handover.zip` |

`Factory-005.html` from the brief was used as a reference only. Its string patches on the 004 preview were not taken over;
the same corrections were made in the source tree (below). Its reset, time skip and debug views are not in any build.

## 2 Review decisions

| # | Decision | Status | What was done, evidence |
|---|---|---|---|
| 1 | Wheel direction, bridge wheel radius | implemented | The view no longer draws at minus angle. One convention in `design.js`: `sense` per wheel and `wheelPoint()`. Bridge wheel radius, centre height and angular speed come from `crane.wheelR` (0.07) in simulation and drawing. New monitor rule "visible rotation": the rim speed of the drawn wheel is compared with the speed of rope, belt, chain or ground measured from positions, so it does not depend on the stored angle. Seeded faults `drawSign` and `bridgeR` are caught (`PHYSICS_VALIDATION.md`). Gearbox: motor against drum through two stages checked; the two sheaves counter-rotate. Art mode and test mode draw from the same `mech/draw.js`. |
| 2 | Mine 3D: keep clay for registration, rebuild structure and materials | implemented as asset foundation, **not yet used by the runtime picture** | 474 objects: I-section legs, footings with base plates and bolts, gussets, cap plates, stair, landing, railings, collar fence, bank gate, gear casing with inspection cover, feed mast, cabinet, hydraulic pack, pipes. Motion test at 0/25/50/75/100 %: no unintended intersection after three clashes of the 004 model were removed (ring beam through the tipping cylinder, spoon wall in the gate path, cradle end on the bank floor). Validator 27 checks, 0 failed. Weak: stair slope 54°, front ring beams and diagonals still plain bars, engine house a two-wall shell, hoses fixed, not structurally verified. Whether the 2D line geometry shows the same clashing members was not checked. |
| 3 | Visibility limits | implemented | Front / back / combined are reported separately: cage window 43.6 / 86.9 / 91.1 % (limit 45 % front), hopper 14.3 / 99.8 / 99.8 % (20 %), sheaves 0 / 56 / 56 % (30 % front only). No limit widened; the first rebuild measured 45.04 % and the bank columns were slimmed instead. |
| 4 | Process chain, batches, hot load | implemented | Drum hoist, end tippler, casting line, notched ingots and tongs kept. Visual batches only (8 per tub, 6 per ingot); production stays 2 ore : 1 steel. New: the truck is a hot-ingot carrier (steel bed, stops, spacers, stanchions, heat shield) and the crane loads only stacks whose hottest ingot is at or below 350 °C (cooling hold in the hall). Measured at loading: 276 °C. Seeded fault `hotLoad` is caught. |
| 5 | Cropped 3D passes as masters, one export step | implemented for the mine | `tools/blender/export_mine.py`: 30 checks, 0 failed; drift limit 3 px (ports 0.003 px, parts ≤ 0.50 px, layers 0 px); self-test rejects a layer shifted by 5 px. Version, origin, scale, material and parent per component in `mine_s3_components.json`. Found and fixed: depth and normal had been reduced to 8 bit in 004; ID pass had dither errors. Gap: four new parts have no entry in `ASSET_MANIFEST.json` yet. |

A real physics error found on the way: a lump leaving the slowly restarting belt fell beside the head pulley and was pulled
back onto the belt. The head pulley now carries the lump round until gravity releases it; the capture rule needs arrival from above.

## 3 Status by section of the brief

### 01 Composition
- implemented: fixed portrait camera, no pan or zoom, 2:1 axes, one valley with river, road, yard and works; contact shadows and cast shadows from the sun direction (`weather.jpg`, `time.jpg`).
- placeholder: palette and tone are a first pass of flat-shaded vector shapes; no painted textures. The "test shots" in the menu are QA close-ups, not play views.

### 02 Site, surfaces, drainage
- implemented: compacted earth, cobbles on walking routes, concrete pads with seeded slab sizes and cracks, firebrick pad at the tap, loading pavement, covers, valve boxes, drain channel with grates and culvert to the river, stains at lubrication points, tap, transfers; puddles only at plan low points; rule checks for puddle under roof / on raised foundation with negative control (`ground.jpg`).
- placeholder: weeds, moss, chips; retaining walls and steps beyond the mine stair. Stains do not yet change with cleaning, rain or upgrades.
- planned: the 5×5 repeat test at phone and half scale (the ground is drawn from seeded fields, not from tiles, so there is no tile repeat; no test proves it).

### 03 Roads, loading bay, logistics
- implemented: through road with lay-by as drive-through (no reversing), stop line, wheel stops, barrier, signal post outside the swing envelope, gatehouse, mirror, sign, lamps, hatched keep-clear zone. The front axle follows the lane, the heading is integrated from it, the rear axle tracks; side slip is monitored (max 4.7e-3). Steering, brake lights, indicators, suspension sag, cab pitch. Sequence arrive → stop → prepare → ready (yellow) → load → secure (binder bars close) → crane clear → green → depart; rules "load before ready", "moving unsecured", "too hot" with negative controls. Bridge with abutments on land, piers in the current, rails, shadow. Video `demo-005-loading-cycle.mp4` (60 s, monitor clean).
- placeholder: spray and dust at the tyres; road crown is not modelled; the branch road over the bridge has no traffic.
- planned: trailer articulation (the carrier is rigid), rail option, pedestrian crossing.

### 04 River
- implemented: one centreline with width, depth, slope and speed; banks cut from it; both ends beyond every viewport; rule checks (water over road, river through foundation, bridge abutments) with negative control; ripples along the local tangent and faster mid-channel; standing foam, wake and eddies at rocks and piers; wind ripples across; glitter; rain rings; reflections of bank trees and bridge clipped to the water (image test with negative control); seasonal bed in the arid region; ice only at the margins in snow.
- placeholder: reflections are simple dark shapes, not distorted images of trees, windows and sky; no exposed roots.
- planned: lakes, floodplains.

### 05 Weather, season, time, location
- implemented: `simulationSeconds`, `localCivilTime`, `solarTime` are three values (`world/env.js`); sun and moon from site coordinates and site time zone; Europe/Berlin rotation day incl. summer time; no device location; seeded offline weather labelled "Testwetter … kein Live-Wetter"; presets with smooth transition and a separate instant QA switch; one shared state (temperature, cloud, fog, wind vector and gusts, precipitation, wetness, puddles, snow cover, surface temperature) drives shadows, particles, smoke drift, sound and the simulation's ambient temperature; night with lamp pools, work lights, lit windows by state, furnace light from heat, headlight cones; test-only hazards (windstorm, tornado, earthquake) with warning, shutdown, event, recovery, no damage, no penalty.
- placeholder: snow is one layer with cut-outs (tracks on walked routes and wheel tracks, thaw around heat), not built from normals and depth masks; no roof-edge build-up or drips; fog is a screen gradient with lamp cones; clothing changes colour only; trees do not sway.
- failed: night under cloud is still close to a uniform dark picture away from the lamps (`time.jpg` 23:00, `weather.jpg`).

### 06 Terrain, vegetation, wildlife, regions
- implemented: continuous height field, three tested regions (mountain valley, wet lowland, arid rocky) on the same road/river/works contract; plants placed by water distance, height and access; same seed gives the same site; rules "tree in truck path / on road / in river / covers the works" with negative control; pine, spruce, broadleaf, shrub, tufts, flowers, reeds, rocks, stumps, dead wood (`biomes.jpg`).
- placeholder: 32 regions exist as a table; 29 of them map onto 5 placeholder biomes without tuning. Wildlife is one fish ripple and a bird call.
- planned: build-out transitions (scaffolding, foundations); distant ridges.

### 07 Mine, drive train, bulk
- implemented (kept from 004 and corrected): motor → gear stages → drum → ropes → sheaves → cage/counterweight with keyed marks; tippler, ram, belt with head pulley, idlers, sag, hopper backpressure, bucket elevator; individual lumps with stable IDs; solid art mode of all of it; ram platform with stair; collar and bank gate posts.
- placeholder: the art-mode mine is drawn from primitives, not from the new 3D renders; cylinder barrel/rod separation exists in the 3D model only.
- planned: rope layers on the drum, scraper, tensioner, belt guard.

### 08 Furnace, casting, cooling
- implemented: closed furnace house; refractory arch with interior behind it, wall glow slower than flames, melt pool level, light from actual heat; chimney with soot, combustion fan, burner line ending at the arch; event-driven sparks; smoke by heat and wind; spray steam only over occupied hot moulds; continuous ingot temperature from pour to truck; local thaw.
- placeholder: runner, stopper and mould fill are the 004 line drawing made solid; no crust or surface settling.
- not claimed: an industrially correct steel process. The name stays "Schmelzofen".

### 09 Warehouse, loading, people, sound
- implemented: hall with full-depth floor, stock lanes, columns on footings, runway girders with end stops and bracing, high windows, service door; "Schnitt/Geschlossen" switch; order back → stock → load → front; image test "nothing inside shows through roof or wall" with negative control; the 18 crane phases unchanged; three workers (signaller, mechanic, yardman) on a route graph with tasks, planted feet (drift 0, negative control 0.17), hand targets in world coordinates, hazard assembly point; rules keep them out of the vehicle lane and from under the load. Sound: synthesised wind, river, rain, drive hum by speed, impacts, spray, furnace, engine; three volume controls; starts after a touch; silent in the background.
- placeholder: figures are stick-like; sounds are simple synthesis and were **not listened to** (no audio output here); no driver leaving the cab.

### 10 Every user-facing screen
- implemented: `screens-harness.html` runs the four real screens (Fabrik, Forschung, Aufträge, Unternehmen) unchanged on in-memory storage; test proves nothing reaches real storage. World page: German first, complete English table, 48 px targets, observation mode, reduced motion, quality and calm-motion switches, tested in six viewports.
- planned (nothing built): every change to the game screens themselves — x1/x10/Max, combined-purchase hint, research tree, contract stock view, site plan, opening scene, return screen, first-hour guidance, world map. The world is not yet drawn behind the production UI.

### 11 Engineering, performance, delivery
- implemented: one simulation, one coordinate system, one snapshot per frame; ground, front vegetation and snow cached and rebuilt in slices; particles capped; no network; Canvas 2D kept (no engine change). Negative controls: reversed visible wheel, wrong bridge radius, rope slip, early jaw release, interior over walls, water over road, unclipped reflection, tree in truck path, unlit night bay — all caught.
- measured in headless desktop Chromium only (`world-check.log`): STANDARD at 618×1373 px: frame median 16.7 ms, p95 16.8 ms, p99 16.8 ms, drawing 2.5 ms median; LOW holds 33.3 ms. With 4× CPU throttle: LOW median 50 ms, STANDARD 67 ms, HIGH 100 ms, of which drawing is 11–14 ms; the rest (simulation steps and the software compositor of this test browser) was not broken down. That throttle is a rough stand-in, not a phone.
- device-unverified: Galaxy A52 5G and A54 5G, 15-minute runs, battery, heat, texture memory, cold/warm start. The throttled numbers suggest LOW may miss 30 fps on a mid-range phone; this needs the real test before any tuning claim.
- planned: WebGL comparison (not needed yet), resolution scaling by frame time.

## 4 Tests

| Suite | Result |
|---|---|
| `tests/physics.check.js` | passed, 40 checks incl. deliberate faults |
| `tests/world.check.js` | passed, 69 checks incl. 10 negative controls |
| `tests/mechanism.check.js`, `tests/visual.check.js`, `tests/sim.test.js` | passed |
| 3D validator on `mine_s3`, export step, self-tests | 27/0, 30/0, passed |

No threshold was relaxed. Two were added with reasons: vehicle wheels use 0.02 instead of 1e-6 for the rim-speed rule because the
heading is integrated in steps; the two restraint/hot-load fault runs last 520 s because the fault can only occur after the cooling hold.
One existing test was edited: `visual.check.js` taps every menu button except those that open a page of their own ("Bauplan"); the new entry "Ganze Welt ansehen" was added to that exception list. The world page has its own checks in `world.check.js`. The new menu entry sits last, so the old button order is unchanged.
The mechanics monitor is test equipment and is off in normal viewing of the world page (on in tests, recordings and with `#monitor=1`).
The night-bay thresholds (mean brightness above 34, 1.5× the surroundings) were set after measuring the lit and unlit pictures (54.7 and 32.5).

## 5 Known limits, plainly

1. The picture is a coherent flat-shaded vector world. It is not final art and not painted quality.
2. The rebuilt 3D mine is not in the runtime picture; furnace and warehouse have no 3D rebuild.
3. Section 10 is almost entirely open; only the isolated harness exists.
4. Nothing was seen or heard on a phone. Pictures are not approved until reviewed on A52/A54.
5. Before/after sheets use the same simulation time and view box, but the 004 truck is already present at 300 s while 005 holds it back for cooling.
