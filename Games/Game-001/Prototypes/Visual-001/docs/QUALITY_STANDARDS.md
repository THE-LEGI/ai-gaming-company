---
title: Quality standards
tags: [endless-factory, workflow]
---
# Quality standards

Every component is judged on each line below. A passing automated test does **not** mean visual approval; that is given by owner and ChatGPT. No quality percentages are assigned: results are measured values plus pictures or video.

| Criterion | What is shown as evidence |
|---|---|
| Visual quality | screenshots at phone size, 100 % and enlarged |
| Mechanical accuracy | rule checks of the simulation (`tests/physics.check.js`), diagnostics view |
| Physical believability | motion, contact and load path in video; monitor log |
| Animation quality | normal-speed and slow video; no jumps between frames |
| Material appearance | close-ups in several lights |
| Lighting consistency | same scene by day, dusk, night, weather |
| Perspective | fixed 2:1 projection; one coordinate system for every part |
| Relative scale | 1 tile = 2 m; person 1.75 m as yardstick |
| Interaction with neighbours | depth order and ports to adjacent components |
| Performance | frame times before/after, three quality profiles, with and without CPU throttle; phone status stated separately |
| Accessibility | 48 px targets, spoken names, reduced motion, alternatives to gestures |
| Maintainability | module boundaries, no duplicated logic, tests with negative controls |
| Future expansion | what the component offers the next tasks |

Target phones: Samsung Galaxy A52 5G, Samsung Galaxy A54 5G. Nothing is called phone-verified until the owner has tested it on the phone.

See [[DEVELOPMENT_WORKFLOW]].
