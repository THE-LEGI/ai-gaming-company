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
| K-004 | Closed in ALPHA 09A (D-076). The furnace has no interior; it stays closed at every zoom. | Inspection shows only its exterior. | TASK-004 |
| K-005 | Reduced in ALPHA 09A: rain and snow are clipped out of opened buildings; light and fog are unchanged. Interiors use the outside light; rain, snow and fog are drawn over an opened hall. | Weather appears to fall into the opened building. | TASK-008, TASK-005 |
| K-006 | Selection hulls around open lattice structures (headframe, runway posts) are filled shapes. | A tap through the gaps of the headframe selects the mine. | accepted for now |
| K-007 | ~~The near runway bracing is drawn over the truck cab in the loading bay.~~ **Closed by TASK-002**: bracing moved off the carrier lane, every part ordered on its own. | — | closed |
| K-008 | Maximum zoom is 300 % of the fitted view; on wide landscape screens the fitted view is smaller, so parts are smaller there at 300 %. | Less detail in landscape. | review decision |
| K-009 | The menu's fixed test views (005) switch the camera off. | No zoom inside a test view. | removed when test views go |
| K-010 | LOW draws every second display frame; on a 90/120 Hz screen that is not 30 fps. | Profile is not a fixed cap. | TASK-014 |
| K-011 | After rotating the phone during a gesture the fingers must be lifted and put down again (by design, D-014). | One extra touch. | review decision |
| K-012 | On a slow device a sharp copy can be dropped several times during long continuous panning before one fits (measured: 1 finished, 5 dropped in 5.5 s at 4× throttle). | Ground stays scaled longer while panning without pause. | TASK-014 |

## TASK-003a Retrospective audit
| # | Issue | Effect | Planned in |
|---|---|---|---|
| K-047 | The older factory picture (first screen of the app page) is a counter diagram with its own small simulation: goods jump 0.45–3.96 tiles between their places; the cooling bed enters the warehouse through a wall without an opening; rope and second sheave of the code-drawn mine are schematic; the painted level-40 mine has fixed rope ends; painted buildings have no ground plan. | It does not follow the rules of the world page. | question Q1 |
| K-048 | In the older picture rain, snow and fog fall over the open warehouse. | No shelter. | with K-047 |
| K-049 | The app shell has no keyboard operation. | Phone prototype. | — |
| K-050 | Blueprint page: buttons are 48 px high from 560 px page height, 32 px below. Larger ones push the drawing under the 150 px that `mechanism.check` requires. | Small targets on very low screens. | question Q3 |
| K-051 | Closed in ALPHA 09A: the lumps lie on real plates, blades and each other; feed gate with two blades (`tests/smelter.check.js` gate). The charging hopper at the furnace still draws its lumps to five prescribed places with springs. Since the end of TASK-003a contacts keep them out of each other, out of the lump that leaves and out of the sloping walls (0 now; at `cd04b18` 0.077, 0.134 and 0.029), but there is no friction and no free heap as in the mine hopper. | The heap looks arranged. | question Q5 |
| K-052 | Closed in ALPHA 09A: the ingot is a turning body with four corners, deepest corner 3e-7 tiles (`tests/smelter.check.js` cast, `tests/audit.flow.js`). A casting that lands on the slide plate or passes the knee to the table enters it with one corner by up to 0.029 tiles for a few steps (before: 0.050). | Hidden by the plate edge in most views. | question Q6 |
| K-053 | Closed in ALPHA 09A: the gate is drawn from `S.feedGatePose()`. The feed gate between charging hopper and elevator boot exists in the simulation but is not drawn. | A mechanism is missing in the picture. | question Q5 |
| K-054 | The through road is 3 m wide with a centre line; the 2.4 m wide truck drives on that line. | Looks like driving in the middle. | question Q7 |
| K-055 | West and east yard have no walking connection; the old one led through the casting machine and is closed. | Workers stay in their part. | question Q8 |
| K-056 | The bridge lies outside every normal view (visible with the test hash `box=`). | Corrected but not seen in play. | — |
| K-057 | The page sets all three buildings to one stage (`stage=`); only the mine can be changed alone (`mine=`). Mixed stages were run in the simulation only. | Gap of the audit in the picture. | — |
| K-058 | Ground light follows dusk in steps (largest 7.4 grey values per game minute, was 18.7). | Small step at dusk. | — |
| K-059 | The mine raises less ore than the approved build because its cycle is longer (D-042): see the table in `AUDIT_REPORT.md`, section 6. | Material change of throughput, flagged for review. Published game and economy are not touched. | question Q2 |
| K-060 | Registry: outside the level-40 mine identity, owner and source are recorded; many dimensions, supports and gaps are marked unknown and have the status pending. | The registry says so per record. | next tasks |
| K-061 | A tap on the ground takes the height 0; on the hills the world point is wrong. | Nothing uses it today. | — |
| K-062 | The engine house of the level-40 mine stays an open two-wall shelter. Its roof strip is now carried by studs, a post and a plate. | Design, not a cut-away. | question Q4 |
| K-063 | Ground lamps that stand behind a building still throw their round glow over the roof edge in front of them (night, warehouse, far edge). Light is painted as soft discs without an occluder; the work light inside the closed warehouse was corrected in TASK-003a. | Visible at night from 200 %. | light pass, later task |
| K-064 | Working off many seconds of plant at once is slower since the contact model: a simulation step takes 0.089 ms on average over 440 s of plant at normal speed (approved build 0.015 ms, first contact model of this round 0.202 ms). In play that is two steps per picture. A page opened with `#t=380` first works off that time and is ready after about 10.5 s (approved build about 4 s; desktop). | Test pages and long suites only; in play two steps per frame. | optimisation with bit-identical results, own task |

