# Endless Factory – Visual Prototype 004 – Mechanical realism, physics and 3D asset foundation

Consolidated report. Scope: prototype only. The published game (8.1), its saves, economy, update system and signing are
untouched. Nothing was published, no release was created, no costs, no new runtime dependency. Runtime stays Canvas 2D.

Words used with a fixed meaning:
**implemented** = runs in the simulation and an automatic monitor checks it every step;
**simulated by rule** = runs, but a simplified rule stands in for the physics (always named);
**drawn only** = the preview shows it, nothing checks it;
**planned** = specified in a document, not built;
**unverified** = not tested, or tested only on a desktop.

## 1. Result in one paragraph

The whole production chain – hoist, tub, tippler, hopper, belt, deflector hood, bucket elevator, furnace, runner, pig casting
machine, roller table, crane with tongs, stacks, truck – now runs as one mechanical simulation in which every lump of ore and
every ingot is a single tracked object that is never teleported, and 34 automatic scenario checks with 8 deliberately
introduced faults pass. The level-40 mine exists as an exact, script-built 3D model with all requested passes and passes the
asset validator. **What is not done:** none of this is in the painted prototype scene yet (it runs in the wireframe
blueprint), nothing was tested on a phone, vehicles are straight-line only, workers and most environment effects are
specifications, and the 3D model is bare geometry.

## 2. The four review issues

| Issue | Finding | Correction | Evidence |
|---|---|---|---|
| A. Belt discharge misses the hopper | Confirmed by independent calculation. With this design's belt speeds a lump reaches rim height at x 7.452 / 7.508 / 7.566 (slow / normal / fast); the opening ends at 7.45. (The review's own numbers, 7.368 to 8.006, used other belt speeds; the conclusion is the same.) | Deflector hood at the belt head (impact plate x 7.60, return plate to 7.43 / z 0.80). Lumps collide with real segments and are counted only when they rest inside the hopper. | Monitor "receiving volume": 0 failures in all clean runs; with the hood removed (fault `noHood`) it reports every lump on the ground. |
| B. Crane pick-up height | Table drew ingots at +0.05, crane aimed at +0.07. | One contact surface per place (table top z 0.18, floor, stack top, truck bed). The crane measures claw-to-notch distance before closing and gap-to-support before opening. | Largest errors seen: claw to notch 0.0106 horizontal, 0.000044 vertical; gap at release 0.00096 (limit 0.002). Fault `craneZ` (+0.02) and `earlyRelease` are detected. |
| C. Thermal continuity | Cooling stopped when an ingot left the cooling bed. | Cooling is applied to every ingot every step whoever holds it. | Monitor "temperature continuity"; fault `noCoolCrane` detected. While writing this report the cooling was found to be 7 times too fast (ingots at 41 °C leaving the mould, nothing visible at the crane); corrected to 610–765 °C at discharge, 510–700 °C at pick-up. |
| D. Asset specification | `tub_loaded.png` only mentioned in a text; masks mandatory in the validator although step 1 did not ask for them. | Own manifest entry for `tub_loaded.png` (canvas 128 × 128, anchor 64 / 96, template, 8 acceptance criteria). Every file has a step; `validate_assets.py --step N` reports files of later steps as SKIPPED. The build fails if a manifest entry lacks name, canvas, template or acceptance criteria. | `ASSET_MANIFEST.json` (136 files); validator self-test passes. |

## 3. Status by requirement section

