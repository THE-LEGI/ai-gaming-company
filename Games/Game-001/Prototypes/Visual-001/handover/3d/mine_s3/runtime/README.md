# Runtime pack of the mine, level 40 (model 006)

Everything a Canvas-2D renderer needs to draw the mine for any state of the simulation, cut out of the 3D model.
`tools/blender/compose_check.py` holds a reference compositor (class `Compositor`, about 100 lines, numpy + Pillow only) that
draws the mine from nothing but this folder; the check beside it compares its picture with true renders. Read it as the
specification where this text is too short.

## Files

| File | Scale | What |
|---|---|---|
| `mine_s3_runtime.json` | | the manifest: every rectangle, anchor, motion, the draw order, all points |
| `mine_s3_static.webp` | 2x | the fixed building, cropped (`files.static.offset_px`) |
| `mine_s3_fronts.webp` | 2x | atlas: one occluder layer per moving group (`fronts`) |
| `mine_s3_parts.webp` | 2x | atlas: sprites, frames, face-on textures (`sprites`, `framesets`, `textures`, `coupling`) |
| `mine_s3_masks.webp` | 1x | R = snow, G = gloss, B = lights of the fixed building (`files.masks.offset_px`) |
| `mine_s3_ground.webp` | 1x | black with alpha: shadow of the building on the ground; draw it on the ground before everything else |
| `compose_check.json`, `compose_check.jpg` | | result of the check (14 poses, 5 planted faults) |

Units: `tiles` are game tiles local to the mine plot (world tile minus the plot origin). `px` are pixels of the 1024 canvas of the
building (1x) whatever the scale of the picture; multiply by `scale` for pixels of a page. A `rect` is x, y, w, h in pixels of its page.
Projection: `px = 512 + 60 (x - y)`, `py = 440 + 30 (x + y) - 73.4847 z`.

## Drawing

Go through `recipe` from the first step to the last. A step is one of

* `{"draw": name}` - draw a layer. Look the name up in this order: `static`, `coupling`, `sprites`, `framesets`, `texture_instances`.
* `{"front": group}` - draw the occluder layer `fronts[group]` at its `offset_px`. It is the fixed building where it stands in front
  of the space that group moves in; it never moves.
* `{"call": name}` - the place in the order where the game draws something of its own (ropes, rope turns on the drum, hoses, ore, belt).
  The pack holds none of these. The occluder layer that follows a call hides what the building hides of it.

A step may carry `clip` (draw only inside `clips[clip].polygon_px`) and `when` (a list of conditions that must all hold:
`{"var", "ge"}` means state value >= number, `{"var", "lt"}` means <).

Kinds of layer:

* **sprite** (`sprites`): the picture was rendered at `offset_px`. `motion.type` `fixed`: draw it there. `slide`: move it by
  `axis * k * (state[var] - ref)` tiles (the difference is capped at `max` where given), projected with the formula above.
  `counterZ` is not a state variable of its own: `numbers.counterZ` gives it from `ropeZ`.
* **frames of a tilting part** (`framesets` with `by: "tilt"`: cradle, tub_back, tub_front, cyl_barrel, cyl_rod): 11 frames, every 5 degrees
  of cradle tilt, rendered in the true pose. Take the frame nearest to the tilt. Put its `anchor_px_in_sprite` on the projection of
  the anchor point as it is NOW (`tub_pivot`, `tippler_pivot`, `cyl_base`, `rod_eye`; formulas in `kinematics`, numbers in `numbers`).
  Then turn it by the rest `rot(now) - frame.rot` (at most 2.5 degrees) about that point with the affine map given in
  `kinematics.residual` (a turn in the x-z plane seen in the projection; it is NOT a turn of the picture).
  The tub uses the same frames wherever it stands: with tilt 0 it is frame 0 moved to the tub pivot.
* **frames of the bank gate** (`framesets.bankgate`, `by: "bankGate"`): 31 frames over the quarter turn; nearest frame, drawn at its `offset_px`.
* **face-on texture of a turning part** (`texture_instances` with `angle`): the texture shows the face seen along its axle
  (right = +x, up = +z, at angle 0). A texel (u, v) from `centre_texel` lies at
  `centre + t (u cos a + v sin a, 0, u sin a - v cos a)` with `t = tiles_per_texel`, `a = state[angle]`; project it. This is one affine
  map per frame (`setTransform`). Multiply the colour by `gain` (the face-on render is lit evenly; the gain carries the light of the place).
  A sheave has two spoke planes: draw the texture first at `also_at_y` with `also_gain`, then at `centre_tiles`.
* **tub door** (`texture_instances.tub_door`): a flat leaf hanging from a hinge along y at the top of the discharge end of the tub. A texel (u, v)
  from `hinge_texel` lies at `hinge + (0, u t, 0) + v t (sin w, 0, -cos w)`, `w = door - tilt`, hinge = tub point `numbers.door_hinge`.
* **coupling**: 6 frames over one period of 60 degrees of `motorA`, and one blurred frame for speeds at which single frames would flicker.

Angles follow `EFDesign.wheelPoint`: positive from +x towards +z, about an axle along y.

## What the check found (see `compose_check.json`)

The class-map test passes for all 14 poses; the largest remaining errors are at the mouth of the ram barrel (the end of the first stage
shows where the barrel collar should hide it: a region of 59 pack pixels, about 15 pixels at 1x) and at the far end of the tilted cradle
(53 pack pixels). State values outside `state_ranges` of the manifest were not rendered or tested.
The composed picture differs from a true render by light only: a moving part keeps the light of the place it was rendered in, and moving
parts cast no shadow on the building.

## Limits

* The pawl has two pictures (hooked, lifted); it switches at `pawl = 0.5`.
* The wheels of the tub do not turn (3 px radius at 1x).
* Tilting frames are pictures of solids turned as flat pictures for the rest angle; the error stays below one pixel at 1x (measured).
* The coupling sits behind the gear casing: no pixel of it is seen from the game camera (measured on the object-ID pass). The frames
  are in the pack; the recipe draws them, the occluder layer hides them.
* Scale: the pictures are 2x. For a 1x or 1.5x pack scale the pages down (premultiplied) and keep the manifest: all `px` values are 1x.
  `sizes_bytes` lists the measured sizes.
