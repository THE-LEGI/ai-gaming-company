# Endless Factory – Visual Prototype 003 – Handover for ChatGPT

Read this file first. Everything in this package is generated from one geometry definition
(`tools/geometry.js`), so the templates, `GEOMETRY.json`, the validator and the animated mechanism preview agree with each other.

Status of the art: **nothing is approved.** The owner rates the current look at 50 of 100. The pictures in
`current-assets/S3-v2/` are temporary and fail the new checks (see `KNOWN_ISSUES.md`).

## 1. What is in this package

| Path | What it is |
|---|---|
| `README_FIRST.md` | this file |
| `REPORT_003.md` | the consolidated report of Visual Prototype 003 (what was found, changed, measured, left open) |
| `ART_DIRECTION.md` | technical style guide: projection, scale, light, materials, stages, export settings |
| `GEOMETRY.json` | machine-readable geometry: projection, world layout, every building and stage, connection places, movement paths, keep-open zones, tolerances |
| `ASSET_MANIFEST.json` | machine-readable list of every picture file that is needed: name, canvas, anchor, layer, content, who makes it |
| `ANIMATION_SPEC.md` | the production process step by step, motion rules, operating states |
| `PERFORMANCE_BUDGET.md` | measurable limits and what was measured so far |
| `GRAPHICS_PIPELINE.md` | comparison of rendering and animation techniques, recommendation |
| `ARCHITECTURE.md` | how the design leaves room for later features (not implemented) |
| `KNOWN_ISSUES.md` | every open problem |
| `ASSET_ORDER.md` | recommended order of asset creation |
| `templates/` | construction templates as SVG and transparent PNG (see section 3) |
| `mechanism-preview.html` | animated wireframe of the whole production chain; open it in any browser, works offline |
| `mechanism-preview.mp4` | 48 s recording of that preview |
| `current-assets/S3-v2/` | the pictures the prototype uses today (temporary) |
| `screenshots/` | the prototype today, painted and code-drawn |
| `diagnostics/` | validator report of the current pictures, template drawn over the current pictures, belt-line comparison |
| `tools/validate_assets.py` | the asset validator (Python 3, numpy, Pillow; OpenCV optional) |
| `tools/geometry.js`, `tools/build.js`, `tools/mechanism.src.html` | the sources of everything generated |
| `tools/selftest/` | flat test pictures that prove the validator works; not art |
| `tools/blender/mine3d.py` | working example of the same camera in Blender (earlier proof of method) |

## 2. Who does what

**ChatGPT paints** every file whose `madeBy` is `ChatGPT` in `ASSET_MANIFEST.json`:
building layers (`*_back.png`, `*_front.png`), building masks (`*_mask_*.png`), a `*_ports.json` per building stage,
the separate parts in `parts/`, and the ground pictures.

**Claude animates and draws in code:** cage, tub, tippler, wheels (turning the delivered face-on wheel), ropes, ore on the
belt and in the air, buckets, fire, smoke, molten metal, moulds moving and cooling, ingots, crane travel and swing, truck,
window light, snow, rain, ground shadows. Claude validates each delivery with the validator and integrates it into the
prototype.

**The owner** approves the look on a Galaxy A52 5G / A54 5G.

**Must stay separate – never paint these into a building picture:**
wheels; cage; tub; crane bridge, trolley, hook; truck; moulds; ingots; ore; buckets; fire; smoke; molten metal; snow; rain;
light glows; shadows on the ground; any text.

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
python3 tools/validate_assets.py --geometry GEOMETRY.json --assets <your folder> --out <report folder>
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

`tools/geometry.js`, `tools/build.js`, `tools/pack.js` and `tools/mechanism.src.html` are copies of the sources in
`Games/Game-001/Prototypes/Visual-001/tools/handover/` of the repository `THE-LEGI/ai-gaming-company`. They are included so
that every number can be traced; they run in the repository (`node tools/handover/build.js`, needs Node and Playwright), not
from inside this package. The validator runs anywhere.
