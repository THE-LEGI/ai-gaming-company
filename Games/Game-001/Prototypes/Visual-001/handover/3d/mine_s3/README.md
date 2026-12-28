# Level-40 mine – 3D foundation (pipeline B)

Geometric base of the mine at stage 3 (from level 40), built by script from the mechanical design. It is **not art**: flat
materials, no textures, no wear. It is the exact ground for ChatGPT's artistic refinement. Not reviewed by the owner.

**Prototype 005 (model version 005.1):** the structure was rebuilt round the unchanged registration geometry of 004, a
second render with named materials was added, every moving part was tested against the structure, and one export step
writes the game files. See "New in 005" below. The design file `design.json` is the one of 004 (not regenerated).

Reproduce (Python with the `bpy` module 5.x, or Blender with `-b -P`; numpy and Pillow for steps 2 and 3; about 5 minutes):

    python tools/blender/mine_s3.py 3d/mine_s3/design.json <out> 64      # model, all renders, motion test
    python tools/blender/post_mine.py <out>                              # crops, masks, contact sheet, motion sheet
    python tools/blender/export_mine.py <out> ASSET_MANIFEST.json GEOMETRY.json            # checks + export/
    python tools/blender/export_mine.py <out> ASSET_MANIFEST.json GEOMETRY.json --selftest

Camera: orthographic, turned 45° about the vertical, looking down 30°, ortho scale 1024 / 120 × √2 Blender units for the
1024 px canvas, 1 unit = 1 tile. Plot corner at pixel (512, 440). Pixel of a point (x, y, z):
`px = 512 + (x − y) · 60`, `py = 440 + (x + y) · 30 − z · 73.485`. Blender x = game y, Blender y = game x.
Measured registration: the centres of both sheaves in the object-ID pass lie 0.01 px from the calculated places.

| File | Content |
|---|---|
| `mine_s3.blend` | the model: collections `back`, `front`, `p_*` (one per movable part), `sweep`; 474 objects; the named materials are stored in it (`m_*`) |
| `design.json` | the mechanical constants the model was built from (same as the simulation) |
| `mine_s3_complete.png` | everything together, parts in their rest places (cage at the bank, counterweight low) – reference only |
| `mine_s3_back.png`, `mine_s3_front.png` | the two building layers, transparent RGBA, neutral clay, reference sun (direction towards the sun −0.55, +0.45, +0.70) and sky light. No moving part, no ground shadow, no weather. |
| `mine_s3_material.png`, `mine_s3_material_back.png`, `mine_s3_material_front.png` | the same three pictures with named materials (see below); identical outlines |
| `part_*.png` (11): cage, tub, counter, drum, sheave1, sheave2, tippler, gate, **cylinder, rod, bankgate** | each movable part alone, neutral look, cropped; position and anchor in `mine_s3_parts.json` |
| `partm_*.png` (11) | the same parts in the material look, cut with the SAME rectangle as their neutral twin |
| `mine_s3_components.json` | every component: version, layer, material, parent, origin, scale; the named pivots of the parts and how each moves |
| `mine_s3_motion.json`, `motion-check.jpg` | motion test: mesh intersections of every moving part with the fixed structure at 0 / 25 / 50 / 75 / 100 % of its travel and at three extremes; five pictures side by side |
| `export/` | written by `export_mine.py`: files on the manifest canvases, data passes, pivots, visibility figures, `EXPORT_REPORT.json` |
| `wheel_face.png` | sheave seen face-on, 256 px, hub in the centre (passes the wheel check: hub 0.05 px off, rim round within 0.1 px) |
| `mine_s3_id.png` + `mine_s3_passes.json` | object-ID mask: one flat colour per component (109 IDs: 103 components + 6 swept volumes), no anti-aliasing, no dither: 0 pixels carry an undeclared colour |
| `mine_s3_depth.png` | 16-bit grey: 1.0 = 8 tiles nearer than the ground target, 0.0 = 8 tiles farther, linear along the view axis |
| `mine_s3_normal.png` | 16-bit: rgb = surface normal × 0.5 + 0.5 in Blender world axes |
| `mine_s3_ao.png` | ambient occlusion (distance 0.6 tiles) |
| `mine_s3_mask_snow.png` | white = surfaces facing up (normal z > 0.5) |
| `mine_s3_mask_gloss.png` | white = bare metal that shines when wet (rails, axles, guides, bolts, pipes, piston rod); the painted railings are no longer in it |
| `mine_s3_mask_lights.png` | white = lamps and the engine-house window |
| `mine_s3_sweep.png` | animation clearance: the volumes swept by cage, counterweight, tub on the bank, tipping tub, falling ore, sheaves (colours in `mine_s3_passes.json`) |
| `mine_s3_ports.json` | pixel of every connection place of `GEOMETRY.json` (same names) |
| `mine_s3_meta.json` | camera, sun, extra points (anchors of the parts, chute ends) |
| `mine_s3_parts.json` | offset of every part on the building canvas, anchor inside its file, registration check |
| `contact-sheet.jpg` | all passes at a glance |
| `validation/` | report of `validate_assets.py --step 3` on these files: 27 checks, 0 failed (unchanged validator, unchanged limits) |

