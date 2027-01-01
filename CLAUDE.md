# Endless Factory: instructions for every development session

Android idle game about a factory. This repository is **public**. The published game is in `Games/Game-001/Development`; new work happens in the prototype `Games/Game-001/Prototypes/Visual-001/` (called `V/` below).

## Start of a session
1. Read your recovery summary `dev/checkpoints/<owner>.md`, if it exists, and check branch and working tree.
2. `node dev/tasks.mjs` fetches the branches and shows tasks, sources and blockers. Branch heads and ownership: `dev/PROJECT_STATE.json`.
3. Read only what your task needs. The files named below are **not** loaded automatically.

## Boundaries (permanent)
- Never change or publish the released game, its signing, release workflow (`.github/`), production saves or economy without the owner's explicit approval.
- Never commit to `main`, merge, open a pull request or make a release unless the owner asks for it.
- One branch per assignment, started from the exact commit the assignment names. Never force-push, reset or change another session's branch or working directory.
- Write only in the directories your task lists as writable. A change needed elsewhere goes into your report as an integration request.
- Public repository: no secrets, keys, personal data, commercial or business plans, or private review material.
- No paid services, purchased assets, external accounts, tracking, or new runtime dependencies without approval.
- Commit subjects end with `[skip ci]`. No ZIP files; GitHub is the source of truth.
- Never relax a test threshold silently. Report old value, new value, measurement, reason and remaining risk.
- Say what was tested and what was not. Desktop emulation is not a phone test.

## How to work
- About 80 % of the playable experience before polishing. Nothing broken to get there.
- Anything visible follows the approved art direction in `V/docs/art-direction/` (README, P, Q).
- Use existing code and documents; do not repeat an investigation that is already written down.
- Search first, read line ranges, use `git diff`. Keep long logs in files and read the summary.
- Focused tests while developing (`node dev/select-tests.mjs --base <commit> --run`), the full regression once the work is stable. `RESULT: INCOMPLETE` is not a pass: report what stays unverified.
- Do not spawn subagents automatically, only for a clear need; no repeated polling.
- Claim no saving in usage or tokens that was not measured.
- Before stopping or when the context gets long, update your recovery summary (format: `dev/CHECKPOINT.md`).
- Messages to the owner: short plain German, ending with their next step. Reports for review: one complete English text block.

## Project map (`V/`)
| Path | Content | Owner |
|---|---|---|
| `tools/handover/` | game page, renderer, simulation (`mech/`), world (`world/`) | integration (claude1) |
| `alpha0*/` | playable review pages and their tests | integration (claude1) |
| `tests/`, `registry/`, `tools/registry/`, `docs/` | checks, object register, shared documents | integration (claude1) |
| `tools/economy`, `tools/settlements`, `tools/settlement-world`, `tools/world-expansion`, `tools/trade` | economy, settlements, land | claude2 |
| `tools/early-industry`, `tools/visual-study`, `tools/world-logic-audit` | buildings, figures and visual studies | claude3 |

## Rules by area
Read the file of the area before you edit there.

| Area | Rules |
|---|---|
| Main application and integration | `.claude/rules/integration.md` |
| Economy and settlements | `.claude/rules/economy.md` |
| Graphics and animation | `.claude/rules/graphics.md` |
| World generation and rendering | `.claude/rules/world.md` |
| Testing | `.claude/rules/testing.md` |

## More documents (open when needed)
- `dev/DECISIONS.md`: confirmed game design decisions and open proposals.
- `V/docs/GAME_VISION.md`: approved design direction, not a list of features.
- `V/docs/DEVELOPMENT_WORKFLOW.md`, `V/docs/PARALLEL_DEVELOPMENT.md`: workflow and ownership.
- `V/docs/CURRENT_TASK.md`, `V/docs/KNOWN_ISSUES.md`, `V/docs/DESIGN_DECISIONS.md`.
- `dev/PARALLEL.md`: how sessions get the shared instructions and task state.

Some of these documents exist only on the newest feature branches until `main` is updated; read them with `git show origin/<branch>:<path>`.
