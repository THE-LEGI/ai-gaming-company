---
title: "TASK 003 — Mine and hoisting mechanics: rebuilt S3 Blender mine in the runtime picture"
id: TASK-003
priority: P1
status: READY FOR REVIEW
approval: pending (owner, ChatGPT)
dependencies: TASK-001 (approved 2026-12-28), TASK-002 incl. 002a (approved 2026-12-29), baseline commit 38258b2
tags: [endless-factory, task, mine]
---
# TASK-003 — Mine and hoisting mechanics

Status: **READY FOR REVIEW** (2026-12-29). TASK-004 not started. Nothing published; game 8.1, saves, signing, release path, economy, camera and truck design untouched; no new runtime dependency; no cost.

> Every number below is measured in the fixed-step simulation (node) or in a **headless desktop Chromium with software rendering**. **Nothing is verified on a phone.** The coloured materials of the mine are a **provisional pass, not approved art**.

## A. Outcome
At mine levels 40–59 (stage index 2) the world page draws the mine from the rebuilt Blender model 006 (`handover/3d/mine_s3`), in the normal and the inspection view. All moving parts are driven by the one simulation (`mech/sim.js`, step 1/120 s); the blueprint page draws the same state. Other buildings and the other mine stages keep the procedural drawing. The mine level can change in the running plant (`S.restage`), tested for 39↔40 and 59↔60 without a reset. There is no miniature view in the prototype (searched; none exists).

## B. What was built
1. **Audit** — the 005.1 Blender base against the 004 design file: geometry was not stale; in the mine only two numbers changed afterwards (motor and gearbox y at stage index 2, D-034). Inventory of the 005 delivery: 101 files, 21 byte copies (1.66 MB), `layer` field unreliable, 13 manifest entries without a file, chute/spoon near walls pure black, gear casing through drum flange, movable replicas baked into the fixed layers (brake callipers, keps, ram, gate cylinder, hoses), drum skipped by the motion test. All fixed in 006 except the two ore entries (section F).
2. **Model 006** (`tools/blender/mine_model.py`, `mine_geometry.py`, built only from `design.json`): 807 objects, 210 components, 292 IDs; nothing movable in the fixed building; mesh motion test over 88 cycle states: 0 intersections.
3. **Runtime pack** (`handover/3d/mine_s3/runtime`, 2× the 1024 canvas, WebP q90, 428,036 bytes): fixed building, 25 depth-correct occluder layers (one per moving group), 24 sprites, 5 tilt frame sets (11 frames, residual affine turn), 31 bank-gate frames, face-on textures for turning parts, masks (snow, gloss, lights), ground shadow, manifest with a draw recipe of 93 steps. Reference compositor `tools/blender/compose_check.py`: pack picture against true render at 14 poses passes; 5 planted faults detected.
4. **Mechanics** (`mech/sim.js`, `monitor.js`, `draw.js`): counterweight on guides with its own rope stretch; two opposite rope paths with travelling leaving points and single-layer wraps (3 dead turns); brake disc with shoes (now applied in an emergency stop); coupling and intermediate gear wheel; keps bolts (cage lands, no snap); two-stage tub ram with pawl; bank gate leaf; tipping cylinder from true pivots; two hoses of fixed length; tub end door; slide-gate plate that waits for the lump; heap in the tub; `S.restage(k)`. The item event trace is **bit-identical** to 38258b2 in all 20 runs (5 stages × 4 speeds × 600 s).
5. **World renderer** (`world/mine3d.js`): Canvas-2D port of the compositor; ropes, rope turns, hoses, sight-glass teeth, ore, belt furniture (stringers, return idlers, take-up, tail guard, scraper) drawn from the simulation helpers inside the recipe so the occluder layers hide them correctly; light grading, snow, wet gloss, night lights; inspection view ghosts the layers in front of the winding engine. No clock of its own.
6. **Page**: hash `mine=<level>`, menu buttons 39/40/59/60, `EFWorldPage.setMineLevel`, `setFault`, `mineProbe`. Pack embedded as data URLs, decoded before the page object exists.

## C. Owner note during development (2026-12-29)
"Ropes from the tower to the wheel on top are not connected at the bottom." Cause in the old picture: the engine house wall hid the lower rope ends. In the new mine both ropes are one chain: fixed end on the drum → turns → leaving point → head sheave groove → cage hanger / counterweight top. Tested (connectivity checks in `tests/mine.browser.js`): rope and hose ends against the drawn parts, worst 0.00 px over 36 instants × 3 zooms; gaps 0.000 px; rope pixels present at cage hanger, counterweight, drum and sheaves at 28 of 28 instants. The other mine stages (procedural) were inspected at 300 % for stage index 1 and 3 only: no loose end seen; stage index 0 and 4 not inspected closely (K-041).

