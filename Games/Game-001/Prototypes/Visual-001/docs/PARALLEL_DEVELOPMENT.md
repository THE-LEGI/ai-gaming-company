---
title: Parallel development
status: in force since ALPHA 08 (2026-12-30, owner)
tags: [endless-factory, workflow, parallel]
---
# Parallel development

Two or more independent Claude sessions may work on one version at the same time. This note says who owns what, how the parts fit together and who puts them together. It extends [[DEVELOPMENT_WORKFLOW]]; where both speak about branches during a parallel version, this note applies. Related: [[CURRENT_TASK]] · [[OBJECT_REGISTRY]] · [[DESIGN_DECISIONS]]

## Current parallel version
None. ALPHA 08 has been put together by CLAUDE 1 on `feature/alpha08c-integration` (see [[CURRENT_TASK]]); `main` waits for the owner's decision. All paths are below `Games/Game-001/Prototypes/Visual-001/`.

## 1. Common baseline
- Every parallel task names one exact commit. Every session starts from exactly that commit, not from "the newest main".
- Each session works in its own checkout or worktree. No session changes, resets, cleans or discards anything in the working directory of another one.
- `main` stays at the baseline (or moves only by the owner's decision) until the integration is approved.

## 2. Branch ownership
- One branch per session. A session pushes only to its own branch and never commits to `main` during a parallel version.
- No session merges, rebases or force-pushes the branch of another one. Reading it is allowed.
- If creating or publishing a branch is not possible, that is reported before any other way is tried.

## 3. File ownership
- Every path has exactly one owner during the version (table above). A file that both need belongs to the integration owner.
- A session that needs a change in a foreign file describes it in its report ("integration request": file, reason, proposed change) and does not make it.
- Shared documents (`docs/`), the object registry (`registry/`), the build scripts and the playable page `alpha08/EF-Alpha08.html` belong to CLAUDE 1. An external module keeps its documentation, tests and evidence inside its own folder.
- Generated files are never merged by hand. The integration owner builds them again from the merged sources.

## 4. Shared coordinate system and interfaces
- Projection: fixed 2:1 dimetric. `screen = [ox + (x − y)·60·sc, oy + ((x + y)·30 − z·73.485)·sc]`. No rotation.
- World tiles: 1 tile = 2 m; x to the lower right, y to the lower left, z up. The origin is that of the works; plots and lines are in `tools/handover/mech/design.js` and `handover/ports.json`.
- Plain wide country of Alpha 07: `EFLand.plan(...)`, alpine valley, seed 1000. Its interface and its dimensions stay as they are.
- The external generator offers `EFProcGen.generate(config)` and returns plain serialisable data in the same world tiles. It does not draw, does not read the page and does not change `EFLand`.
- Building looks: `EFProgress` (rules, parts lists) and `EFShell` (picture). They read machine counts only and never the landscape.
- Determinism: the same input gives the same output. No clock and no unseeded random number in plans, still pictures and data.

## 5. Integration
1. Both sessions report their final commit and stop.
2. The owner and ChatGPT review the parts and approve the integration.
3. CLAUDE 1 creates an integration branch from the 08A commit and merges the 08B commit there, never directly on `main`.
4. CLAUDE 1 connects the module (behind a switch; the working world stays alpine, seed 1000, until the owner decides otherwise), adds the registry records of the module and builds the playable page.
5. The complete test list of section 6 runs on the merged state. Only then the owner decides about `main` and about his private preview.

## 6. Testing
- Each session tests its own files and shows that everything else is unchanged against the baseline.
- CLAUDE 1 runs the suites of the whole prototype and of the playable page; the module brings a check that runs in Node without a browser.
- A failed run stays in the evidence. A changed expectation is named with its reason. A limit is never relaxed without an explained review.
- New placement or motion of objects needs a check with a planted fault (see [[DEVELOPMENT_WORKFLOW]]).

## 7. Conflicts
- Conflict in files: the owner of the file decides about its content; the other side adapts. Two owners for one file is a planning mistake: stop, report, name one owner.
- Conflict between interfaces: the interface of the baseline applies until both sessions have an agreed change in this note.
- Conflict in the look or in the space (an object of the landscape inside a building or on a route): the works have priority; the landscape gives way.
- A finding in the other session's part is reported, not repaired.
- Content of the other branch is reviewed like any foreign contribution before it is merged: no secrets, no external addresses, no changes outside its folder.

## 8. Rules for future parallel tasks
- A version is split only where the parts have different files and a small, written interface. Otherwise the work stays in one session.
- Before the start the assignment names: baseline commit, sessions and branches, owned paths, interface, integration owner, what must not change.
- The integration owner keeps the table at the top of this note up to date. When the version is integrated, the table moves to the list below.
- No version starts its successor before the integration of the current one is decided.

## Earlier parallel versions
### ALPHA 08
| | ALPHA 08A | ALPHA 08B.1 | ALPHA 08D.1 | ALPHA 08C |
|---|---|---|---|---|
| Session | CLAUDE 1, integration owner | CLAUDE 2 | CLAUDE 2 | CLAUDE 1 |
| Content | building progression, production animation, playable page | procedural countries | regional art for these countries | integration of all three and playable review build |
| Branch | `feature/alpha08a-building-progression` | `feature/alpha08b-world-generation` | `feature/alpha08d-regional-environment`, contains 08B.1 | `feature/alpha08c-integration` |
| Owned | everything except the folders on the right | `tools/handover/world/procgen/` | `tools/handover/world/regionalart/` | everything |
| Commit | `641bcc3cbc8c900c174a157f84555718fb6e68df` | `55e7ae04eb8008f113d84edc8cbe15d661cc2883` | `ab665bc9fdec4b1f0cd344ff86c82303da6afb0f` | merge `722242e`, final commit in [[CURRENT_TASK]] |

Common baseline: `bf369167a22432a84f653b635ca097a8a4a67123` (Alpha 07). What helped: folders without overlap (the merge had no conflict), hooks written down by the author of the module, plain data between generator and drawing, a safe entry that never throws. What the integration had to add outside the modules: giving back kept pictures when a country is left (the modules only ever knew one country per page).
