# Alpha 09A.1: full regression (development framework 1.1)

`node dev/select-tests.mjs --all --slow --run` on the sources of commit `753f568`, suites one after another on an otherwise idle
machine (about 2 hours). Output: `regression-run.log`.

| Status | What |
|---|---|
| PASS | 66 of the 67 suites present on this branch |
| FAIL, then PASS | `mine.browser`: the test list passed it the outer playable page, it needs the world page (timeout; `failed-mine.browser-wrong-argument.log`). Command corrected in `dev/test-map.json`, then the suite alone passed (`regression-mine.browser-rerun.log`). No source of the game changed. |
| PASS (extra) | `upgrade.browser` also at 320x568, 360x640 and 360x740 (the list runs one size) |
| INCOMPLETE: not tested | 23 suites of economy, settlements, land, trade, early industry and visual studies: those modules are not on this branch |

The run itself therefore ended with `RESULT: FAIL`; only the one suite was repeated. All desktop Chromium; no phone test.
