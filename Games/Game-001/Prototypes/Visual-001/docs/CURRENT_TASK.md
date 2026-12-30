---
title: "ALPHA 08A — building progression and production animation"
id: ALPHA-08A
status: READY FOR REVIEW
approval: submitted for review 2026-12-30
dependencies: ALPHA-07 (accepted as development baseline; alpha07/, commit bf36916)
tags: [endless-factory, task, alpha]
---
# ALPHA 08A

Status: **READY FOR REVIEW** (2026-12-30). Prototype only, nothing published. Branch `feature/alpha08a-building-progression`, started from exactly `bf369167a22432a84f653b635ca097a8a4a67123`. Nothing is merged into `main`; the parallel part ALPHA 08B (procedural landscape) is not integrated. Rules of the parallel work: [[PARALLEL_DEVELOPMENT]].

Deliverable: `alpha08/EF-Alpha08.html`, described in `alpha08/README.md`; screenshots and test output in `alpha08/evidence/`.

| Part | Where |
|---|---|
| Rules: milestones, parts, next improvement, shared pace | `tools/handover/world/progress.js` |
| Picture: conversion, scaffold, sign | `tools/handover/world/shell.js` |
| Names, measures and parts of each building | `tools/handover/world/shell/<building>.parts.js` |
| Drawing of each building | `tools/handover/world/shell/<building>.js` |
| Game page: icons, messages, settings | `alpha08/` |
| Records in the object register | system `looks` (letter B), written from the lists of parts by `tools/registry/looks.js` |

Decisions: D-048 to D-061 in [[DESIGN_DECISIONS]]. Known limits: K-075 and following in [[KNOWN_ISSUES]].

Next: review of 08A and 08B by owner and ChatGPT, then the integration described in [[PARALLEL_DEVELOPMENT]] section 5. Alpha 09 (furnace interior) and Alpha 10 (environment) are not started.

Previous work: [[TASK_003_MINE]], `HANDOVER_TASK_003A.md`. TASK-003b is paused, K-046 stays open; its unfinished, untested changes are kept in `wip/task-003b-unfinished.patch` (not applied).
