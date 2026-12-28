> **Prototype 005 (latest):** read `REPORT_005.md` first (in the repository: `docs/PROTOTYPE-005.md`). It has the status of every section of the brief. New: `world-preview.html`, `screens-harness.html`, `demo-005-*.mp4`, `diagnostics/005/`, `diagnostics/world-check.log`, the rebuilt `3d/mine_s3/`.

# Endless Factory – Visual Prototype 004 – Handover for ChatGPT

Read this file first. Everything in this package follows from one mechanical design (`tools/mech/design.js`): the
simulation, the monitors, `GEOMETRY.json`, the templates, the manifest and the 3D model of the mine use the same numbers.

Status of the art: **nothing is approved.** The owner rates the current look at 50 of 100. Prototype 004 does not change the
look of the scene. It corrects the mechanics, proves them with measurements, and delivers the first exact 3D base (the
level-40 mine) for artistic refinement. Pipeline B is decided: Claude builds exact 3D bases and masks, ChatGPT refines.

## 0. What changed since Prototype 003 (short)

* Review issue A (belt throws past the hopper): confirmed by independent calculation, fixed with a deflector hood, checked
  by collision and by a receiving-volume monitor.
* Review issue B (table 0.05 / crane 0.07): one shared contact surface; the crane attaches only after measured contact.
* Review issue C (cooling stops during handling): cooling runs every step for every ingot whoever holds it; checked.
* Review issue D (manifest): `tub_loaded.png` has its own entry; step 1 needs no masks (`--step`); every file has name,
  canvas, anchor, template and acceptance criteria.
* New mechanical arrangement: balanced drum hoist with motor, gearbox, brake, two ropes; keps; rams; tippler with cylinder;
  loading spoon; bucket elevator with visible return strand; charging hatch door; stopper and runner; pig casting machine
  with turning moulds and return strand; roller table; pack tongs instead of a magnet; truck on springs.
* Every lump and ingot is one tracked object from first to last appearance.
* Automatic physics validation: 34 scenario checks, 8 deliberately introduced faults all detected (`PHYSICS_VALIDATION.md`).
* Changed positions against 003 (templates regenerated): casting line raised from z 0.36 to 1.05 and shortened to y 9.05;
  tap hole and spout raised; arch 2.1 high; roller table at y 9.69, z 0.18; charging hopper z 0.5 to 0.8; elevator at
  (7.22, 3.6); belt tail at x 4.62; winding drum beside the headframe; tippler pivot at local x 2.98 tipping 50° endwise;
  ingot 0.5 × 0.25 long side along x with lifting notches; mould long side across the chain.

## 1. What is in this package

