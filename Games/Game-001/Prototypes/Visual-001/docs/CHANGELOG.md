---
title: Changelog (prototype)
tags: [endless-factory]
---
# Changelog — visual prototype

The published game has its own versions (latest 8.1) and is not part of this list.

## 2026-12-31 — ALPHA 09A.1 Final corrections before integration (READY FOR REVIEW)
- While one finger pans or the picture glides, the inspected building no longer changes.
- Test corrections: pace (K-116), world audit (K-117), machine-time trace, thin parts of the open furnace, lights and furnace mouth.
- `INTEGRATION_10G.md`: what has to be settled before the branches are joined. Entries for 08C and 09A are in `CURRENT_TASK.md`.

## 2026-12-29 — TASK-003a Retrospective audit and mine correction (READY FOR REVIEW)
- Mine: eight equal lumps that fit the tub as built, contact model from tub to belt, ram and cage interlocks, hose routing, slide gate that waits for the ore, model 006.2 with a guide plate in the hopper and bearings for every part, hinge of the tub door; other stages with open cage and correct order.
- Charging hopper at the furnace: lumps no longer enter each other, the leaving lump or the walls. Dust of the ore is covered by the hopper walls.
- Contact model 2.3 times faster than its first version of this round, with bit-identical results; colour texts, wheel rims and bank distances are kept instead of being worked out for every picture, pixel-identical.
- Conveyor head raised above the charging hopper; furnace elevator, chimney, hatch and arch corrected; people, lamps and machines ordered by what covers them.
- Site plan checked against all solids; bridge ramps and span, water, reflections, houses, fields, trees, night colours, cache keys.
- Older picture and app shell: tap area, worker order and routes, landscape layout, reduced motion.
- New: object registry with test overlay `#ids=1`; suites `tub.check`, `gates.check`, `gates.browser`, `structure.check`, `registry.check`, `audit.world`, `audit.flow`, `audit.landscape`, `audit.legacy`.
- Declared change of the item trace; the mine raises about 5 % less ore (K-059).

## 2026-12-29 — TASK-003 Mine and hoisting mechanics (READY FOR REVIEW)
- TASK-002 including 002a approved by owner and ChatGPT; its note moved to [[TASK_002_LOADING]]. Truck and crane finish stays provisional (separate art review later).
- New: Blender model 006 of the level-40 mine and its runtime pack; the world page draws mine levels 40–59 from it (normal and inspection view); ropes, drum turns, hoses, ore and belt furniture drawn from the simulation.
- New mechanics in the one simulation: counterweight, two rope paths with wraps, brake disc, coupling, keps, two-stage ram with pawl, bank gate, true cylinder, hoses, tub door, waiting slide gate, live stage change. Item trace identical to 38258b2.
- Page: `mine=<level>`, buttons 39/40/59/60, fault controls, probe.
- Tests: new `mine.check.js` (20), `mine.browser.js` (65); loading matrix extended to all five stages (65); other suites unchanged in count.
- Over budget and reported: prototype file 1.58 MB (K-030), mine drawing at 300 % (K-031).
- Evidence: videos `demo-task-003-*.mp4`, sheets and logs in `handover/diagnostics/task-003/`, reference sheets in `handover/3d/mine_s3/reference/`. Handover: [[HANDOVER_TASK_003]].

## 2026-12-29 — TASK-002a Second placement readable (READY FOR REVIEW)
- Review of the first delivery: not approved, second set-down hidden by cab and heat shield.
- Changed: stack places on the carrier 1 m to the tail, stop 1 m forward (crane targets unchanged); posts refitted; keeper bars raised, with keeper shoes; stock spacing in the hall 0.70 → 0.63.
- Fixed: two draw-order loops (wheel/bed/chassis, lifting beam/jaw); tong against runway column at stage 5, speeds 2–3.
- Tests: `loading.check.js` 57 (was 45) with rendered visibility check and control, full 3 × 4 matrix, axle estimate; new `loading.visibility.js`; baseline page `tests/baseline/world-preview-002.html`.
- Kept: camera, cab, heat shield, motion values, the ~11 s longer cycle, economy, saves, game 8.1.

## 2026-12-28 — TASK-002 Loading bay (first delivery)
- TASK-001 including 001a approved and closed by owner and ChatGPT; its note moved to [[TASK_001_CAMERA]]. Device models, full checklist and sustained performance remain unverified.
- Fixed: 43 real part penetrations in the bay (cab through bracing, jaws through cab and placed stack, crane through gable, columns in table, stock and lane); wrong depth order of carrier, crane, bracing and stacks (K-007).
- New: solid tongs with frame, pivots, jaws and toes; notched ingots with faces and contact shadows; double-girder crane; keeper bars with latch and locking pin; leaf springs; part-level depth order; clearance measurement; flat-colour test view; `#next=load`.
- Changed: lane 0.25 further out; runway columns and bracing; gable portal; crane phases "rise clear" and "leave"; loading cycle about 11 s longer.
- Tests: new `loading.check.js` (45); camera 93, regression 7, physics 40, world 69, mechanism 17, visual, simulation 8. Two existing tests moved in time (criterion unchanged), see [[CURRENT_TASK]] V7/V8.
- Evidence: videos `demo-task-002-*.mp4`, sheets and logs in `handover/diagnostics/task-002/`. Handover: [[HANDOVER_TASK_002]].

## 2026-12-28 — TASK-001 correction round 001a (approved)
- Fixed: buttons dead after rotation/resize during a pinch or pan; zoom above 300 % during contact; dead travel when reversing at the limit; double tap across a resize (ChatGPT review, 7 regression tests: 1/7 → 7/7).
- Fixed (own findings): gesture left open when a fixed test view is chosen; sharp ground copy never built on slow devices during continuous movement.
- Changed: no elastic over-zoom; scaled ground copies unsmoothed while moving on slow devices only; build slice follows frame time.
- Tests: camera 93 checks, regression 7, earlier suites unchanged. New: [[DEVICE_TEST_TASK_001]], video `demo-task-001a-corrections.mp4`.

## 2026-12-28 — TASK-001 Camera, zoom and inspection (first delivery)
- New: pinch zoom 100–300 % anchored under the fingers, one-finger pan, double tap focus/return, +/−/reset buttons, keys, status line.
- New: building selection from projected geometry; open ground, road, water and trees select nothing.
- New: roof and near walls of the selected building fade between 150 and 175 % with hysteresis; reduced-motion variant.
- Changed: ground cache keeps a 100 % copy and a detail copy instead of one picture rebuilt on every change of scale.
- Changed: the "Schnitt" button is gone; default view is the closed exterior.
- New: `tests/camera.check.js` (84 checks), video, threshold sheets.
- New: workflow documents ([[DEVELOPMENT_WORKFLOW]], [[MASTER_BACKLOG]], [[CURRENT_TASK]], [[DESIGN_DECISIONS]], [[QUALITY_STANDARDS]], [[KNOWN_ISSUES]]).

## Earlier
| Date | Step | Record |
|---|---|---|
| 2026-12-28 | Prototype 005 — whole world (commit `2ea754e`) | `PROTOTYPE-005.md` |
| 2026-12 | Prototype 004 — mechanics, physics, 3D foundation | `PROTOTYPE-004.md` |
| 2026-12 | Prototype 003 — technical foundation | `PROTOTYPE-003.md` |
| 2026-12 | Prototype 002 — painted asset integration and audit | `PROTOTYPE-002.md`, `ASSET-AUDIT-S3-trial-01.md` |
