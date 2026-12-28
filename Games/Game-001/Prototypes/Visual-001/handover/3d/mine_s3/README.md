# Level-40 mine – 3D foundation (pipeline B)

Geometric base of the mine at stage 3 (from level 40), built by script from the mechanical design. It is **not art**: one
neutral clay material, no textures. It is the exact ground for ChatGPT's artistic refinement. Not reviewed by the owner.

Reproduce: `python tools/blender/mine_s3.py 3d/mine_s3/design.json <out> 64` then `python3 tools/blender/post_mine.py <out>`
(Python with the `bpy` module 5.x, or Blender with `-b -P`; numpy and Pillow for the second step). About 80 s on 4 CPU cores.

Camera: orthographic, turned 45° about the vertical, looking down 30°, ortho scale 1024 / 120 × √2 Blender units for the
1024 px canvas, 1 unit = 1 tile. Plot corner at pixel (512, 440). Pixel of a point (x, y, z):
`px = 512 + (x − y) · 60`, `py = 440 + (x + y) · 30 − z · 73.485`. Blender x = game y, Blender y = game x.
Measured registration: the centres of both sheaves in the object-ID pass lie 0.01 px from the calculated places.

| File | Content |
|---|---|
| `mine_s3.blend` | the model: collections `back`, `front`, `p_*` (one per movable part), `sweep` |
| `design.json` | the mechanical constants the model was built from (same as the simulation) |
| `mine_s3_complete.png` | everything together, parts in their rest places (cage at the bank, counterweight low) – reference only |
| `mine_s3_back.png`, `mine_s3_front.png` | the two building layers, transparent RGBA, neutral clay, reference sun (direction towards the sun −0.55, +0.45, +0.70) and sky light. No moving part, no ground shadow, no weather. |
| `part_cage.png`, `part_tub.png`, `part_counter.png`, `part_drum.png`, `part_sheave1.png`, `part_sheave2.png`, `part_tippler.png`, `part_gate.png` | each movable part alone, cropped; position and anchor in `mine_s3_parts.json` |
| `wheel_face.png` | sheave seen face-on, 256 px, hub in the centre (passes the wheel check: hub 0.05 px off, rim round within 0.1 px) |
| `mine_s3_id.png` + `mine_s3_passes.json` | object-ID mask: one flat colour per component (61 components), no anti-aliasing |
| `mine_s3_depth.png` | 16-bit grey: 1.0 = 8 tiles nearer than the ground target, 0.0 = 8 tiles farther, linear along the view axis |
| `mine_s3_normal.png` | 16-bit: rgb = surface normal × 0.5 + 0.5 in Blender world axes |
| `mine_s3_ao.png` | ambient occlusion (distance 0.6 tiles) |
| `mine_s3_mask_snow.png` | white = surfaces facing up (normal z > 0.5) |
| `mine_s3_mask_gloss.png` | white = bare metal that shines when wet (rails, railings, axles, guides) |
| `mine_s3_mask_lights.png` | white = lamps and the engine-house window |
| `mine_s3_sweep.png` | animation clearance: the volumes swept by cage, counterweight, tub on the bank, tipping tub, falling ore, sheaves (colours in `mine_s3_passes.json`) |
| `mine_s3_ports.json` | pixel of every connection place of `GEOMETRY.json` (same names) |
| `mine_s3_meta.json` | camera, sun, extra points (anchors of the parts, chute ends) |
| `mine_s3_parts.json` | offset of every part on the building canvas, anchor inside its file, registration check |
| `contact-sheet.jpg` | all passes at a glance |
| `validation/` | report of `validate_assets.py` on these files: 27 checks, 0 failed |

What is modelled: shaft collar with two compartments; headframe (four tapered legs, ring beams, bracing, backstays); sheave
deck with rope slot, railing, two lamps; two bearing girders and the fixed axle; two sheaves; guide rails; keps housings;
winding engine (motor, shaft, gearbox, two-section drum with flanges, brake disc, callipers) on a foundation in an open
shed; bank floor with rails and railing; tub ram; tippler posts, pivot shaft, cradle, hydraulic cylinder; chute; hopper on
four columns with rim; slide gate with guide and cylinder; loading spoon; cage; tub with end door and wheels; counterweight.

Rules for the refinement (ChatGPT):
1. Keep every silhouette edge within 1 px. Add material, wear, rivets, colour, small detail **inside** the shapes.
2. Paint `back` and `front` separately; do not move anything from one to the other.
3. Do not paint light from a second direction, ground shadows, snow, glow, ropes or any moving part.
4. Return the same file names. Masks and the ports file are Claude's; report where an edge had to move by more than 1 px.

Known weaknesses of this base (also in `KNOWN_ISSUES.md`): all beams are plain square or round bars (no I-sections, no
gusset plates, no bolts, no stairs or ladders); the engine shed is a minimal shell; a few thin faces of the chute render
dark (inverted face on a thin sheet); no ropes (drawn by the game); only stage 3 exists.
