---
title: Master backlog
tags: [endless-factory, backlog]
---
# Master backlog

Every requirement that is not part of the active task lives here. Sources: briefs 001–005 (`PROTOTYPE-00x.md`), status matrix of 005, package 006 `START_HERE.md` (§ numbers), workflow document of 2026-12-28. The order below is a proposal; owner and ChatGPT choose the next task. Rules: [[DEVELOPMENT_WORKFLOW]] · Standards: [[QUALITY_STANDARDS]]

## Overview

| ID | Title | Priority | Depends on | Status | Approval |
|---|---|---|---|---|---|
| [[#TASK-001]] | Camera, zoom and inspection system | P0 | — | APPROVED | owner + ChatGPT, 2026-12-28 |
| [[#TASK-002]] | Loading bay: steel stacks, tongs, truck — depth order and readable grip | P1 | TASK-001 | APPROVED | owner + ChatGPT, 2026-12-29 |
| [[#TASK-003]] | Mine and hoisting mechanics: real S3 Blender geometry in the runtime picture | P1 | TASK-001, TASK-002 | READY FOR REVIEW (correction round 003a) | pending |
| [[#TASK-004]] | Furnace: layered building with interior | P1 | TASK-001 | covered by ALPHA-09A, review pending | — |
| [[#TASK-005]] | Warehouse: layered interior, full gripping sequence at high zoom | P2 | TASK-001, TASK-002 | BACKLOG | — |
| [[#TASK-006]] | Night and cloudy-night readability | P2 | — | BACKLOG | — |
| [[#TASK-007]] | Workers: articulation and behaviour | P2 | — | BACKLOG | — |
| [[#TASK-008]] | Weather and season quality | P2 | TASK-001 | BACKLOG | — |
| [[#TASK-009]] | River: reflections, banks | P3 | — | BACKLOG | — |
| [[#TASK-010]] | Terrain, vegetation, wildlife, regions | P3 | — | BACKLOG | — |
| [[#TASK-011]] | Site surfaces and drainage detail | P3 | — | BACKLOG | — |
| [[#TASK-012]] | Roads and logistics | P3 | TASK-002 | BACKLOG | — |
| [[#TASK-013]] | Game screens and world behind the production UI | P1 | TASK-001 | BACKLOG | — |
| [[#TASK-014]] | Performance and phone verification | P1 | TASK-001 | BACKLOG | — |
| [[#TASK-015]] | Sound | P3 | — | BACKLOG | — |
| [[#TASK-016]] | Construction and build-out transitions | P3 | TASK-003, TASK-004, TASK-005 | BACKLOG | — |

## Alpha plan (owner and ChatGPT, 2026-12-30)

Alpha 01 to 07 are accepted as development baselines; the final graphical approval and the check on a real phone stay open. The present task is described in [[CURRENT_TASK]]; Alpha 08 was developed in parallel parts and put together in 08C, see [[PARALLEL_DEVELOPMENT]].

| Task | Content |
|---|---|
| ALPHA-08A | Meaningful building progression: architectural and mechanical upgrades instead of added decoration, milestones at 1, 20, 40, 60 and 80 machines per building with smaller steps between them. Visible production 8 % faster, then restrained further with the least developed building. Accepted. |
| ALPHA-08B.1 | Procedural countries (alpine, lowland, arid) from a number, `tools/handover/world/procgen/`. Accepted. |
| ALPHA-08D.1 | Regional art for these countries, `tools/handover/world/regionalart/`. Accepted. |
| ALPHA-08C | Integration of 08A, 08B.1 and 08D.1 into one playable page with the test facility "Testlandschaft". See [[CURRENT_TASK]]. |
| ALPHA-09 | Furnace interior: smelting, casting, roof and front walls out of the way, continuity of the material. Built as ALPHA 09A (see [[CURRENT_TASK]]); ready for review (see [[#TASK-004]]). |
| ALPHA-10 | Advanced environment: weather, lighting, actual calendar date, location and seasonal behaviour (see decision below, [[#TASK-006]], [[#TASK-008]]). |
| Later | World map, regions, discoveries, collectibles, long-term progression, graphical refinement. |

**Decision, date and sky (recorded with ALPHA-07, belongs to ALPHA-10):** the world follows the actual calendar date, the location of the factory, its local time, the seasons, sunrise, sunset and the phases of the moon. Until then the picture keeps 21 June and only the hour is real.

**Decision, income (done in ALPHA-07):** the lasting income of the production is the main figure; what differs from it at the moment (sale of stock, reservation of a contract) is named beside it.

Visual issues of ALPHA-06, for a later artistic pass:

- Machine icons need higher-quality artwork.
- Night lamps can appear over roofs (K-063).
- Small screens with an active contract leave little space for the factory.
- Building materials and environmental detail need a later artistic pass.

Wishes of the owner that remain open: more industrial terrain; better functional coherence of the machinery; cozy regional environments. Slightly larger buildings: not done in ALPHA-07, because larger sprites would break their mechanical registration; the framing of the camera is used instead.

Done in ALPHA-07: world of 340 % width, normal mode with two framings, full screen as exploration, first discoveries. Not part of it: collecting, rewards, quests or anything stored about discoveries.

## Standing constraints for every task

- Prototype only; published game 8.1, saves, keys, release path and economy untouched; no publication, no purchases, no paid service, offline.
- No engine switch before measurements and owner decision. Canvas 2D stays.
- One simulation, one coordinate system, fixed step 1/120 s; visible batch counts are separate from the economy (2 ore : 1 steel).
- Never relax a failing threshold without an explained review; keep existing automated tests (physics 40, world 69, mechanism 17, visual, simulation 8, camera 93 + regression 7, loading 65, mine 20 + 65 — see [[CURRENT_TASK]]) or document a changed count.
- Placeholders are marked as placeholders. Measured results and estimates are kept apart. Nothing is called phone-verified before the owner tested it.

## TASK-001
**Camera, zoom and inspection system**

- Priority: P0
- Dependencies: —
- Status: `APPROVED` (closed 2026-12-28, including correction round 001a)
- Requirements: See [[TASK_001_CAMERA]].
- Acceptance criteria: See [[TASK_001_CAMERA]] section D.
- Known defects: See [[KNOWN_ISSUES]] (K-001…K-012 stay open where listed; K-007 closed by TASK-002).
- Test evidence: `camera-check.log`, `camera-regression.log`, videos, sheets
- Approval: owner and ChatGPT. Owner feedback: zoom "fühlt sich relativ valide an". Not verified: device models A52/A54, full checklist [[DEVICE_TEST_TASK_001]], sustained performance on a phone (TASK-014). Camera behaviour is frozen.

## TASK-002
**Loading bay: steel stacks, tongs, truck — depth order and readable grip**

- Priority: P1
- Dependencies: TASK-001
- Status: `READY FOR REVIEW` (2026-12-28) — details, measurements and limits in [[CURRENT_TASK]]
- Requirements: package `EndlessFactory-002.zip` `START_HERE.md` (binding) and 006 §3. Review the 005 loading video at 36–42 s: second stack projects across the cab; tong contact hard to read. Reproduce in 3D coordinates before calling it a collision. Check `scene.js` truck, tong load, runway and column order, also when `tr.pose().B[1]` crosses the draw-order threshold. Solid side faces on stacks, contact shadows, visible jaw depth, binder height. Keep the 350 °C threshold; keep economic conversion separate from visible batch counts.
- Acceptance criteria: Before/after, side and top diagnostics; load ownership and clearance numbers for both stacks; no part of the truck drawn through nearer structure at 100 % and 300 %.
- Known defects: See [[KNOWN_ISSUES]] section TASK-002 (K-013…).
- Correction round 002a (2026-12-29): second placement readable; see [[HANDOVER_TASK_002A]]. K-014 closed pending review.
- Test evidence: `tests/loading.check.js`, `../handover/diagnostics/task-002/` (logs, before/after sheets), videos `demo-task-002-*.mp4`
- Approval: owner and ChatGPT, 2026-12-29, including correction round 002a. Note: [[TASK_002_LOADING]]. The graphic finish of truck and crane stays provisional; a separate art review is to be held before final vehicle assets.

## TASK-003
**Mine and hoisting mechanics: real S3 Blender geometry in the runtime picture**

- Priority: P1
- Dependencies: TASK-001, TASK-002 (approved 2026-12-29)
- Status: `READY FOR REVIEW` (2026-12-29), correction round and retrospective audit TASK-003a in [[CURRENT_TASK]]; first delivery in [[TASK_003_MINE]]
- Proposed next step (owner): draw only what can be seen; not started, see [[QUESTIONS_FOR_CHATGPT]] Q12
- Requirements: reviewer brief of 2026-12-29 (root `START_HERE.md` of the TASK-003 package, private) and owner message; 006 §4, 005 §07.
- Acceptance criteria: mine levels 40–59 from the rebuilt model in normal and inspection view; one simulation state; registration drift ≤ 3 px; visibility limits of 005 kept; transitions 39/40 and 59/60 without reset; fault controls detected.
- Known defects: See [[KNOWN_ISSUES]] sections TASK-003 (K-030…K-045) and TASK-003a (K-046…K-063). Two budgets exceeded and reported (file size, drawing time at 300 %).
- Test evidence: `tests/mine.check.js` (20), `tests/mine.browser.js` (65), `../handover/diagnostics/task-003/`, videos `demo-task-003-*.mp4`
- Approval: pending (owner, ChatGPT). TASK-004 was later built as ALPHA 09A.

## TASK-004
**Furnace: layered building with interior**

- Priority: P1
- Dependencies: TASK-001
- Status: `BACKLOG`
- Requirements: 006 §5, 005 §08. Charging path, lined vessel, molten level, stopper, gravity path to the runner on real ports; no floating fixtures; temperature, smoke, exhaust and reflected light coherent; crust and surface settling in moulds. The 006 vessel is illustrative only and not a validated design. The name stays "Schmelzofen"; no claim of an industrially correct steel process.
- Acceptance criteria: Opens through the TASK-001 inspection system like the other buildings; closed/open sheets; mass balance unchanged.
- Known defects: Furnace does not open in inspection (no interior asset).
- Test evidence: —
- Approval: —

## TASK-005
**Warehouse: layered interior, full gripping sequence at high zoom**

- Priority: P2
- Dependencies: TASK-001, TASK-002
- Status: `BACKLOG`
- Requirements: 006 §5, 005 §09. Truck, rack and the whole gripping sequence readable at high zoom; interior light separate from daylight; driver leaving the cab.
- Acceptance criteria: Closed/open comparison sheets for every stage; 18 crane phases unchanged. (TASK-002 added the phases "gate" inside travel and "leave"; see [[TASK_002_LOADING]] V5.)
- From TASK-002: visible rope tension cue (K-017), worker-operated securing hardware (K-022), grip detail at 100 % (K-015).
- Known defects: Interior lit like exterior.
- Test evidence: —
- Approval: —

## TASK-006
**Night and cloudy-night readability**

- Priority: P2
- Dependencies: —
- Status: `BACKLOG`
- Requirements: 006 §6, 005 §05 (reported as failed). Separate sky fill, machine light, windows, task lights, reflected light; contrast-aware labels.
- Acceptance criteria: Measured contrast of works vs surroundings at 23:00 clear and overcast; labels readable.
- Known defects: Cloudy night is close to a uniform dark picture away from lamps.
- Test evidence: `time.jpg`, `weather.jpg` (005)
- Approval: —

## TASK-007
**Workers: articulation and behaviour**

- Priority: P2
- Dependencies: —
- Status: `BACKLOG`
- Requirements: 005 §09, 006 §6. Jointed figures instead of stick figures; clothing by weather beyond colour; driver behaviour.
- Acceptance criteria: No foot slide (existing rule), no person in the vehicle lane; close-up sheet at 300 %.
- Known defects: Figures are stick-like.
- Test evidence: world checks (workers)
- Approval: —

## TASK-008
**Weather and season quality**

- Priority: P2
- Dependencies: TASK-001
- Status: `BACKLOG`
- Requirements: 005 §05, 006 §2/§6. Snow from normals and depth masks, roof-edge build-up, drips; fog with depth; trees sway; rain, snow, smoke, lamp cones and shadows clipped coherently against opened buildings and roofs. No live weather, no device location.
- Acceptance criteria: Sheets per preset at 100 % and 300 %; precipitation never falls inside a roofed interior.
- Known defects: Snow is one layer; precipitation is drawn over opened interiors.
- Test evidence: `weather.jpg` (005)
- Approval: —

## TASK-009
**River: reflections, banks**

- Priority: P3
- Dependencies: —
- Status: `BACKLOG`
- Requirements: 005 §04. Distorted reflections of trees, windows and sky; exposed roots; lakes and floodplains (planned).
- Acceptance criteria: Water never over road or through foundations (existing rules stay green).
- Known defects: Reflections are simple dark shapes.
- Test evidence: world checks (river)
- Approval: —

## TASK-010
**Terrain, vegetation, wildlife, regions**

- Priority: P3
- Dependencies: —
- Status: `BACKLOG`
- Requirements: 005 §06, 006 §6. Tune the 29 regions that map onto 5 placeholder biomes; wildlife beyond one fish ripple and a bird call; distant ridges; palette and painted textures (005 §01).
- Acceptance criteria: Per-region sheet; same seed gives the same site.
- Known defects: 29 of 32 regions untuned.
- Test evidence: world checks (site)
- Approval: —

## TASK-011
**Site surfaces and drainage detail**

- Priority: P3
- Dependencies: —
- Status: `BACKLOG`
- Requirements: 005 §02. Weeds, moss, chips; retaining walls and steps; stains that react to cleaning, rain, upgrades; 5×5 repeat test at phone and half scale.
- Acceptance criteria: Repeat test report; puddles only at plan low points.
- Known defects: —
- Test evidence: world checks (site)
- Approval: —

## TASK-012
**Roads and logistics**

- Priority: P3
- Dependencies: TASK-002
- Status: `BACKLOG`
- Requirements: 005 §03. Tyre spray and dust, road crown, traffic on the bridge road, trailer articulation, rail option, pedestrian crossing.
- Acceptance criteria: Vehicle path rule (side slip) stays within limit.
- Known defects: Carrier is rigid. From TASK-002: loading cycle time (K-016); column in front of the cab door (K-025); pitch from load distribution (K-026).
- Test evidence: physics checks
- Approval: —

## TASK-013
**Game screens and world behind the production UI**

- Priority: P1
- Dependencies: TASK-001
- Status: `BACKLOG`
- Requirements: 005 §10, 006 §6. All four real screens; x1/x10/Max, combined-purchase hint, research tree, contract stock view, site plan, opening scene, return screen, first-hour guidance, world map; world drawn behind the production UI. Do not copy test presets, hidden timer jumps or resets into the game. No change to published economy or saves without approval.
- Acceptance criteria: Harness proves nothing reaches real storage; existing input mappings and tests kept; no purchase can be triggered by a camera gesture.
- Known defects: Nothing built.
- Test evidence: `screens-harness.html` (005)
- Approval: —

## TASK-014
**Performance and phone verification**

- Priority: P1
- Dependencies: TASK-001
- Status: `BACKLOG`
- Requirements: 005 §11, 006 §7. Galaxy A52 5G and A54 5G: 15-minute runs, battery, heat, texture memory, cold/warm start; 60/90/120 Hz; LOW as a real 30 fps cap (today: every second display frame); resolution scaling by frame time; WebGL comparison only as measurement, no engine switch without owner decision. If the phone shows the need: progressive tile cache for the camera.
- Acceptance criteria: Frame-time tables per profile and camera action on the phone.
- Known defects: All timings are from a desktop test browser.
- Test evidence: `camera-check.log`, `world-check.log`
- Approval: —

## TASK-015
**Sound**

- Priority: P3
- Dependencies: —
- Status: `BACKLOG`
- Requirements: 005 §09, 006 §7. Listen to the synthesised sounds on a device and report the method; mix per zoom/inspection target.
- Acceptance criteria: Listening report.
- Known defects: Sounds were never listened to.
- Test evidence: —
- Approval: —

## TASK-016
**Construction and build-out transitions**

- Priority: P3
- Dependencies: TASK-003, TASK-004, TASK-005
- Status: `BACKLOG`
- Requirements: 005 §06, 006 §6. Scaffolding, foundations, stage changes shown as building work; placeholders marked as such.
- Acceptance criteria: Sheet of every stage change per building.
- Known defects: —
- Test evidence: —
- Approval: —
