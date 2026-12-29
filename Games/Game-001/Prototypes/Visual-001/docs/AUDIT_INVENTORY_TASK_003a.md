---
title: "TASK-003a — inventory and limits of the audit"
tags: [endless-factory, audit]
---
# Inventory: what was inspected, how, and what was not

## 1. Entry points, build paths, render paths, duplicates
### a.1 Entry points, build paths, sources (traced)

| Page (shipped) | Built by | Sources | Reached from |
|---|---|---|---|
| `dist/EndlessFactory-Visual-001.html` (1,591,017 bytes at the time of that part of the audit, 1,586,285 at cd04b18) | `tools/build.js` | `src/index.html` + `src/style.css` + `src/{core,iso,buildings,assets,env,sim,scene,painted,perf,ui}.js` in that order; `assets/painted/*.webp` as data URLs (`VP.ART_SRC`); the two handover pages below as text (`VP.MECH_SRC`, `VP.WORLD_SRC`) | opened directly; default look = level 40 with painted pictures |
| `handover/world-preview.html` | `tools/handover/build.js` | `world/page.src.html` filled with `mech/{design,loadbay,sim,monitor,draw}.js`, `world/{env,site,people,camera,render,bay,mine3d,scene,audio}.js`, mine pack from `handover/3d/mine_s3` | standalone; inside the app: gear → "Welt 005 (neu) → Ganze Welt ansehen" (iframe `srcdoc`) |
| `handover/mechanism-preview.html` | `tools/handover/build.js` | `mech/view.src.html` filled with `mech/{design,loadbay,sim,monitor,draw}.js` | standalone; inside the app: gear → "Bauplan (neu)" |
| `handover/screens-harness.html` | `tools/handover/world/harness.js` (called by `build.js`) | reads `Games/Game-001/Development/web` (read only) + world scripts, in-memory storage shim | standalone only; not embedded in the app page |
| `assets/source/S3-v2/check.html` (3,332 bytes) | delivered with the art package, not built | loads the PNGs next to it | standalone only; nothing links to it |
| `tests/baseline/world-preview-{001a,002,002a,005}.html` | frozen earlier builds | — | used by tests as comparison baselines only |

Build is reproducible: rebuilding the untouched checkout gave byte-identical `world-preview.html`, `mechanism-preview.html`, `screens-harness.html` and dist page (cmp, measured before any edit). After my edits `world-preview.html` and `screens-harness.html` are still byte-identical to `cd04b18`; `mechanism-preview.html` and the dist page changed (expected).

### a.2 Scenes, modes, render paths in the app page

| Path | Code | State |
|---|---|---|
| Older factory picture ("prototype view"), code-drawn buildings, 5 stages × 3 buildings | `src/scene.js`, `buildings.js`, `iso.js`, `env.js`, `assets.js`, own demo simulation `src/sim.js` | reachable, default screen of the app page. **Legacy diagram** (see a.4) |
| Same, painted pictures S3-v2 at level 40 only | `src/painted.js` (overrides `beltPath`, `castPath`, `bedPath`, `at`, …) | reachable, default at start |
| App shell: header, counters, cards, quantity, nav, toast, test menu (14 groups), observation mode | `src/ui.js`, `index.html`, `style.css` | reachable |
| Embedded world / embedded blueprint | iframes over the app, app loop paused | reachable |
| Cutaway / roof fade, zoom, camera | only in the world page (`world/camera.js`, `render.js`) | not part of the older picture (it has a fixed camera, no cutaway) |
| Hash presets of the older view | `level, mine, furnace, depot, mode, warehouse, light, art, ports, weather, quality, calm, simple, numbers, watch, fixed, geo=plots` | reachable only by address |

### a.3 Unreachable, archived or duplicated implementations