## New in 005

**Structure (review decision 2).** Positions of sheaves, drum, cage, counterweight, tippler pivot, hopper, gate and all 14
connection places are those of 004 (largest difference to `design.json`: 0.003 px).

| Asked for | Built | Honest remark |
|---|---|---|
| anchored steel feet | concrete footing, base plate, four anchor bolts under every leg and backstay; footings under stair columns | bolts are 5 px across; they read as dots |
| I-section flanges | legs, back ring beams, backstays, stair and gangway columns are I-sections (two flanges + web) | the three front ring beams and all diagonals are still plain bars (kept slim for the cage window) |
| gussets at loaded joints | triangular plates at both ends of every back ring beam; on the two front faces only above the cage window | none at the diagonal braces |
| cap plates, bolt groups | cap plate on every leg; bolted splice collar half way up the three back legs (8 bolt heads each); bolts on the gear casing flange | no splice on the front leg (it stands in the cage window) |
| railings with posts | sheave deck (with kick plate on the far sides), bank, stair, landing, gangway | |
| guarded stair, service platform | two flights with handrails on both sides, landing at half height, gangway to the sheave deck, opening in the deck railing | slope 54° (steep service stair). Chosen so that both flights run within 1° of edge directions the picture already has; a 45° stair along x fails the validator's edge-direction check (61° against the allowed 64.7°). A flatter stair needs a new allowed direction in `GEOMETRY.json` – not mine to change. |
| shaft collar and gates | fence on the two far sides of the collar; one swinging bank gate (own part `bankgate`, modelled open, hinge post fixed) | the two near sides of the collar have no fence (they would cover the shaft); no gate at ground level |
| cable glands, power feed | feed mast with crossarm and three insulators, conduit down the mast, gland through the wall, switch cabinet, conduit to the motor terminal box with gland | the incoming wires are not modelled (the game draws them); port `power_feed` in `mine_s3_meta.json` |
| gear casing, inspection access | casing with flange at the shaft line, eight bolts, inspection cover with handle; cooling fins on the motor; bearing caps on drum and sheave bearings | |
| properly terminated pipes | hydraulic power pack (tank, pump, motor) → two pipes → manifold on the cylinder stand → two hoses to the barrel | the hoses are fixed; the barrel swings a few degrees (see motion test) |
| cylinder | barrel (`cylinder`, length 0.42, turns on a trunnion in a two-cheek stand) and rod (`rod`, length 0.46) are separate parts | flat: 0.482 from trunnion to rod eye; full tilt: 0.778; rod left in the barrel at full tilt 0.10 |

**Three clashes of the 004 geometry, found by the motion test and corrected in the model:**
1. A ring beam of the +x face (z 1.75) ran straight through the tipping cylinder; the beam at z 0.9 ran through the
   cylinder stand. The +x face is now a portal: no beam at 1.75, the beam at 0.9 is interrupted at the stand, the beam at
   2.6 is heavier. **Not verified structurally** – it is a picture of a portal, not a calculation.
2. The far wall of the loading spoon stood in the path of the slide gate. The spoon is now wider than the plate and its far
   wall stays below it.
3. The cradle end touched the bank floor (floor shortened by 0.04 tiles).
The same clashes exist in the 2D geometry (`GEOMETRY.json` / preview) as far as it draws these members; that is outside
this folder and is reported, not changed.

**Motion test result:** no unintended intersection in 5 poses and 3 extremes (cage 0.04 above the bank; cage 3.25 below the
bank with the counterweight at the top; counterweight 0.04 below its lowest place). Intended contacts that remain: cradle on
its pivot shaft, gate plate in its guide, trunnion pin in the stand, gate on its hinge post, hoses on the barrel.
Not tested: the tub (it is modelled beside the building), part against part (rod against cradle), ropes (not modelled).
In `motion-check.jpg` the cage is hard to see: blue cage behind a blue lattice.

