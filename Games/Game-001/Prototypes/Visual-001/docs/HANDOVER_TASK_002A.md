---
title: "Handover TASK-002a — second placement readable"
tags: [endless-factory, handover]
---
# START HERE — Endless Factory · TASK-002a · Make the second placement readable

Status: **READY FOR REVIEW** (2026-12-29). TASK-002 stays open until owner and ChatGPT approve. TASK-003 not started. Nothing published, game 8.1 untouched, no new dependency, no cost.
Baseline of this round: commit `ed337bb` (first TASK-002 delivery). Repository: THE-LEGI/ai-gaming-company, `Games/Game-001/Prototypes/Visual-001`.

> Every measurement below comes from the fixed-step simulation or from a headless desktop Chromium. **Nothing is verified on a phone.** Sound is not part of this task.

## 1. What to open
| File | What it is |
|---|---|
| `EndlessFactory-World-Task-002a.html` | Offline world page. Add `#next=load` to stand at the start of the next loading job at 250 %. |
| `EndlessFactory-Visual-001.html` | Prototype app page (unchanged behaviour). |
| `evidence/demo-task-002a-loading-normal-250.mp4`, `…-100.mp4` | Uncut normal-speed cycle, arrival to departure. |
| `evidence/demo-task-002a-transfers-slow-300.mp4` | Quarter-speed close-ups of both pickups, both set-downs, securing. |
| `evidence/task-002a/setdown-before-after-250.jpg`, `…-300.jpg` | Matched event frames, before (ed337bb) / after, player view without overlay. |
| `evidence/task-002a/setdown-annotated-300.jpg` | Separate annotated comparison. |
| `evidence/task-002a/visibility-marker-300.jpg` | Magnified picture of what the visibility check counts. |
| `evidence/task-002a/geometry-study.jpg`, `geometry-study.log` | Compared layouts. |
| `evidence/task-002a/visibility.log`, `loading-check.log`, `clearances.log`, `suites.log` | Test logs. `loading-check-first-run-with-3-failures.log` is the kept failed run. |
| `evidence/task-002a/sequence-100-*.jpg`, `conditions-002a.jpg`, `quick-start.jpg` | 100 % sequence, conditions, starts. |
| `CHECKLIST.md`, `BEFUNDE_DE.md` | Requirement checklist; short German findings. |
| `prototype/` | Full sources, tools, tests, docs. Build: `node tools/handover/build.js && node tools/build.js`. |

## 2. Review decisions recorded
A. The extra ~11 s of the loading cycle stay; motion values unchanged; no delay applied to the game economy.
B. Visibility solved now, not deferred to TASK-012. Cab and full heat shield kept (size, place on the carrier, opacity unchanged).
C. 100 %: overview readability. 250 % / 300 %: lower steel edge approaching, near toe releasing, empty jaws rising must be visible on both transfers.
D. The private planning list is not in the repository or in this package. TASK-001 closed. TASK-003 out of scope.

## 3. Geometry study (before implementing)
Confirmed on ed337bb: bed x [-1.50, +0.75], width 1.20; stack centres ±0.42; ingot 0.50 long; shield from +0.765; rear posts at -1.45; 1 unit = 2 m.
Occlusion rule of this projection (view ray (1, 1, 0.8165)): the road-side long face of a stack is hidden by the shield for carrier x ≥ 0.29. Hence the front stack must end at or behind 0.29, i.e. its centre ≤ 0.04, i.e. a paired shift ≥ 0.38.
Candidates were built as a development fixture (`globalThis.EF_TRUCK_FIX`, read by `mech/design.js`; never set by the page) and measured with the rendered visibility check (section 5), stop moved forward by the same amount so the crane targets stay where they were:

| paired shift | stack 1 lower side worst / mean | stack 2 lower side worst / mean | stack 2 near toes worst / mean |
|---|---|---|---|
| 0 (ed337bb) | 24–28 % / 56–57 % | **2 % / 5 %** | 3–7 % / 40–42 % |
| 0.30 | 24–28 / 56–57 | 37 / 40–42 | 40–43 / 90 |
| 0.40 | 24–27 / 56 | 49–50 / 53–54 | 57–60 / 91–93 |
| 0.50 | 24–27 / 56 | 49 / 54 | 61 / 92 |
| 0.60 | 24–27 / 56 | 48–50 / 54 | 60–63 / 92 |
| 0.70 | 24–28 / 56–57 | 47–50 / 53–54 | 56–64 / 91 |
| **chosen: 0.50 + refitted posts + raised keeper bars** | **58–59 / 62–63** | **57–58 / 61–62** | **100 / 101–102** |

