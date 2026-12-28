# Recommended order of asset creation

The order puts the cheapest proof of method first. Do not paint 60 files before one building has passed.

**Step 1 – one complete proof (stop and review afterwards)**
1. `parts/wheel_face.png` (face-on wheel).
2. `buildings/mine/mine_s3_back.png`, `mine_s3_front.png`, `mine_s3_ports.json`.
3. `parts/cage.png`, `parts/tub.png`, `parts/tub_loaded.png`.
Validate. Claude integrates the mine at stage 3 with the full hoisting cycle. Owner reviews on the phone.
Decision point: does this method reach the wanted quality? If not, change the method (see `GRAPHICS_PIPELINE.md`) before going on.

**Step 2 – the rest of the chain at stage 3**
4. `buildings/furnace/furnace_s3_*` (back, front, masks fire and runner, ports) and `parts/bucket.png`, `parts/mould.png`, `parts/caster_frame.png`, `parts/ingot.png`.
5. `buildings/depot/depot_s3_*` (back, front, mask stock, ports) and `parts/crane_bridge.png`, `crane_trolley.png`, `crane_hook.png`, `truck.png`.
6. `parts/belt_segment.png`, `belt_leg.png`, `roller_segment.png`, `ore_lumps.png`.
7. `ground/ground_yard_stone.png`, `ground_grass.png`, `ground_patches.png`.
Result: one complete, connected production chain at level 40.

**Step 3 – masks for stage 3**
8. `*_mask_lights.png`, `*_mask_snow.png`, `*_mask_gloss.png` for the three buildings.

**Step 4 – the other stages**, one building at a time, in the order 2, 4, 1, 5 (neighbours of the approved stage first, so
style drift shows early): layers, ports, then masks.

**Step 5 – life**
9. `parts/worker.png`, trees, rocks and further props (not specified yet; they follow the same projection, scale and light).

Count (`ASSET_MANIFEST.json`): 105 building files (3 buildings x 5 stages: 2 layers, 3 to 5 masks, 1 ports file), 16 part files, 3 ground files = 124.
