# Independent audit of asset package "S3 trial 01" and of its integration

> Record only. Package "S3 trial 01" and its integration were discarded on 2026-12-28 and replaced by "S3 v2"
> (`PROTOTYPE-002.md`). The package files are no longer in the repository. Sections 6–10 (root cause, methods, Blender
> test) remain valid.

Date 2026-12-28. Auditor: Claude (development). Package: `assets/source/S3-trial-01/` (mine_s3.png, furnace_s3.png,
depot_s3_back.png, depot_s3_front.png, ground_yard_stone.png, ground_grass.png, ports.json).

**Verdict: no file of the package is fit for production. The three buildings need structural reconstruction, the two
ground textures need regeneration. All six stay in the prototype as TEMPORARY diagnostic art only.**

Method: every file inspected at original size, enlarged 2–4 times, at phone size inside the scene, on grey, white and
magenta. Straight edges measured with an edge detector and a line finder (`tools/audit-lines.py`), transparency counted
per pixel, texture joins measured as colour difference across the wrap. Evidence pictures: `docs/audit/`.

Reference directions of the game's projection (2:1 tiles): edges along x run 26.57° downwards to the right, edges along
y 26.57° upwards to the right, vertical edges 90°.

## 1. What is good and can be kept

- Canvas 1024 × 1024, anchor (512,300), footprint size, transparent background: correct in all four building files.
- Light direction (upper left) is consistent in all buildings. No ground shadow is painted in.
- Cut-out edges are clean: no dark or light fringe (07-cutout-edge.jpg).
- Colour palette, materials and amount of detail match the concept reference and read well at phone size. They are a
  valid **style target**.
- `fireClip` follows the painted arch within about 3 px; `stockClip` and `floor` follow the painted opening and floor;
  chimney points sit in the rim centres. The idea of a ports file with masks works.
- The two warehouse layers do not overlap (0 shared pixels) and reconstruct the building.
- ground_grass.png wraps without a join (difference across the wrap 5.0 / 4.1, inside the picture 4.9 / 4.2).

## 2. Confirmed defects

### 2.1 All three buildings: no common projection (root defect)

Share of straight-edge length within 1.5° of the correct direction:

| Picture | edges along x | edges along y | vertical edges |
|---|---|---|---|
| mine_s3 | 18 % (most lie 5–6° too flat, about 21°) | 0 % (spread −7° … +8°) | 33 % (tower legs lean by design; shed and hopper are upright) |
| furnace_s3 | 10 % (two groups: roof and eaves 4–5° too flat, plinth and sill 2–3° too steep) | 80 % | 90 % |
| depot_s3_front | 76 % | 85 % (eave 23.6°, base 26.6°) | 99 % |

The three pictures were drawn with three different cameras, and furnace and warehouse contain perspective convergence
(walls get lower with distance, windows get smaller). In a game with one fixed orthographic view this cannot be repaired
by scaling, shearing or masking, because the error differs between parts of the same building.
Evidence: 04-edge-directions.jpg (green = correct, orange = too flat, pink = too steep).

### 2.2 mine_s3.png (01-mine-defects.jpg)

1. Pulley mounting: two single lugs with one hole each at different heights, joined by a bar. No sheaves, no shared
   axle line, no room for a wheel between two bearings.
2. The deck under the lugs is a closed grating: a rope cannot pass down.
3. No shaft: the tower stands over a horizontal tunnel portal; inside the tower is a closed platform. A cage has no path.
   A headframe and a drift portal are two different mine types in one object.
4. No winding engine: the shed has no rope opening, the ropes would end nowhere.
5. No transfer path from the tower or from the portal to the hopper. The hopper is a separate object behind a tower leg.
6. Hopper outlet at (711,490); required (620,444): 91 px to the right, 46 px lower = 1.5 tiles outside the plot.
7. Hopper rim and shed roof are drawn about 21° instead of 26.57°.
8. Copper pipe runs from the shed into the portal masonry: no function.
9. Side balcony hangs on a brace without access.

### 2.3 furnace_s3.png (02-furnace-defects.jpg)

1. Left eave is curved; the roof over the gable wall is a flat fan without structure.
2. The large chimney cuts through the roof lantern; the lantern is kinked around it and its two halves have different
   directions and ridge heights.
3. Ridge line has a step near the small chimney.
4. Gable wall: the three windows step down and shrink towards the right more than the wall does; eave 4–5° too flat,
   plinth 2–3° too steep on the same wall.
5. Pipes: one starts at the roof corner out of the wall, the double pipe ends in a bracket, the tank is connected to
   nothing that uses it.