## TASK-003 Mine
| # | Issue | Effect | Planned in |
|---|---|---|---|
| K-030 | The embedded mine pack lifts the prototype file over its budget: `dist/EndlessFactory-Visual-001.html` 936,366 → 1,582,918 bytes, `world-preview.html` 391,509 → 1,034,160 bytes (budget 1 MB). | Budget broken on purpose and reported; alternatives measured: 1× q80 pack 246,946 bytes (blurred at 300 %). | **owner decision** |
| K-031 | Drawing the pack mine at 300 % costs 7.7 ms (phone-sized view) to 10.3 ms (desktop view) per picture including forced rasterising in the software renderer; target 4 ms. At 100 % about 2.1 ms. JavaScript part 0.6 ms; the work timed in the page (frame-time check) is at the level of 002a (2.8–2.9 ms). | Unknown on a phone (graphics chip rasterises differently). Possible savings not yet done: ground shadow into the ground cache (≈1.6 ms), fewer occluder layers. | TASK-014 |
| K-032 | Nothing of TASK-003 is tested on a phone; sound not touched. | Readability of ropes and small mechanisms on a 6-inch screen is unknown. | owner review, TASK-014 |
| K-033 | Materials of the mine are a provisional colour pass. Moving parts keep the light of the place they were rendered in and cast no shadow on the building; grading for day time is one multiply; the ground shadow has a baked direction. | Not final art; light differs from a true render by 0.25–0.96 % of building pixels. | art review, TASK-006/008 |
| K-034 | The flexible coupling is modelled and turns, but the gear casing hides it completely from the game camera (0 pixels). | "Visible coupling" not met in the game view; needs about 0.13 tiles of room in the design. | review decision |
| K-035 | `parts/tub_loaded.png` and `parts/ore_lumps.png` are manifest entries without a file. Ore is drawn by the game from the simulation (each lump is an item). | No ore picture asset. | art review |
| K-036 | Closed in TASK-003a: smallest bend radius over the whole tilt 5.0 (hose 1) and 4.9 (hose 2) hose diameters, was 2.2 and 3.2 (`tests/gates.check.js`). | — | — |
| K-037 | Closed in TASK-003a for the tub and the way to the belt: eight equal lumps (radius 0.064) fit the tub as built and are carried by contacts through door edge, chute, hopper, slide gate and spoon (`tests/tub.check.js`). Still open: loading underground is instant; the charging hopper at the furnace still has prescribed places (K-051; without overlaps now). | Outside the mine discharge. | review decision |
| K-046 | Mine hopper as built: the outlet (0.30 x 0.30) is wider than two lumps and the loading spoon begins 0.082 inside it, so a single slide plate cannot let out one lump and hold the rest. The model lets the plate open under one lump and carries the other lumps at the level of the plate while it is away (D-041). Lumps no longer stay behind the start of the spoon: a guide plate in the foot of the hopper (model 006.2) leads them to it. A lump that hangs in the outlet is shaken loose by a knocker that has no part in the model yet. | Needs a narrower outlet or a second gate; not decided. | owner decision |
| K-038 | Closed in TASK-003a: the ram starts only when the cage is landed on the keps and the bank gate is open; the cradle lifts only with the pawl up; the cage leaves only with ram home and gate shut; hoist, tippler and tub travel stop on their targets without a last step. Still open: actuator rates (ram, gate, keps, slide plate) do not scale with the speed setting. | Same interlock order at all four speeds is tested. | — |
| K-039 | Retracted keps bolts stand at the cage envelope of the simulation (clearance 0.000); in the model the cage is 0.005 tiles narrower (10 mm clearance). | Small margin. | — |
| K-040 | The pack's occluder atlas carries faint 1-px outlines at sweep edges; the renderer clears them at load (alpha < 200 with no solid pixel within 2 px). One faint hairline remains on the slab left of the hopper foot. | Cosmetic; should be fixed in the export. | TASK-003 follow-up |
| K-041 | The other mine stages (levels 1, 20, 60, 80) stay procedural and now also show ram, bank gate, cylinder and counterweight as line drawing (1,770–11,964 of 848,514 px differ from 002a). Rope ends of all five stages are measured in `tests/structure.check.js` (TASK-003a). | Different look between levels 39/40 and 59/60. | TASK-016, later mine stages |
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

