# tools/exploration (ALPHA 11B)

Exploration and expeditions, logic only. Uses `tools/identity` (random numbers, world clock, residents) through its public calls; no other module.

    node tests/check.cjs
    node preview/build.cjs && node tests/preview.cjs     # preview/EF-Exploration.html
