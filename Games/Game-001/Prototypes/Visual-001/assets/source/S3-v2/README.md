# Endless Factory · S3 v2 · Claude handoff

Please treat this as a visual quality correction. Work only in Games/Game-001/Prototypes/Visual-001. Replace the old six files and ports.json together. Keep the procedural fallback. No release, live game, economy, save or permission changes.

The previous set showed uneven roof lines, coloured edge fringes and mismatched connections. The old furnace had a closed grille where the belt was supposed to feed it. The split depot and empty bearings are intentional. This revision supplies new artwork with an open intake, separate wheel, revised masks and coordinates. Both 512 px ground textures are unchanged.

## Registration and geometry

Use for machine tier S3 starting at level 40. Retain the 1024 square transparent margins. For a 40 × 20 tile draw at plotOrigin minus (512,300)/3, size (1024,1024)/3. For each visual port use plotOrigin + (port − anchor)/3. Apply device scaling once. No independent cropping, auto-centering or extra projection of the sprites.

The 120 × 60 diamond has axes (60,30) and (−60,30), giving slopes ±0.5 and screen angles ±26.565 degrees. A matching orthographic camera looks down 30 degrees at a 45 degree yaw. Each sprite was registered using one global affine correction preserving vertical lines. See preview/angles.png for the six guides on the hopper and two foundations. The selected guide axes match mathematically. Painted detail can diverge locally. Roof pitches, diagonal braces and slanted tower legs have their own angles. No claim of exact 3D reconstruction.

## Draw order

- Mine. Draw mine_s3.png, then the moving equipment. For each bearing translate the Canvas context to its centre, transform(0.21,0.105,0,0.257,0,0), rotate(angle), draw optional/wheel_yellow.png at (−128,−128) at native size, then restore. Rotate before projection in object space so the wheel maintains its elliptical silhouette. Keep cable contact fixed. Mask the cage inside the portal.
- Belt. Keep simulation anchors unchanged. Bridge mine outlet (614,514) to the conveyor and its far end to the furnace intake (309,395) with local chutes. These are separate sprite coordinates. Check near lips occlude cargo correctly.
- Furnace. Emit smoke at both chimney centres, clip active fire to fireClip, pour at pourLip. Stop effects with production. Recheck masks at 3×.
- Depot. Draw depot_s3_back.png, stock clipped to stockClip, then depot_s3_front.png at identical coordinates. Empty composition matches the full image with zero differing pixels. Test empty, half and full.
- optional/*complete.png are static alternatives for cards and review. Never draw them on top of active layers. The two preview sheets and check.html are QA only. Extract the whole ZIP before opening check.html. The blocks demonstrate clipping only. Coloured guides are optional diagnostics.

## Return evidence

Show a clean phone screenshot and a separate overlay of planned vs painted hooks. Check mixed levels 20/40/60, stopped and congested flow, sunset and rain, reduced motion and hidden tabs. Test 320×568, 360×640, 360×740 and 412×915. Keep all purchase controls above navigation, hide performance overlay by default and distinguish machine capacity from actual income. Return offline HTML and close-ups of handoffs, report misalignment, runtime and packed size. Flag defects explicitly. Do not mark as approved until reviewed on A52/A54.

References for grid ratio and sprite offsets
- https://jeffdaze.com/code/isometric2/assets/isometric%20assets/Making_Isometric_Social_Real_Time_Games_with_HTML5_CSS3_and_JavaScript.pdf#page=61
- https://doc.mapeditor.org/en/stable/manual/editing-tilesets/
