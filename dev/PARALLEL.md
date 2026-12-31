# Parallel sessions: shared instructions and task state

Extends `V/docs/PARALLEL_DEVELOPMENT.md`; does not replace it.

## Getting the framework (first time and every update)
It lives on `feature/dev-framework-1.0`, which is `main` plus framework files only. Until the owner approves it into `main`, merge it into your own branch:

    git fetch origin feature/dev-framework-1.0
    git merge -m "Merge development framework [skip ci]" FETCH_HEAD

Cloud clones are shallow: if git refuses to merge "unrelated histories" or cannot find a baseline commit, run `git fetch --unshallow origin` once and repeat.

## Who writes what
| File | Writer |
|---|---|
| `CLAUDE.md`, `.claude/rules/`, `dev/*.mjs`, `dev/tests/`, `dev/test-map.json`, `dev/PROJECT_STATE.json`, `dev/DECISIONS.md` | claude1 |
| `dev/tasks/<owner>.json`, `dev/checkpoints/<owner>.md` | that owner only |

A change wanted in another one's file is named in the report as an integration request.

## Task state across branches
`node dev/tasks.mjs [all|ready|blocked|deps <id>]` fetches the feature branches and reads each owner's file from the branch named in `PROJECT_STATE.json`. Use this default for parallel work. Every owner is labelled:

| Label | Meaning |
|---|---|
| REMOTE | fetched just now |
| CACHED | `--offline`: as of the last fetch |
| STALE | the fetch failed, or a newer file of this owner is on another branch |
| LOCAL | this checkout's copy (`--local`, or no file on the named branch) |
| MISSING | no file at all |

Only `accepted` satisfies a dependency, and only from REMOTE information. `review` means delivered. Missing information never counts as approval. `PROBLEM:` lines name duplicate ids, unknown dependencies, cycles and foreign owners.

Statuses: `planned`, `ready`, `active` (or `in_progress`), `blocked`, `review`, `accepted`, `unconfirmed`. A developer sets `accepted` only after the owner said so.

## After a task
Set `status`, `result` (commit) and `blockers` in your own file and push your branch. A new branch name goes into your report, so that claude1 updates `taskRef`.

## Test results
`node dev/select-tests.mjs --base <baseline> --run` ends with one of:

| RESULT | Meaning | Exit |
|---|---|---|
| PASS | every recommended suite ran and passed | 0 |
| NO_TEST_REQUIRED | only documents or pictures changed | 0 |
| FAIL | a suite failed or is missing, or a protected path changed | 1 |
| INCOMPLETE | something is unverified: unknown file, slow suite left out, part skipped, script that no suite runs, nothing run | 3 |

`INCOMPLETE` is normal during development: say in your report what was not verified. Do not call it passed. Protected paths are compared with `origin/main` in every mode.

## Claude Code loading
`CLAUDE.md` loads at session start when this repository is the session's working directory and the checked-out branch contains it. Otherwise read `CLAUDE.md` and the rule of your area yourself.
