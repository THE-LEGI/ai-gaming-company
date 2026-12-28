# Art direction – technical style guide

This guide fixes what must be identical in every picture. It does not replace the owner's reference picture and taste;
where the two disagree, the owner decides.

## 1. Projection and camera (identical for every asset)

* 2:1 dimetric: an orthographic camera turned 45° about the vertical axis and looking down 30°.
* World axes: x to the lower right of the screen, y to the lower left, z up. The viewer sees the faces towards +x (right-hand
  faces), the faces towards +y (left-hand faces) and the tops.
* Source pictures: 1 tile = 120 x 60 px on the ground; 1 tile of height = 73.485 px (= 60 x sqrt(1.5)).
* The game shows source pictures at 1/3 size times the device scale. One source pixel is about one device pixel on a
  1080 px wide phone. Details thinner than 3 source px disappear on smaller screens: do not rely on them.
* No perspective convergence, no second vanishing direction, no tilted verticals. Tolerance: 1.5° on long edges.
* Blender equivalent: `tools/blender/mine3d.py` (orthographic, elevation 30°, `ortho_scale = canvas / 120 * sqrt(2)` with 1 unit = 1 tile).

## 2. Scale (1 tile = 2 m)

| Object | Real size | Tiles | Source pixels |
|---|---|---|---|
| Worker | 1.75 m tall | 0.875 | 64 px tall |
| Door | 2.1 m high, 1.0 m wide | 1.05 x 0.5 | 77 px high |
| Railing | 1.1 m high | 0.55 | 40 px |
| Window | 1.2 m high, sill at 1.0 m | 0.6 | 44 px |
| One storey | 3 m | 1.5 | 110 px |
| Conveyor belt | 1.0 m wide | 0.5 | 60 px along the ground diagonal |
| Sheave (stage 1..5) | 1.6 to 2.0 m diameter | 0.8 to 1.0 | 59 to 73 px high |
| Cage | 1.2 x 1.2 x 1.8 m | 0.6 x 0.6 x 0.9 | 66 px high |
| Tub | 0.9 x 0.6 x 0.6 m | 0.45 x 0.3 x 0.3 | 22 px high |
| Truck | 6.0 x 2.4 x 2.8 m | 3.0 x 1.2 x 1.4 | 103 px high |
| Ingot (larger than life, for readability) | 0.5 x 1.0 x 0.24 m | 0.25 x 0.5 x 0.12 | 9 px high |
| Ore lump (larger than life) | 0.5 to 0.6 m | 0.25 to 0.3 | 18 to 22 px |
| Rail gauge | 1.44 m | 0.72 | – |

See `templates/site/scale-chart.png`. Ingots and ore are deliberately oversized (about 2x); everything else is true to scale.

## 3. Light (identical for every asset)

* One sun, at the left of the screen and high. World direction towards the sun about (-0.55, +0.45, +0.70).
* Brightness of faces: tops 1.00, faces towards +y (lower left) 0.82, faces towards +x (lower right) 0.62.
* Soft ambient light, no black shadows. Contact shadows where parts touch are welcome.
* **Not painted:** shadows on the ground, light glows, fire light on walls, lit windows at night, snow, wet shine, smoke.
  The game adds them (through the masks) so that time of day and weather can change.
* Windows: painted dark and neutral (as by day, unlit).

## 4. Materials and colour (measured on the current pictures; a starting point, not a rule)

| Material | Typical colours | Notes |
|---|---|---|
| Steel structure (mine) | `#3b566c`, `#6e7986` | riveted plates, rivet spacing about 0.25 tile |
| Deep shadow / openings | `#20272c`, `#212122` | never pure black |
| Brick (furnace) | `#ce5829` lit, `#9c3e1d` medium, `#6a2914` shade | draw every third course; no single bricks below 3 px |
| Slate roof | `#4a484e`, `#4d586b`, `#3a4352` | rows parallel to the eave (tolerance 1.5°) |
| Timber (warehouse) | `#e38d37` lit, `#a3591c` medium, `#733c11` shade | planks about 0.15 tile wide |
| Stone | `#8c7a70`, `#adadb1` | |
| Safety yellow (railings, wheels, crane) | `#e8af27`, `#a46b18` shade | moving machinery is yellow: it reads as "this moves" |

* Saturation: building colours at most about 200 of 255; ground at most 140.
* Outline: a dark contour of about 2 source px around silhouettes and main forms is part of the style. No white or light fringe.
* Texture density must match between buildings: the same brick, plank and rivet sizes everywhere.
* Level of detail: comparable to the current S3 v2 pictures; richer is welcome if it stays readable at 1/3 size.

## 5. Layers and masks

Draw order in the game: ground, `back`, moving parts and material, `front`, effects.

* `back`: floors, rear walls, rear legs, interiors, everything a moving part passes in front of.
* `front`: front legs and bracing, near rims of hoppers, near walls of openings, roofs over openings, anything a moving part
  passes behind.
* Both layers are painted on the same canvas at the same position; together they give the complete building without gaps
  and without double edges.
* Masks are grey pictures (white = active) on the same canvas:
  `lights` (window panes, lamps), `snow` (upward faces), `gloss` (wet shine), furnace `fire` (inside the arch) and `runner`
  (the channel for molten metal), warehouse `stock` (floor area seen through the opening).
* Keep-open zones (red hatching on the templates) must not be covered by the named layer beyond the percentage in `GEOMETRY.json`.

## 6. Stages (visual improvement every 20 levels)

Footprint, connection places and transport lines never change. Height and richness grow. Proposal:

| Stage | From level | Mine | Furnace | Warehouse |
|---|---|---|---|---|
| 1 | 1 | timber headframe, small wheels, plank winding hut, wooden hopper | low brick furnace, one short stack, hand-fed look | timber shed, plank roof |
| 2 | 20 | timber with iron fittings, taller tower, brick winding house | taller walls, slate roof, taller stack | framed timber hall, slate roof |
| 3 | 40 | riveted steel headframe (current look), steel hopper | brick hall with arch, two stacks, copper pipes | large timber hall with crane runway (current look) |
| 4 | 60 | heavier steel, enclosed sheave house, lamps | hot-blast stove beside the stack, steel bracing | steel-framed hall, brick plinth |
| 5 | 80 | full steel tower with cladding, floodlights | large steel-banded furnace, several stacks, gas main | steel hall with glazing band, heavy crane |

Heights per stage are in `GEOMETRY.json` (`envelopeTiles`). Later stages (level 100 and beyond) follow the same rules and
envelopes may be enlarged then; nothing in the system limits the number of stages.

## 7. Ground

* Painted as seen from straight above (the game projects it). 512 x 512 px, RGB, no alpha.
* Must repeat without a visible join in both directions; no light from one side; no single eye-catching stone.
* Stone yard: irregular slabs, not a brick bond. Grass: visible variation, saturation at most 140.
* `ground_patches.png`: 8 transparent patches of 256 px to break up repetition.

## 8. Forbidden

Text, logos, people or vehicles inside building pictures; painted smoke, fire, sparks, snow, puddles; perspective drawing;
soft drop shadows; glow; premultiplied alpha; any pixel outside the envelope; copying existing games.