## ALPHA prototype
| # | Issue | Effect | Planned in |
|---|---|---|---|
| K-065 | Two windows of the playable Alpha used at the same time: the window that is behind takes over the newer game, so an action just taken in it is dropped (saves stay valid, nothing is paid twice). | Rare; one purchase or contract action can be lost. | later reliability improvement |
| K-066 | The plan of the wide country fits one valley only: alpine, seed 1000. Another landscape or seed moves the river under fixed paths and benches. | None in the game, which offers only this valley; visible in the test page of the world with another landscape. | world map and regions |
| K-067 | Snow in the wide country is incomplete: roofs, single large trees and the lake shore stay partly bare. The game does not show snow yet. | Test page only. | Alpha 10 |
| K-068 | The controls of the game page from Alpha 01 to 06 have no records in the object register; those of Alpha 07 have. | Register only. | separate small task |
| K-069 | Mostly solved in 08C (D-073): a new light chosen in the settings is painted in small steps and no longer holds the page. Painting everything in one go remains for a player who returns before that is done, for a running game after the phone has slept (the clock jumps), for the very first picture and when the country or the quality is changed under the settings, where the text "Landschaft wird gebaut" or the settings lie over it. | — | — |
| K-070 | While a sharp ground tile is still being made, the small copy of the country stands in for it: blurred, and streaks of the river can cross trees there for that moment. | Seen briefly when moving or zooming quickly. | — |
| K-071 | Old test suites run on a page with the wide country: checks that read the single ground copy, the old picture size or fixed counts of the page without the country do not apply to it (sorted in the Alpha 07 test results). On the page without the country they pass as before. | Tests only. | when the wide country becomes the only world |
| K-072 | `gates.browser` rope end at stage 1, 300 %: fails now and then, in the unchanged Alpha 06 state as well (1 of 12 runs). Cause and correction of the check: K-092. | Test only. | watched, see K-092 |
| K-073 | Amounts from 1 quadrillion (1e15) on are shown on purchase buttons as 1.15e+15. | Far beyond the present game. | later balance work (not part of Alpha 08A) |
| K-074 | The back gesture of Android leaves the exploration through the browser function CloseWatcher. It is tested with the test browser only, not on a phone; where the function is missing, the gesture leaves the page as before. | To be tried once by the owner. | owner check |

