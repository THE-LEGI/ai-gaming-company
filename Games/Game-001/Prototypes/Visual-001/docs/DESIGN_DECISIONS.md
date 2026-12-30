---
title: Design decisions
tags: [endless-factory, decisions]
---
# Design decisions

Newest first. Earlier decisions of Prototypes 002–005 stay in `PROTOTYPE-00x.md` and `../handover/ARCHITECTURE.md`.

## ALPHA 08A Building progression (2026-12-30)
| ID | Decision | Reason | Limit |
|---|---|---|---|
| D-048 | The look of a building is separate from its mechanics. In the game the machinery keeps the measures of stage index 2 (level 40) in every look; the count of machines chooses only architecture, material, equipment and added parts (`ui.look`). | Rope, cage, hopper, tongs, stock and carrier keep their proven paths. A purchase can never restage the simulation, so no material disappears and nothing starts again. | The capacity of the drawn machinery does not grow; more output is shown by pace, equipment and storage places. |
| D-049 | Milestones 1, 20, 40, 60, 80 machines per building; single parts with their own count lie between them. The three buildings never read each other's count. | Brief 08A sections 3 to 6. | After 80 only the last parts and the pace go on. |
| D-050 | Every part is one line of data (identifier, name, purpose, range of counts, box, layer, what it stands on). Drawing, shadows, routes, lamps, texts, checks and registry records read the same line. | A part without purpose, support or record cannot be added unnoticed. | The box is a plain block; slanted parts are measured by their outer block. |
| D-051 | One shared visual pace for the whole chain, set by the least developed building: 1.08, 1.12, 1.16, 1.20, 1.24, then +0.01 per ten machines up to 1.28. | Separate factors would tear belt, rope, tongs and carrier apart. The ore passes all three buildings, so the slowest one sets the rhythm. | A single far developed building does not speed up the picture. |
| D-052 | The pace scales the time that is handed to the accumulator in front of the unchanged step of 1/120 s. It is multiplied with the speed tier of Alpha 07 once and never reaches income, contracts, research, offline income, clock, weather, people, camera or interface. | "Strictly visual"; the step and the order of all simulation events stay the same, as the trace of the check shows. | The page plays the same film faster; it is not a new physical design. |
| D-053 | A milestone is shown as a conversion from the ground upwards (2.6 s, smaller parts 1.3 s): the new look is painted below a rising line, the old one above it, with a scaffold at the line. Machines and goods go on. One purchase over several milestones gives one conversion to the last look. Loading, importing and reduced motion change at once. | Brief 08A section 7. Two complete looks and one clip need no additional art. | During these seconds the building is painted twice. |
| D-054 | Without `ui.look` everything is as in Alpha 07. The old pages and their tests therefore stay valid. | Regression can be shown pixel by pixel. | A rebuilt `EF-Alpha07.html` contains the new, sleeping files and is no longer the same bytes as the delivered one. |
| D-055 | Framing B is the provisional default for new players; a stored choice (A or B) is kept. | Review of Alpha 07. | — |
| D-056 | The five looks of the mine come from the one 3D model: `tools/blender/mine_looks.py` changes materials, bracing, supports, houses and railings, never the parts that carry rope, cage, hopper or belt. Per look only the fixed building, its occluder layers, masks and ground shadow are packed (`handover/3d/mine_s3/looks/`); moving parts and recipe are shared. Look 40 is the pack of Alpha 07, unchanged. | One mechanism, five buildings; the limits for free sight (cage 45 %, hopper 20 %, sheaves 30 %) hold for every look. | About 0.7 MB more pictures (0.96 MB in the page). Only the shown look stays decoded. |
| D-057 | Opening the page waits until the pictures of the right look are ready (at most 2.5 s, "Fabrik wird geladen …"). | Otherwise a game with 85 mines first shows the timber mine. | — |
| D-058 | While an improvement is announced, one sign over the roof carries name, count and improvement; the name label and the rising "+n" stay away. Of several new parts the first is named; the message below the picture says more. | Labels, numbers and signs covered each other and the building that is being converted. | — |
| D-059 | At night a group of lamps brightens its place at most as much as two of them; warning lights high up light nothing below. | More lamps per stage would burn the place white. | A stylised light, no photometry. |

