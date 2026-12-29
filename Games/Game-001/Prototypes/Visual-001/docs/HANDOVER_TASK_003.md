---
title: "Handover TASK-003 — mine and hoisting mechanics"
tags: [endless-factory, handover]
---
# START HERE — Endless Factory · TASK-003 · Mine and hoisting mechanics

Status: **READY FOR REVIEW** (2026-12-29). TASK-002 incl. 002a is recorded as approved. TASK-004 not started. Nothing published, game 8.1 untouched, no new runtime dependency, no cost.
Baseline: commit `38258b2` (TASK-002a). Repository: THE-LEGI/ai-gaming-company, `Games/Game-001/Prototypes/Visual-001`.

> Every measurement comes from the fixed-step simulation or from a headless desktop Chromium with software rendering. **Nothing is verified on a phone.** Desktop evidence and phone evidence are kept apart: there is no phone evidence. The coloured materials are a **provisional pass**; no art approval is implied.

## 1. What to open
| File | What it is |
|---|---|
| `EndlessFactory-World-Task-003.html` | Offline world page, level 40. Zoom to the mine (inspection view opens from 150 %). `#mine=39`, `#mine=59`, `#mine=60`: neighbouring levels in the same simulation; menu buttons 39/40/59/60 change the level live. |
| `EndlessFactory-Visual-001.html` | Prototype app page with the world embedded (second packed view). |
| `evidence/demo-task-003-mine-cycle-normal-100.mp4`, `…-250.mp4` | One full cycle, normal speed, uncut. |
| `evidence/demo-task-003-mechanisms-slow-300.mp4` | Quarter speed: sheaves braking and reversing; keps, bank gate, ram; tipping with cylinder, hoses, door; chute, hopper, slide gate, belt; tub return. |
| `evidence/demo-task-003-inspection-winding-300.mp4` | Half speed, inspection view: motor, gear, brake, drum, rope turns, up and down. |
| `evidence/task-003/cycle-300.jpg`, `zoom-100-250-300.jpg`, `conditions-100-300.jpg`, `levels-39-40-59-60.jpg`, `desktop-1280x800-100.jpg` | Stills: phases, zoom levels with normal and reduced motion, day/sunset/night/rain/snow, level transitions, desktop view. |
| `evidence/task-003/inspection-drum-ropes-300.png`, `sheaves-ropes-300.png`, `belt-furniture-300.jpg` | Close-ups. |
| `evidence/task-003/pack-vs-true-render.jpg` | Pack composite against true Blender render with difference pictures. |
| `evidence/task-003/other-stages-baseline-vs-new.jpg` | Levels 20 and 60: 002a against now. |
| `prototype/handover/3d/mine_s3/reference/reference_assembly_material.png`, `reference_parts_material.png` (+ `_neutral`) | **Clean reference sheets for the art decision**: assembled, fixed building, occluder layers; all parts. |
| `evidence/task-003/mine-check.md`, `mine.browser.md`, `suites.log`, `perf.*.json`, `videos.log` | Test reports and logs. |
| `CHECKLIST.md`, `BEFUNDE_DE.md` | Requirement checklist; short German findings. |
| `prototype/` | Sources, tools, tests, docs, assets. Build: `node tools/handover/build.js && node tools/build.js`. 3D chain: `prototype/handover/3d/mine_s3/README.md`. |

## 2. Result in one paragraph
Mine levels 40–59 are drawn from the rebuilt Blender model 006 through a runtime pack (fixed building, 25 depth-correct occluder layers, sprites, tilt frames, face-on textures). Every moving part is a field of the one simulation or a pure function of it; the blueprint and the world draw the same state; there is no second clock. The approved item event trace is bit-identical to 38258b2 in 20 of 20 runs. Details: `docs/CURRENT_TASK.md`.

## 3. Brief items → where
1 Audit: `CURRENT_TASK` B1, `prototype/handover/3d/mine_s3/README.md`, `INVENTORY.json`, `design_004.json` vs `design.json`. 2 Layers and inventory: `runtime/README.md`, `export/FILES.json` (53 delivery names; the five extra files in three groups are covered; ore entries K-035). 3 Registration: 27 connection places 0.000 px, silhouettes ≤ 1.80 px, browser ≤ 1.24 px; ceilings 44.17 / 13.39 / 5.23 + 19.87 %. 4 Mechanical continuity: `mine-check.md` checks 16 and rotation checks; video inspection. 5 Tub path, cylinder, hoses, material: `mine-check.md` 7, 17–19, `mine.browser.md` "every ore lump drawn exactly once". 6 Visual direction: reference sheets, `conditions-100-300.jpg`. 7 Tests and faults: section D of `CURRENT_TASK`; performance section E. 8 This archive.

## 4. Decisions asked from owner and ChatGPT
1. **File size**: prototype file 1.58 MB against the 1 MB budget (pack 428 KB at 2×). Accept a higher budget, or use the 1× pack (247 KB, soft at 300 %)?
2. **Drawing time at 300 %**: the mine costs 7.7–10.3 ms with forced rasterising in the software renderer against 4 ms (work timed in the page is unchanged against 002a). Measure on the phone first (TASK-014) or reduce layers now?
3. **Trace policy**: the approved item trace was kept identical, which leaves K-037/K-038 (lump overlap in the tub, ram in the cage during the 0.04 creep). Allow a trace change to fix them?
4. **Coupling** hidden by the gear casing (K-034): redesign the engine train to show it?
5. **Structure changes** made to keep the openings clear (K-043): acceptable?
6. Material and wear design: open, see reference sheets.

## 5. Not verified / skipped
Phone, sound, battery, heat: not tested. `camera.check.js --regression`: not run (hangs; `camera.regression.cjs` used). Stage index 0 and 4 of the procedural mine not inspected closely at 300 %. Neutral reference sheets generated by the same code but not inspected by eye. Repository videos are the masters; the videos in this archive are the same files (no transcoding was needed).