## ALPHA 08A
Limits of Alpha 07 that stay open by decision of the review (Alpha 08A is not a performance rewrite):

| # | Issue | Effect | Planned in |
|---|---|---|---|
| K-075 | Single frame stalls of up to about 212 ms (longest frame in the desktop measurement of Alpha 07: ground tiles, change of light, first picture of a new scale). In 08C (D-072, D-073) the longest frame of the same computer is 17 to 50 ms, in the lowland 67 ms; 08A had 250 ms at a change of light. | On a slow device the picture can still stop: at a quarter of the processor speed up to 0.2 s, about 0.9 s for a player who is back at once after choosing day or night. | tests on the owner's phones (TASK-014) |
| K-076 | With an active contract the factory picture is small, because the line of the contract and the cards take their room (worst at 320x568). | Less of the works is seen; full screen shows all of it. | interface pass |
| K-072 | (repeated, see above; investigated in K-092) `gates.browser`, rope ends at 300 %: now and then one of 44 checked instants fails, at changing stages. Runs during Alpha 08A: final state 2 failures in 12 runs, unchanged state before Alpha 07 1 in 11. All three came while other tests ran; 8 runs of each state without other load passed. 12 compared pictures of both states are identical. | Test only. | look at the test itself, with K-046 |
| K-077 | Graphical quality differs: the mine is a rendered 3D model, furnace, warehouse, people and country are drawn as flat shaded solids. Final graphical approval is open. | Visible close up. | artistic pass, Alpha 09 (furnace) |
| K-078 | Speed, heat and memory on a physical phone are not verified. All numbers come from a desktop browser. | Unknown on the owner's phones. | owner check, TASK-014 |

New limits of Alpha 08A:

| # | Issue | Effect | Planned in |
|---|---|---|---|
| K-079 | Drawing time. With the still parts kept as ready bitmaps (D-061) the median picture takes as long as in Alpha 07 (412x430 by day 7.7 to 8.4 ms against 8.2, at night 7.9 to 8.6 against 9.2), but the slowest 5 % by day take up to 3.5 ms longer. While all three buildings are converted: median 12.3, slowest 5 % 28.5, longest picture 86.5 ms, because the pictures of the mine and the ground are prepared in the first pictures. While the camera moves no bitmaps are used: moving over the country median 11.9 against 9.8 ms, longest picture 155 against 143 ms. Desktop browser; numbers in `alpha08/evidence/test-results.txt`. 08C spreads this preparation over several pictures (D-072): longest frame during the three conversions 33 ms. The "155 ms" was a measuring fault of `measure.cjs` (its first `getImageData`). | A short stop at a milestone is possible on slow devices. Nothing was measured on a phone. | TASK-014 |
| K-080 | The page grew from 1.55 to 2.70 MB in 08A, almost all of it the four additional picture packs of the mine, and to 3.05 MB in 08C (generator and regional art). The prototype budget of 1 MB (K-030) was exceeded before. | Longer first download; no effect in play. | owner decision, together with K-030 |
| K-081 | The ropes' window of the headframe is covered to 42.9–44.2 % by timber or steel; the limit is 45 %. | Nothing more may be built in front of the cage. The packer stops when the limit is exceeded. | — |
| K-082 | The machinery itself keeps the size of stage index 2 in every look (D-048); after 100 machines no new part follows, at 85 and 95 none. | Growth after 100 is shown by the pace only. | later content work |
| K-083 | Mine: the first look stands on the same light concrete slab as the later ones; the smallest step to see on a phone is 1 to 20 (both timber). Small parts are simpler than the rendered model and carry no snow on fan and cabinets. | Visible close up. | artistic pass |
| K-084 | Furnace: gallery, control room and big door cast no shadow on the ground; the roof of the warehouse hides part of the big door; from 25 to 39 machines the smoke passes in front of the lid of the spark arrester; chimney ends stand at wall height in the open test view; at 60 and 80 the far walls are plain inside. | Small faults of the picture. | Alpha 09 (furnace) |
| K-085 | Warehouse: roof equipment casts no shadow on the roof; the outer crane columns in the south have no braces; the gatehouse takes the colours of the stage. | Small faults of the picture. | artistic pass |
| K-086 | Conversion: the building line is a straight cut. In the open view it also cuts the control room and railings; parts higher than about 5.7 tiles appear only at the end. | Lasts 2.6 s at most. | — |
| K-087 | Solved in 08C for the message about an improvement (it covered up to about 14 pixels at 320 and 360 wide; now 0 at the four checked sizes). Below 700 pixels of height it names the stage alone; everything new stands in the explanation of the card. At 320 the sign of the mine lies over the head sheaves for 3.6 s. | Small screens. | interface pass |
| K-088 | Three purchases in three buildings within a second while a contract is active, at 320x568: the ordinary name labels cover each other for under 2 s. | Belongs to K-076. | interface pass |
| K-089 | Players of Alpha 07 who never touched the choice of framing see framing B from now on; a stored choice is kept. | Wanted (D-055), but a visible change. | — |
| K-090 | Civil light: more lamps per stage make the works brighter at night; the light of a group is capped by hand (D-059), not calculated. | Stylised. | — |
| K-091 | Decoded pictures of the page in all: about 75 MiB in the normal view after a visit of all looks (ground tiles 55, mine 19, bitmaps 2), about 97 MiB in full screen at 300 % (86 before the bitmaps). Each group keeps its own limit (mine 48 MiB, 43.3 at most; ground tiles 64 MB, as in Alpha 07; bitmaps 16 MiB); there is no common one. 08C: 58 to 61 MiB in the normal view, 79 in full screen, 88 at most in all measured cases; 13 to 22 MB of script memory; 30 changes of the landscape level off (`alpha08/evidence08c/measurements.md`). | May be much for phones with little memory; not measured there. | TASK-014 |

