# Level-40 mine - 3D foundation, model 006

Geometric base of the mine at stage 3 (from level 40), built by script from the mechanical design (`design.json`, written from
`tools/handover/mech/design.js`). It is **not art**: flat provisional materials, no textures, no wear. It is the exact ground for the
artistic refinement and, new in 006, the source of the **runtime pack** in `runtime/`, from which the game can composite the working
mine exactly. Not reviewed by the owner.

Same mine as 005: ports, pivots, travel limits, draw origin and units are unchanged (27 connection places agree with `design.json`
to 0.000 px; the largest silhouette drift is 1.80 px, limit 3). What changed is that nothing that moves is baked into the fixed
building any more, that no part intersects another in any of 88 states of the working cycle, and that the building is cut up so that
a 2D renderer gets the depth right.

## Reproduce

Python with the `bpy` module 5.x (or Blender with `-b -P`), numpy and Pillow. From `Visual-001/`, with M = `handover/3d/mine_s3`:

    node tools/blender/design_dump.js                                              # design.json from mech/design.js
    python tools/blender/mine_s3.py M/design.json M 64                             # 1024 masters, data passes, motion test, scene    4 min
    python tools/blender/post_mine.py M                                            # crops, masks, parts.json, contact sheets
    python tools/blender/mine_runtime.py M/design.json M <scratch> M/runtime 64    # runtime pack (2x renders stay in scratch)        7 min
    python tools/blender/mine_lookpack.py M/design.json <1|20|60|80> <scratch> M/looks/<look> 40           # one look of Alpha 08A (--reuse: pack again without rendering)
    python tools/blender/compose_check.py M/runtime M/design.json <scratch> 48     # pack against true renders, 14 poses, 5 faults   10 min
    python tools/blender/export_mine.py M handover/ASSET_MANIFEST.json handover/GEOMETRY.json            # 39 checks, export/
    python tools/blender/export_mine.py M handover/ASSET_MANIFEST.json handover/GEOMETRY.json --selftest # 8 planted faults
    python tools/blender/reference_sheets.py M/design.json <scratch> M/reference 48                      # reference sheets          7 min
    python tools/blender/inventory_mine.py M handover/ASSET_MANIFEST.json                                # INVENTORY.json

Times: 4 CPU cores, Cycles. `mine_model.py` holds the model class, the kinematics and the mesh tests, `mine_geometry.py` the geometry.

## What is in the folder

`INVENTORY.json` lists every file with what it is, its logical part, anchor, masks, template and manifest entry.

| Files | What |
|---|---|
| `mine_s3_complete / _back / _front.png`, `mine_s3_material*.png` | 1024 masters, anchor (512, 440): everything at rest; the fixed building split into back and front; neutral clay and provisional materials |
| `mine_s3_mask_snow / _gloss / _lights.png` | masks of the fixed building, 8-bit grey |
| `mine_s3_id / _sweep / _depth / _normal / _ao.png`, `mine_s3_passes.json` | data passes; the ID table has one colour per component AND layer |
| `part_<name>.png`, `partm_<name>.png` (16 parts), `mine_s3_parts.json` | movable parts free-standing, cropped, both looks in one rectangle, with offset and anchor |
| `wheel_face.png`, `wheelm_face.png` | head sheave face-on, neutral and material (005 delivered the neutral one twice) |
| `mine_s3_components.json` | 210 components with the layers their objects really lie in (`layers`), material, parent, origin; pivots of the parts |
| `mine_s3_ports.json`, `mine_s3_meta.json` | connection places in pixels; projection and all 35 named points in tiles and pixels |
| `mine_s3_motion.json`, `motion-check.jpg` | mesh tests over the working cycle; five rendered states |
| `mine_s3.blend` | the scene |
| `runtime/` | the runtime pack: see `runtime/README.md` |
| `looks/<1, 20, 60, 80>/` | Alpha 08A: the same mine in the looks for 1, 20, 60 and 80 machines (fixed building, occluder layers, masks, ground shadow, `look.json`). Look 40 is `runtime/` itself. Made by `tools/blender/mine_lookpack.py` from the changes listed in `mine_looks.py`; it stops when a look collides, misses a layer or exceeds a limit for free sight |
| `reference/` | four reference sheets (assembled / static / occluders, and every movable part on its own; both looks) |
| `export/` | parts on the canvases of `ASSET_MANIFEST.json`, placing of all parts, check report, `FILES.json` |
| `validation/` | output of `handover/tools/validate_assets.py` for model 006: 27 checks, 0 failed, 0 skipped |

Counts (model 006.0): 807 objects (428 fixed back, 85 fixed front, 253 movable, 37 swept volumes, 4 ground), 210 components,
292 object IDs, 37 sprites of movable parts, 25 groups of swept volumes, 16 part masters.

## The model

Nothing that moves in the simulation is part of the fixed building. Movable: cage (far and near half), counterweight, drum (three
flanges, two barrels, turning face features), brake disc with two sliding shoes, flexible coupling, two head sheaves (rim and hub
do not show their turning, the spoke set does), two keps bolts, tub ram (first stage, second stage, head, pawl), bank gate leaf,
tub (far half, near half, end door), tippler cradle, tipping cylinder barrel and rod, hopper slide gate (plate; tail with clevis and rod).
Ropes, rope turns on the drum, hoses, belt, ore and people are not modelled: the game draws them (the points it needs are in the
runtime manifest).

Every moving group has a swept volume (`mine_s3_sweep.png`). The mesh tests (`mine_s3_motion.json`) run over 88 states of the cycle:
(1) no movable part touches a fixed part or a part of another body, (2) no fixed part lies in a swept volume, (3) every movable part
stays inside the swept volume of its group. Result of 006.0: 0 / 0 / 0.

## Checks (`export/EXPORT_REPORT.json`)

39 checks, 0 failed. Keep-open zones of `GEOMETRY.json`, measured on the final layers (share of the zone covered, alpha > 128):

| Zone | Limit | 1024 front master | Runtime occluder layers |
|---|---|---|---|
| cage window | 45 % | 39.5 % | 44.2 % |
| hopper opening | 20 % | 11.3 % | 13.4 % |
| sheaves (sheave 1) | 30 % | 0.0 % | 5.2 % |
| sheave 2 (no zone in GEOMETRY.json; same rule) | 30 % | 19.1 % | 19.9 % |

The front master holds the objects assigned to the front layer; the occluder layers of the pack are found by depth (everything
of the building that is nearer than the space a part moves in), so they cover a little more.

## Known limits

* The flexible coupling is modelled and turns, but the gear casing hides it completely from the game camera (0 visible pixels).
  Showing it needs a change of the design (more room between coupling and casing).
* The part masters without an entry in `ASSET_MANIFEST.json` (bank gate, brake shoes, coupling, cylinder, rod, gate rod, keps, ram,
  both sheaves) are delivered as cropped masters; `export/mine_s3_pivots.json` holds their placing.
* `parts/tub_loaded.png` and `parts/ore_lumps.png` of the manifest have no 3D base here: the load is drawn by the game.