6. The "intake" at (260,411) is a ventilation box at ground level, not an ore intake; required (323,411): 63 px.
7. The arch opens into an empty brick room: no furnace body, no tap hole, no runner. Molten metal has no source.
8. Chimneys stand on the roof with no visible relation to a furnace below.
9. Left corner pier is wider at the top than at the plinth.

### 2.4 depot_s3_back.png / depot_s3_front.png (03-depot-defects.jpg)

1. Ridge cap bends upwards and widens towards the far end.
2. Slate rows are not parallel to the eave, have steps, and single slates are 60–70 px long (more than half a tile);
   the scale of detail does not match the bricks of the furnace.
3. Side wall converges: eave 23.6°, base 26.6°; the three windows have three sizes.
4. Interior: the visible floor ends at a back wall 1.9 tiles behind the opening, the outside wall is 4.4 tiles long. The
   interior is less than half the building.
5. Left front post stands outside the wall line of the interior.
6. Nothing in the picture is prepared for goods arriving or leaving: no roller entry, no crane rail, no loading edge.
7. The front layer contains only roof, truss, posts and the side wall, so stock is hidden correctly at every fill level,
   but the usable stock area is 4.5 × 1.9 tiles only.

### 2.5 ground_yard_stone.png (05-stone-seam.jpg, 06-ground-2x2-repeat.jpg)

1. **Visible join.** The top and bottom rows were cross-faded: a half-height row with doubled, ghosted joints. Colour
   difference across the left–right wrap 9.5 against 4.2 inside the picture.
2. The pattern is a regular wall bond (running courses), not yard paving; in the scene it reads as a brick wall laid flat.
3. Each stone has a painted highlight on its upper edge and a shadow on its lower edge: baked directional light that
   contradicts a ground plane seen from above and the moving time of day.
4. Repeats every 512 px = 3.4 tiles; the repeat is visible.
5. No wear, no stains, no variation over larger areas (variation of 64 px block averages: 2.7 of 255).
6. No transition pieces to grass.

### 2.6 ground_grass.png

1. Practically one flat colour: variation of 64 px block averages 0.9 of 255.
2. Saturation 190 of 255, mean colour RGB (95,136,35): artificial next to every other element.
3. One blade pattern everywhere; no clover, soil, moss, dry patches.

## 3. Additional defects found (not in ChatGPT's list)

1. No pixel in three of the four building files is fully opaque (alpha maximum 253–254; mine: 82 pixels at 255). The
   buildings are 0.4–0.8 % see-through. Invisible, but it shows the pictures went through a lossy cut-out step.
2. Stray pixels with alpha 1–8 lie up to 74 px away from the building (mine 3,593, depot front 2,640, furnace 1,772).
3. Scale of detail is inconsistent between buildings (window, slate, brick and railing sizes).
4. No building has a door for people.
5. Nothing was delivered that the first manifest required for animation: no wheel, no light mask, no roof mask, no front
   trim for the mine.
6. ports.json calls its own values "approximate"; the outlet and intake values describe where the picture ended up, not
   where the plan needed them.

## 4. Suspected, not confirmed

- Number and position of the tower legs (three are visible, a fourth may be hidden): cannot be decided from one view.
- Whether the chimney rims are correct ellipses for the projection: not measured.
- Whether colours shift at phone size on real screens: needs the owner's phone.

## 5. Defects of my own integration (prototype 002)

1. I wrote that the pictures "raise the quality of the buildings to the level of the concept reference". I judged
   surface and style and did not audit geometry. Withdrawn.
2. I wrote "no seam found" for the stone texture. Wrong: the join in 2.5 is visible. I had looked at a reduced 3 × 3 view only.
3. I compensated the connection defects by moving the pictures up to 1.65 tiles and re-routing belt, bed, road and crane.
   This was reported, but it hides the root cause, and in the manifest I proposed to make the defective positions the
   standard for later stages. Withdrawn.
4. Invented compensations with no basis in the pictures: a tub in the portal instead of a cage, ropes drawn over the
   braces, wheels placed on lugs that cannot carry them, fire in a room without a furnace, glow dots as windows, ingots
   that disappear at the bed end.
5. The engine draws heights with 22 px per tile at 20 px half tile width (factor 1.10). A true 2:1 orthographic view
   needs 24.49 (factor 1.2247). Code-drawn buildings are therefore about 10 % too low compared with any correctly
   rendered model. Must be unified before new sprites are made.
6. All performance numbers are from a desktop without graphics chip. No phone measurement exists.
7. The automated check proves layout and function, not visual quality.