## TASK-003a Retrospective audit (2026-12-29)
| ID | Decision | Reason | Limit |
|---|---|---|---|
| D-041 | Ore lumps are equal core spheres of radius 0.064 tiles from the shaft to the furnace; the drawn outline (facets, vein, colour, rotation by id) stays inside that sphere. Slide gate: the plate opens under one lump at rest; while it is away the other lumps of the hopper are carried at the level of the plate. A lump that hangs on friction alone for 0.25 s in the open outlet is shaken loose by a knocker: it slides without friction until it is out (stylisation, no model part; K-046). A lump caught under others lets one it touches follow; the plate opens only when the charging hopper has room for that one too. Two fast lumps that turn round each other are kept apart so that the straight way between two steps cuts at most 0.0005. Lumps that touch come to rest together; a lump wakes as soon as what it lies on has moved. A guide plate in the foot of the hopper (model 006.2) leads every lump in front of the spoon. | Two lumps of radius 0.067 or more do not fit between the side walls of the tub as built (inner width 0.264). A single plate under a heap cannot meter one lump; a second gate or feeder would be a new machine. | The trace of TASK-002a no longer holds (`tests/baseline/mine-trace-003a.json`). The carried lumps have no real support for the time the plate is open (see K-046). |
| D-042 | The ram waits for the cage landed on the keps and the open bank gate and is home before the cage leaves. | It stood in the travel envelope of the cage during the first and last 0.04 tiles (K-038). | The mine cycle is about 1.9 s longer; less ore is raised (K-059). |
| D-043 | The conveyor rises 16.2 instead of 10.5 degrees; its head stands above the charging hopper, the hopper sits 0.06 lower. Hopper and ore are painted before the conveyor head. | Head pulley, return strand, one idler and the last legs stood inside the hopper (0.69 x 0.50 x 0.30 tiles). | Belt speed settings unchanged; the belt is 0.05 tiles longer. |
| D-044 | People, lamps and carried things are painted in the slot of the building that covers them, found by a ray test against the plan of solids. | They were painted after every building. | One slot per building, not per wall. |
| D-045 | Hose fittings moved and curve shapes changed, lengths kept, so that both hoses bend at 4 diameters or more over the whole tilt. | K-036. 4 diameters is a design target of this animation, not a claim of industrial compliance. | — |
| D-046 | Object registry (`registry/`, [[OBJECT_REGISTRY]]) is permanent; IDs are minted once and never reassigned. | Reviewer brief TASK-003a. | Outside the level-40 mine most dimensions are still marked unknown (K-060). |
| D-047 | Long simulation suites spread their independent runs over several processes (`tests/lib/par.js`). Same runs, same length, same limits. | Test time. | Frame-time checks must still run alone. |

## TASK-003 Mine (2026-12-29)
| ID | Decision | Reason | Limit |
|---|---|---|---|
| D-033 | The level-40 mine is a pre-rendered pack: fixed building, one depth-correct occluder layer per moving group, sprites, tilt frames, face-on textures; the renderer follows the manifest's recipe in order. | Correct occlusion of every moving part without sorting 800 objects at run time; movable parts are never baked into fixed layers. | Baked light (K-033); 25 layers cost raster time (K-031). |
| D-034 | Motor and gearbox moved in y at stage index 2 only (3.95 → 3.88, 4.15 → 4.065). | The 005 gear casing passed through the drum flange. | Other stages unchanged. |
| D-035 | Pack at 2× the 1024 canvas, WebP q90 (428 KB). | Sharp at 300 % on a phone (scale ≈ 1.64); 1.5× is larger than 2×, 1× blurs. | File budget exceeded (K-030, owner decision). |
| D-036 | New mechanisms ride on the approved phase timing; the item event trace stays bit-identical to 38258b2. Only an emergency stop during winding differs (brake applies; restart 20 steps later). | Approved behaviour of belt, furnace, loading bay must not shift. | Some mechanical compromises stay (K-037, K-038). |
| D-037 | Ropes, rope turns, hoses, ore and belt furniture are drawn by the game from simulation helpers at `call` steps of the recipe, not rendered. | Their shape depends on continuous state; connection to the parts can be tested. | Flat colours. |
| D-038 | `S.restage(k)` changes the mine stage in the running simulation; `stage=` keeps recreating it. | Transitions 39/40 and 59/60 without reset. | Mine only. |
| D-039 | Other mine stages are not redrawn in this task; they receive the new mechanism through the shared blueprint drawing. | Scope is levels 40–59. | K-041. |
| D-040 | Structure in front of the cage window and hopper was changed instead of the obstruction limits. | Limits of 005 stay (45/20/30 %). | K-043. |