### §3 Mechanical power transmission – mine
| Item | Status |
|---|---|
| winding motor, drive shaft, gearbox (12 : 1), brake, drum | implemented (angles tied to rope travel, checked to 1e-6); modelled in 3D |
| rope entry and exit, winding and unwinding | implemented as two ropes on one drum in opposite senses; rope *layers* on the drum are not modelled |
| tangential rope contact with sheaves, continuous rope paths, no rope through solids | implemented: tangent points calculated for all five stages, deviation < 1e-15; deck slot checked. Checked against the deck only, not against every beam of the 3D headframe (by eye in the render: free) |
| synchronised rotation and direction | implemented and checked (drum, motor, both sheaves) |
| counterweight | implemented |
| cage guide rails | drawn and modelled; the cage is constrained to its line, guide friction is not simulated |
| load-dependent acceleration and braking | implemented |
| small damped vibrations | simulated by rule (one damped spring for rope stretch) |
| mechanical docking | implemented as keps with overshoot, seat, unseat |
| tub transfer rails, rams | implemented (position commands with acceleration limits) |
| powered tipping mechanism | implemented (hydraulic cylinder drives the cradle angle; lumps slide out by simulated gravity and friction) |
| physical discharge gate | implemented (slide gate releases one lump at a time) |
| documented arrangement | `handover/ANIMATION_SPEC.md` §1 |

### §4 Material continuity
Implemented and checked: identity, position, velocity, orientation, owner for every object; position jump at any hand-over
≤ 0.03 tiles (largest seen 0.021); velocity kept where no contact acts; no object appears or vanishes outside the two closed
machines (underground loading, furnace); conservation to 1e-11. Individual lumps keep their shape (6 variants) and turn
while rolling. Simulated by rule: settling inside hoppers. No fading, no particles hiding a transition.

### §5 Crane and warehouse
Magnet versus tongs evaluated (`ANIMATION_SPEC.md` §6): **mechanical pack tongs**, because the ingots are at or above the
temperature limit of hot-billet magnets, a magnet does not hold a loose stack safely, and tongs fail safe. All 18 steps
exist as states; variable rope length, two-axis pendulum, load-dependent acceleration, contact before grip, support before
release, stacking, storage in and out, full stack to the truck: implemented and checked. Simulated by rule: anti-sway
(two parameters). Clearance checked for the load against stored ingots and for the claws against the support; not checked
against the building structure.

### §6 Conveyor and ore
Implemented: drive with acceleration and braking, head and tail pulleys, upper and return strand, idlers, speed
synchronisation, sag (fixed curve), individual lumps with shape and turn, irregular spacing, rolling and bouncing, gravity
and friction, receiving chute and hood with collisions, congestion and restart, batch size instead of over-speed.
Drawn only: impact dust, side guards. Simulated by rule: belt tension (constant). Not modelled: take-up, scraper.

### §7 Furnace and casting
Researched (sources in §8). Implemented: bucket elevator with return strand, drive, pick-up and discharge; charging hatch
door; heat state with residual heat; stopper-controlled tap; runner with real transit time; progressive mould filling from
the metal that arrives; moulds turning over the head sprocket; visible return of empty moulds; continuous cooling; colour
and local glow by temperature. Drawn only: flame in the arch, sparks at the pour, heat haze lines, spray, steam, smoke
(all tied to the operating state; none permanent). Not present: furnace doors other than the hatch, true heat distortion
(needs a shader or a picture warp; not attempted in Canvas 2D), lime-wash, slag.

### §8 Vehicles and workers
Truck implemented: wheel rotation by distance, loaded / unloaded acceleration, suspension with permanent deflection under
load, pitch from braking and starting, brake lights, visible tracked cargo, loading clearance. Planned with interfaces:
steering, reversing, headlight cones, tyre effects. Workers: planned (skeleton, footstep planning without foot sliding,
walk graph, hand and look targets) – `handover/VEHICLES_WORKERS.md`.

### §9 Environmental physics
One shared state exists (`S.env`). Implemented: ambient temperature in cooling; one wind vector for all light particles of
the preview. Everything else is planned and specified in `handover/ENVIRONMENT.md`. The painted scene's existing weather is
not yet wired to the shared state.

