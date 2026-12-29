---
title: Known issues
tags: [endless-factory, issues]
---
# Known issues

Open defects by task. The history up to Prototype 005 is in `../handover/KNOWN_ISSUES.md`; open items from there are tasks in [[MASTER_BACKLOG]].

## TASK-001 Camera, zoom and inspection
| # | Issue | Effect | Planned in |
|---|---|---|---|
| K-001 | Not tested on a phone. All gesture tests use synthetic touch events in desktop Chromium. | Feel of pinch and pan on Galaxy A52/A54 is unknown. | owner review, TASK-014 |
| K-002 | While the zoom is changing, the ground is a scaled copy; the sharp copy follows about 0.1–0.2 s after the fingers pause. Machines, people and vehicles are always sharp. On devices slower than 24 ms per frame the scaled copy is drawn without smoothing while moving (001a). | A short soft (slow devices: slightly coarse) phase of the ground during zoom. | TASK-014 if the phone shows a need |
| K-003 | In the test browser, continuous pinch/pan at STANDARD and HIGH has p95 33 ms and p99 33–50 ms (100 % view: 16.8 ms). With 4× CPU throttle the zoomed views run at roughly 67–100 ms median against 50–83 ms at 100 % (run-to-run spread about ±30 %). Investigated in 001a: script time is not the cause; see [[TASK_001_CAMERA]]. | Possible stutter on slow phones while zoomed; unmeasured on a phone. | TASK-014 |
| K-004 | The furnace has no interior; it stays closed at every zoom. | Inspection shows only its exterior. | TASK-004 |
| K-005 | Interiors use the outside light; rain, snow and fog are drawn over an opened hall. | Weather appears to fall into the opened building. | TASK-008, TASK-005 |
| K-006 | Selection hulls around open lattice structures (headframe, runway posts) are filled shapes. | A tap through the gaps of the headframe selects the mine. | accepted for now |
| K-007 | ~~The near runway bracing is drawn over the truck cab in the loading bay.~~ **Closed by TASK-002**: bracing moved off the carrier lane, every part ordered on its own. | — | closed |
| K-008 | Maximum zoom is 300 % of the fitted view; on wide landscape screens the fitted view is smaller, so parts are smaller there at 300 %. | Less detail in landscape. | review decision |
| K-009 | The menu's fixed test views (005) switch the camera off. | No zoom inside a test view. | removed when test views go |
| K-010 | LOW draws every second display frame; on a 90/120 Hz screen that is not 30 fps. | Profile is not a fixed cap. | TASK-014 |
| K-011 | After rotating the phone during a gesture the fingers must be lifted and put down again (by design, D-014). | One extra touch. | review decision |
| K-012 | On a slow device a sharp copy can be dropped several times during long continuous panning before one fits (measured: 1 finished, 5 dropped in 5.5 s at 4× throttle). | Ground stays scaled longer while panning without pause. | TASK-014 |

## TASK-002 Loading bay
| # | Issue | Effect | Planned in |
|---|---|---|---|
| K-013 | Not tested on a phone; sound not tested. | Readability of tongs and notches on a real 6-inch screen is unknown. | owner review, TASK-014 |
| K-014 | **Closed by TASK-002a (pending review).** The second stack was hidden by heat shield and cab (2 % of the lower steel side visible in the worst frame). Places moved 0.50 to the tail, stop 0.50 forward, keeper bars raised: now ≥ 57 %. About 40 % of the lower side stay behind the own road-side jaw and one post (real occlusion). | Measured in a desktop browser only. | owner review |
| K-015 | Below 150 % the hall roof is closed (camera rule of TASK-001). At 100 % the pickup is seen only through the open portal and is small (a stack is about 12 px wide on a 412-px screen); notches and toes cannot be told apart at that size. | At 100 % the sequence can be followed as a whole (stack lifted, carried, set down, bars closed), not the grip detail. | review decision |
| K-016 | One loading cycle takes about 11 s longer than before (gate line, rise clear, leave, longer lane). | Prototype throughput slightly lower; the game economy is not affected. | review decision |
| K-017 | Rope tension has no visible cue of its own: ropes are always drawn straight, also in the 0.26 s before they take the weight and after release. Grip, sway, lift and settling follow the simulation. | The moment "ropes taut" can only be inferred from the motion. | TASK-005 |
| K-018 | The clearance measurement uses boxes: tapered ingots as full blocks (conservative), bracing diagonals and jaw arms as chains of boxes, wheels as boxes; the carrier's pitch while braking is not included; ropes are not solids. | Free clearances are slightly under-estimated for ingots; a rope touching a part would not be measured. | accepted for now |
| K-019 | The new bay costs about 0.5–1.0 ms per frame in the test browser (2.3–2.9 → 3.2–3.6 ms; ordering 0.2 ms, the rest more faces). The timing check is noisy: ratios 1.31–1.43 undisturbed against a limit of 1.5, one disturbed run 1.63. | Unmeasured on a phone. | TASK-014 |
| K-020 | The draw-order comparison differs from geometry at up to 0.08 % of sample points (1-pixel edges: wheel/bed, bar/ingot). Sort fallbacks without a rule: 1–6 per frame, none visible in the checked frames. | Possible 1-pixel edge errors. | accepted for now |
| K-021 | The suspension response is physically small (bed sinks 48 mm per stack, 96 mm loaded): about 2 px per stack at 300 % on a 412-px-wide screen. | Visible in the slow close-up, easy to miss at normal speed. | review decision (a larger travel would change the spring values) |
| K-022 | Keeper bars are two plain bars with a locking pin; no chains, hooks or tensioners. Workers do not operate them. | Securing is mechanical but simplified. | TASK-005 / TASK-007 |
| K-023 | The gate line never has to hold the bridge with the present stock positions (the trolley is always in its lane first); it is tested with a labelled fixture (slow trolley). | — | — |
| K-024 | The blueprint page (`mechanism-preview.html`) shows the new tongs, bars and crane as lines from the same pose; it has no solid faces. | Diagnostic view only. | — |
| K-025 | The carrier stops 1 m further forward; the road-side runway column now stands in front of the cab door. | Cosmetic, real occlusion. | TASK-012 |
| K-026 | Axle loads are a static estimate (front share 52–65 %, pitch change ≤ 1.37°); the simulation keeps the bed level and has no pitch from load distribution. | Suspension response does not show the rearward load. | TASK-012 |
| K-027 | The visibility check runs in daylight, STANDARD, at one fixed camera. Night, rain and LOW are checked by picture and for error-free drawing only. | Other views are not measured. | TASK-014 |
| K-028 | Stock stacks in the hall stand 0.13 apart (was 0.20) to keep the swinging empty tongs clear of the runway column (smallest clearance 39). Stages 2 and 4 are not in the clearance matrix. | Tighter stock; untested stages. | TASK-005 |
| K-029 | Keeper shoe to stack: 17 (34 mm) during departure pitch, the smallest free clearance of the bay. | Above the limit 10, small margin. | — |