## ALPHA 08C

Limits of the merged modules themselves: `tools/handover/world/procgen/KNOWN_ISSUES.md` and `tools/handover/world/regionalart/KNOWN_ISSUES.md`.

| ID | Issue | Effect | Planned |
|---|---|---|---|
| K-092 | `gates.browser`, rope ends (K-072), investigated under controlled conditions. In every recorded failure ("missing: beyond 1") the changed pixel lies BELOW the bridle; no rope end is missing. The check compares pictures of the works with and without rope. On a page without the wide country the kept ground is drawn unsmoothed while the camera has just moved and the pictures are slow; when this switch flips between the two pictures, one joint of the paving differs by 29 levels (limit 24). Only instant 29 of 44 at 300 % can be hit. Forced: 9 of 9 fail; not forced: 3 of 155 pages. The check now finishes the ground before it compares; limits and instants are unchanged. Since then 32 of 32 runs passed, 31 of them while other tests ran. | Test only. The wording of K-072 above ("missing one unit") was wrong. | watched; not declared solved before the owner's review, see `alpha08/evidence08c/ropes-repeated.txt` |
| K-093 | Terrain boundaries: the ground of a generated country is painted in tiles of one height and cover each; at steep banks and where covers meet, the edges of these tiles can be seen. | Visible close up. | environment pass (Alpha 10) |
| K-094 | Water of a pond on a slope is painted over the higher ground in front of it; a bench there seems to stand in the water (arid, seed 2). Not in the three example countries. | Picture only, few seeds. | environment pass (Alpha 10) |
| K-095 | Contact shadows on slopes, for example of power poles, lie at the height of the foot and not on the falling ground. | Picture only. | environment pass (Alpha 10) |
| K-096 | Equipment on roofs casts no shadow on the roof (with K-084, K-085). | Picture only. | artistic pass |
| K-097 | Closed in ALPHA 09A (D-076). The furnace has no interior yet; its open view shows plain walls. No stand-in was added. | Wanted. | Alpha 09 |
| K-098 | An achievement and an ordinary purchase message shown together still cover up to about 38 pixels of the picture (37.8 at 320x568, 34.2 at 360x640, 2.8 at 412x915). Four or more achievements with long names at once need three lines at 320x568 and cover about 13 pixels for 5 s; the full list stands in the section Firma. Messages about improvements no longer cover it (K-087). | Small screens, a few seconds. | interface pass |
| K-099 | In a few seeds a power line is drawn over a tree crown that stands slightly in front of it (seeds 1 to 25 of each region at 300 %: alpine 16 places, lowland 4, arid 0). | Picture only. | rule for the generator |
| K-100 | At 120 machines the tip of the headframe touches the first row of the picture in framing A on low, wide screens (3 points at 320x190, 7 at 860x412). Same as in 08A. | Hardly visible. | — |
| K-101 | The choice of the test landscape belongs to the browser, not to the save: it does not move with an exported save. | Wanted while it is a test. | with the choice of a place |
| K-102 | At different production speeds the wind is sampled up to 1/120 s apart (largest difference 0.0014). The speed of the wind itself does not change. Same in 08A. | Not visible. A correction would shift the pictures of the original world. | a version that may change them |
| K-103 | On cut river banks the calculated ground lies up to 0.33 tiles below the painted meadow edge on which plants stand. | Not visible at 300 %. | — |
| K-104 | Houses and trees that stand in front of something moving are painted anew in every picture. In the lowland single pictures of 50 to 67 ms (once 83) remain while exploring (desktop, software drawing). | A short stop now and then. | keeping them as bitmaps needs more memory; to be decided after tests on phones |
| K-105 | After turning the phone back while the settings are open, the factory appears one or two pictures late (about 25 to 45 ms on a desktop). Same in 08A. | Hardly visible. | — |
| K-106 | Measurements at a quarter of the processor speed keep many pictures over 100 ms. The test browser draws without a graphics chip, on the slowed processor; a phone uses its graphics chip. | These numbers are no forecast for a phone (see K-078). | owner check, TASK-014 |
| K-107 | The hand-made country is pixel for pixel that of 08A when it is painted on a fresh page (45 of 45 views). After journeys single pixels at the feet of tree trunks differ (8 to 312 pixels per view): 08A left round line ends on tiles that were used again, 08C paints every tile like the first one. | Not visible; the new picture is the right one. | — |
| K-108 | The mine in evening and night light has two slightly different pictures, depending on how the browser decoded its picture pack (at most 39 levels, 08A included). | Only of interest when pictures of two builds are compared. | — |

