---
title: "TASK-002a — checklist"
tags: [endless-factory]
---
# TASK-002a — checklist against the brief

Legend: done = implemented and measured · partial · not done. All measurements: simulation or headless desktop Chromium, **not a phone**.

| # | Requirement | State | Evidence |
|---|---|---|---|
| 1 | Keep the extra ~11 s; motion values unchanged; no economy delay | done | no motion value edited; cycle 0.9–1.2 s shorter only through geometry |
| 2 | Camera system preserved | done | camera 93/93, regression 7/7 |
| 3 | Cab and full heat shield kept; nothing hidden, shrunk or faded; no x-ray, no layer override, no zoom-dependent size | done | `setdown-before-after-*.jpg`; order check 0.04 % |
| 4 | Compare unchanged, 0.50, 0.60, 0.70 and smaller shifts in a fixture | done | `geometry-study.log/.jpg` (0, 0.30, 0.40, 0.50, 0.60, 0.70, chosen) |
| 5 | Stop compensated; heading, lane, barrier, runway, axles, reach, departure verified | done | clearance matrix, world check, 100 % sequence |
| 6 | Posts, pivots, latch, spacers refitted individually; stowed and closing states | done | bar checks in `loading-check.log`; clearances |
| 7 | Support under every layer; axle reactions or documented estimate; no implausible pitch | done (estimate) | check "secured load", "static estimate of the axle loads" |
| 8 | Matched event frames, player view, no overlay; separate annotated comparison | done | `setdown-before-after-250/300.jpg`, `setdown-annotated-300.jpg` |
| 9 | Rendered visibility regression, instance pass through the real drawing order, reference masks, clipped targets rejected, numerator/denominator/time | done | `tests/loading.visibility.js`, `visibility.log` |
| 10 | ≥ 50 % lower side (approach–support–opening), ≥ 50 % near toe (opening, early lift), 250 % and 300 %, both stacks, ≥ 30 Hz | done (57–59 % / 100 %, 60 Hz) | `visibility.log` |
| 11 | Baseline fails the check | done (2 %) | control check, `visibility.log` |
| 12 | 100 % sequence reads as one | done by picture and video; no numeric measure | `sequence-100-*.jpg`, `demo-task-002a-loading-normal-100.mp4` |
| 13 | 320×568 and 412×915, night, rain, roof open/closed, LOW and STANDARD | done (error-free drawing, pictures) | 120 views; `conditions-002a.jpg` |
| 14 | `#next=load` works; normal start unchanged | done | checks; `quick-start.jpg` |
| 15 | Clearances 0.010 / 0.005, support, 350 °C, stable IDs, grip before lift, one sale of eight, partial load, interrupted lift, fault controls | done | `loading-check.log` |
| 16 | Full 3 × 4 matrix | done (stages 1, 3, 5 × speeds 0–3); stages 2 and 4 skipped | `loading-check.log` |
| 17 | Timing limit 1.5 against the original benchmark; cost against ed337bb; repeated; render time separate from display intervals; failed runs kept | done | 1.27 / 1.03; `loading-check-first-run-with-3-failures.log` |
| 18 | Existing suites | done | `suites.log` |
| 19 | Uncut normal-speed cycle, slow close-ups | done | three videos |
| 20 | Private planning notes not in repository or package | done | — |
| 21 | Phone test | **not done** | owner |