## 6. Root cause

Each building was generated as a separate image by an image generator and then scaled and placed to hit an anchor. An
image generator has no camera and no geometry: it imitates an isometric look and adds perspective, and it draws machine
parts by appearance, not by function. Registration afterwards can match one point (the anchor) and the footprint size,
never the direction of every edge or the position of a functional part. The workflow "generate, then register" is
therefore not suitable for buildings that must share one projection, connect to each other and carry animation.
It remains suitable for organic objects without functional geometry (trees, rocks, plants, ground textures, icons).

## 7. Production methods compared

Scale: ++ very good, + good, o medium, − weak, −− unsuitable.

| | A generated 2D pictures | B hand-authored SVG/Canvas | C code-built isometric + textures | D 3D models rendered offline to sprites | E real-time 3D | F hybrid: D + generated materials and environment |
|---|---|---|---|---|---|---|
| Visual quality | ++ surface, − structure | o | o | + (depends on materials) | o on phones | ++ possible, not yet shown |
| Geometric accuracy | −− | ++ | ++ | ++ | ++ | ++ |
| Animation | − (no parts, no layers) | + | + | ++ (any part, any frame, exact masks) | ++ | ++ |
| Phone performance | + | + | + | + (same as A) | − (battery, WebView risk) | + |
| Development effort | low per picture, high per fix | high per building | high | medium once, low per building after | very high | medium |
| Automation | − (every picture needs audit and rework) | o | + | ++ (one command) | + | + |
| Consistency | −− | + | ++ | ++ | ++ | ++ |
| Building upgrades (5 stages) | −− (each stage a new lottery) | o | + | ++ (parameters) | ++ | ++ |
| Maintainability | − | o | + | + | − | + |
| Offline | yes | yes | yes | yes | yes | yes |
| Extra cost | none | none | none | none | none | none |

B is what prototype 001 does today (the "Vom Programm" view): exact but visibly simple. E is not needed because the
camera never moves, and it would replace the whole renderer.

## 8. Blender feasibility (tested, not assumed)

- Blender 5.3.1 installs here as the free Python module `bpy` (`pip install bpy`, 428 MB, GPL, no account, no cost) and
  renders without screen and without graphics chip using the Cycles renderer on 4 processor cores.
- Test `tools/blender/mine3d.py` (190 lines): builds a headframe from code — four legs with bracing, backstays towards
  the winding house, sheave deck with an opening, two sheaves on one axle line, winding house with rope opening, shaft
  collar, cage, tipping floor, chute, hopper, outlet — and renders registered layers on the 1024 canvas with anchor
  (512,300): back, cage, front (correctly cut where other parts cover it), window-light mask, and 8 frames of a turning
  sheave. It writes a ports file computed from the same 3D coordinates.
- Result: the hopper outlet lands at (620.0, 439.6), the planned belt start, by construction. The rendered tile grid
  matches the game grid. Total time for 5 layers and 8 wheel frames: 45 s (7–8 s per 1024 × 1024 layer at 48 samples).
- **Not shown:** the look. The test uses plain procedural materials and looks like a simple 3D model, clearly below the
  generated pictures in surface quality (08-blender-proof-registered.jpg). Whether textures, outlines and light can
  reach the illustrated style is the open question and needs one focused look test.
- Blender is a tool for producing pictures. It is not part of the game, the APK or the release pipeline.

## 9. Recommended architecture: F

1. Claude builds every building as a parametric 3D model from code (stage = parameters), in one coordinate system, with
   the connection points as inputs.
2. One fixed orthographic camera (45° round, 30° down) and one light set for everything.
3. Per building and stage, one command renders: back and front layers, moving parts as their own sprites or frame
   strips, masks for window light, snow and fire, and a ports file. All exact by construction.
4. ChatGPT supplies the surface: seamless material textures, colour palette, design sheets, ground and nature artwork.
5. The game keeps its Canvas 2D renderer and animates the layers. No new runtime technology.
6. Every delivered or rendered picture passes an automatic gate (edge directions, port positions, seam difference,
   transparency) and a written visual audit before the owner sees it as a candidate.

Optional later: an AI repaint of a finished render for more painterly surfaces — only if the repaint passes the same
gate against the render (silhouette and edges within 2 px); otherwise it is rejected.

## 10. Next step proposed

One look test on one building (mine, level 40): proper model with rivets, plates and bevels, textures from ChatGPT,
outline and light tuning, integrated in the prototype beside the temporary picture and the code-drawn version. The owner
decides on that comparison whether F becomes the production method. No further building stages before that decision.
