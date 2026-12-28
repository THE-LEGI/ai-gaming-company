# Visual Prototype 003 – Technical foundation and mechanical realism

Consolidated report. Date: 2026-12-28. Author: Claude (development).
Scope: the standalone prototype `Games/Game-001/Prototypes/Visual-001` only. The published game (latest release
`endless-factory-v8.1`), its economy and its saves were not touched. No release, no cost, no new permission, no new dependency.

**Status of the look: not approved. Owner's rating 50 of 100.** This prototype does not try to raise that rating with the
current pictures. It removes a rendering fault, fixes the geometry for good, designs the production chain mechanically and
gives ChatGPT exact templates and a validator, so that the next pictures can be right the first time.

Handover ZIP (self-contained): `dist/EndlessFactory-Visual-003-Handover.zip`. Its `README_FIRST.md` explains everything in it.

---

## Priority 1 – Rendering stability (black frames)

**Finding.** Setting the size of a canvas empties it. The prototype changed the canvas size in three situations and did not
draw again before the browser showed the picture:

| Situation | Where | Result before the fix |
|---|---|---|
| Automatic resolution change (when frames are slow or fast again) | `perf.tune()` was called at the end of the frame, **after** the scene had been drawn; it called `layout()` → `scene.resize()` | one empty picture each time, for 17 to 100 ms depending on the frame rate |
| Observation mode on / off | `set.watch()` → `layout()` | one empty picture |
| Screen resized or turned | resize observers run after the frame's drawing | one empty picture |

An empty canvas shows the dark background of the factory area (`#33523a`), which reads as a dark or black flash.

**Verification** (`tests/visual.check.js`, section 2b; method: after every frame the middle pixel of the canvas is read at the
moment the browser is about to show it). Phone-sized page, HIGH profile, CPU slowed four times:

| | Size changes | Empty pictures shown |
|---|---|---|
| Before the fix | 7 (3 automatic at 7.1, 11.5, 15.7 s; 2 observation mode; 2 screen size) | 6 |
| After the fix | 7 | **0** |

**Fix.** `layout()` now draws the scene again immediately after every size change (`src/ui.js`). In addition the automatic
resolution no longer swings for ever: after it was raised and had to be lowered again, it stays low (`src/perf.js`).

**What is not proven.** The four frames the owner recorded (about 13.0, 19.1, 23.4, 29.7 s) are 6.1, 4.3 and 6.3 s apart. The
automatic resolution waits 4 s after lowering and 8 s after raising, so changes 4 s or more apart fit that pattern, and a
slow phone triggers them. This makes the found cause likely. It is not proven, because the recording and the phone were
not available here. The earlier demo video (`docs/demo-v2.mp4`, 25 pictures per second) contains no dark frame; a flash of one frame can be missed
at that capture rate. Not investigated because not reproducible here: loss of the graphics layer by the phone's browser,
and effects of the screen recorder itself.

**Test for the owner:** watch the preview for one minute. If a black flash still appears, switch on "Messwerte im Bild" and note
whether the value after "Auflösung ×" changes at that moment.

## Priority 2 – Geometry

**Permanent coordinate system** (`handover/GEOMETRY.json`, section `projection`): 2:1 dimetric = orthographic camera turned 45°
and looking down 30°. Tile 40 x 20 design pixels (120 x 60 in source pictures); x to the lower right, y to the lower left, z up.

One inconsistency was removed: the prototype drew one tile of height as 22 design pixels. A real camera at that angle gives
24.495 (20 x sqrt(1.5)). With 22, heights were 10 % short and pictures rendered from 3D or measured from real proportions could
never fit. The constant now lives in one place (`src/iso.js`); code-drawn buildings are 11 % taller as a result.

**Belt line test** (`handover/diagnostics/belt-line-A-ports-vs-B-plots.jpg`, switch `#geo=plots` in the address):

