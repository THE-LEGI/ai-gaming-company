# Alpha 10G.1 full regression (2027-01-01 UTC)

`node dev/select-tests.mjs --all --slow --run`: **102 run, 101 passed, 1 failed, 0 not run, RESULT: FAIL** (about 3 h, desktop only).
Sources: commit cccc29b. No threshold was changed. Report files that module tests rewrite while running were restored.
The run's build step rewrote `alpha09/EF-Alpha09.html`, `dist/EndlessFactory-Visual-001.html` and `handover/world-preview.html`
(they follow the two shortcuts in `tools/handover`); they are committed with this file. `alpha10/EF-Alpha10G.html` did not change.

## The failed suite: `progress.ui.browser` (Alpha 09 page, K-132)

Part `first`, 412x915, storage 3.5 s late: "another picture was seen first", first against last picture 47 (limit 45).
It is the last step of the suite, so nothing else was skipped apart from that size's closing error and storage asserts.

| Build | Runs of that part and size | Largest difference |
|---|---|---|
| this build | 5, all failed | 46 to 49 |
| baseline `c8d4a46`, before 10G.1 | 5: 4 failed, 1 passed | 44 to 49 |

So 10G.1 did not cause it. First and last picture show the same buildings; they differ in the headframe machinery and the
water. The suite's own comment names a cage passing the headframe (up to 49). It passed in the 10G run; why it did then is
not known. The limit stays.

## All suites

```
PASS sim.test 0s
PASS tub.check 98s
PASS gates.check 30s
PASS audit.flow 26s
PASS smelter.check 36s
PASS mine.check 405s
PASS physics.check 528s
PASS loading.check 1404s
PASS registry.check 33s
PASS audit.world 28s
PASS audit.world.play 34s
PASS audit.landscape 235s
PASS camera.check 571s
PASS vessel.browser 20s
PASS hall.browser 18s
PASS furnace.browser 97s
PASS inside.browser 288s
PASS panning.browser 81s
PASS depot.browser 166s
PASS mine.browser 99s
PASS progress.browser 91s
PASS upgrade.browser 20s
PASS landscape.browser 132s
PASS land.browser 48s
PASS biomes.browser 196s
PASS lod.browser 206s
FAIL progress.ui.browser 616s
PASS lod.check 1s
PASS ui.check 1s
PASS store.check 0s
PASS same.check 27s
PASS preview.check 1s
PASS progress.check 0s
PASS contracts.check 1s
PASS company.check 1s
PASS income.check 4s
PASS max.check 0s
PASS landscape.check 4s
PASS landscape.ui.check 1s
PASS land.check 2s
PASS procgen 47s
PASS regionalart 54s
PASS lod.unit 42s
PASS economy:all 39s
PASS settlements:all 185s
PASS settlement-world:world 4s
PASS settlement-world:countries 38s
PASS settlement-world:faults 72s
PASS world-expansion:check 54s
PASS world-expansion:faults 52s
PASS world-expansion:compat 9s
PASS trade:check 38s
PASS trade:region 27s
PASS trade:faults 1s
PASS trade:countries 1256s
PASS early-industry:check 60s
PASS early-industry:regress 0s
PASS early-industry:scale 0s
PASS visual-study:check 18s
PASS check 0s
PASS progress.ui.check 1s
PASS browser 157s
PASS company.browser 42s
PASS contracts.browser 115s
PASS design.browser 210s
PASS explore.browser 358s
PASS gameplay 212s
PASS river.browser 28s
PASS world-expansion:migrate 2s
PASS trade:preview 74s
PASS settlement-world:preview 18s
PASS tests:mine.browser 123s
PASS gates.browser 196s
PASS mechanism.check 19s
PASS audit.legacy 211s
PASS structure.check 6s
PASS world.check 332s
PASS visual.check 56s
PASS camera.regression 0s
PASS early-industry:continuity 0s
PASS early-industry:figure 0s
PASS procgen.browser 15s
PASS lod.preview 37s
PASS upgrade.browser@320x568 21s
PASS upgrade.browser@360x640 21s
PASS upgrade.browser@360x740 21s
PASS framework 5s
PASS route 0s
PASS early-industry:variants 0s
PASS world-logic-audit:check 0s
PASS alpha10:game.check 14s
PASS alpha10:save.browser 77s
PASS alpha10:play.browser 48s
PASS alpha10:play.browser.arid 10s
PASS alpha10:world.browser 236s
PASS early-industry:environment 0s
PASS settlement-world:resources 3s
PASS trade:land 40s
PASS world-expansion:audit 169s
PASS alpha10:logic.browser 244s
PASS alpha10:journey.check 120s
PASS alpha10:ground.check 57s
```
