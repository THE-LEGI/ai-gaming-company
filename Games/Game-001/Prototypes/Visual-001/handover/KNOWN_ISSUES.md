# Known issues and limitations (as of Visual Prototype 004)

Status words used in this package: **implemented** (runs and is checked by an automatic monitor), **simulated by rule**
(runs, but a simplified rule stands in for the physics), **drawn only**, **planned**, **unverified**.

## A. Not verified on a real phone
1. No test on a Galaxy A52 5G / A54 5G has been done for any prototype version: picture rate, heat, battery, layout and look
   are unconfirmed. All measurements are from a desktop machine without a graphics card.
2. Cost of the mechanical simulation, measured in Node on that desktop: 0.015 ms per step (0.042 ms with all monitors), 120
   steps per second = under 2 ms per second of simulation. On a phone it is expected to be small but is **unverified**.
3. The black frames reported in Prototype 002/003 on the phone: one cause was removed in 003; whether it was the cause is
   still unproven.

## B. The mechanical simulation
4. **The mechanically correct chain runs only in the blueprint preview (wireframe).** The painted prototype scene still
   shows the simpler animations of Prototype 002/003. Integration waits for approved pictures; until then the prototype has
   two different representations of the factory. This is the largest gap between "specified" and "visible in the scene".
5. Simulated by rule, not by physics:
   * lumps inside both hoppers settle onto fixed places; they do not collide with each other or form a real heap;
   * lumps and ingots in flight are circles (radius 0.105 and 0.06) against line segments in four vertical planes; an ingot
     tumbling onto the slide plate is not a rigid box;
   * buckets and moulds are not collision bodies: a lump is "in" a bucket by a distance rule (0.06), an ingot leaves its
     mould at a fixed angle (104°), a lump leaves its bucket at 95° (or 135° when slow);
   * crane anti-sway = two chosen parameters (stiffness × 3, damping 0.30), not derived from the rope geometry;
   * rope stretch of the hoist = one damped spring; ropes have no weight, no sag, and the drum has no layers of rope;
   * belt tension is a constant; sag is a fixed curve, it does not change with load;
   * molten metal is a quantity with a delay line, not a fluid; the pouring stream is a straight line;
   * tub wheels, ram and tippler cylinder follow position commands with acceleration limits, not forces.
6. Tolerances that are larger than one might expect: an item may sit up to 0.03 tiles (6 cm) from its ideal path directly
   after a hand-over (largest seen 0.021 at chute → hopper, caused by settling onto the fixed places of point 5).
7. Ore lumps (0.42 m) and ingots (1.0 × 0.5 × 0.24 m) are larger than life so that they can be seen on a phone.
8. Cooling coefficients are chosen for watchability (minutes), not measured from real steel (hours).
9. Production rate at "normal": about 31 to 39 ingots in 8 to 10 minutes; the crane is idle part of the time. The visual
   rate is not yet tied to the economy's real rate (see `ARCHITECTURE.md`); the batch factor is specified, the coupling is
   planned.
10. Environment: one shared structure exists, but only the wind gust changes; the painted scene's weather is not wired to it.
11. Not modelled: lime-wash of returning moulds, slag, knock-out hammer, dust extraction, belt scraper, belt take-up
    (tension weight), rope winding layers, detaching hook and overwind protection in the headframe, safety gates at the bank,
    cage brake (safety catches), workers.
12. Vehicles: straight lane only; steering, reversing, tyre effects are specified, not built. Workers: specified, not built.

## C. Validation
13. The monitors and the simulation were written by the same author from the same design file. They are independent in
    code (the monitors read only positions, velocities, owners and events), but a wrong design assumption shared by both
    would not be caught. Eight deliberately introduced faults are detected; that proves the monitors react, not that the
    list of monitors is complete.
14. "Canvas resizing" and "background / foreground" are tested in a desktop browser by changing the window size and by
    feeding the page a 37 s clock jump. A real Android task switch (WebView paused, graphics memory discarded) is
    **unverified**.
15. Collision and clearance are checked for the material and the crane load. There is no general solid-against-solid check
    of machine parts against buildings in motion; for the mine the swept volumes are delivered as a picture
    (`3d/mine_s3/mine_s3_sweep.png`) for review by eye.
16. An error of this kind was found only by measuring and is corrected: ingots cooled to 41 °C before leaving the mould.
    A second one was found by running the asset validator on the own 3D model: the tippler posts stood inside the hopper.
    Others of this kind may remain.

## D. 3D foundation
17. Only the level-40 mine exists. Furnace, warehouse and the four other stages are not built (owner instruction: wait for
    the review of the first mine).
18. The model is geometry only: square and round bars, flat plates, one clay material. No I-beams, gussets, bolts, ladders,
    stairs, cables, signs. It is a base for painting, not a finished picture, and has not been reviewed by the owner.
19. A few thin faces of the tippler chute render dark (face orientation on a thin sheet). Cosmetic, to be fixed with the
    first revision.
20. Three keep-open limits were changed while building the model, because the first values (set in Prototype 003 before the
    machines were designed) cannot be met by any real structure: hopper opening 10 % → 20 %, sheave zone 15 % back+front →
    30 % front only, and the slit check now ignores single gap pixels of lattice work. The cage window passes at exactly
    its limit (45 % covered by front bracing): **the cage is harder to see behind the lattice than is ideal** and should be
    judged on the phone.
21. The validator's port check compares against a ports file written by the same script that built the model. The
    independent check is the object-ID pass: sheave centres 0.01 px from the calculated places; the drum is partly hidden,
    its centre cannot be measured that way (3.7 px bounding-box difference is the hidden part, not an error – unverified
    beyond that).

## E. Current pictures and prototype scene (unchanged from 003)
22. The pictures of package S3 v2 are temporary, not approved, and fail the validator (`diagnostics/validation-S3-v2/`).
23. Code-drawn belt, rollers, crane, truck, workers, trees in the painted scene are simpler than the buildings.
24. Owner's rating of the look: 50 of 100. Nothing in Prototype 004 changes the look of the scene; it corrects the
    mechanics and prepares exact base pictures.

## F. Templates and manifest
25. Templates for furnace and warehouse now carry the new machine positions (hopper, hood, elevator, hatch, raised casting
    line, table height), but their building volumes are still the simple ones of 003 and no 3D base exists for them.
26. Part canvases in the manifest are proposals; those with a 3D base are cropped renders with their own offsets
    (`3d/mine_s3/mine_s3_parts.json`). When the refined parts come back they are placed by those offsets, or re-exported on
    the manifest canvas: to be agreed with ChatGPT.

## Added with Prototype 005

- The world picture is flat-shaded vector drawing; the rebuilt 3D mine is not used by the runtime yet.
- Night under cloud is too uniformly dark away from the lamps.
- Trees do not sway; reflections are simple shapes; snow is one layer with cut-outs.
- The carrier waits for stacks at or below 350 °C, so the first truck arrives about 360 s after a cold start at normal speed.
- Sound was synthesised but never listened to in this environment.
- With a 4x CPU throttle the test browser reaches 50 ms (LOW) and 67 ms (STANDARD) per frame; no phone was measured.
- Four new 3D parts (cylinder, rod, bank gate, isometric sheaves) are missing in ASSET_MANIFEST.json.
- 29 of the 32 regions are table entries on placeholder biomes.
- All changes to the game's own screens (section 10 of the brief) are open.
