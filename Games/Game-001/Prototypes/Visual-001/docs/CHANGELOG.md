---
title: Changelog (prototype)
tags: [endless-factory]
---
# Changelog — visual prototype

The published game has its own versions (latest 8.1) and is not part of this list.

## 2026-12-28 — TASK-001 Camera, zoom and inspection (READY FOR REVIEW)
- New: pinch zoom 100–300 % anchored under the fingers, one-finger pan, double tap focus/return, +/−/reset buttons, keys, status line.
- New: building selection from projected geometry; open ground, road, water and trees select nothing.
- New: roof and near walls of the selected building fade between 150 and 175 % with hysteresis; reduced-motion variant.
- Changed: ground cache keeps a 100 % copy and a detail copy instead of one picture rebuilt on every change of scale.
- Changed: the "Schnitt" button is gone; default view is the closed exterior.
- New: `tests/camera.check.js` (84 checks), video, threshold sheets.
- New: workflow documents ([[DEVELOPMENT_WORKFLOW]], [[MASTER_BACKLOG]], [[CURRENT_TASK]], [[DESIGN_DECISIONS]], [[QUALITY_STANDARDS]], [[KNOWN_ISSUES]]).

## Earlier
| Date | Step | Record |
|---|---|---|
| 2026-12-28 | Prototype 005 — whole world (commit `2ea754e`) | `PROTOTYPE-005.md` |
| 2026-12 | Prototype 004 — mechanics, physics, 3D foundation | `PROTOTYPE-004.md` |
| 2026-12 | Prototype 003 — technical foundation | `PROTOTYPE-003.md` |
| 2026-12 | Prototype 002 — painted asset integration and audit | `PROTOTYPE-002.md`, `ASSET-AUDIT-S3-trial-01.md` |
