# Order of work under pipeline B

Pipeline B: Claude builds an exact 3D base and renders layers, parts, masks and ports; ChatGPT refines the renders
artistically and reviews. One building is finished and approved before the next is started.

**Step 1 – the level-40 mine (stop and review afterwards)**
1. Done by Claude: `3d/mine_s3/` (layers, 8 parts, wheel, masks, ports, reference passes).
2. ChatGPT reviews mechanics (`mechanism-preview.html`, videos) and the base geometry; lists what is wrong or missing.
3. Claude revises the model. ChatGPT refines `mine_s3_back.png`, `mine_s3_front.png`, `wheel_face.png`, `cage.png`,
   `tub.png`, `tub_loaded.png`, `counterweight.png`, `winding_drum.png`, `tippler_cradle.png`, `gate_plate.png`.
4. Validate with `--step 1` (masks are **not** due in this step; a missing mask is reported as SKIPPED, not FAIL).
   Claude integrates the mine with the full hoisting cycle into the prototype scene. Owner reviews on the phone.
Decision point: does this method reach the wanted quality?

**Step 2 – the rest of the chain at level 40**
5. Furnace: 3D base, then refinement; parts `bucket`, `hatch_door`, `mould`, `mould_fill_mask`, `caster_frame`,
   `caster_sprocket`, `ingot`.
6. Warehouse: 3D base, then refinement; parts `crane_bridge`, `crane_trolley`, `crane_tongs`, `crane_tong_arm`, `truck`,
   `truck_wheel`.
7. `belt_segment`, `belt_leg`, `belt_pulley`, `belt_hood`, `roller_segment`, `ore_lumps`; the three ground files.

**Step 3 – masks of level 40**: re-rendered by Claude on the refined layers (`*_mask_lights`, `_snow`, `_gloss`, `_fire`,
`_runner`, `_stock`).

**Step 4 – the other stages**, one building at a time, in the order 2, 4, 1, 5.

**Step 5 – life**: workers (skeleton, see `VEHICLES_WORKERS.md`), trees, rocks, props.

Counts (`ASSET_MANIFEST.json`): 105 building files (3 buildings × 5 stages), 28 part files, 3 ground files = 136. Each entry
has file name, canvas, anchor, template (or the reason why none is needed), acceptance criteria and its step.
