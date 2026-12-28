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
| K-002 | While the zoom is changing, the ground is a scaled copy; the sharp copy follows about 0.1–0.2 s after the fingers pause. Machines, people and vehicles are always sharp. | A short soft phase of the ground during fast zoom. | TASK-014 if the phone shows a need |
| K-003 | In the test browser, continuous pinch/pan at STANDARD and HIGH has p95 33 ms and p99 50 ms (100 % view: 16.8 ms). With 4× CPU throttle the zoomed views run at 67–83 ms median against 50 ms at 100 %. | Possible stutter on slow phones while zoomed; unmeasured on a phone. | TASK-014 |
| K-004 | The furnace has no interior; it stays closed at every zoom. | Inspection shows only its exterior. | TASK-004 |
| K-005 | Interiors use the outside light; rain, snow and fog are drawn over an opened hall. | Weather appears to fall into the opened building. | TASK-008, TASK-005 |
| K-006 | Selection hulls around open lattice structures (headframe, runway posts) are filled shapes. | A tap through the gaps of the headframe selects the mine. | accepted for now |
| K-007 | The near runway bracing is drawn over the truck cab in the loading bay (already in 005, more visible at 250 %). | Wrong depth order in one place. | TASK-002 |
| K-008 | Maximum zoom is 300 % of the fitted view; on wide landscape screens the fitted view is smaller, so parts are smaller there at 300 %. | Less detail in landscape. | review decision |
| K-009 | The menu's fixed test views (005) switch the camera off. | No zoom inside a test view. | removed when test views go |
| K-010 | LOW draws every second display frame; on a 90/120 Hz screen that is not 30 fps. | Profile is not a fixed cap. | TASK-014 |