**Materials (second render).** `blue steel` (painted structure), `bare steel` (rails, shafts, bolts, pipes, rod, gate
plate, wheel rims), `brass` (bearing caps, glands, manifold, inspection cover, insulators), `concrete`, `timber` (engine
house walls, feed mast), `slate` (roof), `safety yellow` (railings, fences, bank gate), `cast iron` (motor, gear casing,
counterweight, tub, conduit), `grating` (deck, bank floor, treads), `rubber` (hoses), `glass` (window, lamps, slightly
lit), `void` (shaft). Flat colours only: no texture, no dirt, no edge wear. Rope has no material because no rope is
modelled. The assignment by name is in `mine_s3.py` (`RULES`); a few are crude (cage and hopper are plain blue).

**Keep-open figures (limits unchanged; front / back / combined, from `export/mine_s3_visibility.json`):**

| Zone | front | back | combined | limit (front layer) |
|---|---|---|---|---|
| cage window | 43.6 % | 86.9 % | 91.1 % | 45 % |
| hopper opening | 14.3 % | 99.8 % | 99.8 % | 20 % |
| sheaves | 0.0 % | 56.0 % | 56.0 % | 30 % |

To stay under 45 % the two bank columns were slimmed from 0.09 to 0.07 tiles (the first rebuild measured 45.04 %).
The back layer covers most of the cage window: the cage is seen against lattice, not against sky.

**Export (review decision 5), `export_mine.py`:** 30 checks, 0 failed.
* `export/neutral/` and `export/material/`: `buildings/mine/mine_s3_{back,front,mask_*}.png`, `mine_s3_ports.json`,
  `parts/{cage,tub,counterweight,winding_drum,tippler_cradle,gate_plate,wheel_face}.png` on the canvases and anchors of
  `ASSET_MANIFEST.json`. Parts are pasted unscaled at a whole-pixel offset; the sub-pixel rest of each anchor (at most
  0.5 px) is in `export/mine_s3_pivots.json` (`exact_anchor_in_file`).
* `export/extra/`: parts without a manifest entry: tipping cylinder barrel + rod (one shared rectangle), bank gate, the
  two isometric sheaves (one shared rectangle). **The manifest has no entry for them yet.**
* `export/data/`: ID, depth, normal, AO, sweep as byte copies.
* Measured: connection places against the design 0.003 px; silhouette edges of cage, counterweight, gate plate, tub and
  the sheave centres at most 0.50 px; back and front layer 0 px against the ID pass; limit 3 px.
* Self-test: untouched masters pass; front layer moved 5 px → rejected; cage offset wrong by 5 px → rejected.
* Two defects of the 004 masters were found by this step and corrected: depth and normal had been reduced to 8 bit by
  the post-processing (now 16 bit, never re-encoded); 16 % of the ID pixels were off by 1 through render dither (now 0).

**Still bare / weak:**
* No textures, wear, rivet rows, weld seams, grating pattern, signs; flat colour per component.
* Front ring beams and all diagonals are bars, not sections; no gussets on diagonals; bolts only at feet, splices, gear casing.
* The engine house is still a two-wall shell with one window; the stair is steep (54°) for the reason above.
* The silhouette drift test covers five simple bodies and the two layers, not every component.
* `tub_loaded.png`, the other stages, furnace and warehouse: not part of this folder.
* The drum centre in the ID pass differs 4.7 px from its port because the drum is half hidden (informative value, as in 004).
* Nothing here was seen on a phone.

What is modelled (from 004, still true): shaft collar with two compartments; headframe (four tapered legs, ring beams,
bracing, backstays); sheave deck with rope slot, railing, two lamps; two bearing girders and the fixed axle; two sheaves;
guide rails; keps housings; winding engine (motor, shaft, gear casing, two-section drum with flanges, brake disc,
callipers) on a foundation in an open shed; bank floor with rails and railing; tub ram; tippler posts, pivot shaft, cradle;
chute; hopper on four columns with rim; slide gate with guide and cylinder; loading spoon; cage; tub with end door and
wheels; counterweight.

Rules for the refinement (ChatGPT):
1. Keep every silhouette edge within 1 px. Add material, wear, rivets, colour, small detail **inside** the shapes.
2. Paint `back` and `front` separately; do not move anything from one to the other.
3. Do not paint light from a second direction, ground shadows, snow, glow, ropes or any moving part.
4. Return the same file names. Masks and the ports file are Claude's; report where an edge had to move by more than 1 px.
5. Work on the masters or on `export/`; never crop or trim a part yourself – placement comes from `export_mine.py`.