## ALPHA 09A
| ID | Issue | Effect | Planned |
|---|---|---|---|
| K-109 | A change of the speed setting while cage, ram or tub is moving makes the mine monitor report a step (tilt, ram, tubX, cage). Same in 08C. | Not seen in the picture. | — |
| K-110 | The throughput of the works differs slightly from 08C because the furnace feed has its own pace (600 s, stages 2/2/2: charged/cast 196/31 at speed 0 against 191/31; 240/39 against 236/39; 263/43 against 259/42). Test-only stage 2 at speed 0 sells 8 against 16 (one lorry later). The conversion of the game is unchanged. | Figures of the pictured plant only. | — |
| K-111 | In a mould that held only a splash of metal, frozen for 4 minutes, about 14 K of the mixing heat is not yet applied when the mould is full and is dropped. | Not visible; no mass is lost. | — |
| K-112 | While a furnace fades open or shut its group is painted twice per picture, with one extra layer of at most about 1.1 MiB. | Cost only during the fade. | — |
| K-113 | At night the open furnace without fire can be as bright as with fire (cool light of the work lamps). | Picture only. | artistic pass |
| K-114 | The furnace and the inside of the hall are drawn as flat shaded solids, like the other buildings except the mine (K-077). The process is compressed, see `SMELTER.md`. | Final graphical approval is open. | artistic pass |
| K-115 | The simulation is not bit for bit the same in every JavaScript engine: Node 22 and Chromium differ first after 1020 steps and by more than 1e-6 after 1473 steps (ore contacts). ALPHA 08C does the same with the same values; in 09A it also moves later events (next loading at 381.9 s in Node, 383.7 s in Chromium). On one device the run repeats itself. | Tests must not take a moment from Node and look at it in the browser; `loading.browser.js` now finds its moments in the browser. A game that needs equal runs on different devices would need another contact model. | before shared or replayed runs |
| K-116 | **Fixed in 09A.1.** `biomes.browser.cjs` part `pace` failed under load (21 on 08C, 77 on 09A, limit 20). Cause: incomplete preparation in the test. `still()` builds only the ground pieces that are missing and keeps those built in slices, whose content depends on how fast the frames came. Simulation, time, weather and camera were equal in every run. | A test fault, not a game fault. | The test now builds all pieces anew before each picture. 12 runs without that: equal settings differed by 0 to 25 values; 12 runs with it: 0. Limit unchanged (20 values, at most 40 levels). The 7 values between the two paces stay (wind, 0.0014). Planted fault (an animal a quarter tile further): 2311. The 77 itself could not be provoked again. |
| K-117 | **Resolved in 09A.1.** The 15 failures of `tests/audit.world.js` against the packed page were test assumptions: the wide country snaps the camera to whole points, so the test's camera helper moved the picture by about one point between pictures (10 elevator, shaft, hopper and chimney checks), and the five dust checks probed exactly on the joint of two hopper walls (K-119). No game fault; no layer was removed. | — | The suite `audit.world.play` now runs it against the playable configuration too (84 of 84; own page 82 of 82; 08C packed page 82 of 82). |
| K-118 | **Changed in 09A.1** (D-082): nothing opens or shuts while one finger pans or the picture glides. Swiping at 200 % in the lowland: 594 to 656 pictures in the 12 s path (09A 574 to 595, 08C 633 to 647, same machine and run), 1 to 3 over 50 ms (09A 4 to 9, 08C 0 to 2). Not fully back to 08C. Figures: `alpha09/evidence09a1/measurements.md`. | Desktop with software drawing; no phone measurement. | phone test |
| K-119 | Where the two near walls of a hopper meet there is a joint of one picture point. At some picture sizes dust behind it shows through faintly (16 to 32 of 255). The same in 08C. | Hardly visible; cosmetic. | artistic pass |

