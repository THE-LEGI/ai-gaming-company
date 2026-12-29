---
title: "TASK 002 — Loading bay: crane, tongs, steel stacks, truck loading"
id: TASK-002
priority: P1
status: APPROVED
approval: owner and ChatGPT, 2026-12-29 (including correction round 002a)
dependencies: TASK-001 (approved 2026-12-28), baseline commit d1add55
tags: [endless-factory, task]
---
# TASK 002 — Loading bay: crane, tongs, steel stacks, truck loading

> **Approval record (2026-12-29).** The owner and ChatGPT approved TASK-002 including correction round 002a. Reviewer notes that stay open
> after approval: (1) the graphic finish of the truck and the crane is provisional; a separate art review is to be held before final
> vehicle assets are committed; (2) the camera-facing runway column over the cab door is acceptable for this task; (3) true occlusion,
> the cab and the full heat shield are kept; (4) the reviewer re-ran the clearance scan on stages 2 and 4 at speeds 0-3 (all eight
> pass, smallest free gap 0.017 units = 34 mm) and asked for this extended matrix to stay in regression coverage; (5) marker ratios
> above 100 % in the visibility evidence are an antialiasing effect and not literal visible fractions.

Status: **APPROVED** (owner and ChatGPT, 2026-12-29, including correction round **002a**) · Next task: [[CURRENT_TASK]] (TASK-003) · Previous task: [[TASK_001_CAMERA]] (approved)

Brief: package `EndlessFactory-002.zip`, `START_HERE.md` (binding). Reference recording 005, seconds 36–42, is historical evidence only; everything below was reproduced on baseline d1add55.

## Correction round 002a (2026-12-29) — second placement readable
Review result of the first delivery (commit ed337bb): 35/35 simulation checks reproduced by ChatGPT; **not approved** because cab and heat shield hid the second set-down. Decisions: keep the ~11 s, keep camera, cab and full heat shield, solve visibility now, proportions unchanged. Full report: [[HANDOVER_TASK_002A]]; short German findings: [[TASK_002A_FINDINGS_DE]]; checklist: [[TASK_002A_CHECKLIST]].

- Carrier layout: places -0.92 / -0.08 (were ±0.42), stop 0.50 further forward, crane targets unchanged; posts refitted one by one; keeper bars raised, each with a keeper shoe.
- Rendered visibility check (new): lower steel side ≥ 57 % in the worst sample (previous layout: 2 % at stack 2), near toes 100 % (previous: 3–7 %); limit 50 %; 250 % and 300 %, both stacks.
- Also corrected: two draw-order loops (wheel/bed/chassis, lifting beam/jaw) and a tong–column collision at stage 5, speeds 2–3 (stock spacing 0.70 → 0.63).
- `tests/loading.check.js`: 57 checks (was 45), full matrix stages 1/3/5 × speeds 0–3. Where the sections below describe the carrier layout, keeper bars or the six tested pairs, this section replaces them; all other statements below still hold.

> All measurements come from the simulation and from a headless desktop browser. **Nothing here is verified on a phone.** Sound was not part of this task and was not tested.

Units: 1 world unit = 2 m. Clearances are given in thousandths of a unit (1 = 2 mm).

## A · What existed (baseline d1add55)
- `world/scene.js`: the whole carrier was drawn before or after the whole crane, switched at `tr.pose().B[1] < D.truck.y + 0.5`; crane and runway changed drawing pass at the hall boundary (`cr.y < hall.max[1] − 0.2`).
- `mech/draw.js`: jaws were two polylines; a closed grip was shown by turning them green. No frame, no pivots, no toes with depth.
- Ingots: one tapered block, no notches; the claws had nothing to hold.
- Restraint: a symbolic bar per stack that changed shape (length not constant), drawn green when locked.
- Collision tests in the monitor used a few sample points, not the occupied shapes.

## B · Diagnosis: projected overlap or penetration?
New module `mech/loadbay.js` describes every part of the bay as solid boxes in world coordinates (runway columns, base plates, rails, bracing, gable, portal posts, roller table, bridge girders, end carriages, trolley, lifting frame, cross arms, jaw arms as chains of 14 boxes, toes, every ingot, bed, heat shield, cab, wheels, stanchions, keeper bars). `scan()` measures the signed distance of every relevant pair in every second simulation step and keeps the minimum with time, pair and state. Intended contacts (support, grip, hinge/latch, jaw beside its own stack, toe over the support) are listed apart.

Result on the **previous build** (stage 3, normal speed, 440 s, log `../handover/diagnostics/task-002/clearances.log`): **43 pairs of parts intersect**. These were real penetrations, not only projected overlap:

