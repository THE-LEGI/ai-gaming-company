# ALPHA 11D: regression (2027-01-01 UTC)

## 1. Full run
`node dev/select-tests.mjs --all --slow --run`: **108 run, 107 passed, 1 failed, 0 not run, RESULT: FAIL.** No threshold was changed.
The run began before `identity:preview` was registered (suite 109); it was run by itself: 7 of 7 passed.
Report files that module tests rewrite while running were restored.

## 2. The failed suite: `alpha10:save.browser`
"the old works stands still: no lift, no trucks, no ore": the stop flag was off. Cause: the bridge sets `stop` for the locked steelworks,
and the world page set it again from the weather in every frame. The check passed before only when it looked between two frames; the
10G.1 page shows the same flag (`stop` false, checked with the same probe). The lift did not move there either (speed 0, ore off), so
nothing was seen. Fixed in `alpha10/build.py` (the locked works stays stopped); the check is unchanged. Control: with the lock held off
in a test, the lift moves; locked, it stands.

## 3. After the fix
All 13 suites of the Alpha 10G page (the only page the fix changes): **13 run, 13 passed**.
After that, household titles with three names got commas (`village.js`); a new line in `people.browser` failed before the change
and the suite passes after it.

## 4. Lines of the full run

```
PASS sim.test 0s
PASS tub.check 155s
PASS gates.check 45s
PASS audit.flow 41s
PASS smelter.check 57s
PASS mine.check 560s
PASS physics.check 554s
PASS loading.check 1700s
PASS registry.check 45s
PASS audit.world 39s
PASS audit.world.play 48s
PASS audit.landscape 308s
PASS camera.check 698s
PASS vessel.browser 28s
PASS hall.browser 30s
PASS furnace.browser 125s
PASS inside.browser 356s
PASS panning.browser 97s
PASS depot.browser 218s
PASS mine.browser 114s
PASS progress.browser 110s
PASS upgrade.browser 21s
PASS landscape.browser 135s
PASS land.browser 56s
PASS biomes.browser 250s
PASS lod.browser 237s
PASS progress.ui.browser 694s
PASS lod.check 1s
PASS ui.check 2s
PASS store.check 0s
PASS same.check 37s
PASS preview.check 2s
PASS progress.check 0s
PASS contracts.check 1s
PASS company.check 2s
PASS income.check 5s
PASS max.check 1s
PASS landscape.check 5s
PASS landscape.ui.check 1s
PASS land.check 2s
PASS procgen 50s
PASS regionalart 57s
PASS lod.unit 42s
PASS economy:all 48s
PASS settlements:all 208s
PASS settlement-world:world 4s
PASS settlement-world:countries 48s
PASS settlement-world:faults 72s
PASS world-expansion:check 65s
PASS world-expansion:faults 62s
PASS world-expansion:compat 10s
PASS trade:check 46s
PASS trade:region 35s
PASS trade:faults 1s
PASS trade:countries 1683s
PASS early-industry:check 82s
PASS early-industry:regress 0s
PASS early-industry:scale 0s
PASS visual-study:check 24s
PASS check 0s
PASS progress.ui.check 1s
PASS browser 192s
PASS company.browser 57s
PASS contracts.browser 179s
PASS design.browser 299s
PASS explore.browser 441s
PASS gameplay 264s
PASS river.browser 38s
PASS world-expansion:migrate 3s
PASS trade:preview 111s
PASS settlement-world:preview 21s
PASS tests:mine.browser 165s
PASS gates.browser 293s
PASS mechanism.check 31s
PASS audit.legacy 285s
PASS structure.check 7s
PASS world.check 496s
PASS visual.check 64s
PASS camera.regression 0s
PASS early-industry:continuity 1s
PASS early-industry:figure 0s
PASS procgen.browser 24s
PASS lod.preview 51s
PASS upgrade.browser@320x568 27s
PASS upgrade.browser@360x640 26s
PASS upgrade.browser@360x740 25s
PASS framework 8s
PASS route 0s
PASS early-industry:variants 0s
PASS world-logic-audit:check 0s
PASS alpha10:game.check 19s
FAIL alpha10:save.browser 89s  FAIL the old works stands still: no lift, no trucks, no ore
PASS alpha10:play.browser 59s
PASS alpha10:play.browser.arid 16s
PASS alpha10:world.browser 293s
PASS early-industry:environment 0s
PASS settlement-world:resources 4s
PASS trade:land 65s
PASS world-expansion:audit 268s
PASS alpha10:logic.browser 373s
PASS alpha10:journey.check 177s
PASS alpha10:ground.check 82s
PASS identity:check 0s
PASS alpha10:clock.check 0s
PASS alpha10:residents.check 18s
PASS alpha10:start.browser 27s
PASS alpha10:people.browser 26s
PASS alpha10:daylight.browser 29s
```

## 5. Lines of the run after the fix

```
PASS alpha10:game.check 15s
PASS alpha10:save.browser 82s
PASS alpha10:play.browser 49s
PASS alpha10:play.browser.arid 11s
PASS alpha10:world.browser 272s
PASS alpha10:logic.browser 355s
PASS alpha10:journey.check 157s
PASS alpha10:ground.check 74s
PASS alpha10:clock.check 0s
PASS alpha10:residents.check 16s
PASS alpha10:start.browser 25s
PASS alpha10:people.browser 24s
PASS alpha10:daylight.browser 29s
```