## ALPHA 10G (joined playable page)

| no | what | effect | later |
|---|---|---|---|
| K-120 | **Fixed in 10G.1.** The locked steelworks had lit windows and work lights at night. It is dark now, with dim lamps outside. | — | — |
| K-121 | Many village buildings are drawn by stand-ins at the stand-in's size (list: `alpha10/README.md`). | Placeholder. | art |
| K-122 | For about a second while loading, the factory tab with its buy cards shows before the village. | Cosmetic. | polish |
| K-123 | **Checked in 10G.1:** the way of the van stays clear of all buildings in ten countries (`alpha10/tests/logic.browser.cjs`); wells, irrigated forest, both quarries and excavation were looked at on screen. The landscape has no walking people outside the works. | — | — |
| K-124 | **Resolved in 10G.1:** a well gets its own checked place (dry, level, off roads and buildings, over ground water of its own class). | — | — |
| K-125 | Camera, night, nature, doors and April start are text patches in `alpha10/build.py` (the build stops if a source line changes). | Fragile to shared changes. | move into the sources behind flags |
| K-126 | No real phone test of Alpha 10G; speed and memory are desktop figures. | UNVERIFIED. | owner |
| K-127 | The region generator gives some neighbouring parcels places that are too close: 38 pairs in 91 countries (quarry ground over a field farm; forest rectangle over farm or fishing hut). Found in 10G.1; the world check lists them as KNOWN. Nothing is moved: parcels are player property. | Buildings touch or overlap in the picture. | generator (`tools/settlement-world`) |
| K-128 | When a conversion of the works starts, the gatehouse takes the new stage's paint at once. At night it shows. | Cosmetic. | art |
| K-129 | Joined with GameCore, the trade rule "sell what nobody waits for, to save for a delivery" never runs (`tools/trade/src/trade.js`, `shares()` reads the unused purse). First steel: median 22.9 min joined against 20.9 min without GameCore (13 countries, 10 s looks; `alpha10/tests/pace.cjs`). | Slower start, most in dry countries (19.9 against 26.4). | owner decision (changes balance) |
| K-130 | Older suites of the Alpha 09 page do not all apply to 10G: picture comparisons against 08C (`inside` closed, wet; `lod` same), the old land menu suite, and single limits (`lod` land control 0.45 for 0.5; `progress` halves 3 points for 2, cause unknown). | UNVERIFIED for 10G. | new 10G comparisons |
| K-131 | **Addressed in 11D.** A new country is worked out in a background worker. Desktop, medians of 5 (`tests/perf.cjs`): longest standstill at a new game 4.8 s before, 0.8 s now; but the picture is ready after 8.8 s instead of 7.3 s, and a saved game after 4.9 s instead of 4.3 s. A phone is not measured. Where no worker is allowed, the page works as before. | Short stutter and a longer wait at a new game. | phone test; start the worker before the first picture |
| K-132 | **Fixed in 11D.** The check only set the speed to zero, so the mine went on and a cage passing the headframe counted as another picture. It now stops the simulation; limit 45 unchanged, largest difference 5 to 8 in five runs, and a deliberately changed look still fails (236). | — | — |

