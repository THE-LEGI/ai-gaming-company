# Parallel sessions: shared instructions and task state

Extends `V/docs/PARALLEL_DEVELOPMENT.md`; does not replace it.

## Getting the framework
It lives on `feature/dev-framework-1.0`, which is `main` plus these files only. Until the owner approves it into `main`, merge it once into your own branch:

    git fetch origin feature/dev-framework-1.0
    git merge --no-edit origin/feature/dev-framework-1.0

This adds new files only; it brings no unfinished feature work. A later framework change is taken the same way.

## Who writes what
| File | Writer |
|---|---|
| `CLAUDE.md`, `.claude/rules/`, `dev/*.mjs`, `dev/test-map.json`, `dev/PROJECT_STATE.json` | claude1 (integration) |
| `dev/tasks/claude1.json` | claude1 |
| `dev/tasks/claude2.json` | claude2 |
| `dev/tasks/claude3.json` | claude3 |

Nobody edits another developer's task file. A change wanted in a shared file is named in the report.

## Seeing the others' state without merging
Each developer keeps the own task file up to date on the own feature branch and pushes it. `PROJECT_STATE.json` names that branch. `node dev/tasks.mjs --refs` reads each file from there (`git show`), after `git fetch origin`.

## Updating after a task
In your own task file set `status`, `result` (commit) and `blockers`. Integration moves verified facts into `PROJECT_STATE.json`.

## Claude Code loading
`CLAUDE.md` loads at session start when this repository is the session's working directory; path rules load when a matching file is read with the file tools. A session that attached the repository later reads `CLAUDE.md` and the rule of its area itself.
