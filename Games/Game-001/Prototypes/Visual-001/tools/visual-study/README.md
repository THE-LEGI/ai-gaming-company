# Visual study (ALPHA 10F-A): camera distance and nature

A comparison prototype. It changes no shared renderer, camera, generator, economy or game file.

- `visual-study.html` – offline comparison page. Button "Studie": camera A–E, nature A–C, day/night, game interface/fullscreen, running/paused. Switching keeps the simulation state.
- `EVALUATION.md` – evaluation and recommendation (German).
- `KNOWN_ISSUES.md` – limits of the study.
- `evidence/` – screenshots, `images.json` (index), `scale.json`, `performance.json`.

Build and check:

    node build.cjs                  # writes visual-study.html from the unchanged world page + ../early-industry/src + src/
    node tests/check.cjs            # vegetation rules and switching (needs playwright)
    node tests/evidence.cjs         # screenshots and measurements

## What is real and what is demonstration
| Element | Status |
|---|---|
| Mine, furnace, warehouse, truck, village, church, farm, lake, river, roads, people | the game's own world page |
| Forestry, sawmill, quarry | ALPHA 10A art (early-industry), placed here for the study; the game does not build them yet |
| Ground beyond the game's country | DEMONSTRATION: generated in this page only, by the same seeded rules over wider bounds |
| Camera distances below 100 % | DEMONSTRATION: the game camera does not zoom out below 100 % |
| Nature B and C | DEMONSTRATION: `src/vegetation.js`; A is the game's vegetation |

The percentages are the projected object size relative to the game's framing at its normal start. Sizes in the world, projection and placements do not change with the camera.

## Measured scale (CSS pixels, adult 1.76 m)
| Camera | 412x915: visible width / ground depth / adult | 360x740 | 320x568 |
|---|---|---|---|
| A 100 % | 26.6 m / 118 m / 23.6 px | 27.7 / 114 / 19.8 | 27.7 / 98 / 17.6 |
| B 85 % | 31.3 m / 139 m / 20.1 px | | |
| C 70 % | 38.0 m / 169 m / 16.5 px | 39.6 / 163 / 13.9 | 39.6 / 141 / 12.3 |
| D 55 % | 48.3 m / 215 m / 13.0 px | | |
| E 40 % | 66.4 m / 295 m / 9.5 px | 69.3 / 285 / 7.9 | 69.3 / 246 / 7.0 |

Width: along the screen's horizontal at ground level. Depth: ground distance from bottom to top edge (30 degree view).

## Performance (headless desktop Chromium, not a phone)
| State | frame median / p95 ms | full repaint ms | landscape pictures kept MB | building pictures MB |
|---|---|---|---|---|
| camera A, nature A | 16.9 / 19.1 | 341 | 41.7 | 2.0 |
| camera B, nature A | 15.7 / 18.5 | 322 | 36.6 | 1.4 |
| camera C, nature A | 17.3 / 24.9 | 413 | 37.2 | 1.1 |
| camera D, nature A | 17.1 / 24.4 | 282 | 39.4 | 0.7 |
| camera E, nature A | 17.8 / 21.3 | 283 | 30.4 | 0.4 |
| camera C, nature B | 17.0 / 21.8 | 464 | 37.2 | 1.1 |
| camera C, nature C | 16.9 / 19.3 | 545 | 37.8 | 1.1 |

Running frames do not differ measurably between the distances. The full repaint (all landscape tiles at once; the game spreads this over frames) is highest with nature C. Kept picture memory does not grow with distance. No LOD work was done or integrated.

## Image index
Each picture carries one letter at the right edge.

| File (evidence/) | Screen | Camera | Nature | Time | Interface |
|---|---|---|---|---|---|
| screens/camera/a.jpg | 412x915 | A | A | day | normal |
| screens/camera/b.jpg | 412x915 | A | A | day | fullscreen |
| screens/camera/c.jpg | 412x915 | A | A | night | normal |
| screens/camera/d.jpg | 412x915 | A | A | night | fullscreen |
| screens/camera/e.jpg | 412x915 | B | A | day | normal |
| screens/camera/f.jpg | 412x915 | B | A | day | fullscreen |
| screens/camera/g.jpg | 412x915 | B | A | night | normal |
| screens/camera/h.jpg | 412x915 | B | A | night | fullscreen |
| screens/camera/i.jpg | 412x915 | C | A | day | normal |
| screens/camera/j.jpg | 412x915 | C | A | day | fullscreen |
| screens/camera/k.jpg | 412x915 | C | A | night | normal |
| screens/camera/l.jpg | 412x915 | C | A | night | fullscreen |
| screens/camera/m.jpg | 412x915 | D | A | day | normal |
| screens/camera/n.jpg | 412x915 | D | A | day | fullscreen |
| screens/camera/o.jpg | 412x915 | D | A | night | normal |
| screens/camera/p.jpg | 412x915 | D | A | night | fullscreen |
| screens/camera/q.jpg | 412x915 | E | A | day | normal |
| screens/camera/r.jpg | 412x915 | E | A | day | fullscreen |
| screens/camera/s.jpg | 412x915 | E | A | night | normal |
| screens/camera/t.jpg | 412x915 | E | A | night | fullscreen |
| screens/nature/a.jpg | 412x915 | C | A | day | normal |
| screens/nature/b.jpg | 412x915 | C | B | day | normal |
| screens/nature/c.jpg | 412x915 | C | C | day | normal |
| screens/nature/d.jpg | 412x915 | C | A | night | normal |
| screens/nature/e.jpg | 412x915 | C | B | night | normal |
| screens/nature/f.jpg | 412x915 | C | C | night | normal |
| screens/small/a.jpg | 360x740 | A | A | day | normal |
| screens/small/b.jpg | 360x740 | A | A | night | normal |
| screens/small/c.jpg | 360x740 | C | A | day | normal |
| screens/small/d.jpg | 360x740 | C | A | night | normal |
| screens/small/e.jpg | 360x740 | E | A | day | normal |
| screens/small/f.jpg | 360x740 | E | A | night | normal |
| screens/small/g.jpg | 320x568 | A | A | day | normal |
| screens/small/h.jpg | 320x568 | A | A | night | normal |
| screens/small/i.jpg | 320x568 | C | A | day | normal |
| screens/small/j.jpg | 320x568 | C | A | night | normal |
| screens/small/k.jpg | 320x568 | E | A | day | normal |
| screens/small/l.jpg | 320x568 | E | A | night | normal |

## ALPHA 10F.1

Page start: camera 70 % (85 % below 380 px width), nature B with its tall trees, quarry on its hill, new night, planting rules on.
The panel "Studie" also switches quarry (old / hill / pit), night (old / new), world logic (old / corrected) and inspection at 200 and 300 %.
`#biome=lowland|arid` builds the same scene in another biome. Pictures: `node tests/evidence2.cjs` -> `evidence/10f1/`:

| Pictures | Content |
|---|---|
| a, b, c | old quarry, hill, pit (close; each stands where the study places it) |
| d, e / f, g | hill and pit at 70 % / 40 % |
| h | people, door and machines at one scale |
| i, j, k | 70 % with nature B; small screen 85 %; 40 % |
| l, m, n | day; old night; new night (same camera and state) |
| o, p / q, r | lowland before and after the planting rules, close and at 70 % |
| s, t | lowland and arid |

Night, halos and planting rules exist in this study page only (`build.cjs` adds two hooks to its copy of the renderer).
