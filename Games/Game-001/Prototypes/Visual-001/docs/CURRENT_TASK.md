---
title: "TASK 001 — Camera, zoom and inspection system"
id: TASK-001
priority: P0
status: READY FOR REVIEW
approval: pending (owner, ChatGPT)
dependencies: none (builds on Prototype 005, commit 2ea754e)
tags: [endless-factory, task]
---
# TASK 001 — Camera, zoom and inspection system

Status: **READY FOR REVIEW** · Approval: **pending** · Next task: not started (see [[MASTER_BACKLOG]])

References: ChatGPT package 006 (`Factory-006.html`, `START_HERE.md`, `controls.js`) as technical reference. Only its camera and inspection points are implemented here; the rest is in the backlog.

## A · What existed
- Fixed camera only (`render.js fit()`); the 005 brief forbade pan and zoom.
- A manual switch "Schnitt / Geschlossen" opened **every** hall at once.
- One ground picture per view; any change of scale threw it away and rebuilt it.
- Reference 006: CSS scaling during the gesture (blurred), synchronous rebuild on release, zoom-out only on release, building chosen by nearest centre (opens a building over open ground), no cancel handling.

## B · Defects found (existing code and reference)
| # | Defect | State |
|---|---|---|
| 1 | No zoom, no pan | fixed |
| 2 | Building chosen by nearest centre (reference) | fixed: projected geometry |
| 3 | Blurred picture while zooming, full rebuild on release (reference) | fixed: two cached copies, built in slices |
| 4 | All buildings opened together | fixed: only the selected one |
| 5 | Hard switch between closed and open | fixed: 150–175 % fade with hysteresis |
| 6 | Third finger, cancelled gesture, lifted finger not handled (reference) | fixed |
| 7 | Gesture could end as a press on a control | fixed: clicks blocked during and 0.4 s after a gesture |
| 8 | Ground shadow of a building changed with the cut switch (roof "missing" in shadow) | fixed: shadow always of the whole building |
| 9 | Quality change or rotation lost the view | fixed: zoom, target and centre are kept |