| Item | Where | Why unreachable / what it duplicates |
|---|---|---|
| `VP.ORE`, `VP.Painter`, `VP.QUALITY`, `VP.TEX`, `VP.rgb` exports | `src/assets.js`, `iso.js`, `scene.js`, `core.js` | exported but used by no other file (internal use only); harmless |
| `window.EF_MECH_URL` branch | `src/ui.js openMech` | only for a hosted copy; never set in the packed page |
| `#geo=plots` | `src/painted.js` | comparison mode by address only, no menu entry |
| `scene.opt.wind` | `src/scene.js` | constant 0.5, no control sets it |
| `PORTS.mine.outlet / portal`, `PORTS.furnace.intake` | `src/painted.js` | only drawn as rings in "Anschlusspunkte zeigen"; not used for motion |
| weather icon `if (o.weather !== 'clear' || true)` | `src/ui.js weatherIcon` | condition always true (cloud always drawn) — cosmetic, left |
| nav buttons Forschung / Aufträge / Unternehmen | `src/ui.js` | intentionally inert, answer with a toast "gehört nicht zu diesem Prototyp" (measured: toast appears; not a dead button) |
| Second simulation | `src/sim.js` (demo counters) vs `tools/handover/mech/sim.js` (authoritative, 1/120 s) | **duplicate**: the older picture does not use the audited simulation at all |
| Second projection | `src/iso.js` (20/10/24.495 per tile) vs `world/render.js` (60/30/73.485) | duplicate constants, equal after ×3 (measured, see c) |
| Second set of buildings, vehicles, workers, environment, weather | `src/buildings.js`, `assets.js`, `env.js`, `scene.js` vs `world/site.js`, `people.js`, `env.js`, `bay.js`, `mine3d.js` | duplicate, independent geometry; none of the 006 mine groups exist in the older picture |
| Older packers and evidence scripts | `tools/handover/pack.js`, `pack-task-002.js`, `pack-task-002a.js`, `task002*.js`, `task002a.evidence.js` | archived tooling of earlier deliveries; not run by any build or test of this task |
| Earlier delivery ZIPs (7 files, 16.9–36 MB) and their demo videos | `dist/*.zip`, `handover/demo-*.mp4`, `docs/demo*.mp4`, `docs/screenshots` (87 tracked pictures) | archived deliveries / regenerable evidence |
| `assets/source/S3-v2/{optional,preview}`, `reference/concept-reference.jpg` | art package | source/reference material, not loaded by any page |

### a.4 Is the older view maintained or legacy? (decision with evidence)

**Legacy diagram, still shipped as the first screen.** Evidence: (1) it has its own simulation and geometry and shares nothing with the audited world (a.3); (2) goods are counters at fixed places: an ingot jumps 0.81–1.08 tiles from the end of the cooling bed to its stock place (2.01 painted), 2.1–3.96 tiles from the stock place to the crane hook, 0.45 tiles from the hook to the lorry, ore 2.08 tiles from the cage to the hopper (measured by `tests/audit.legacy.js`, "note diagram", tiles, 1 tile = 2 m); (3) no cutaway, no camera; (4) it is nevertheless what `README.md` tells the owner to open first and it is covered by `tests/visual.check.js` and `tests/sim.test.js`. So: kept working and not misleading where cheap (defects below fixed), its diagram nature listed as OPEN (O1–O6) with a question for the reviewer (e).

### a.5 What I ran / did not run

