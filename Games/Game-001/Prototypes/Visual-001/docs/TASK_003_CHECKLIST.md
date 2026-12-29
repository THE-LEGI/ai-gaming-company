---
title: "TASK-003 — requirement checklist"
tags: [endless-factory, checklist]
---
# TASK-003 checklist

Legend: DONE = implemented and tested; PART = implemented with a stated limit; OPEN = not done. Evidence is headless desktop only.

| # | Requirement | State | Evidence / limit |
|---|---|---|---|
| 0 | Record approval of TASK-002 incl. 002a, archive note, update backlog, one active task | DONE | `TASK_002_LOADING.md`, `MASTER_BACKLOG.md` |
| 0 | Extended loading matrix (stages 2 and 4) kept in regression | DONE | `loading.check.js` 5 × 4, 65 checks |
| A | Rebuilt S3 mine at levels 40–59, normal and inspection view | DONE | world page, videos |
| A | Same live state for world, blueprint, miniature | DONE / n.a. | no miniature exists |
| A | Other buildings and stages intact | PART | other mine stages show the new mechanism as lines (K-041); other buildings pixel-identical to the build before the renderer change |
| A | 39/40 and 59/60 without reset | DONE | `mine.browser.md`, `mine-check.md` 12–14 |
| A | No separate animation clock | DONE | 0 changed pixels with the simulation standing |
| 1 | Audit against the 004 design file, inventory, rebuild through scripts | DONE | `design_004.json`, `INVENTORY.json`, model 006 |
| 2 | Back/front layers, separate moving parts, no movable replicas baked | DONE | pack, motion test 0 intersections |
| 2 | Inventory of export/extra; reconcile manifest | PART | 53 delivery names in `export/FILES.json`; two ore entries without file (K-035); ten new part masters not yet in `ASSET_MANIFEST.json` |
| 3 | Registration ≤ 3 px at source scale; 005 ceilings 45/20/30 % | DONE | 0.000 / ≤ 1.80 / ≤ 1.24 px; 44.17 / 13.39 / 5.23 + 19.87 % |
| 4 | Motor, gearbox, brake, drum, paired ropes; wind-on/off, wraps, guide travel | DONE | `mine-check.md` 16; inspection video |
| 4 | Visible flexible coupling | OPEN | hidden by the casing (K-034) |
| 4 | Sheave rotation matches rope through acceleration, braking, reversal | DONE | monitors, browser rotation check |
| 4 | Cage and counterweight on guides; no roof/deck/brace clipping | DONE | monitors, mesh motion test |
| 5 | Tub through bank gate, ram, tipping, discharge, return, gate closure | PART | K-038 |
| 5 | Cylinder about true pivots; hoses continuous, ends fixed | PART | bend radius tight (K-036) |
| 5 | Ring beam / cylinder, spoon / gate, cradle / floor clearances | DONE | monitors (0.112, 0.105, 0.0165 tiles) |
| 5 | Material identity through chute, hopper, gate, belt; no instant handover across gaps | PART | every lump once, none lost; overlap and re-slotting remain (K-037) |
| 5 | Guards, tensioner, return path, scraper | DONE | belt furniture, level 40 only |
| 5 | Stop, restart, back-pressure | DONE | `mine-check.md` 8–11, browser |
| 6 | Provisional colours, readable steel, joints, feet, access, accents, contact shading | PART | provisional art; baked light (K-033) |
| 6 | Day, sunset, night, rain, snow | DONE | `conditions-100-300.jpg` |
| 6 | Clean front/back/assembled sheet | DONE | `reference/` |
| 7 | Rendered positions at matched times, 100/250/300 %, normal and reduced motion | DONE | browser test |
| 7 | Videos: full cycle, slow reversal, gate, tip, discharge | DONE | four videos |
| 7 | Speeds, stopped loaded belt, blocked hopper, restart, mixed stages, camera motion, repeated inspection | DONE | browser test |
| 7 | Fault controls: wrong rotation, detached rope, drift > 3 px, clipping, duplicated loads | DONE | 5 render faults, 10 simulation faults |
| 7 | Export self-test and existing suites | DONE | section D |
| 7 | Frame intervals, render work, startup, size, memory before/after | DONE | section E; two budgets exceeded (K-030, K-031) |
| 7 | Desktop and phone evidence separate | DONE | no phone evidence exists |
| 7 | Offline HTML in both packed views | DONE | browser test (world page); packed app page checked after extraction |
| 8 | One ZIP < 30,000,000 bytes, CRC, extracted launch, counts, SHA-256 | DONE | `.sha256` beside the ZIP, pack log |
