---
title: "ALPHA 08C — integration and playable review build"
id: ALPHA-08C
status: READY FOR REVIEW
approval: assigned 2026-12-30
dependencies: ALPHA-08A (641bcc3), ALPHA-08B.1 (55e7ae0), ALPHA-08D.1 (ab665bc); base bf36916
tags: [endless-factory, task, alpha]
---
# ALPHA 08C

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

Next: the owner tries the page on the phone; review by owner and ChatGPT; merge into `main` after approval. Alpha 09 (furnace interior) is not started.

Previous work: [[TASK_003_MINE]], `HANDOVER_TASK_003A.md`. TASK-003b is paused, K-046 stays open; its unfinished, untested changes are kept in `wip/task-003b-unfinished.patch` (not applied).