(Ranges = 250 % and 300 %. Table rows 0–0.70 were measured during the study; `geometry-study.log` is the regenerated run on the final code.)

Findings:
1. The baseline fails for stack 2 (2 % worst). This confirms the review.
2. From 0.40 the shield no longer covers anything. More shift does not help further.
3. A blind translation is not enough: no shift reaches 50 %. What remained was (a) the two keeper bars stowed along the road edge at 0.5–0.57 above the bed, which stood exactly in front of the lowest ingot during the last part of the descent (stack 1 down to 24 %), and (b) the own road-side jaw (real, intended occlusion, about 40 % when seated).
4. Chosen: shift 0.50 (first studied value with margin: front stack end at 0.17 against the limit 0.29), stop moved 0.50 forward, and a redesign of posts and keeper bars. Carrier length, bed, cab, shield, axles unchanged.

## 4. What changed
Carrier (`mech/design.js`, `mech/loadbay.js`, `world/bay.js`, `mech/draw.js`):
- Places -0.92 / -0.08 (were ±0.42). Stop x 15.2 (was 14.7). Crane targets, lane, heading, barrier, runway unchanged; wheel stops, markings and signal follow the stop. Steel to tail 0.33, between the stacks 0.34, steel to heat shield 0.59.
- Posts refitted one by one: hall side -1.40, -0.50 (tall latch post, 0.75), +0.34; road side -1.40 (tall hinge post, set inboard at y 0.52), -0.50, +0.34, +0.68 (tall hinge post). None translated off the bed.
- Keeper bars raised to 0.655 / 0.695 above the bed, so that stowed along the road edge they no longer stand in front of the lowest ingot. Each bar carries a keeper shoe that reaches down to 0.024 above the stack top when shut (the bar itself would be too high to hold anything). Bar A is hinged inboard so the two stowed bars lie side by side. Constant length, fixed hinges, one latch post, locking pin as before.
- Static axle estimate (not simulated; assumptions stated in the test): front share 65 % empty, 53 % with stack 1, 62 % with stack 2, 52 % with both; pitch change against empty at most 1.37° nose-up. Both places lie between the axles (-1.0 / +0.85). The simulation itself keeps the bed level and sinks it 6 per ingot; that model is unchanged.

Additional defects found and corrected inside this task:
- **Draw-order loops** (present in ed337bb): bed ↔ wheels ↔ chassis when the springs sink, and lifting beam ↔ road-side jaw ↔ cross arm. They made the sort fall back and hid the first stack in some frames. Fixed by a correct wheel box and a geometric rule for the beam; loops 0, fallbacks 0 at the checked moments. No layer override: the rules follow the geometry and the order check (drawn part = nearest part) covers them.
- **Tong against a hall column** (present in ed337bb, found by the new full 3 × 4 matrix): at stage 5, speeds 2 and 3, the empty swinging tongs arriving over the fourth stock position cut 8 into the runway column (clearance -8). Stock spacing reduced from 0.70 to 0.63 (stacks 0.13 apart instead of 0.20); smallest clearance there now ≥ 39. Motion values untouched. The first run with this failure is kept.

Not changed: camera, Canvas 2D, step 1/120 s, motion values, cab, shield, ingots, tongs, crane, economy, saves, game 8.1.

## 5. Proof of visibility
Method (`tests/loading.visibility.js`, part of `tests/loading.check.js`):
- Normal player view, 412 × 915 at device pixel ratio 3, daylight, STANDARD, fixed camera, 250 % and 300 %; one sample every 1/60 s of simulated time.
- Target "side": road-side long face of the lowest ingot, notch recesses (mating faces of the toes) excluded. Window: last ingot height (0.12) of the descent, weight transfer, opening.
- Target "toe": toes of the road-side jaw. Window: opening and the first ingot height of the rise.
- visible = pixels of the normal view (same drawing order, same projection and viewport) that change when only the target is filled with a marker colour. reference = pixels that change when only the part carrying the target is drawn. Share = visible / reference. Targets touching the picture edge are rejected. Two unmarked drawings of the same frame are compared as a noise control (0 pixels).
- Limit: worst sample ≥ 50 %, at least 20 samples, reference ≥ 60 px.