## C · Techniques used
- Anchor zoom: the camera is solved so that the picture point under the pinch midpoint stays under it (map/CAD viewers).
- Tile-pyramid idea reduced to two levels: a 100 % copy that always covers the screen, plus one detail copy at the next zoom level (×1.26 steps) that is only ever scaled down; at rest one more copy at exactly the shown zoom, drawn 1:1.
- Time-sliced builds (3–5 ms per frame), stale builds dropped, canvases reused from a pool.
- Hit test on convex hulls of the projected parts, nearest part wins (painter's depth).
- Backlash filter on the zoom value for hysteresis; reduced motion uses one cut with a dead band.

## D · Acceptance criteria and E/F results
Measured by `tests/camera.check.js` (84 checks, all pass; log: `../handover/diagnostics/camera-check.log`). Real two- and three-finger touch events are sent through the browser's debugging interface. Headless desktop Chromium — **not a phone**.

| # | Criterion | Result |
|---|---|---|
| 1 | Fixed 2:1 projection, no rotation | camera has only zoom and shift; no angle exists in the code |
| 2 | Zoom range exactly 100–300 % | pinch, buttons, keys clamp to 100 % and 300 %; over-pinch settles back to 300 % |
| 3 | Point under the fingers preserved, error < 1 px | 0.000 px (slow pinch, 60 steps); rapid pinch (4 events) same end state |
| 4 | Accurate two-finger handling | third finger ignored; lifting one finger continues as pan with no jump; cancel leaves a valid camera |
| 5 | One-finger pan while zoomed, 1:1 | exact; first 6 px arm the pan so nothing jumps |
| 6 | Smooth boundary | picture always fills the screen; stops at the site edge and follows at once when the finger turns back |
| 7 | Double tap focus / return | focus zoom fits the building (≥ 190 %); second double tap restores the previous camera |
| 8 | Accessible buttons, reset | +, −, reset: real buttons, 48 px, spoken names, keys + − 0, status line with `aria-live` |
| 9 | Orientation change | portrait → landscape → portrait: zoom and target kept, centre moved 0.00 tiles |
| 10 | No unintended presses | gestures ending on menu or zoom buttons: 0 presses |
| 11 | Selection from geometry | roofs, visible walls, apron, headframe, caster, footprints: correct in all 5 stages; road, water, trees (80), open ground (≈240 points) select nothing; overlaps: nearer building wins |
| 12 | Open ground opens nothing | pinch on meadow and double tap on water/road/meadow: no target, all buildings closed |
| 13 | 100–149 % exterior, 150–175 % gradual, > 175 % interior, hysteresis | opening value at 100 / 120 / 149 / 160 / 170 / 180 %: 0 / 0 / 0 / 0.35 / 0.90 / 1; ±1.2 % finger tremor at 150, 162, 175 %: no flicker; zoom-out fades 171 → 146 % |
| 14 | Only the selected building opens | furnace roof colour unchanged next to the open warehouse; negative control proves the probe sees an opened roof |
| 15 | Smooth restore | roof colour after zoom-out equals before (difference < 3 of 255) |
| 16 | Sharp picture | after the gesture the ground comes from a copy at or above the shown zoom, at rest 1:1 |
| 17 | No black frame | 0.00 % dark or missing pixels in every sampled frame of all pinch tests; weather and night: picture complete in every frame |
| 18 | No full regeneration per gesture | 4 s continuous pinch: 1 detail build; six zoom cycles: 0 new canvases |
| 19 | Production untouched | 68 s through a complete truck loading with constant camera work is identical second by second to a run without camera work; one sale booking; simulation set up once |
| 20 | Scenarios | truck loading, ore discharge, casting, rain, snow, fog, night, cloudy night, background during pinch, reduced motion, six screen sizes, rapid switching, all five stages |
| 21 | Earlier tests still pass | physics 40, world 69, mechanism 17, visual, simulation 8 |

### Performance comparison (frame interval median / p95 / p99 in ms)
| Quality | CPU | Before (005) | After, 100 % | Continuous pinch | Pan at 300 % | Interior 240 % |
|---|---|---|---|---|---|---|
| LOW | full | 33.3 / 33.4 / 33.4 | 33.3 / 33.4 / 33.4 | 33.3 / 33.4 / 33.4 | 33.3 / 33.4 / 33.4 | 33.3 / 33.4 / 33.4 |
| STANDARD | full | 16.7 / 16.8 / 16.8 | 16.7 / 16.8 / 16.8 | 16.7 / 33.4 / 50.0 | 16.7 / 33.3 / 49.9 | 16.7 / 16.8 / 16.8 |
| HIGH | full | 16.7 / 16.7 / 16.8 | 16.7 / 16.8 / 16.8 | 16.7 / 33.4 / 50.0 | 16.7 / 33.4 / 50.0 | 16.7 / 33.3 / 33.4 |
| LOW | 4× slower | 50 / 67 / 83 | 50 / 83 / 83 | 67 / 100 / 117 | 50 / 67 / 83 | 50 / 67 / 83 |
| STANDARD | 4× slower | 50 / 67 / 83 | 50 / 100 / 117 | 83 / 117 / 133 | 67 / 100 / 117 | 67 / 117 / 133 |
| HIGH | 4× slower | 50 / 83 / 100 | 50 / 67 / 67 | 83 / 100 / 100 | 67 / 117 / 150 | 83 / 133 / 183 |

Script time for drawing stays 2.5–3.7 ms per frame (full speed) in every mode; the extra time while zoomed is spent by the test browser's software rasteriser on larger shapes and scaled copies. A phone GPU behaves differently; this is unmeasured.

## H · Review evidence
| What | File |
|---|---|
| Offline page | `../handover/world-preview.html` (also inside `../dist/EndlessFactory-Visual-001.html`) |
| Video (52 s) | `../handover/demo-task-001-camera.mp4` |
| Zoom thresholds 100/149/150/162/175/176/220/300 % | `../handover/diagnostics/task-001/thresholds_depot.jpg`, `thresholds_mine.jpg`, `thresholds_furnace.jpg` |
| Rain, snow, night, stages 1/2/4/5 at 220 % | `../handover/diagnostics/task-001/conditions.jpg` |
| Test log and timing table | `../handover/diagnostics/camera-check.log`, `camera-perf.json` |
| ZIP | `../dist/EndlessFactory-Task-001-Camera.zip` |

## Supporting changes outside the camera (purpose and scope)
- `scene.js` hall and engine house: the roof and near walls take a transparency value instead of the on/off switch. Geometry and art unchanged.
- `render.js`: ground cache split into the two copies; static building shadows no longer depend on the cut state.
- `page.src.html`: the "Schnitt" button is replaced by the zoom controls. The hash option `cut=0/1` still forces all buildings closed/open for tests.
- Test views in the menu (fixed close-ups from 005) remain; the camera is off while one of them is shown.

## Remaining defects of this task
See [[KNOWN_ISSUES]] section TASK-001.

## Files
`tools/handover/world/camera.js` (new) · `render.js` · `scene.js` · `page.src.html` · `tools/handover/build.js` · `tests/camera.check.js` (new) · `tests/baseline/world-preview-005.html` (timing baseline)
