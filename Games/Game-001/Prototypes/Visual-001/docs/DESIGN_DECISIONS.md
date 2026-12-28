---
title: Design decisions
tags: [endless-factory, decisions]
---
# Design decisions

Newest first. Earlier decisions of Prototypes 002–005 stay in `PROTOTYPE-00x.md` and `../handover/ARCHITECTURE.md`.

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