| | A: pictures placed by their connection places | B: pictures on their plots, belt line moved to the viewer |
|---|---|---|
| Belt meets outlet and intake | yes | yes |
| Simulation coordinates | unchanged | unchanged (the scene's belt line differs from the planned one by about 1.05 tiles) |
| Casting place | free, cooling bed has 4 tiles | **hidden behind the warehouse roof; cooling bed squeezed to about 1 tile** |
| Mine and furnace relative to the yard | 1.05 tiles further back | on the plots |

**Decision: neither as a permanent solution.** B is worse (the arch and the pour, the most attractive process step, disappear
behind the warehouse). A works but is a placement workaround. The permanent solution is to correct the registration **in the
assets**: the templates put the outlet of the mine, the intake of the furnace and the table end of the warehouse exactly on the
planned transport lines, so new pictures need no offset at all.

**Workarounds removed:** the hand-set offsets (`OFF = [-1.05, -1.05]`), the hand-set casting line (`BX = 9.14`) and the hand-set
belt ends. The current S3 v2 pictures are now placed by computation from their own connection places (mine -1.086 / -1.053,
furnace -0.706 / -1.056 tiles). **Workarounds that remain** until new pictures arrive: that computed placement, and the
self-measured clip shapes for portal, hopper and intake.

## Priority 3 – Mechanical design

The complete process (25 steps from the shaft to the sale) is specified in `handover/ANIMATION_SPEC.md` and runs as an animated
wireframe in `handover/mechanism-preview.html` (also in the preview: gear → "Mechanik als Bauplan ansehen";
recording: `handover/mechanism-preview.mp4`).

* Mine: cage with a loaded tub rises in the shaft, both sheaves turn exactly with the rope, the counterweight sinks; the tub rolls
  onto a tippler, tips; lumps slide down a chute into the hopper; a gate feeds the belt at irregular intervals.
* Furnace: lumps fall off the belt into a charging hopper; a bucket elevator lifts them to a hatch in the roof; the furnace heats,
  melts 4 lumps into one ingot, taps through a runner into a mould; a chain of 8 moulds carries the ingots towards the viewer
  while they cool from yellow to grey; the last mould tips onto a roller table.
* Warehouse: ingots queue on the roller table; a bridge crane with a swinging hook stacks them in an ordered grid (64 places);
  a truck is called when a load is ready, is loaded stack by stack, dips on its springs, drives off; the sale is counted then.
* Back-pressure: a full warehouse stops every machine upstream in order, with its load in place; everything restarts when a
  truck comes.

**Test** (`tests/mechanism.check.js`, 12 runs = stages 1, 3, 5 x 4 speeds, at least 18 simulated minutes each): material balance
error 0 lumps in every run; no store over its capacity; stock reaches 64 when no truck comes and everything upstream stops;
production restarts; "stop production" halts everything. The test found three faults in my first version (a rounding loss when
filling a mould, a crane swing of more than 34°, a belt that could never restart after a blockage); all three are fixed.

**Limits, stated plainly:**
* This chain is **not yet in the painted scene.** The current pictures have no shaft, tippler, elevator, mould chain or crane
  runway, and the assignment forbids further replacement artwork. The scene keeps the Prototype 002 animations until the first
  template-based pictures arrive.
* The mechanical layout is my proposal. It is physically coherent but has not been reviewed by ChatGPT or the owner.
* The crane's swing is shown at a quarter of its physical size; ingots and ore are drawn about twice life size.

## Priority 4 – Asset templates for ChatGPT

Generated by `tools/handover/build.js` from `tools/handover/geometry.js`:

* 45 building templates (3 buildings x stages 1, 20, 40, 60, 80 x annotated template / clean guide / mask guide), each as SVG and
  transparent PNG, canvas 1024 x 1024, plot corner at pixel (512, 440).
* 16 part templates (wheel, cage, tub, bucket, belt, moulds, ingot, crane, truck, ore, worker), a site plan and a scale chart.
* `GEOMETRY.json`: projection and formulas, world layout, and per building and stage: footprint, envelope (maximum expansion
  boundary) as tiles and as pixel polygon, volumes with layer, connection places in tiles, pixels and world coordinates,
  movement paths and pivots, keep-open zones with allowed cover, allowed edge directions, masks, tolerances.
* `ASSET_MANIFEST.json`: 124 files with name, canvas, anchor, format, content, maker and status.

Connection places are identical in all five stages of a building; only heights grow.

## Priority 5 and items 6 to 13

| Item | Result | Where |
|---|---|---|
| 5 Quality control | Everything stayed inside the prototype. No further replacement artwork was made (the grey test pictures in `tools/selftest` are validator fixtures, never loaded by the game). Unresolved issues: `KNOWN_ISSUES.md`. | – |
| 6 Future expansion | Compatibility prepared, nothing implemented. One limit stated: painted shading has a fixed sun direction. | `ARCHITECTURE.md` |
| 7 Animation quality | Techniques reviewed; rules decided: fixed step, speed ramps, real gravity, exact couplings, physical secondary motion, five states, representative batches. Maintenance and construction animations, wind: planned, not designed. | `ANIMATION_SPEC.md` |
| 8 Visual consistency | Technical style guide with projection, scale table, light, materials, texture density, layers, masks, stage themes. | `ART_DIRECTION.md`, `templates/site/scale-chart.png` |
| 9 Graphics pipeline | Six techniques compared. Recommendation: Canvas 2D stays; layered sprites; rigid parts moved by code; sprite sheets only for the worker; 3D-rendered base pictures as plan B. No engine change. A measurable rule for reconsidering WebGL. | `GRAPHICS_PIPELINE.md` |
| 10 Performance | Budgets per profile; measured values labelled as desktop simulation; memory estimate; phone procedure. | `PERFORMANCE_BUDGET.md` |
| 11 Asset validation | `validate_assets.py`: size, alpha, stray pixels, fringe, edge directions, envelope, keep-open zones, layer slits, masks, connection places, ground joins, wheel centring; overlays; self-test passes (good fixture 0 failures, bad fixture fails as intended). Run on the current pictures: 8 of 42 checks fail. | `tools/`, `diagnostics/validation-S3-v2/` |
| 12 ChatGPT handover | Self-contained ZIP with all requested files. | `dist/EndlessFactory-Visual-003-Handover.zip` |
| 13 Development principles | One source of geometry, generated artefacts, tests for each part, no dependency, offline. | `ARCHITECTURE.md` |

## Tests run for this report

| Test | Result |
|---|---|
| `node --test tests/sim.test.js` | 8 of 8 pass (simulation unchanged) |
| `node tests/visual.check.js pictures measure` | passed: six screen sizes, menu, purchase with rebuild, switch painted / code-drawn, card texts, tap, observation mode, **0 empty pictures in 7 size changes**, mechanism preview opens and runs, offline, no storage, no network |
| `node tests/mechanism.check.js` | passed, 12 runs |
| `python3 handover/tools/validate_assets.py --selftest` | passed (with and without OpenCV) |

Prototype file: `dist/EndlessFactory-Visual-001.html`, 391 KB. Layout share of the factory picture: 51 % at 412 x 915, 47 % at
360 x 740, 40 % at 360 x 640, 33 % at 320 x 568 (unchanged). Performance table: `handover/PERFORMANCE_BUDGET.md`.

## What was looked at by eye

Level 40 by day, painted and code-drawn, after the geometry change; the four hand-over close-ups (mine to belt, belt to furnace,
casting, bed to warehouse); the mine, furnace and warehouse templates of stage 3, the mine of stage 5, the furnace of stage 1, a
mask guide, the site plan, the validator fixtures; the mechanism preview at two moments. Not looked at again after the change:
night, rain, snow, sunset, mixed levels (the test produced the pictures in `docs/screenshots/v3/` and found no error, but I did
not view each one).

## Open decisions

1. **Templates:** does ChatGPT accept the mechanical layout (positions of shaft, tippler, hopper, elevator, arch, mould chain,
   roller table, crane, truck lane)? Changes are made in `tools/handover/geometry.js` and everything is regenerated.
2. **Source of the pictures:** paint on the templates (A) or paint over 3D-rendered base pictures (B)? Proposal: try A with the
   mine at stage 3; switch to B if it fails the validator twice.
3. **Height scale:** the code-drawn buildings are now 11 % taller. Accept, or keep 22 and give up the match with a real camera
   (not recommended).

## Pending owner validation

Phone test on Galaxy A52 5G / A54 5G: black frames gone or not; picture rate with pictures and code-drawn; "Auflösung ×";
layout; whether the mechanism preview is understandable and convincing.
