# Object registry and world rules (permanent standard)

Effective from TASK-003a for every later task. The owner's instruction is: every object of the game must make sense in one physical
world that is seen through a camera, and every object must have a name. This file is the working standard; the data is in `../registry/`.

## 1. One world

- One world in tiles (1 tile = 2 m), x to the lower right of the screen, y to the lower left, z up. Geometry numbers live in ONE place:
  `tools/handover/mech/design.js` (all stages), the level-40 mine model (`tools/blender/mine_geometry.py`, read through
  `handover/3d/mine_s3/design.json`), and the site plan (`tools/handover/world/site.js`).
- Projection, collision, cutaway, shadow and selection are all derived from that world pose at the same simulation time. Depth is never
  read from a label or from the order of flat pictures.
- Before something is drawn, its record says: what it is, what it does in the real process, what carries or drives it, how it meets its
  neighbours, what it must never do. For unusual machinery the real principle is looked up and cited in the record (`evidence`).
  Stylisation and assumptions are marked as such.
- Complete the object mapping of an area BEFORE changing it.

## 2. Identity

- Every mesh, moving sprite, procedural element, effect, helper and screen control resolves to a record with a stable ID, or to a
  documented helper. One physical part may span several sprites or draw passes; it still has one ID.
- Classes: `assembly`, `part_type`, `instance`, `material`, `effect`, `geometry_helper`, `screen_control`.
  A repeated identical object (bolt, post) is ONE part type with a shared definition and one instance ID per socket
  (`<part type>#<key>`). A painted pattern is a material, never a collider per brick. Cargo uses the spawn IDs of the simulation.
  Particles share an effect definition. No physics body per decorative element.
- IDs are minted once (`node tools/registry/mint.js`) and written into the ledger `registry/LOCK.json`. A renamed label, a reordered
  mesh, a camera change, a new stage or another language never changes an ID. An ID that is no longer used is moved to `retired`
  with its replacement and a line in `history`; a split names both successors. Nobody reuses an ID.
- Old names stay valid: the 210 group IDs proposed by the owner for model 006.0 of the level-40 mine ARE the part-type IDs
  (`LOCK.json`, `owner_index`). Component names of the model, runtime keys of the manifest and anchors are recorded in the record
  (`source_key`, `runtime_key`, `owns_runtime`), so generator, model, runtime and tests map to the same ID.
- Generated files are never edited by hand: `registry/measured/*`, `INDEX.*.md`, `index.csv`, `instances.csv`, `COVERAGE.md`,
  `overlay.json`.

## 3. What a record holds

Directly, or inherited by reference (record -> `defaults` of its owning assembly -> chain of shared definitions in
`registry/definitions.json`). A field is a value, `{"na": reason}` or `{"unknown": reason}`; a required field with none of these is a
validation error. Values starting with `@` are filled in by the generator from the measured files, so no geometry constant is copied.

| Group | Fields |
|---|---|
| identity | `id`, `de`, `en`, `function`, `class`, `owner`, `stage`, `source` (paths and original component keys), `runtime_key`, `axes` |
| geometry | `dimensions`, `bounds`, `pivot`, `parent`, `supports`, `joints`, `ports`, `drive`, `motion`, `limits`, `rest_pose`, `swept` (each with its source or measurement method) |
| behaviour | `states`, `interlocks`, `contacts`, `gaps`, `forbidden`, `material_responsibility`, `collision` |
| view | `visibility`, `solidity` (solid or transparent), `depth`, `cutaway`, `selection`, `shadow_light`, `modes` (normal, inspection, diagnostic, reduced motion) |
| evidence | `evidence`, `tests`, `status` (`verified`, `approximated`, `pending`, `failed`), `status_note` |

Status words: **verified** = measured and covered by a test that can fail; **approximated** = identity and measured bounds are
known, behaviour or supports are only derived; **pending** = mapped from the code, not measured; **failed** = a check found a defect
that is still open. Only an audit with a measurement may raise a status.

## 4. Files and commands

| File | What | Who writes it |
|---|---|---|
| `registry/registry.json` | systems, classes, grammar of IDs, list of detail sheets | by hand |
| `registry/definitions.json`, `materials.json` | shared definitions, material IDs | by hand |
| `registry/systems/*.json` | the records, one file per system | by hand |
| `registry/LOCK.json`, `registry/instances/mine.s3.json` | ledger of minted IDs; instance IDs with their socket (centre and size) | `node tools/registry/mint.js` (extends, never rewrites) |
| `registry/measured/mine_s3_objects.json` | bounds of every object of the level-40 mine model | `python tools/registry/mine_dump.py handover/3d/mine_s3/design.json registry/measured/mine_s3_objects.json` (python with bpy) |
| `registry/INDEX.de.md`, `INDEX.en.md`, `index.csv`, `instances.csv`, `COVERAGE.md`, `overlay.json` | review index, coverage report, table of the overlay | `node tools/registry/build.js` |

```
node tools/registry/build.js            validate and write the generated files (exit 1 on any error)
node tools/registry/build.js --check    validate only
node tools/registry/build.js --show mine.s3.bank_gate     one record with every inherited and measured field
node tools/registry/mint.js             mint IDs of new records and new model objects
NODE_PATH=... node tests/registry.check.js                registry checks, planted faults, overlay checks in a headless browser
python tools/registry/mine_sheets.py handover/3d/mine_s3/design.json registry <dir>     numbered plan, elevations and details of the mine
```