| # | Pair | Depth | Cause | Fix at the source |
|---|---|---|---|---|
| 1 | cab / runway bracing (both sides, bay 3) | −359 | the X-bracing stood across the carrier lane | bracing moved to bay 2; the bay over table and carrier is a portal without bracing |
| 2 | open jaw at the roller table / passing cab | −161 | lane too close to the pick position | lane moved 0.25 units outward (0.5 m), straight section lengthened |
| 3 | bridge girder / gable wall, trolley / gable | −140 / −50 | gable opening lower than the crane | portal open to the eaves; trolley runs between two girders |
| 4 | bed and wheels / far runway column | −90 | a column stood in the carrier path; another stood inside the roller table; one inside a stock position | columns re-spaced clear of stock, table and carrier; near rail moved 0.2 outward |
| 5 | open jaws / stack just placed | −53 … −72 | after release the jaws rose only to travel height and swept through the stack | new phases: rise clear above the stack, then leave towards the hall |
| 6 | jaws / stanchions | −13 … −23 | stanchions in the path of the jaws | stanchion layout with two free lanes from the hall side |
| 7 | toe inside the ingot body | −30 | no notch existed | lifting notches in every ingot; toes sized to the notch |
| 8 | restraint | — | bar changed length and passed through the stack top | two keeper bars of constant length on fixed hinges |

Draw-order defects (projected, not physical): the near runway bracing popped over or under the cab depending on where the crane was (K-007); the second stack was drawn over the cab while crossing; the carried stack and the tongs changed order with the whole carrier in one step.

## C · Method
- **One geometry for mechanism, drawing and tests.** `mech/loadbay.js` gives the tong pose (`tong(S)`: frame, pivots, jaw angle from the live grip value, toe tips), the keeper-bar pose (`bars(S)`) and the solids. The world view (`world/bay.js`), the blueprint (`mech/draw.js`) and the tests all read it.
- **Part-level depth order.** `world/bay.js` builds about 95 drawing units per frame (each column, girder, wheel, post, bar segment, jaw arm, ingot …) with a world box. For every pair whose screen rectangles overlap it decides "A is wholly behind, beside or below B" from the boxes; a topological sort gives the order. Pairs separated in two opposite directions can never cover each other and get no rule. Two explicit rules cover interlocking parts: a jaw and the ingots it holds (hall-side jaw behind the stack, road-side jaw in front), and the forked cross-arm end over the head of a jaw arm. No blanket "carrier on top" rule, no bracing deleted, camera untouched. What stands under the roof is still drawn before the roof (split at the hall front).
- **Proof independent of simulation flags.** The page can draw a flat-colour test view: one colour per part class, one per ingot id, in exactly the order of the normal view. The test shoots a view ray through every third pixel, finds the first solid from the geometry alone and compares.

## D · What was implemented
1. **Ingots**: tapered solid with top, side and end faces, bevel highlight, two lifting notches on each long side, dark underside line and gap between layers, casting mark, slight per-ingot tone from its id, temperature colour from the ingot's own temperature. Identity, orientation and colour are properties of the item, so they stay through store → tongs → carrier. Contact shadow under a moving stack lies on the actual receiver below it (bed, stack top, roller table, floor, ground), is clipped to that receiver and tightens as the gap closes.
2. **Tongs**: yellow lifting frame with two forked cross arms, two opposed jaws swinging about pins, each jaw two arms with inward toes; four ropes attached at trolley and frame at both ends. The far jaw is drawn behind the stack, the near jaw in front. No colour change for "gripped": the jaws are simply where the mechanism has them. The toes close into the notches of the lowest ingot (40 deep of 50, top of toe 26 high in a 32 notch) before the ropes take the weight.
3. **Crane**: double-girder bridge on end carriages, trolley with rope drum between the girders. Sequence per stack: travel → settle (sway) → lower → contact check → grip → tension → lift clear → travel; the bridge crosses the gate line 1.0 before the carrier only when the trolley stands in the lane of its place and the sway is small → settle → lower to the sprung bed → weight transfer → open → **rise clear above the stack → leave** → next job. Keeper bars close only after the tongs have left.
4. **Carrier**: bed on leaf springs (sinks 24 per stack, 48 loaded, settles), heat shield, cab, seven stanchions. Two keeper bars (lengths 1.396 and 1.339, constant) swing level about pins on the road-side posts, 19 above the top ingot, and seat at the tall hall-side post; a locking pin drops when both are home. Departure only when locked. One sale at the existing booking point (carrier gone).
5. **Preserved**: pick tolerances 35 / 8, settle rules, 350 °C loading limit, spring rate, mass balance, all monitors, camera, economy of the game, saves, published 8.1.

