# Handover to ChatGPT — TASK 001 Camera, zoom and inspection

Status: READY FOR REVIEW. Nothing else was started. Base: Prototype 005 (`2ea754e`). Published game 8.1, saves, signing, release path, economy: untouched. No release, no cost, no new dependency, Canvas 2D kept.

## Open
- Offline page: `handover/world-preview.html` (single file). Same page inside the app: `dist/EndlessFactory-Visual-001.html` → menu → "Ganze Welt ansehen".
- Video 52 s: `handover/demo-task-001-camera.mp4`
- Sheets: `handover/diagnostics/task-001/thresholds_depot.jpg`, `thresholds_mine.jpg`, `thresholds_furnace.jpg` (100/149/150/162/175/176/220/300 %), `conditions.jpg` (rain, snow, night, stages 1/2/4/5)
- Tests: `tests/camera.check.js` → `handover/diagnostics/camera-check.log` (84 checks, all pass), timings `camera-perf.json`
- Docs (Obsidian Markdown, `docs/`): DEVELOPMENT_WORKFLOW, MASTER_BACKLOG (16 tasks), CURRENT_TASK, DESIGN_DECISIONS, QUALITY_STANDARDS, KNOWN_ISSUES, CHANGELOG

## What was built
- `tools/handover/world/camera.js` (new, no DOM): camera = zoom z (1…3) + shift on top of the fitted 100 % view. Pinch solves the camera so the picture point at the finger midpoint stays there. One-finger pan when zoomed, clamped so the picture always fills the screen. Third finger ignored; lifted finger continues as pan without a jump; pointer cancel, lost capture and page hide end the gesture cleanly. Double tap on a building: focus (fit zoom ≥ 190 %), again: previous camera. +/−/reset buttons (48 px, labelled), keys + − 0, wheel, `aria-live` status line. Clicks are blocked during a gesture and 0.4 s after.
- Selection (`scene.js pick()`): convex hulls of projected roof planes, visible walls, machines (headframe, hopper, tippler, elevator, caster, runway, roller table), footprints and loading apron; nearest part wins. Otherwise road / water / vegetation / terrain. No nearest-centre rule. During a pinch the inspected building is the one between the fingers; a pinch on open ground selects none and stays so until pan, button or double tap.
- Transition: opening value from the zoom through a 2 % backlash filter: zooming in 150 → 175 %, zooming out 171 → 146 %. Only roof and the two camera-facing walls of the selected building fade; a knee-high cut edge is drawn; ground shadow stays that of the whole building. Reduced motion: one cut (open 165 %, close 155 %), no camera animation.
- Cache (`render.js`): permanent 100 % ground copy + detail copy at levels ×1.26 (only ever scaled down) + exact-zoom copy at rest (1:1). Built in 3–5 ms slices, stale builds dropped, canvases pooled. Machines, vehicles, people, weather are vectors at live scale. Camera code never calls simulation setup.
- Deviation from package 006, on purpose: no CSS scaling of the canvas, no synchronous rebuild on release, zoom-out is live, furnace interior from 006 not taken (illustrative, not validated) → furnace stays closed (TASK-004).

## Measured (headless desktop Chromium, synthetic multi-touch — NOT a phone)
- Anchor error slow pinch 0.000 px; rapid pinch (4 events) same end state; zoom limits exact.
- Dark/missing pixels in sampled frames of all pinch tests: 0.00 %.
- 68 s including one complete truck loading with continuous camera work vs control run: simulation state identical every second; 1 sale booking; setup called once.
- 4 s continuous pinch: 1 detail build; six zoom cycles: 0 new canvases.
- Rotation portrait→landscape→portrait at 220 %: centre moved 0.00 tiles, target kept. Quality change keeps the view.
- Frame interval median/p95/p99 ms, STANDARD 618×1373: before 16.7/16.8/16.8 · after 100 % 16.7/16.8/16.8 · continuous pinch 16.7/33.4/50.0 · pan at 300 % 16.7/33.3/49.9 · interior 240 % 16.7/16.8/16.8. 4× CPU throttle: before 50/67/83 · 100 % 50/100/117 · pinch 83/117/133 · pan 67/100/117 · interior 67/117/133. Script draw time 2.5–3.7 ms in all modes at full speed. Full table incl. LOW/HIGH in the log.
- Earlier suites unchanged: physics 40, world 69, mechanism 17, visual, simulation 8 — all pass.

## Remaining defects (full list: `docs/KNOWN_ISSUES.md`)
1. No phone test; gesture feel on A52/A54 unknown.
2. Ground is a scaled copy while the zoom changes; sharp copy ≈ 0.1–0.2 s after the fingers pause.
3. Zoomed frame times above (p95 33 ms, throttled 67–83 ms median) — software rasteriser, phone unmeasured.
4. Furnace does not open (no interior asset).
5. Interiors use outside light; rain/snow/fog are drawn over an opened hall.
6. Lattice structures are filled hulls for selection.
7. Near runway bracing drawn over the truck cab (005 defect, now more visible) → TASK-002.
8. 300 % is relative to the fitted view; smaller on landscape screens.
9. Fixed test views of 005 switch the camera off.
10. LOW is "every second frame", not a 30 fps cap.

## Asked of the review
- Approve or list corrections for TASK-001.
- Decide thresholds if different: fade 150–175 %, focus zoom, 300 % definition in landscape.
- Choose the next task from `docs/MASTER_BACKLOG.md` (proposal: TASK-002 loading bay depth order and grip).
