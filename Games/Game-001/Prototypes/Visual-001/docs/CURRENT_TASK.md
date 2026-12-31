---
title: "ALPHA 09A.1 — final corrections before integration"
id: ALPHA-09A.1
status: READY FOR REVIEW
approval: assigned 2026-12-31
dependencies: ALPHA-09A (b87901a)
tags: [endless-factory, task, alpha]
---
# ALPHA 09A.1

Status: **READY FOR REVIEW** (2026-12-31). Branch `feature/alpha09a-smelting`, started from `b87901a786ac304def5c0b3bfe8a5dce02bf9656`, development framework 1.1 merged. Prototype only, nothing published, not merged into `main`. **Integration has not been started.**

| Item | Result |
|---|---|
| K-118 camera and inspection | nothing opens or shuts while one finger pans or the picture glides (D-082); `alpha09/panning.browser.cjs`, `alpha09/evidence09a1/measurements.md` |
| K-116 pace test | cause in the test (ground pieces built in slices were kept); fixed, limit unchanged, planted fault |
| K-117 world audit | all 15 were test assumptions; suite `audit.world.play` covers the playable page; new cosmetic K-119 |
| Test review | trace needs both runs complete; thin-part check, light and mouth checks with planted faults |
| For 10G | `INTEGRATION_10G.md` (list only) |

Full regression of the final sources: `alpha09/evidence09a1/regression.md`.

## Before: ALPHA 09A

Status: **READY FOR REVIEW** (2026-12-31). Branch `feature/alpha09a-smelting`, started from `ad2a4aa37a1927d02f3f897ddedc8103f8f6ed98`. Prototype only, nothing published, not merged into `main`.

Evidence: `alpha09/evidence09a/`.

| Part | Where |
|---|---|
| Smelting process and its states | `tools/handover/mech/smelter.js`, `sim.js`, `design.js`; described in [[SMELTER]] |
| Furnace, runner and hall, opening on inspection | `tools/handover/world/smelter/`, `tools/handover/world/shell/furnace.js` |
| Level of detail (09B.1), setting off by default | `tools/handover/world/render.js`, `testland.js` setting |
| Records in the object register | system `smelter` (letter H), written by `tools/registry/smelter.js` |
| Tests, pictures, measurements | `alpha09/`, `alpha09/evidence09a/` |

Decisions: D-076 to D-081 in [[DESIGN_DECISIONS]]. Limits: K-109 and following in [[KNOWN_ISSUES]]. Design direction: [[GAME_VISION]].

Next after delivery: the development framework 1.0 (assigned 2026-12-31). Alpha 10 and Alpha 11 are not started.

## Before: ALPHA 08C (accepted as baseline)


Status: **READY FOR REVIEW** (2026-12-31). Prototype only, nothing published. Branch `feature/alpha08c-integration`, started from exactly `641bcc3cbc8c900c174a157f84555718fb6e68df`; `ab665bc9fdec4b1f0cd344ff86c82303da6afb0f` is merged into it (merge commit `722242e`) and brings `55e7ae04eb8008f113d84edc8cbe15d661cc2883` along. `main` is unchanged at `bf36916` until the owner has approved.

One playable page holds the exploration of Alpha 07, the building progression of 08A, the generated countries of 08B.1 and the regional art of 08D.1. The settings have a section **Testlandschaft** (prototype only) to change between Originalwelt, Alpen, Flachland and Trockengebiet.

Deliverable: `alpha08/EF-Alpha08.html`, described in `alpha08/README.md`; pictures, recording, measurements and test output in `alpha08/evidence08c/`.

| Part | Where |
|---|---|
| Which country is shown, and what happens when it cannot be shown | `tools/handover/world/landscape.js` |
| Exchange of the country in the running picture | `tools/handover/world/render.js` (`setSite`), `landview.js` (`adopt`, `dispose`), `page.src.html` (`setWorld`) |
| Settings, stored choice, messages | `alpha08/testland.js`, `screen.html`, `style.css`, `ui.js`, `bridge.js` |
| Generated countries (08B.1), regional art (08D.1) | `tools/handover/world/procgen/`, `tools/handover/world/regionalart/` |
| One time allowance for prepared pictures | `K.work` in `render.js`; `landview.js`, `mine3d.js`, `shell.js`, `regionalart.js` |
| Records in the object register | system `countries` (letter R), written by `tools/registry/countries.js` |
| Tests | `alpha08/landscape.check.cjs`, `landscape.ui.check.cjs`, `landscape.browser.cjs`, `biomes.browser.cjs`, `upgrade.browser.cjs`, `measure08c.cjs` |

Decisions: D-062 to D-075 in [[DESIGN_DECISIONS]]. Known limits: K-092 and following in [[KNOWN_ISSUES]]. Plan for the levels of detail: [[LOD_ARCHITECTURE]].

Accepted by ChatGPT as development baseline; real-device check and final visual approval pending.

Previous work: [[TASK_003_MINE]], `HANDOVER_TASK_003A.md`. TASK-003b is paused, K-046 stays open; its unfinished, untested changes are kept in `wip/task-003b-unfinished.patch` (not applied).