### §10 Validation
| Required test | How | Result |
|---|---|---|
| position continuity, velocity continuity, receiving volumes, collision and clearance, rope continuity, wheel and belt synchronisation, contact before pickup, support before release, temperature continuity, stack stability | independent monitors every step | clean in all runs |
| full storage | run until 64 in stock, check upstream stop, release | pass (stock 64, table 8, hoist waiting; restarts) |
| empty production | ore switched off until dry, then on | pass (nothing left, nothing lost; restarts) |
| sudden shutdown, restart in every major state | stop at 45 different moments, hold, restart | 45 of 45 |
| mixed building stages | 3 combinations | pass |
| all speed settings | 3 stages × 4 speeds, 8 minutes each | pass, 0 spilled |
| variable frame rates | 30 / 60 / 144 per second and irregular 4–70 ms give the identical state | pass |
| background / foreground | pauses of up to 37 s fed to the frame clock; in the browser test additionally with the page marked hidden | pass on desktop; **Android task switch unverified** |
| observation mode switching | 5 views in the browser test | pass |
| canvas resizing | 7 size changes in the browser test, picture never empty | pass (this test found that the landscape layout left the canvas 126 px high; layout corrected) |
| deliberately introduced faults | 8 fault switches | all detected |
| maximum observed errors | table in `handover/PHYSICS_VALIDATION.md` | recorded |
| slow motion, single step, overlays (off by default) | in `mechanism-preview.html` | checked by `tests/mechanism.check.js` (17 checks) |

Run: `node tests/physics.check.js --report` (141 s) and `node tests/mechanism.check.js`. Earlier tests still pass:
`node --test tests/sim.test.js` and `node tests/visual.check.js`.

### §11 3D asset foundation
Delivered for the complete level-40 mine only (`handover/3d/mine_s3/`, 210 objects, 61 components): reproducible script,
.blend, exact orthographic camera, neutral render with reference light, back and front layers, 8 movable parts as separate
files, face-on wheel, object-ID mask, depth, normals, ambient occlusion, snow / gloss / lights masks, transparent RGBA,
connection coordinates, swept volumes as animation clearance reference, validator report (27 checks, 0 failed), templates
and manifest regenerated. Registration measured: sheave centres 0.01 px from the calculated places.
Nothing moving, no weather and no ground shadow is baked in. The reference sun *is* in the neutral render (it is the
lighting reference); AO and normals are separate so that the game can relight later.
Not delivered, by instruction: other stages, furnace, warehouse.

### §12 Performance and scope
Fixed step 1/120 s kept. Analytical where possible (belt, chains, hoist, crane are closed-form motions; only loose material
in flight is integrated). At most about 40 tracked objects at once at any speed, because higher rates raise the batch
factor. Measured on a desktop in Node: 0.015 ms per step. Preview page: 97 KB, no dependency, offline.
**Unverified on the target phones.** The economic simulation is not touched and not read yet (coupling planned).

## 4. Deliverables

| # | Deliverable | Where |
|---|---|---|
| 1 | Interactive mechanical prototype | `handover/mechanism-preview.html`; also inside the prototype (`dist/EndlessFactory-Visual-001.html`, menu → "Mechanik als Bauplan ansehen") |
| 2 | Corrected geometry and animation specifications | `handover/ANIMATION_SPEC.md`, `GEOMETRY.json`, templates |
| 3 | Normal-speed demonstration | `handover/demo-normal-speed.mp4` (70 s) |
| 4 | Slow-motion close-ups | `handover/demo-handovers-slow-motion.mp4` (63 s, 5 hand-overs, overlays on) |
| 5 | Physics validation report | `handover/PHYSICS_VALIDATION.md` |
| 6 | Level-40 mine 3D foundation | `handover/3d/mine_s3/` |
| 7 | Templates and manifest | `handover/templates/`, `handover/ASSET_MANIFEST.json` |
| 8 | ZIP for ChatGPT | `dist/EndlessFactory-Visual-004-Handover.zip` |
| 9 | Remaining limitations | `handover/KNOWN_ISSUES.md` (26 points) and §5 below |
| 10 | Implemented / simulated / planned / unverified | this file, §3 |

## 5. The most important limitations (full list: `handover/KNOWN_ISSUES.md`)

