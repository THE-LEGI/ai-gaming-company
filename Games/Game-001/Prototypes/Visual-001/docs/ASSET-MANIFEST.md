# Asset manifest – Visual Prototype 001

For the art direction (ChatGPT). Everything currently on screen is temporary, code-drawn art. This list says which
painted pictures are needed to reach the concept reference, in which order, and in which exact form so that they fit
the animated scene without rework.

## Rules for every asset

| Property | Value |
|---|---|
| Format | PNG, 32-bit with transparency, sRGB. No background, no ground, no baked drop shadow on the ground (the scene draws shadows). |
| Projection | 2:1 isometric ("dimetric"): ground lines run at 26.57° to the horizontal, verticals are vertical. No perspective convergence. |
| Viewing direction | from the south: the two visible wall sides face lower left and lower right; the roof is seen from above at about 30°. |
| Light | neutral soft daylight from the **upper left**: the lower-left wall is lit, the lower-right wall is in shade (about 25 % darker). No sunset colour, no night, no rain painted in: time of day and weather are added by the scene. |
| Not to paint in | smoke, fire glow outside the opening, sparks, moving wheels, cables, cages, conveyor loads, vehicles, people, puddles, snow. These are animated separately. Window panes: paint dark and unlit (the scene lights them at night). |
| Scale | 1 ground tile = 120 × 60 px in the delivered picture (the scene shows a tile at 40 × 20 design px and scales down by 3). A door for people is about 55 px high. |
| Anchor | each picture has an anchor = the ground point of the building plot's **back corner** (top corner of the plot diamond). Given below as pixel position from the upper left of the canvas. Keep it exact; all connection points are measured from it. |
| Style | as the concept reference: painted, soft edges, no black outlines, materials readable (brick, timber, slate, blue painted steel, yellow machinery). Realistic industry, no fantasy. |
| File names | exactly as listed, lower case. |