Run: all 5 stages × code-drawn, level 40 painted; 250 stage mixes (5×5×5 × painted on/off) for worker rounds; viewports 320×568, 360×640, 412×915 (dpr 1, 2, 3), 568×320, 640×360, 915×412, 1280×800 (probe only); rotation 412×915 → 915×412 → 412×915 → 360×640 in one page; quality low / standard / high; reduced motion on/off; stopped vs running production; both overlays; the three standalone pages offline.
Not run: real devices, touch with fingers, safe-area insets with a real notch (CSS `env()` only read, headless has none), 4× CPU throttle, long runs, snow/rain/fog/night of the older view beyond what `tests/visual.check.js` taps (it switches every menu option once; I did not judge those pictures individually), keyboard operation of the app shell (it has no keyboard mapping at all — recorded as O7), the screens harness beyond "opens offline, 0 requests, no error" (it shows the published game's screens, which this task must not change).


## 2. Buildings, machines, material flow, workers
### Inspected (stage index 0..4 through the page hash `stage=1..5`, or through the design/simulation directly)

| System | How it was inspected |
|---|---|
| Belt conveyor (frame, legs, idlers, drive, head pulley, hood) | static geometry per stage, plan overlap of named solids, ore pair distances over 600 s, pictures 250/300 % |
| Charging hopper of the furnace (hopF), its legs, feed chute B, elevator boot | plan overlap, lump/lump and lump/wall distances, occupancy, painting order against rays, pictures |
| Bucket elevator (chain, buckets, sprockets, drive), discharge chute C, charging hatch | static geometry per stage, ray visibility against the furnace house (pixel test), pictures stages 1/3/5 |
| Furnace house (plinth, walls, roof, eaves, chimney, arch, tap hole, runner, fan, door step) | joints against the roof function at every stage, pixel tests, pictures |
| Casting machine (mould chain, drive), slide plate, roller table | ingot corners against plate and table over 600 s at three stage/speed pairs, ingot pair overlap, plan overlap |
| Warehouse (walls, roof, portal, runway columns), cut-away | plan of solids, cut-away on/off against simulation state and plan, pixel test for wall stubs, pictures |
| Overhead crane, tongs | static clearances (crane top 0.01 under the eaves line, trolley top 0.05 under the wall top, measured on the baseline; unchanged); behaviour only through the existing suites (physics.check, loading.check) |
| Truck and loading bay | only through the existing suites (loading.check, physics.check) and pictures; no independent new measurement (see "not inspected") |
| Workers (three), their routes, tasks, hand contacts, carried things | 600 s of positions against the solids, reach distances, continuity of the carried box, depth slots, pictures |
| Yard lamps | depth slots (painted with the building they stand behind), plan |
| Night, rain, snow views at 100/250/300 % | looked at (four pictures, after-state only); no defect of these systems found |
| Stops and restarts, back-pressure, speeds 0..3, mixed stages in the simulation | through tests/physics.check.js (40 checks passed on the changed tree), not re-measured independently |

### Not inspected, or only partly

- Truck geometry and truck/bay contact: no new independent measurement; relies on tests/loading.check.js (result in section d).
- Crane hook, rope and stacks: no new independent measurement beyond the static clearances above; relies on physics.check.js monitors.
- Mixed building stages on the page: **the page hash sets all three buildings to the same stage**, so mixed stages and the picture at a stage boundary cannot be reproduced on the page. Mixed stages were covered only in the simulation (physics.check.js, three mixes). Reported as a limit, not as a pass.
- The furnace interior: the furnace house never opens for inspection, so the elevator boot and the lower half of the elevator are permanently hidden behind the house from this camera (question Q3).
- The legacy prototype view `src/scene.js` / `dist/` picture: see section 1.
- Mine: `tests/tub.check.js`, `gates.check.js`, `structure.check.js`, `mine.check.js`, `mine.browser.js`.
- Frame-to-frame occlusion flicker while the camera moves: not measured (depth slots are a function of position only, so no time dependence was introduced; that is an argument, not a measurement).


## 3. Landscape, camera, light, weather
Inspected (actually run):
- Site plan (`site.js`): 3 landscapes (alpine, lowland, arid) x 5 stages at seed 1000; 3 landscapes x 43 seeds (1000..1294 step 7) at stage 3; every prop, walking node and edge against a list of solids (`site.solids()`, `site.posts()`).
- Projection and registration: measured in the pixels of the finished picture (marker differencing, see `tests/audit.landscape.js` header): 16 combinations of viewport 320x568 / 360x640 / 412x915 / 915x412, device pixel ratio 1 / 2 / 2.625 / 3, quality LOW / STANDARD / HIGH, zoom 100 % / 220 % (all 62 pairs of two factors covered), plus one page through zoom 260 %, rotation and back, quality changes, stage change, view change.
- Hit test: ground round trip and `pick` at 100/160/240/300 %, a real double click through the pointer handlers at dpr 2.
- Cutaway: zoom 100..300 % in steps of 5 % up and down, with and without reduced motion; 25 s plant trace closed vs open; hit area of the opened building.
- Bridge, river, reflections (view `box=21.8,-4.7,0.3,7`; the bridge lies outside the normal views), snow, night, dusk, cache behaviour (view change, light), hidden tab.
- 12 sampled worlds: 3 landscapes x 4 weathers (klar, regen, nebel, schnee), clock 6/12/19/23 and seeds 1000/1037/1259/4242 rotating.
- Shadow direction and length at 7/10/13/17/20 h (section c).

Not inspected, with reason:
- Mine, loading bay, people, machines: section 2 and the mine suites.
- Wildlife: none is implemented (only a fish ripple in the water). Landscapes other than alpine/lowland/arid: placeholders in the code, not built.
- Audio (`audio.js`): not audited (no physical-world rule in my rows; time).
- Hazards (storm, tornado, earthquake) pictures: only the existing checks of `world.check.js`, no new inspection.
- Pan inertia / gesture timing of the camera: only the existing `camera.check.js`; the approved camera was not changed.
- Wind sway of vegetation: trees are part of the cached ground and do not move; not treated as a defect, not measured.
- `tests/mine.check.js`, `tests/physics.check.js`: not run (they load none of the files I changed; time).
- Truck drawn over a tree standing in front of it at the far left (old layer rule `x + y > 14`): rule corrected (L13) but no picture pair: the two affected trees (x -5.2) are outside the reachable picture.


## 4. Registry
Inspected by measurement (model 006.0 built without rendering, 807 objects, bounds in tiles): identity and count of every object,
box adjacency (tolerance 0.012 tile), support path of every fixed object to the ground, contacts of each of the 20 moving bodies at
rest, six faces of each wall/roof panel, bank gate sweep sampled against all boxes, gate plate against its guides, every runtime key.

Mapped from the code only (status `pending`, not measured for the registry): site, roads, river, bridge, vegetation, procedural mine of
the other four stages, conveyor, elevator, furnace, caster, roller table, depot, crane, truck, workers, light/weather effects, screens,
legacy pages. For these the registry gives identity, owner, source and anchor; dimensions, supports, joints, gaps and depth rules are
marked unknown (2,347 unknown fields outside the mine, 119 inside).

Not inspected at all: sounds beyond one record; individual vegetation instances (one part type per kind, instances seeded by
`site.js`); UI controls beyond the list in `systems/ui.json` (20 records, taken from the page source, not from a DOM crawl);
`dist/` game page objects are covered only through the shared sources. The two mineReview scripts were not run.

Limits of the method: adjacency uses axis-aligned boxes, so inclined members (legs, bracing, stairs) are over-included: "touches"
is a lead, not proof; a part with no contact is a certain finding. Behaviour fields of the mine describe commit cd04b18; where TASK-003a changed the mechanics, `docs/` holds the newer text.


## 5. Found sound, with measurements
- Ore on the conveyor, in the boot and in the buckets: no pair overlap above 0.002 over 600 s at (stage 1, speed 3), (stage 3, speed 1), (stage 5, speed 2).
- Ingots outside the moulds (table, crane, stacks, truck): largest pair overlap 0.0001 over the same runs.
- Nothing spilled in these runs; cast and sold counts per run are in the test output (`tests/audit.flow.js`, e.g. stage 3 speed 1: cast 39, sold 16 in 600 s, the same as the baseline with seed 7).
- Stage 3 design numbers (collision planes, hatch height, arch height) are bitwise the same as at cd04b18; item ids, owners and positions over 600 s at stage 3, seed 7 are identical to the baseline simulation (compared step by step before the test was written).
- Guard at the end of the roller table: no ingot corner beyond it (0).
- Crane: bridge top 0.01 under the eaves line, trolley top 0.05 under the wall top (baseline numbers, static; not re-run after the changes because nothing in the warehouse geometry changed).
- Cut-away: simulation state and plan of solids identical with the warehouse open and closed.
- Workers: foot drift 0.0000 in 400 s (the existing world.check limit is 0.01), nobody in the vehicle lane while the carrier is on site (world.check passed).

- Registration cached ground / live layer / projection, 16 sampled combinations and 10 page-life steps: worst offset between layers 0.40 px (at 17 px per tile); slope of a 3-tile ground vector 0.490–0.511 (expected 0.5, pixel rounding); zoom error <= 0.1 %.
- `src/iso.js` (20 : 10 : 24.495) and `world/render.js` (60 : 30 : 73.485): same ratios (x3).
- Hit test: ground round trip 3.6e-15 tiles at 100/160/240/300 %; double click at dpr 2 opens the warehouse, the road opens nothing.
- Cutaway: zooming in closed at 145 %, first open at 155 %, fully open at 175 %; zooming out starts closing below 170 %, closed at 145 %; furnace roof stays. Reduced motion: opens at 165 %, closes at 155 %, no intermediate state. Plant trace (15 hashes over 25 s) identical closed vs open. Opened warehouse keeps its hit area.
- Hidden tab: 0.000 s of plant time during 1.5 s hidden, no catch-up afterwards.
- Shadows: direction opposite the sun (+x east, +y south); length of a 1-tile pole 1.02 at 10 h (true 1.02), 0.45 at 13 h (0.45), 1.19 at 17 h (1.20); capped at 3.0 at low sun (7 h: true 3.9; 20 h: true 5.6) by design (`lz >= 0.32`).
- 12 sampled worlds: no script error, no plan violation, picture neither flat nor blown out.
- Rain and snow fall are screen-space streaks, fog a screen gradient; no precipitation is drawn under the roofs' interiors (looked at, not measured — an observation, not a PASS).

- **Projection, older picture vs. world constants**: five connection marks painted by the real frame (belt start/end, mould, bed start, pallet; both ground axes and three heights) against `60 / 30 / 60·√1.5` per tile at 3 picture px per design px: 0.00–0.78 device px (limit 1 px).
- **Registration of painted pictures**: mine 97.2 % and furnace 69.7 % of sampled opaque sprite pixels found unchanged in the frame at the place given by the anchor (the furnace is partly behind the warehouse and carries the fire); sprite scale error at the picture edge 0.07 px. Planted 6-px pivot offset → 10.1 % / 18.1 % (detected).
- **Packed pages**: blueprint and world inside the app page equal the standalone files (SHA-256 of the embedded strings); app page, both overlays and the three standalone pages make 0 requests offline and report 0 errors; one changed character and one injected outside picture are each detected.
- **Overlays vs. loop**: with an overlay open the older simulation's clock stands still (measured over 300 ms), close button 48 px and on screen, loop resumes after closing.
- **Resize / rotation**: canvas backing equals CSS box × ratio (±1 px), kept ground has the canvas size, road landmark found at its projected place, scale identical after turning back (2.24 → 1.84 → 2.24), hits 100 % / 0 % in all four steps.
- **Kept ground on stage change**: track appears at level 60 (sleeper contrast 0 → 148) and is gone at level 20; a stale ground layer (planted) is detected.
- **Layout**: portrait 320×568, 360×640, 412×915 at dpr 1–3: no page scroll, all buttons ≥ 48 px (quantity buttons with their `::before` area), no cut German text, labels inside the picture.
- **Existing behaviour**: `tests/visual.check.js` passes unchanged (all menu options, buying, rebuild, observation mode, painted/code-drawn switch).

- Overlay does not disturb: one scripted session (run, 6 taps, menu open/close, double tap focus, pan, wheel zoom, 4 s of plant) with
  overlay off and on gives identical simulation hash, camera, focus/reveal state, counters and menu state at all 8 checkpoints. Two
  injected controls (a layer that swallows taps; a layer that steps the simulation on a tap) each make the comparison fail.
- Markers follow the pose: bank gate leaf and cage floor markers against independently computed positions, 40 samples over 4000
  steps, worst 0.000 px, gate open in 18 samples, cage travel 3.29 tiles; a marker 12 steps stale is detected (13.3 px).
- Overlay off: no `EFOverlay`, no layer, no label; the page source contains the hook once and no reference in the frame loop.
- 91 anchors of non-mine records give finite world points at all five stages (validator error `bad-anchor` otherwise).