1. The correct mechanics are visible only as a wireframe blueprint, not in the painted scene.
2. No phone test of anything.
3. Simplifications by rule: hopper settling, circular collision shapes, bucket and mould release angles, anti-sway
   parameters, single-spring rope, constant belt tension, metal as a quantity.
4. Simulation and monitors share one author and one design file; eight seeded faults are caught, completeness is not proven.
   Two real errors were found late by measuring (cooling rate; tippler posts inside the hopper).
5. The 3D mine is bare geometry; the cage is 45 % hidden behind the front lattice (at the limit).
6. Three keep-open limits of Prototype 003 were relaxed because no real structure can meet them (listed in
   `KNOWN_ISSUES.md` point 20). This is a change of an earlier requirement and needs the reviewer's consent.
7. Vehicles: one truck on a straight lane. Workers and environment effects: specifications only.
8. Videos are recordings of the wireframe at a fixed 25 pictures per second from a desktop; they say nothing about phone
   performance.

## 6. Decisions taken in this prototype that the owner or ChatGPT may want to overrule

* Hoist type: balanced drum hoist (two ropes on one drum) instead of a friction hoist.
* Tippler: end tippler with hydraulic cylinder, 50°, instead of a rotary tippler.
* Casting line raised to z 1.05 so that the returning moulds are visible above ground instead of in a pit.
* Tongs instead of a magnet; ingots got lifting notches and lie with the long side across the chain.
* Tub carries 8 lumps; 6 lumps make one ingot.
* Cooling tuned for watchability, not realism.

## 7. Files (repository `THE-LEGI/ai-gaming-company`, `Games/Game-001/Prototypes/Visual-001/`)

`tools/handover/mech/design.js` (constants), `sim.js` (simulation), `monitor.js` (independent checks), `view.src.html`
(preview page); `tests/physics.check.js`, `tests/mechanism.check.js`; `tools/blender/mine_s3.py`, `post_mine.py`;
`tools/handover/geometry.js`, `build.js`, `pack.js`; `handover/*`.

## 8. Research sources

* Pig casting machine (endless mould chain over sprockets, water spray, discharge by turning over the head, lime-wash of
  returning moulds, impact device at the discharge end): patents [US2317584A](https://patents.google.com/patent/US2317584),
  [US620494A](https://patents.google.com/patent/US620494), [US2952054A](https://patents.google.com/patent/US2952054),
  [US2321172A](https://patents.google.com/patent/US2321172), [US629480A](https://patents.google.com/patent/US629480),
  [US3200451A](https://patents.google.com/patent/US3200451A/en); paper on a chain-conveyor pig caster
  [ijetch.org 186-T588](https://www.ijetch.org/papers/186-T588.pdf).
* Lifting magnets and hot steel (loss of magnetism near 720–770 °C, force falling from 600 °C, commercial ratings 600–700 °C):
  [US4378548A](https://patents.google.com/patent/US4378548),
  [billet electro lifting magnet](https://directindustry.com/prod/felemamg/product-153982-2400651.html),
  [high-temperature billet lifting electromagnet](https://www.eotcranekit.com/below-hook-devices/high-temperature-billet-lifting-electromagnet.html).
  No source was found that compares magnets with tongs directly; the comparison in the specification is my own reasoning
  from these limits.
* Mine hoists (drum hoist, rope over headframe sheave, counterweight, keps at the pit bank):
  [Hoist (mining)](https://www.wikipedia.org/wiki/Drum_hoist),
  [Hoisting Appliances (Project Gutenberg)](https://gutenberg.org/files/67844/67844-h/67844-h.htm),
  [Mines safety handbook part 6 (NSW)](https://www.resources.nsw.gov.au/sites/default/files/documents/minind-safety-handbook-part-6.pdf).
* Bucket elevators (centrifugal versus continuous discharge):
  [Bucket elevator](https://en.wikipedia.org/wiki/Bucket_elevator),
  [FEECO: centrifugal vs. continuous](https://feeco.com/bucket-elevator-design-centrifugal-vs-continuous/).

The sources were read as search summaries, not in full; dimensions in this prototype are game proportions, not taken from
them.
