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
| K-003 | In the test browser, continuous pinch/pan at STANDARD and HIGH has p95 33 ms and p99 33–50 ms (100 % view: 16.8 ms). With 4× CPU throttle the zoomed views run at roughly 67–100 ms median against 50–83 ms at 100 % (run-to-run spread about ±30 %). Investigated in 001a: script time is not the cause; see [[CURRENT_TASK]]. | Possible stutter on slow phones while zoomed; unmeasured on a phone. | TASK-014 |
| K-004 | The furnace has no interior; it stays closed at every zoom. | Inspection shows only its exterior. | TASK-004 |
| K-005 | Interiors use the outside light; rain, snow and fog are drawn over an opened hall. | Weather appears to fall into the opened building. | TASK-008, TASK-005 |
| K-006 | Selection hulls around open lattice structures (headframe, runway posts) are filled shapes. | A tap through the gaps of the headframe selects the mine. | accepted for now |
| K-007 | The near runway bracing is drawn over the truck cab in the loading bay (already in 005, more visible at 250 %). | Wrong depth order in one place. | TASK-002 |
| K-008 | Maximum zoom is 300 % of the fitted view; on wide landscape screens the fitted view is smaller, so parts are smaller there at 300 %. | Less detail in landscape. | review decision |
| K-009 | The menu's fixed test views (005) switch the camera off. | No zoom inside a test view. | removed when test views go |
| K-010 | LOW draws every second display frame; on a 90/120 Hz screen that is not 30 fps. | Profile is not a fixed cap. | TASK-014 |
| K-011 | After rotating the phone during a gesture the fingers must be lifted and put down again (by design, D-014). | One extra touch. | review decision |
| K-012 | On a slow device a sharp copy can be dropped several times during long continuous panning before one fits (measured: 1 finished, 5 dropped in 5.5 s at 4× throttle). | Ground stays scaled longer while panning without pause. | TASK-014 |