## ALPHA 11D (residents and world clock)

| no | what | effect | later |
|---|---|---|---|
| K-133 | Ages stay as given on arrival; birthdays are shown but make nobody older (aging and death are off by assignment). | A birthday changes nothing. | aging |
| K-134 | The world clock is real time from the phone. A phone set forward moves the calendar forward for good; set back, the calendar waits. | Calendar can be pushed forward by hand. | — |
| K-135 | Residents have no named job; which members of a household work is not known. Memories: moved in, moved, took part in a building. | Less to read about a person. | job assignment |
| K-136 | Residents of a game from Alpha 10G get the day of the first load as the day they moved in. | History starts there. | — |
| K-137 | The worker keeps its own copy of the country in memory. Its size is not measured. | More memory on a phone. | phone test |
| K-138 | The date of the picture follows the world clock, so weather can turn wintry; there are no seasonal drawings yet. | Summer looks in winter. | seasons art |
| K-139 | Names, traits and memories are German only. | — | translation |
| K-140 | Fixed in ALPHA 12 I4: the village buildings have the drawings of `tools/village-art`. Only a dry fishing hut or water mill keeps a plain hut (K-141). | — | done |
| K-141 | A fishing ground whose near shore belongs to a works, a landmark or another plot keeps a dry stand-in: no jetty, nothing in the water (alpine 4 is one). | Hut away from the water. | rules of placing (claude2) |
| K-142 | Starting the country worker before the first picture was tried in 11D.1: on a 4-core desktop the start was not shorter (main thread and worker slow each other), so it was removed. With a four times slowed processor the longest standstill at a start is still about 3 s. | Wait at the start. | 10G.4 in I4, phone test |
| K-143 | Station: door side and track end were wrong. Rebuilt in village art G5.1 (`ea6742f`) with claude2's footprint step (`640bb8d`); in the I4 integration. Not looked at on a phone. | Was wrong close up. | fixed (I4) |
| K-144 | `explore.browser` (Alpha 09A page) failed once in the 11D.1 full run: the way-back button was still shown 1.5 s after the tap. It passed alone; the page was unchanged. | A check that can fail by chance. | find the cause when it happens again |
| K-145 | `save.browser` failed once in the I4 full run: the damaged village part was not reported. Likely cause (not reproduced): the page closed before wrote its last save after the damage had been put in. The damage is now put in as the new page starts; what is checked is unchanged. | A check that could fail by chance. | fixed in the check (I4) |
| K-146 | Android `pack.py` (branch `alpha10p-performance-36`) expects the 10G.1 page and patches it (`clarity.py`, `optimize.py`). A page of I4 or later already has those functions and must be bundled as it is. | Packing a new page fails until the checks and patches are taken out. | ChatGPT |
