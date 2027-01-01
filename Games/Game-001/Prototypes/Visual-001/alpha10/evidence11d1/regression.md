# ALPHA 11D.1: full regression

`node dev/select-tests.mjs --all --slow --run` on `1c0edb3`, 2027-01-01 18:23 to 22:19 UTC, 4-core desktop, Chromium. Not a phone.

**113 suites: 111 passed in the run, 2 failed in it and passed when run again alone.** 0 not run.

| failed in the run | what happened | alone |
|---|---|---|
| `loading.check` | `page.waitForFunction: Timeout 30000ms exceeded` while a page was opened. Other browser checks (ALPHA 12 I4) ran on the same machine at that time. | passed, 1534 s |
| `explore.browser` | "the way back leads to the factory": the button was still shown 1.5 s after the tap, at the second screen size. No other check ran beside it. Cause not found (K-144). | passed, 393 s |

Both check the Alpha 09A page and its mechanics; 11D.1 changed no file of `alpha09/`, `tools/handover/` or `tests/`.

## All suites of the run
| result | suite | seconds |
|---|---|---|
| PASS | `sim.test` | 0 |
| PASS | `tub.check` | 141 |
| PASS | `gates.check` | 42 |
| PASS | `audit.flow` | 39 |
| PASS | `smelter.check` | 54 |
| PASS | `mine.check` | 610 |
| PASS | `physics.check` | 639 |
| FAIL | `loading.check` | 1601 |
| PASS | `registry.check` | 49 |
| PASS | `audit.world` | 45 |
| PASS | `audit.world.play` | 51 |
| PASS | `audit.landscape` | 318 |
| PASS | `camera.check` | 709 |
| PASS | `vessel.browser` | 28 |
| PASS | `hall.browser` | 30 |
| PASS | `furnace.browser` | 130 |
| PASS | `inside.browser` | 439 |
| PASS | `panning.browser` | 138 |
| PASS | `depot.browser` | 266 |
| PASS | `mine.browser` | 137 |
| PASS | `progress.browser` | 135 |
| PASS | `upgrade.browser` | 26 |
| PASS | `landscape.browser` | 171 |
| PASS | `land.browser` | 66 |
| PASS | `biomes.browser` | 274 |
| PASS | `lod.browser` | 252 |
| PASS | `progress.ui.browser` | 781 |
| PASS | `lod.check` | 1 |
| PASS | `ui.check` | 2 |
| PASS | `store.check` | 0 |
| PASS | `same.check` | 47 |
| PASS | `preview.check` | 2 |
| PASS | `progress.check` | 0 |
| PASS | `contracts.check` | 2 |
| PASS | `company.check` | 2 |
| PASS | `income.check` | 6 |
| PASS | `max.check` | 1 |
| PASS | `landscape.check` | 5 |
| PASS | `landscape.ui.check` | 1 |
| PASS | `land.check` | 2 |
| PASS | `procgen` | 59 |
| PASS | `regionalart` | 66 |
| PASS | `lod.unit` | 49 |
| PASS | `economy:all` | 57 |
| PASS | `settlements:all` | 238 |
| PASS | `settlement-world:world` | 5 |
| PASS | `settlement-world:integrity` | 64 |
| PASS | `settlement-world:countries` | 50 |
| PASS | `settlement-world:faults` | 76 |
| PASS | `world-expansion:check` | 65 |
| PASS | `world-expansion:faults` | 66 |
| PASS | `world-expansion:compat` | 10 |
| PASS | `trade:check` | 46 |
| PASS | `trade:rule` | 23 |
| PASS | `trade:region` | 29 |
| PASS | `trade:faults` | 1 |
| PASS | `trade:countries` | 1679 |
| PASS | `early-industry:check` | 84 |
| PASS | `early-industry:regress` | 0 |
| PASS | `early-industry:scale` | 0 |
| PASS | `visual-study:check` | 26 |
| PASS | `check` | 0 |
| PASS | `progress.ui.check` | 1 |
| PASS | `browser` | 199 |
| PASS | `company.browser` | 56 |
| PASS | `contracts.browser` | 158 |
| PASS | `design.browser` | 274 |
| FAIL | `explore.browser` | 164 |
| PASS | `gameplay` | 258 |
| PASS | `river.browser` | 37 |
| PASS | `world-expansion:migrate` | 3 |
| PASS | `trade:preview` | 104 |
| PASS | `settlement-world:preview` | 22 |
| PASS | `tests:mine.browser` | 173 |
| PASS | `gates.browser` | 273 |
| PASS | `mechanism.check` | 25 |
| PASS | `audit.legacy` | 263 |
| PASS | `structure.check` | 7 |
| PASS | `world.check` | 417 |
| PASS | `visual.check` | 59 |
| PASS | `camera.regression` | 0 |
| PASS | `early-industry:continuity` | 1 |
| PASS | `early-industry:figure` | 0 |
| PASS | `procgen.browser` | 19 |
| PASS | `lod.preview` | 42 |
| PASS | `upgrade.browser@320x568` | 23 |
| PASS | `upgrade.browser@360x640` | 24 |
| PASS | `upgrade.browser@360x740` | 23 |
| PASS | `framework` | 6 |
| PASS | `route` | 0 |
| PASS | `early-industry:variants` | 0 |
| PASS | `world-logic-audit:check` | 0 |
| PASS | `alpha10:game.check` | 16 |
| PASS | `alpha10:save.browser` | 82 |
| PASS | `alpha10:play.browser` | 50 |
| PASS | `alpha10:play.browser.arid` | 16 |
| PASS | `alpha10:world.browser` | 273 |
| PASS | `early-industry:environment` | 0 |
| PASS | `settlement-world:resources` | 4 |
| PASS | `trade:land` | 58 |
| PASS | `world-expansion:audit` | 259 |
| PASS | `alpha10:logic.browser` | 362 |
| PASS | `alpha10:journey.check` | 147 |
| PASS | `alpha10:ground.check` | 83 |
| PASS | `identity:check` | 0 |
| PASS | `identity:preview` | 1 |
| PASS | `alpha10:clock.check` | 0 |
| PASS | `alpha10:residents.check` | 18 |
| PASS | `alpha10:start.browser` | 26 |
| PASS | `alpha10:people.browser` | 25 |
| PASS | `alpha10:daylight.browser` | 28 |
| PASS | `alpha10:usability.browser` | 84 |
| PASS | `alpha10:shore.check` | 14 |