| Path | What it is |
|---|---|
| `README_FIRST.md` | this file |
| `REPORT_004.md` | consolidated report: implemented / simulated / planned / unverified, every limitation |
| `REPORT_003.md` | report of the previous prototype (background) |
| `mechanism-preview.html` | **interactive blueprint of the whole chain** on the real simulation; any browser, offline. Views, slow motion, pause, single step, diagnostic overlays ("Prüflinien", off by default). Labels are German (owner's language). |
| `demo-normal-speed.mp4` | 70 s, whole chain in real time at speed "normal", stage 3 |
| `demo-handovers-slow-motion.mp4` | 63 s, five close-ups at 1/4 speed with overlays: tippler → hopper; belt → hood → hopper → elevator; tap → mould → table; tongs pick-up and stacking; stack onto the truck |
| `ANIMATION_SPEC.md` | **mechanical arrangement and animation specification** (hoist, power transmission, every hand-over, magnet versus tongs, the 18 crane steps) |
| `PHYSICS_VALIDATION.md` | generated report: scenarios, fault tests, largest observed errors |
| `VEHICLES_WORKERS.md` | technical design and interfaces for vehicles and workers |
| `ENVIRONMENT.md` | the shared environment state and who reads it |
| `3d/mine_s3/` | **3D foundation of the level-40 mine**: .blend, layers, parts, ID, depth, normal, AO, masks, ports, sweep volumes, validation report; its own `README.md` |
| `GEOMETRY.json` | machine-readable geometry of every building and stage: ports, paths, keep-open zones, tolerances |
| `ASSET_MANIFEST.json` | every picture file: name, canvas, anchor, template, acceptance criteria, step, who makes it, 3D base if any |
| `ASSET_ORDER.md` | order of work under pipeline B |
| `ART_DIRECTION.md` | technical style guide: projection, scale, light, materials, stages, export settings |
| `GRAPHICS_PIPELINE.md` | comparison of techniques; decision B recorded |
| `PERFORMANCE_BUDGET.md` | measurable limits and what was measured |
| `ARCHITECTURE.md` | room for later features (not implemented) |
| `KNOWN_ISSUES.md` | every open problem and simplification |
| `templates/` | construction templates as SVG and transparent PNG (section 3) |
| `tools/validate_assets.py`, `tools/selftest/` | the asset validator and its self-test |
| `tools/mech/design.js`, `sim.js`, `monitor.js`, `view.src.html` | design constants, simulation, monitors, preview page source |
| `tools/physics.check.js`, `tools/mechanism.check.js` | the automatic tests (Node; the second needs Playwright) |
| `tools/blender/mine_s3.py`, `post_mine.py` | the script that builds and renders the mine |
| `tools/geometry.js`, `build.js`, `pack.js` | generators of GEOMETRY, manifest, templates, this package |
| `current-assets/S3-v2/`, `screenshots/`, `diagnostics/` | the prototype scene as it is today (temporary pictures; unchanged since 003) |

## 2. Who does what (pipeline B)

**Claude** designs the mechanics, builds the 3D base models, renders layers, parts, masks and reference passes with the
exact camera, writes the ports files, animates every moving part in code (cage, tub, ropes, wheels, ore, buckets, metal,
moulds, ingots, crane, truck, fire, smoke, weather, light, shadows), validates every delivery and integrates it.

**ChatGPT** refines the base renders artistically (materials, wear, detail, colour) without moving edges, reviews the look
and the mechanics, and paints the files that have no 3D base (ground, small parts) on their templates.

**The owner** approves the look on a Galaxy A52 5G / A54 5G.

**Must stay separate – never paint these into a building picture:** wheels; cage; tub; counterweight; drum; tippler cradle;
gate plate; crane bridge, trolley, tongs; truck body and wheels; moulds; ingots; ore; buckets; pulleys; sprockets; belt
surface; rollers; ropes; chains; fire; smoke; molten metal; snow; rain; light glows; shadows on the ground; any text.

**First job for ChatGPT:** review `mechanism-preview.html` and the two videos for mechanical errors, then review
`3d/mine_s3/` (is this base good enough to refine? what is missing in the geometry?). Refinement starts only after that
review, with the mine alone.

## 3. The templates

`templates/<building>/<building>_s<N>_template.png|svg` – annotated construction drawing of stage N (1..5 = from level 1, 20, 40, 60, 80).
`templates/<building>/<building>_s<N>_guide.png|svg` – the same lines without text, to use as an underlay.
`templates/<building>/<building>_s<N>_masks.png|svg` – where the masks belong.
`templates/parts/<part>_template.png|svg` – canvas, anchor and size box of each separate part.
`templates/site/site-plan.png|svg` – all three buildings and the transport lines in world coordinates.
`templates/site/scale-chart.png|svg` – sizes of worker, door, cage, truck and others.

How to read a building template:

* Canvas 1024 x 1024 px, transparent. The **black cross at pixel (512, 440)** is the corner of the plot (local x 0, y 0, z 0).
* 1 tile = 2 m = 120 x 60 px on the ground and 73.485 px in height.
  Pixel of a point: `px = 512 + (x - y) * 60`, `py = 440 + (x + y) * 30 - z * 73.485`.
* Edges along x run 26.565° down to the right, edges along y 26.565° down to the left, vertical edges are vertical.
* **Blue** volumes belong to the back layer, **orange** to the front layer, **violet** ones are split: their far half is
  back, their near half is front. Moving parts are drawn by the game between the two layers.
* **Magenta dashes**: the envelope. No painted pixel outside it.
* **Red hatching**: must stay open (see `keepOpen` in `GEOMETRY.json` for the allowed cover).
* **Green dashes**: paths of moving parts. **Red crosses**: connection places; their pixel positions are listed on the template
  and in `GEOMETRY.json`. They are the same for every stage of a building.
* The volumes are the mechanical minimum, not the design. Inside the envelope the building may be richer (annexes, pipes,
  platforms, stairs) as long as connection places, keep-open zones and layer rules hold.
* Between stages only heights change in the template (tower deck, walls, stacks). What else changes is described in
  `ART_DIRECTION.md` (section "Stages") and is ChatGPT's design freedom.

## 4. What to deliver, exactly

Folder layout of a delivery (ZIP):

```
buildings/mine/mine_s3_back.png          1024x1024, PNG RGBA 8-bit, sRGB, straight alpha
buildings/mine/mine_s3_front.png         same canvas, pixel-exact on the back layer
buildings/mine/mine_s3_mask_lights.png   1024x1024, PNG 8-bit grey, no alpha: white = window panes and lamps
buildings/mine/mine_s3_mask_snow.png     white = every surface that faces up
buildings/mine/mine_s3_mask_gloss.png    white/grey = surfaces that shine when wet
buildings/mine/mine_s3_ports.json        { "outlet": [620, 574.4], "sheave1": [...], ... } as actually painted
buildings/furnace/...                    additionally furnace_s3_mask_fire.png and furnace_s3_mask_runner.png
buildings/depot/...                      additionally depot_s3_mask_stock.png
parts/wheel_face.png  parts/cage.png  ...   canvas and anchor per part: ASSET_MANIFEST.json
ground/ground_yard_stone.png  ground/ground_grass.png  ground/ground_patches.png
```

Export settings for every PNG: 8 bits per channel, sRGB, **straight (not premultiplied) alpha**, no interlacing, no
embedded colour profile needed, no metadata, no drop shadow, no glow, background fully transparent (alpha 0),
painted pixels fully opaque (alpha 255) except a 1 to 2 px anti-aliased edge.

## 5. Check before you send

```
python3 tools/validate_assets.py --selftest --out /tmp/selftest          # proves the tool works here
python3 tools/validate_assets.py --geometry GEOMETRY.json --assets <your folder> --step 1 --out <report folder>
python3 tools/validate_assets.py --tile ground/ground_yard_stone.png ground/ground_grass.png --out <report folder>
python3 tools/validate_assets.py --wheel parts/wheel_face.png --out <report folder>
```

The report folder gets `report.md`, `report.json` and overlay pictures (`overlay_*.jpg`: expected geometry drawn over the
delivery; `edges_*.png`: green = edge in an allowed direction, magenta = skewed; `backgrounds_*.jpg`: the picture on four
backgrounds). Send the report with the delivery. A delivery with a FAIL is not integrated; say which check you could not meet
and why, instead of hiding it.

The validator cannot judge beauty, material quality, or whether a machine looks like it works. Those are reviewed by eye.

## 6. If a template is wrong

The templates are Claude's mechanical proposal. If a machine should stand elsewhere or work differently, do not paint around
it: name the change (which port, which volume, new position in tiles). Claude changes `tools/geometry.js`, regenerates every
file and the preview, and both sides continue from the same numbers.

## 7. Regenerating (for Claude, inside the repository)

`tools/geometry.js`, `tools/build.js`, `tools/pack.js`, `tools/mech/*` and the two test files are copies of the sources in
`Games/Game-001/Prototypes/Visual-001/tools/handover/` of the repository `THE-LEGI/ai-gaming-company`. They are included so
that every number can be traced; they run in the repository (`node tools/handover/build.js`, needs Node and Playwright), not
from inside this package. The validator runs anywhere; `node tools/physics.check.js` runs anywhere with Node if the folder layout of the repository is kept.