## D. Tests (final files)
| Suite | Result |
|---|---|
| `tests/mine.check.js` (new, node) | 20 of 20, 167 s — trace identity, monitors, order of the cycle, emergency stop at 12 instants, full hopper, restart under load, restage (32 runs), 10 faults, ropes, hoses, slide gate, determinism |
| `tests/mine.browser.js` (new, browser) | 65 of 65, 110 s — registration ≤ 3 px (worst 1.24), connectivity, rotation sense, 4 speeds, stopped loaded belt, blocked hopper, restart, 8 mixed-stage hashes, camera motion, repeated inspection, 39↔40, 59↔60, 5 faults × 2 ways, offline |
| `tests/physics.check.js` | 40 passed |
| `tests/loading.check.js` | 65 passed (matrix extended to 5 stages × 4 speeds), 1112 s; first run 64 + 1 failed (frame time, fixed, section E) |
| `tests/world.check.js` 69 · `mechanism.check.js` 17 · `sim.test.js` 8 · `camera.check.js` 93 · `camera.regression.cjs` 7 · `visual.check.js` | passed |
| `tools/blender/export_mine.py` | 39 checks, 0 failed; `--selftest` 8 planted faults detected |
| `tools/blender/compose_check.py` | 14 poses pass, 5 planted faults detected |
| `handover/tools/validate_assets.py` on the 006 masters | 27 checks, 0 failed, 0 skipped |
Not run: `camera.check.js --regression` (known to hang; `camera.regression.cjs` is used instead). No threshold was relaxed. Two thresholds in the new pixel checks were chosen after seeing data (≥ 70 % of a rope span / hose visible; measured 78 % / 76 %) — please judge.

## E. Measurements
- Registration: 27 connection places of the model at 0.000 px; part silhouettes ≤ 1.80 px; in the browser worst 1.24 px (bank gate tip, 3° frame steps), all other parts 0.00 px. Limit 3 px at source scale.
- Obstruction ceilings (front layers): cage window 44.17 % (limit 45), hopper 13.39 % (20), sheave 1 5.23 % and sheave 2 19.87 % (30).
- Sizes: `world-preview.html` 391,509 → 1,034,160 bytes; `dist/EndlessFactory-Visual-001.html` 936,366 → 1,582,918 bytes. **Over the 1 MB budget — owner decision needed** (K-030). Pack at 1× q80 would be 246,946 bytes; 1.5× is larger than 2×.
- Decoded picture memory of the mine: 15.0 MB pack + 8.8 MB prepared + 3.6 to 17.8 MB graded copies ≈ up to 41 MB (budget for all pictures 48 MiB).
- Drawing time (headless desktop, software raster). Work timed in the page (step + drawing, median, 412×915 @ 1.5; the frame-time check of `loading.check.js`): 002a 2.6–2.8 ms, this build 2.8–2.9 ms at 100 / 250 / 300 %, at the loading bay and at the mine. A first version failed this check at 250 % (9.6 ms, ratio 4.57 against the limit 1.5; log kept as `loading-check-first-run-with-1-failure.log`): one draw from an atlas made the browser count the whole atlas and rasterise in mid-frame. Fixed by cutting the atlas pages into one bitmap per picture and by not drawing pictures outside the canvas; the limit was not changed. With **forced rasterising** (draw + pixel read, 412×915 @ 2.625) the mine costs about 2.1 ms at 100 % and **7.7 ms at 300 %** (desktop view 10.3 ms): **target ≤ 4 ms met at 100 %, not met at 300 % in the software rasteriser** (K-031). First picture 164 → 351 ms.
- Hoist: rope length change 7e-15 tiles; fleet angle 0.25°; wraps 3.00–4.75 per rope in one layer.

## F. Not done, limits, placeholders
See [[KNOWN_ISSUES]] K-030…K-045. Most important: file size and 300 % draw time over budget; flexible coupling modelled but hidden by the gear casing; ore pictures `tub_loaded.png`/`ore_lumps.png` stay game-drawn (no file); hose 1 bends at 2.2 hose diameters; lumps overlap in the tub; ram head is in the cage during the last 0.04 tiles of creep; moving parts keep baked light and cast no shadow on the building; ground shadow direction is baked; the other mine stages show the new mechanism as line drawing; all materials provisional.

## G. For the art decision
Clean sheets (no overlay): `handover/3d/mine_s3/reference/reference_assembly_material.png` (assembled | fixed building | occluder layers), `reference_parts_material.png`, and the neutral versions. Final material and wear design is open and belongs to owner and ChatGPT.