## E/F · Results
`tests/loading.check.js` (new, **45 checks**, log `../handover/diagnostics/task-002/loading-check.log`). Part A needs only Node; part B uses the built page in headless Chromium.

| # | Requirement | Result (measured) |
|---|---|---|
| 1 | No unintended penetration, any stage and speed | stages 1, 3, 5 and speeds 0–3, 560 s each: smallest clearance of parts that must not touch **16** (keeper bar over the stack), then 35 (trolley / gable), 46 (toes approaching the stack). Limit of the check: 10. Previous build: 43 intersecting pairs, deepest −359 |
| 2 | Both pickups | jaws fully closed and ropes taut before lift; toes 40 into the notches; contact check 8/0 and 5/0 (limits 35/8) |
| 3 | Ownership | 8 ingots store → tongs → carrier → sold, one owner at a time; largest position step per 1/120 s: 20 (no jump) |
| 4 | Lift clear, lane | underside 150 above the bed while travelling; crossing only in the lane (offset 0) |
| 5 | Both releases | support contact at gap 0, ropes slack before opening, jaws open only with 4 ingots on the bed; toes 61 above the stack before leaving |
| 6 | Suspension | 24 after stack 1 (static 24), 48 at departure (static 48), peak 54 |
| 7 | Restraint | constant length, fixed hinges, tip at the latch (error 0), 19 above the real stack top (481 above the bed), departure only when locked |
| 8 | Temperature | hottest loaded ingot 275 °C (limit 350 °C) |
| 9 | Sale | one booking of 8 when the carrier has left |
| 10 | Partial load (labelled fixture: remaining stock made too hot for 60 s) | carrier waits unsecured with one stack, then takes the second and leaves |
| 11 | Stop 20 s and restart with the second stack in travel, lowering, transfer, leaving | load at rest, nothing dropped, cycle completes, clearances kept |
| 12 | Negative controls | premature release → monitor "support before release"; jaws leaving without rising → −75 against the stack; no gate (labelled fixture: trolley 8× slower) → lane offset 126; no restraint, hot load → monitor "loading sequence" |
| 13 | Draw order against geometry | 16 moments, about 106 700 sample points: worst 0.08 % differ (limit of the check 0.5 %). Controls: carrier on top 3.3 %, previous whole-object order 1.3 % |
| 14 | Jaws drawn where the mechanism is | 7 moments at 300 %: at most 1.2 % of drawn jaw pixels further than 3 px from the jaws of the mechanism, no expected jaw pixel missing (limit of the check 3 %); control: jaws drawn 0.07 beside their place → 64 % off |
| 15 | No doubled or lost ingot | 1290 frames from pickup to departure: every ingot of the bay drawn exactly once per frame |
| 16 | Views | roof closed/open, day/night, rain, stages 1 and 5, 360×640 and 480×1040, 100/250/300 %: 42 views without error |
| 17 | Test-only quick start | `#next=load` runs the normal simulation step by step to the start of the next loading job (t = 380.42 s) and places the camera at 250 %; normal start unchanged |

Existing suites: see the table in [[HANDOVER_TASK_002]] (final run).

### Frame time against the previous build
Same machine, same moment (first stack being lowered), 412×915 at 1.5, STANDARD, simulation step plus drawing, median of 240 frames; the better of two runs each. Headless software-drawn browser, not a phone. Final run: 100 % 2.5 → 3.3 ms, 250 % 2.6 → 3.4 ms, 300 % 2.5 → 3.5 ms (ratio of medians at most 1.40; limit of the check 1.5). Six undisturbed runs gave ratios 1.31–1.43. **One run failed this check with 1.63** (250 %: 2.7 → 4.4 ms) while another program was running on the test machine; its log is kept as `loading-check-run-with-failed-timing.log`. The measurement is noisy and close to its limit. So the new bay costs about **0.5–1.0 ms per frame** here; the ordering itself measures 0.2 ms, the rest is the larger number of faces. Both builds show the same isolated frames above 50 ms about four times a second in this browser (software rasteriser), so p95 is not comparable; counts are logged.