## TASK-002 Loading bay (2026-12-28)
| ID | Decision | Reason | Limit |
|---|---|---|---|
| D-017 | One geometry module (`mech/loadbay.js`) for mechanism pose, world drawing, blueprint and tests. | Visible tips must be the actual grip points; a test must measure what is drawn. | Boxes only (K-018). |
| D-018 | Depth order per part: pairwise "wholly behind / beside / below" on world boxes, topological sort, depth as fallback; two explicit rules for interlocking parts (jaw / held ingot, fork / jaw head). | A whole-object switch cannot be right when a column is nearer than the cab and the cab nearer than the stack. | About 95 units; ordering 0.2 ms, whole bay +0.5–1.0 ms per frame (K-019). |
| D-019 | Geometry errors are fixed at the source: lane 0.25 further out, columns re-spaced, bracing in bay 2, gable portal to the eaves, near rail +0.2. | 43 real penetrations measured. | Site plan changed slightly. |
| D-020 | Double-girder crane, trolley between the girders, tong length 0.56, jaw opening 0.09. | Needed hook height to lift open tongs over a stack on the carrier at every stage; narrow jaws pass the stanchions. | — |
| D-021 | Ingots have two lifting notches per long side; toes hold the lowest ingot of a four-high stack from below. | The claws need a real surface; "gripped" must be visible without a colour signal. | Notch 0.08 × 0.05 × 0.032. |
| D-022 | After release the tongs rise clear above the stack and leave towards the hall before anything else moves; the bridge enters the carrier only in the lane of the place. | Open jaws swept through the placed stack. | Cycle about 11 s longer (K-016). |
| D-023 | Restraint: two keeper bars of constant length on fixed hinges, seated at one tall latch post, locking pin as "locked" sign. Bars close only after the tongs have left. | Old bar changed length and crossed the stack. | Simplified hardware (K-022). |
| D-024 | No green or other status colour on tongs or bars in the normal view. | "Use solid materials and contact cues consistent with the world." | — |
| D-025 | Flat-colour test view and `#next=load` exist only behind test switches; the normal start is unchanged. | Evidence independent of simulation flags; quick review. | — |
| D-026 | Tests tied to a moment of the cycle were moved in time, not in criterion (camera production window, closed-hall probe). | The cycle is longer; the checks must still see the sale and the crane inside. | Documented as V7/V8 in [[CURRENT_TASK]]. |
| D-027 | (002a) Both places 0.50 towards the tail (-0.92 / -0.08), stop 0.50 forward; crane targets unchanged. | Shield-clear limit is a shift of 0.38; 0.50 is the first studied value with margin; larger shifts gain nothing. Cab, shield, bed, axles, length kept. | Unchanged places (2 % visible); 0.30/0.40 (no margin); 0.60/0.70 (no gain, less tail margin); shortening or opening the shield (forbidden). |
| D-028 | (002a) Posts refitted individually; keeper bars raised to 0.655 / 0.695 with one keeper shoe each; bar A hinged inboard. | Stowed low bars stood in front of the lowest ingot (stack 1 at 24 %). A raised bar needs a shoe to hold the stack. | Bars stowed across the bed (overhang into the crane corridor); lift-and-swing stow; removing the bars. |
| D-029 | (002a) Draw order: wheel box ends at the wheel-arch height; lifting beam and pivot pin are behind clevis and jaws by rule. | Removed two real ordering loops. Rules follow geometry; the order check verifies them. No layer override. | Sort fallback (hid the first stack in some frames). |
| D-030 | (002a) Visibility is measured as visible / reference pixels of two named surfaces in the normal player view; limit 50 %; control on the previous layout. Marker and "draw only" switches exist only behind test flags (`ui.bayMark`, `ui.bayOnly`). | A numeric, repeatable statement of "can be seen"; the baseline must fail. | Geometry-only ray tests (do not see drawing-order faults). |
| D-031 | (002a) `globalThis.EF_TRUCK_FIX` lets tests build other carrier layouts; the page never sets it. | Layout study and controls without a second code path. | Copies of old builds for each candidate. |
| D-032 | (002a) Stock spacing 0.70 → 0.63. | The swinging empty tongs cut the runway column at the fourth stock position (stage 5). Motion values must stay. | Moving the runway; damping the swing (motion change). |

