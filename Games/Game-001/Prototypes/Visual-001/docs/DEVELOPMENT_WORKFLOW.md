---
title: Development workflow
status: in force since 2026-12-28 (owner + ChatGPT decision)
tags: [endless-factory, workflow]
---
# Development workflow

Permanent rule set for the visual prototype of Endless Factory. Related notes: [[CURRENT_TASK]] · [[MASTER_BACKLOG]] · [[QUALITY_STANDARDS]] · [[DESIGN_DECISIONS]] · [[KNOWN_ISSUES]] · [[CHANGELOG]]

## Rules
1. One active development task at a time. It is named in [[CURRENT_TASK]].
2. Every other requirement is kept in [[MASTER_BACKLOG]]; nothing is dropped.
3. No unrelated features. No silent simplification. No permanent placeholders in place of unfinished components.
4. Working systems outside the task are not rebuilt. Supporting changes are allowed only when the task needs them directly; purpose and scope are reported in the task note.
5. Modular, reusable architecture; compatible with later expansion.
6. Technical decisions and limits are written down ([[DESIGN_DECISIONS]], [[KNOWN_ISSUES]]).
7. Visual and mechanical correctness come first.
8. Work continues autonomously inside the active task.
9. The next task does not start before owner and ChatGPT have approved the current one.

## Cycle per task
| Step | Work |
|---|---|
| A | Inspect the existing implementation |
| B | List every relevant defect |
| C | Research professional techniques |
| D | Set measurable acceptance criteria |
| E | Implement |
| F | Automated and visual tests |
| G | Correct the defects found |
| H | Provide review evidence |
| I | Update the documentation |
| J | Wait for owner and ChatGPT review; repeat the correction cycle when needed |

## Task record
Each task has: unique ID, priority, dependencies, requirements, acceptance criteria, current status, known defects, test evidence, approval status.

Statuses: `BACKLOG` · `IN DEVELOPMENT` · `TESTING` · `NEEDS CORRECTION` · `READY FOR REVIEW` · `APPROVED` · `BLOCKED`

## Object registry (permanent, since TASK-003a)
Every object has a stable ID in `../registry/`; the rules are in [[OBJECT_REGISTRY]]. Map the objects of an area before changing it; new or changed objects get their record in the same commit. `node tools/registry/build.js --check` and `node tests/registry.check.js` belong to every suite run; the handover carries `registry/COVERAGE.md` and the numbered sheets.

## Test suites (state TASK-003a)
Build first: `node tools/handover/build.js && node tools/build.js`. Suites marked T measure frame times and must run alone on a quiet machine.

| Area | Suites |
|---|---|
| Simulation | `sim.test`, `physics.check`, `mine.check`, `tub.check`, `gates.check`, `audit.flow` |
| Structure and registry | `structure.check` (needs a Python with bpy, `EF_BPY_PYTHON`), `registry.check` |
| Browser | `mechanism.check`, `mine.browser`, `gates.browser`, `audit.world`, `audit.landscape`, `audit.legacy`, `loading.check` T, `world.check` T, `visual.check` T, `camera.check` T, `camera.regression.cjs` |

New placement or motion of an object needs a check with a planted fault. A finding that is not fixed stays in the output of its suite as OPEN and is never counted as passed.

## Project restrictions
Prototype only. No production release. No change to the published economy or saves. No additional cost. No unnecessary runtime dependency. No engine migration without approval. The published game (`Games/Game-001/Development/`), its signing and release path are not touched.

## Earlier specifications (preserved)
`PROTOTYPE-002.md` … `PROTOTYPE-005.md` in this folder and `../handover/*.md` remain the record of the earlier briefs. Their open points are carried into [[MASTER_BACKLOG]].