The validator refuses: an ID used twice, a missing owner or definition, an owner that is no assembly, a record not reachable from
the root, an inventory group or model object without a record, a model object that matches no minted instance (moved, new, removed),
counts that differ from the delivered inventory, a runtime key of the mine manifest with no owner or with two, a minted ID that is
gone without retirement or that names something else than it was minted for, an ID that was never minted, a required field without
value or reason, an anchor that gives no world point at one of the five stages, an object type, lane or path of the wide country
without a record, a record that names one the plan does not have.

### The wide country (system `land`, letter W, ALPHA 07)

- The country exists only on a site made with the option `land` (`tools/handover/world/land.js`). `registry.json` says so for its
  system (`"site": {"land": true, "seed": 1000}`): the validator reads the anchors of these records from such a site, at all five
  stages. All other systems are still read from the site without the country, which is unchanged.
- The runtime key names the plan entry: `site.land.objects type church`, `site.land.roads id farm`, `site.land.paths id lakePath`.
  A new type, lane or path in `land.js` needs its record in the same commit, otherwise the check fails.
- Older records stay valid for the site without the country (for example `site.settlement.house`, `site.settlement.field`,
  `site.wildlife`). Each new record says under `notes` how it relates to them (`build.js --show land.village.house`).
- What moves by its own route (delivery van, carrier copies) has no overlay marker: its pose is not part of the site plan.
- Overlay: only a world page with the country shows these names: `node tools/handover/build.js --world <file.html>`, then
  `<file.html>#ids=W`. The delivered `handover/world-preview.html` has no country and shows none of them.

### After a change of the level-40 mine model

1. Regenerate the model files as before, then `python tools/registry/mine_dump.py ...` (measured bounds).
2. `node tools/registry/build.js --check`. Objects that moved by more than 0.02 tile, new objects and removed objects are listed.
3. For each: moved on purpose -> `node tools/registry/mint.js --moved "<why>"` (same IDs, new sockets, a line in `history`);
   new -> add the record if the component is new, then `node tools/registry/mint.js`; removed -> entry under `retired` in `LOCK.json`
   with the replacement, and remove the instance from `registry/instances/mine.s3.json`.
4. `node tools/registry/build.js`, `node tests/registry.check.js`, rebuild the pages.

## 5. Continuity and architecture (what an audit of an area checks)

- An annotated plan, elevation and camera view exist for the area (mine: `tools/registry/mine_sheets.py`; other buildings: overlay captures).
- Every wall ends at another named panel, post, foundation, roof, intended opening or designed free edge; thickness, corners, inside
  faces, sills and clear passage are accounted for. `COVERAGE.md` lists every face of every panel of the mine with what touches it.
- Loads are traced from roof and machinery to the ground. `COVERAGE.md` lists fixed objects without a support path and what every
  moving body touches at rest (box adjacency of measured bounds: a lead, not a structural certificate).
- Rails, wheels, rope ends, pipes, chutes and attachments are connected over the whole travel. No floating part, no unexplained gap,
  no solid face across a usable opening. Legitimate cantilevers, facades and open structures are written into the record.
- A cutaway changes opacity of the designated camera-facing shell only (definition `def.world.cutshell`), never collisions,
  supports, cargo, motion, shelter or the clock. Glass stays a barrier.
- Never hide a defect by transparency, by drawing something in front, by removing the object, by shrinking a collision shape, by
  clipping the picture or by relaxing a threshold.

Names that must not be mixed up in the mine: **Schachtsperre** (bank gate: a leaf on a post beside the track, `mine.s3.bank_gate`),
**Entladeklappe der Lore** (tub end door: part of the tub, `mine.s3.tub_end_door`), **Trichterschieber** (gate plate under the hopper,
`mine.s3.gate_plate`), **Maschinenhauswand** (engine house wall, `mine.s3.engine_house_wall`).

## 6. Test-only overlay

`handover/world-preview.html#ids=1` (also `ids=asm`, `ids=all`, `ids=M,D` by system letter, W = wide country, `idf=<part of an ID or owner ID>`): short
German names and numbers at the projected positions of the registered objects; a tap on a marker shows number, names, ID, class,
status and owner. It is off by default and creates nothing when off; when on it only reads the page (`world/overlay.js`), draws in its
own animation frame on a layer that takes no pointer input, and observes taps passively. `tests/registry.check.js` proves equal
simulation hash, camera and page state with the overlay off and on over a scripted session with taps, and that the markers follow the
simulation pose at the same simulation time. No label is ever shown in normal play. Limits: the marker of a part type stands on
its instance nearest to the camera; cylinder barrel and rod of the tipping gear are marked at their rest position.

## 7. In every later task

- START_HERE of a task and its handover link to this file. New or changed objects get their record and minted ID in the same commit as
  the code; `node tools/registry/build.js --check` and `tests/registry.check.js` are part of the suite list.
- A handover contains: coverage report, unresolved IDs, panels without support, clearance minima, numbered sheets plus matched clean frames.
- Genuine open decisions go to the questions file of the handover with object IDs, time stamp, facts against assumptions, two options and a
  recommendation. Nothing is guessed silently.