## TASK-001 Camera (2026-12-28)
| ID | Decision | Reason | Limit |
|---|---|---|---|
| D-001 | Zoom and pan replace the fixed camera of brief 005 (owner-approved change, package 006). Projection stays 2:1, no rotation. | Inspection of every later asset needs a close view. | — |
| D-002 | The camera is "zoom z + shift t" applied on top of the fitted 100 % view (`screen = base·z + t`). | One formula for drawing, hit test and caches; the 100 % view stays exactly the 005 picture. | — |
| D-003 | Controller (`camera.js`) is pure logic without DOM. | Same code in tests and page; reusable for the game screen later. | — |
| D-004 | Ground cache: permanent 100 % copy + one detail copy at zoom levels ×1.26 (shown scaled down only) + one exact copy at rest. | No black frame, no enlargement at rest, bounded memory: 2 × 4 canvases of 1.7 × screen size. | While the zoom itself is changing the existing copies are scaled; the sharp copy arrives after a pause of 90 ms (build ≈ 15–40 ms in slices). |
| D-005 | Moving objects, machines, people, weather are drawn as vector shapes at the live scale every frame. | Always sharp, no per-object cache needed yet. | Cost grows with the area a shape covers at 300 %. |
| D-006 | Selection: convex hulls of projected parts (roof planes, walls, machines, footprints, apron); the part nearest to the camera wins. No nearest-centre rule. | Requirement; correct on overlaps. | Hulls are slightly generous around lattice structures (headframe). |
| D-007 | Inspected building: during a pinch the one between the fingers; after a pinch on open ground none until the user pans, taps a button or double taps; otherwise the one in the middle of the screen, kept while it stays around the middle. | "Zoom into empty terrain must not open an unrelated building", but buttons and panning must still be able to inspect. | — |
| D-008 | Transition: fade driven by zoom through a 2 % backlash filter. Zooming in 150 → 175 %, zooming out 171 → 146 %. | Hysteresis without a timer; the picture depends only on the fingers. | The label can read "Übergang" down to 146 % on the way out. |
| D-009 | Reduced motion: no camera animation; roof changes in one cut (open at 165 %, close at 155 %). | Accessibility. | — |
| D-010 | Only the roof and the two camera-facing walls fade; a drawn knee-high cut edge remains. Back walls, structure, machines, people, lamps stay. Ground shadows always show the whole building. | "Only remove layers obstructing the selected building"; no floating roof, no detached shadow. | The interior is lit like the exterior (no separate interior light yet). |
| D-011 | The furnace does not open: it has no interior asset yet. The status line says "Außenansicht". | No placeholder interior; the 006 illustrative vessel is explicitly not validated. | Backlog TASK-004. |
| D-012 | LOW keeps its every-second-frame drawing; DPR caps per profile unchanged. | "Maintain existing quality profiles." | LOW is not a true 30 fps cap on 90/120 Hz screens (backlog TASK-014). |

### Added in correction round 001a
| ID | Decision | Reason | Limit |
|---|---|---|---|
| D-013 | Hard zoom limit 100–300 % in every pointer event; no elastic over-zoom. Replaces the soft limit of the first delivery. | Review 001a: the requirement is a range, and the settle animation moved the picture after release. | No "rubber band" feedback at the limit. |
| D-014 | Any change of canvas size or camera mode ends the running gesture (`cancelAll` / `disable`) on the page clock. | A gesture cannot be continued meaningfully across a rotation; the click guard must always run out. | The user has to put the fingers down again after rotating. |
| D-015 | Scaled ground copies lose smoothing only while moving and only when frames are slower than 24 ms (LOW 42 ms). | Measured: smoothing is the dominant cost while zoomed in the software rasteriser; fast devices must not lose quality. | Slightly coarse ground during movement on slow devices. |
| D-016 | Cache build slice = 15 % of the measured frame interval, 5–12 ms (LOW from 3 ms); ×1.5 at rest. Stale builds are dropped immediately. | A slow device must still get a sharp copy; a fast one must not lose frames to it. | — |