Result, final build (worst sample: visible / reference px, simulated time, phase; mean; samples):
| target | zoom | stack 1 | stack 2 |
|---|---|---|---|
| lower side | 300 % | 58 % (468/813, t=392.967 s, lowering); mean 62 %; 58 | 57 % (465/814, t=411.125 s, transfer); mean 61 %; 56 |
| lower side | 250 % | 58 % (332/570, t=392.983 s, lowering); mean 63 %; 58 | 58 % (331/568, t=410.592 s, lowering); mean 62 %; 56 |
| near toes | 300 % | 100 % (120/120, t=393.433 s); 36 | 100 % (117/117, t=411.225 s); 36 |
| near toes | 250 % | 100 % (90/90, t=393.417 s); 36 | 100 % (90/90, t=411.225 s); 36 |
Rejected (clipped) samples: 0. Noise: 0. Toe means of 101–102 % come from anti-aliased edge pixels counted on both sides; the share is capped by nothing, the numbers are raw.
Control: the same measurement on the previous carrier layout (fixture) fails: stack 2 lower side 2 % worst / 5 % mean, stack 2 toes 3–7 % worst, stack 1 lower side 25–28 % worst.
What still hides part of the lower side (about 40 %): the own road-side jaw arm and toes, and one road-side post. That is real occlusion and was kept.
A numeric pass is not offered as approval: see the unlabelled frames `setdown-before-after-250/300.jpg` and the videos.

## 6. Tests
`tests/loading.check.js`: **57 checks, 57 passed** (was 45). New in this round: full matrix stages 1 / 3 / 5 × speed 0 / 1 / 2 / 3 = 12 pairs (was 6 pairs), aggregate sequence by state, load position and support, static axle estimate, visibility check, visibility control, display frame intervals. Skipped: stages 2 and 4 (not in the matrix; stage 3 and the neighbours are).
- Clearances, all 12 pairs: smallest free 17 (keeper shoe / stack on carrier, during departure pitch), jaw beside own stack 9–16 (limit 5), support 0, no penetration, monitors empty. Limits 0.010 free and 0.005 beside own load unchanged.
- One cycle, page options: counts 4 / 8 / sold 8; grip before lift; hottest loaded ingot 274.9 °C (ceiling 350 °C, control detects a hot load); stable IDs, none doubled or lost in 1290 frames; partial load; four interrupted lifts.
- Draw order: worst 0.04 % (limit 0.5 %); jaw pixels off 0.3 % (limit 3 %).
- Control changed and why: "previous whole-object order" now runs on the previous carrier layout (fixture), because on the new layout the stack no longer crosses the cab and the fault changes only 0.20 %. Criterion unchanged (1.30 % against 0.01 %).
- Conditions: 120 views drawn without error — roof open/closed, day/night, rain, stages 1 and 5, LOW and STANDARD, 320×568, 360×640, 412×915, 480×1040, 100 / 250 / 300 %. `#next=load` works (t=380.42 s, equal to a plain run); normal start unchanged (t=0, 100 %).
- Frame time (work per frame, median of 240, better of two runs, matched conditions): 001a / ed337bb / this build = 2.50 / 3.30 / 3.00 ms at 100 %, 2.60 / 3.40 / 3.30 ms at 250 %, 2.80 / 3.40 / 3.50 ms at 300 %. Largest ratio to 001a 1.27 (limit 1.5, unchanged). Largest ratio to ed337bb 1.03 (this run), 1.10 (kept first run). Drawing alone: 2.10–2.40 / 2.70–2.90 / 2.30–2.90 ms.
- Display frame intervals (free-running page, headless, no real display, informative): 241 frames in 4 s, median 16.7 ms, longest 17 ms, none over 25 ms.
- Other suites: see `suites.log` (camera 93, regression 7, physics 40, world 69, visual, mechanism 17, simulation 8).
Failed runs kept: `loading-check-first-run-with-3-failures.log` (2 × column collision above, 1 × control that had to move to the previous layout).

Timing of the reference cycle (stage 3, speed 1, page options): carrier count 4 at about 393.6 s, 8 at about 411.5 s, sold at about 424.4 s; ed337bb: 394.45 / 412.20 / 425.65 s (reviewer's observation). The cycle is about 0.9–1.2 s shorter because the carrier stops 1 m further on and the second stock stack stands 0.07 nearer; no motion value was changed.

## 7. Limits and open points
- Not tested on a phone; readability on a real 6-inch screen unknown.
- About 40 % of the lower steel side stays behind the own jaw and one post (real occlusion).
- The road-side runway column now stands in front of the cab door (carrier stops 1 m further forward). Real occlusion, cosmetic.
- Keeper bars sit higher than before and hold through keeper shoes; still plain bars without chains or tensioners (K-022).
- Axle loads are a static estimate; the simulation has no pitch from load distribution.
- Visibility is checked in daylight STANDARD only (as specified); night, rain, LOW are checked for error-free drawing and by picture, not by the pixel measure.
- Stages 2 and 4 not in the clearance matrix.