## Deviations from the previous build that the reviewer should know
| # | Change | Why | Effect |
|---|---|---|---|
| V1 | Carrier lane 0.25 units (0.5 m) further from the hall; main road follows; straight section 2 units longer at each end | cab cleared the open tongs at the table by −161 | site plan, road props (barrier, mirror) moved accordingly |
| V2 | Runway: near rail +0.2; columns re-spaced; bracing in bay 2 instead of bay 3 | columns and bracing stood in table, stock and carrier | bracing is not deleted, it stands where nothing passes |
| V3 | Gable portal open to the eaves | bridge passed through the gable | larger opening in the gable |
| V4 | Double-girder crane, trolley between the girders; tong length 0.62 → 0.56, jaw opening 0.16 → 0.09 | hook path too low to lift open tongs over a loaded stack; wide jaws hit stanchions | different crane silhouette |
| V5 | New crane phases "rise clear" and "leave", gate line | jaws swept through the placed stack | **one loading cycle takes about 11 s longer** (sale at 425.0 s instead of 413.9 s in the reference run). Prototype simulation only; the game economy is not touched |
| V6 | Restraint redesigned as two swinging keeper bars | old bar changed length | — |
| V7 | `tests/camera.check.js`: start of the 68 s production window moved from t = 350 s to 362 s | the window must contain the sale, which is 11 s later (V5) | criterion unchanged (identical state second by second, one booking) |
| V8 | `tests/world.check.js` closed-hall test: moment 445 s → 437 s; its probe also blanks the new drawing module | at 445 s the crane is now at the table, and the interior is drawn by `bay.js` | criterion unchanged (0 pixels through roof and wall; negative control still caught) |

No threshold of an existing test was relaxed.

## Limits and remaining defects
See [[KNOWN_ISSUES]] section TASK-002 (K-013 …). Short list: **second stack largely hidden by heat shield and cab while it is set down — the requirement "see what supports each stack" is met for stack 1 only (K-014)**; at 100 % the pickup is seen only small through the portal, grip detail needs 250 % or more; rope tension has no visible cue of its own; boxes are approximations (tapered ingots as blocks, bracing as box chains); carrier pitch is not part of the clearance measurement; cycle 11 s longer; frame cost +0.5–1.0 ms; not tested on a phone.

## Open decisions for owner and ChatGPT
1. Accept the longer cycle (V5) or speed up crane travel later (would change tuned motion values).
2. Second stack visibility (K-014, requirement not met): move both places 0.5–0.7 towards the tail (new stanchion and bar layout, re-measurement) or lower the shield — as a correction round of TASK-002, or in TASK-012?
3. At 100 % the sequence is readable as a whole but the grip detail is too small. Accept, or enlarge parts at 100 % (stylised scale) in a later task.
4. `Plan.txt` items 017–053 of the package are planning proposals including monetisation and release topics. They were **not** added to the public repository. Decide whether and where they should be kept.

## H · Review evidence
| What | File |
|---|---|
| Offline page | `../handover/world-preview.html` (quick start: add `#next=load`) · app: `../dist/EndlessFactory-Visual-001.html` |
| Uncut loading cycle, normal speed | `../handover/demo-task-002-loading-normal-250.mp4`, `demo-task-002-loading-normal-100.mp4` |
| Slow close-ups of both transfers and the securing | `../handover/demo-task-002-transfers-slow-300.mp4` (quarter speed, 300 %) |
| Before/after | `../handover/diagnostics/task-002/before-after-100.jpg`, `before-after-250a/b.jpg`, `before-after-300a/b.jpg`, `crossings-250.jpg` |
| Top and side diagnostics | `../handover/diagnostics/task-002/top-side-over2.jpg`, `top-side-lower1.jpg`, `top-side-arrive.jpg` |
| Conditions | `../handover/diagnostics/task-002/conditions.jpg` |
| Draw-order test view | `../handover/diagnostics/task-002/test-view-flat-colours.jpg` |
| Logs | `../handover/diagnostics/task-002/loading-check.log`, `clearances.log`, `suites.log` |

## Supporting changes outside the bay (purpose and scope)
- `world/site.js`: bay road follows the longer straight section; barrier and mirror moved out of the swept path; branch road unchanged in place.
- `world/page.src.html`: hash option `next=load` (test only).
- `world/render.js`: one comment (document name).
- Templates and `GEOMETRY.json` in `handover/` are regenerated from the design.

## Files
New: `tools/handover/mech/loadbay.js` · `tools/handover/world/bay.js` · `tests/loading.check.js`, `loading.browser.js`, `loading.order.js` · `tests/baseline/world-preview-001a.html`, `tests/baseline/mech-001a/` · `tools/handover/task002.lib.js`, `task002.evidence.js`, `task002.video.js`
Changed: `mech/design.js`, `mech/sim.js`, `mech/draw.js`, `world/scene.js`, `world/site.js`, `world/page.src.html`, `tools/handover/build.js`, `tests/camera.check.js` (V7), `tests/world.check.js` (V8)