Delivery per asset: the PNG plus, if the generator cannot guarantee transparency, the same picture on plain magenta
(#FF00FF) so it can be cut out.

## Priority 1 – minimum set (3 + 2 pictures). Deliver these first.

Goal: prove that the painted style survives being cut into layers and animated. Stage 3 (level 40) is used because it has
the crane and matches the concept reference best.

| ID | File | Purpose | Canvas px | Plot (tiles) | Anchor px (x, y) | Layer | Moving parts left out (animated by code) | Connection points (tiles from anchor: right-down, left-down, height) |
|---|---|---|---|---|---|---|---|---|
| A-MINE-3 | `mine_s3.png` | Mine, level 40: blue steel headframe, stone portal, engine house, ore hopper at the lower right | 1024 × 1024 | 4 × 4 | 512, 300 | buildings | 2 pulley wheels (separate, B-WHEEL), cable, cage in the shaft, ore in the hopper | shaft centre 1.6, 1.4, top of headframe 5.2; hopper outlet 3.9, 2.1, 0.55 |
| A-FURN-3 | `furnace_s3.png` | Furnace, level 40: brick works with two chimneys, open arched mouth on the lower-left wall, intake box on the left wall | 1024 × 1024 | 4.4 × 4.6 | 512, 300 | buildings | fire inside the arch (leave the arch opening dark red, the scene adds fire), smoke, sparks, pouring stream | intake −0.15, 3.0, 0.95; mouth centre 2.2, 4.6, 0.3; chimney tops: paint, then report their pixel positions |
| A-DEPOT-3 | `depot_s3_back.png` + `depot_s3_front.png` | Warehouse, level 40, in **two pictures of identical canvas**: `back` = floor, rear and side walls, interior; `front` = roof, front posts, door frame. Stock is drawn between them. | 1024 × 1024 each | 5 × 5 | 512, 300 | buildings | stacked ingots inside (drawn by code so the amount can change) | door on the lower-left side at 0.5–2.6, 5.0, 0; interior stacking floor 0.6–4.4, 0.6–4.4 |
| C-GROUND-YARD | `ground_yard_stone.png` | Seamless stone paving for the yard (as in the reference, dry) | 512 × 512, tileable, **top-down flat texture** (not isometric, the scene projects it) | – | – | ground | – | – |
| C-GROUND-GRASS | `ground_grass.png` | Seamless meadow texture, top-down, mid green with slight variation | 512 × 512, tileable | – | – | ground | – | – |

## Priority 2 – the rest of the buildings

Same rules, canvas, anchor and connection points as the stage-3 picture of the same building (connection points never move;
higher stages may grow to the back and to the sides, never over the conveyor line, the casting place or the door).

| ID | File | Look |
|---|---|---|
| A-MINE-1 | `mine_s1.png` | level 1: small timber headframe, rough rock portal, wooden ore bin |
| A-MINE-2 | `mine_s2.png` | level 20: blue steel headframe, one wheel, stone portal, steel hopper |
| A-MINE-4 | `mine_s4.png` | level 60: as 3 plus crusher house and covered conveyor start |
| A-MINE-5 | `mine_s5.png` | level 80: modern winding tower, larger engine house, lamps |
| A-FURN-1 | `furnace_s1.png` | level 1: field-stone furnace with timber shelter |
| A-FURN-2 | `furnace_s2.png` | level 20: brick furnace house, one chimney |
| A-FURN-4 | `furnace_s4.png` | level 60: works with tall steel stack, hot-blast tanks, pipes |
| A-FURN-5 | `furnace_s5.png` | level 80: steel plant hall, three stacks, skylights |
| A-DEPOT-1 | `depot_s1_back.png`, `depot_s1_front.png` | level 1: open timber shed |
| A-DEPOT-2 | `depot_s2_back.png`, `depot_s2_front.png` | level 20: timber barn, slate roof |
| A-DEPOT-4 | `depot_s4_back.png`, `depot_s4_front.png` | level 60: steel-clad hall with rail-side door |
| A-DEPOT-5 | `depot_s5_back.png`, `depot_s5_front.png` | level 80: modern logistics hall, skylights |

## Priority 3 – moving parts and vehicles

| ID | File | Purpose | Canvas px | Anchor | Notes |
|---|---|---|---|---|---|
| B-WHEEL | `wheel_yellow.png` | Pulley wheel, seen **flat from the front** (a circle); the scene squashes and rotates it | 256 × 256 | centre | yellow spoked wheel as in the reference, 8 spokes |
| B-CAGE | `mine_cage.png` | Ore cage/skip hanging on the cable | 128 × 160 | top centre | isometric, empty; a second picture `mine_cage_full.png` with ore |
| B-CRANE | `crane_gantry.png` + `crane_trolley.png` | Yellow gantry crane frame; trolley with hook separately | 768 × 640; 128 × 128 | frame: ground point of the rear left leg at 120, 560; trolley: top centre | spans 3 tiles along the lower-left direction |
| E-TRUCK | `truck_empty.png`, `truck_loaded.png` | Teal flatbed truck as in the reference, driving toward the **lower right** | 384 × 256 | ground point under the centre | loaded = ingot stacks on the bed |
| E-TRAIN | `loco.png`, `wagon_empty.png`, `wagon_loaded.png` | Small industrial locomotive and flat wagon, toward the lower right | 448 × 288 each | ground point under the centre | |
| E-CART | `handcart.png` | Hand cart for stages 1–2 | 128 × 128 | wheel ground point | |
| F-WORKER | `worker_walk_sheet.png` | One worker, orange vest, helmet; 8 walking frames × 4 directions (lower right, lower left, upper left, upper right) | 8 × 4 grid of 96 × 128 cells | feet centre of each cell | optional second sheet `worker_work_sheet.png` (shovelling, signalling) |

## Priority 4 – resources

Code already produces 12 outlines × 5 sizes × 6 colours × 8 patterns × 8 turns and keeps each lump's look. Painted lumps
replace the outlines only:

| ID | File | Purpose | Canvas |
|---|---|---|---|
| D-ORE-SHEET | `ore_lumps_sheet.png` | 12 different ore lumps, neutral mid-grey so they can be tinted, light from upper left | 4 × 3 grid of 128 × 128 cells |
| D-INGOT | `ingot.png`, `ingot_stack.png` | one steel ingot (isometric, long side toward lower right); a stack of 6 | 128 × 96; 192 × 160 |
| G-ICONS | `icon_ore.png`, `icon_steel.png`, `icon_money.png` | top-bar icons as in the reference, no circular frames | 128 × 96 each |

Hot ingots are tinted by code (yellow → orange → grey); do not paint glow.

## Priority 5 – environment

| ID | File | Purpose | Canvas | Notes |
|---|---|---|---|---|
| H-TREE-CONIFER | `conifer_1.png` … `conifer_4.png` | four different conifers | 256 × 384 | anchor: trunk foot, bottom centre; the scene bends them in the wind |
| H-TREE-LEAF | `leaftree_1.png` … `leaftree_3.png` | three deciduous trees | 320 × 320 | same anchor |
| H-ROCK | `rock_1.png` … `rock_4.png` | boulders, mossy | 192 × 128 | bottom centre |
| H-FLOWERS | `flowers_sheet.png` | small flower and grass tufts, pink/white/yellow | 4 × 2 grid of 96 × 64 | |
| C-GROUND-DIRT | `ground_dirt.png` | packed earth for yard stages 1–2, tileable, top-down | 512 × 512 | |
| C-WATER | `water_tile.png` | calm river surface, tileable, top-down, without highlights (animated by code) | 512 × 512 | |
| H-FOREST-BACK | `forest_horizon.png` | band of distant forest for the upper edge, tileable left-right, fading to transparent at the bottom | 1536 × 384 | hazy, low contrast |

## Stays code-drawn (no asset needed)

Smoke, dust, sparks, fire glow, pouring stream, rain, snowfall, fog, cloud shadows, puddle reflections, snow caps, window
and lamp light, day/sunset/night tint, conveyor belt and rollers, cables, rails and road, selection outline, floating texts,
construction scaffold.

## Miniatures in the machine cards

Made automatically by scaling the building sprites; no separate pictures needed. If painted miniatures are preferred:
`mini_<building>_s<stage>.png`, 280 × 240, building centred, small grass base, no frame.

## What to report back with each delivery

File name, canvas size, anchor pixel actually used, and for furnaces the pixel positions of the chimney tops and of the
centre of the arch opening. If a rule above could not be met (for example light direction), say so; the asset can then be
marked temporary instead of being forced in.
