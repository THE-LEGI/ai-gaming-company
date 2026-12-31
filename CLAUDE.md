# Endless Factory: instructions for every development session

Android idle game about a factory. This repository is **public**. The published game is in `Games/Game-001/Development`; new work happens in the prototype `Games/Game-001/Prototypes/Visual-001/` (called `V/` below).

## Start of a session
1. `git fetch origin '+refs/heads/feature/*:refs/remotes/origin/feature/*'` (a plain fetch may bring only `main`) and check the branch and working tree you are on.
2. `node dev/tasks.mjs` shows the tasks, what is ready and what is blocked. Verified commits and ownership: `dev/PROJECT_STATE.json`.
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
- Use existing code and documents; do not repeat an investigation that is already written down.
- Search first, read line ranges, use `git diff`. Keep long logs in files and read the summary.
- Focused tests while developing (`node dev/select-tests.mjs`), the full regression once the work is stable.
- No subagents or repeated polling without a clear need.
- Before stopping or when the context gets long, write a checkpoint (`dev/CHECKPOINT.md`).
- Messages to the owner: short plain German, ending with their next step. Reports for review: one complete English text block.

## Project map (`V/`)
| Path | Content | Owner |
|---|---|---|
| `tools/handover/` | game page, renderer, simulation (`mech/`), world (`world/`) | integration (claude1) |
| `alpha0*/` | playable review pages and their tests | integration (claude1) |
| `tests/`, `registry/`, `tools/registry/`, `docs/` | checks, object register, shared documents | integration (claude1) |
| `tools/economy`, `tools/settlements`, `tools/settlement-world`, `tools/world-expansion`, `tools/trade` | economy, settlements, land | claude2 |
| `tools/early-industry`, `tools/visual-study` | buildings, figures and visual studies | claude3 |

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
- `V/docs/GAME_VISION.md`: approved design direction, not a list of features.
- `V/docs/DEVELOPMENT_WORKFLOW.md`, `V/docs/PARALLEL_DEVELOPMENT.md`: workflow and ownership.
- `V/docs/CURRENT_TASK.md`, `V/docs/KNOWN_ISSUES.md`, `V/docs/DESIGN_DECISIONS.md`.
- `dev/PARALLEL.md`: how sessions get the shared instructions and task state.

Some of these documents exist only on the newest feature branches until `main` is updated; read them with `git show origin/<branch>:<path>`.
