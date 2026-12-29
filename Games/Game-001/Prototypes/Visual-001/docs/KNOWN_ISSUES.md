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

## TASK-003 Mine
| # | Issue | Effect | Planned in |
|---|---|---|---|
| K-030 | The embedded mine pack lifts the prototype file over its budget: `dist/EndlessFactory-Visual-001.html` 936,366 → 1,582,918 bytes, `world-preview.html` 391,509 → 1,034,160 bytes (budget 1 MB). | Budget broken on purpose and reported; alternatives measured: 1× q80 pack 246,946 bytes (blurred at 300 %). | **owner decision** |
| K-031 | Drawing the pack mine at 300 % costs 7.7 ms (phone-sized view) to 10.3 ms (desktop view) per picture including forced rasterising in the software renderer; target 4 ms. At 100 % about 2.1 ms. JavaScript part 0.6 ms; the work timed in the page (frame-time check) is at the level of 002a (2.8–2.9 ms). | Unknown on a phone (graphics chip rasterises differently). Possible savings not yet done: ground shadow into the ground cache (≈1.6 ms), fewer occluder layers. | TASK-014 |
| K-032 | Nothing of TASK-003 is tested on a phone; sound not touched. | Readability of ropes and small mechanisms on a 6-inch screen is unknown. | owner review, TASK-014 |
| K-033 | Materials of the mine are a provisional colour pass. Moving parts keep the light of the place they were rendered in and cast no shadow on the building; grading for day time is one multiply; the ground shadow has a baked direction. | Not final art; light differs from a true render by 0.25–0.96 % of building pixels. | art review, TASK-006/008 |
| K-034 | The flexible coupling is modelled and turns, but the gear casing hides it completely from the game camera (0 pixels). | "Visible coupling" not met in the game view; needs about 0.13 tiles of room in the design. | review decision |
| K-035 | `parts/tub_loaded.png` and `parts/ore_lumps.png` are manifest entries without a file. Ore is drawn by the game from the simulation (each lump is an item). | No ore picture asset. | art review |
| K-036 | Hose 1 bends at 2.2 hose diameters (hose 2 at 3.2) with the present fittings and lengths; a real hose needs more. | Mechanically too tight; visible only at 300 %. | review decision |
| K-037 | Lumps in the tub overlap (7.6 pairs per load, deepest 0.079), stand 0.040 through the side walls and 0.19 above the rim; discharge uses the approved overlapping layer. Hopper re-slotting through neighbours and instant loading underground are unchanged. | Material is continuous as items (none lost, none twice) but not a physical heap. A fix changes the approved item trace. | review decision |
| K-038 | The ram head is inside the cage while the cage creeps the last/first 0.04 tiles onto/off the keps; the pawl lifts as tipping begins. Approved drives still overrun by 0.0011 tiles and end with a step of ≤ 0.0008 tiles. Actuator rates do not scale with the speed setting. | Kept to leave the item trace identical. | review decision |
| K-039 | Retracted keps bolts stand at the cage envelope of the simulation (clearance 0.000); in the model the cage is 0.005 tiles narrower (10 mm clearance). | Small margin. | — |
| K-040 | The pack's occluder atlas carries faint 1-px outlines at sweep edges; the renderer clears them at load (alpha < 200 with no solid pixel within 2 px). One faint hairline remains on the slab left of the hopper foot. | Cosmetic; should be fixed in the export. | TASK-003 follow-up |
| K-041 | The other mine stages (levels 1, 20, 60, 80) stay procedural and now also show ram, bank gate, cylinder and counterweight as line drawing (1,770–11,964 of 848,514 px differ from 002a). Their rope ends were inspected at 300 % for stage index 1 and 3 only. | Different look between levels 39/40 and 59/60. | TASK-016, later mine stages |
| K-042 | Bank gate uses the nearest of 31 frames (3° steps; registration error up to 1.24 px); tub wheels do not turn; the pawl has two pictures; the tub door falls at a fixed rate. Sight-glass teeth are drawn but mostly behind tower members. | Small steps at 300 %. | — |
| K-043 | Structure changed to keep the openings clear: near bank column removed (bank on cross beams), near tippler post raked, chute on struts. Cage-window cover 44.17 % of 45 %. | Not reviewed by the owner; little margin. | art review |
| K-044 | Registration in the browser test compares the renderer's drawn anchor with the simulation projected independently; pixel-level proof exists for cage movement, rope/hose connections and the pack-vs-render check, not for every part. | Indirect for some parts. | — |
| K-045 | The mine monitor makes monitored node runs about 60 % slower (`physics.check` 286 s, `loading.check` about 20 min). An emergency stop at certain instants loses one lump at the bucket elevator head — same as in 38258b2, pinned by `mine.check`. | Test time; old defect outside the mine. | TASK-004 |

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

