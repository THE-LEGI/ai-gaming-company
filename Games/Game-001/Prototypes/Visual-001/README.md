# Endless Factory – Visual Prototype 001

An independent graphical and technical prototype. It is **not** part of the published game: it shares no code, no save data
and no release pipeline with `Games/Game-001/Development/`, stores nothing on the device and is never built into the app.

**Prototype 002 (delivered pictures for level 40, package S3 v2): see `docs/PROTOTYPE-002.md`.** The three buildings of
level 40, a pulley wheel and two ground textures are pictures delivered by the art direction. **They are TEMPORARY ART, not
approved until reviewed on the owner's phone**; remaining defects are listed in that document. Everything else is
temporary art drawn by code. The first package (S3 trial 01) was discarded; its audit is `docs/ASSET-AUDIT-S3-trial-01.md`.
`tools/blender/mine3d.py` is a feasibility test for 3D-rendered sprites (needs `pip install bpy`; not part of the game).

**Apart from that, all artwork in this prototype is TEMPORARY ART, drawn by code.** It shows layout, production flow, animation, lighting and
performance. It does not reach the painted quality of the concept reference (see "Comparison" in `docs/README.md`).

| What | Where |
|---|---|
| Standalone prototype, one file, works offline | `dist/EndlessFactory-Visual-001.html` |
| Source | `src/` (plain scripts, no dependencies) |
| Build | `node tools/build.js` |
| Tests | `node --test tests/sim.test.js`, `node tests/visual.check.js [pictures] [measure]` (needs Playwright) |
| Architecture, measurements, limits, comparison, device test | `docs/README.md` |
| Asset manifest for the art direction (ChatGPT) | `docs/ASSET-MANIFEST.md` |
| Screenshots, demo video | `docs/screenshots/`, `docs/demo.mp4` |
| Concept reference (owner's picture, reduced) | `reference/concept-reference.jpg` |

Open it on a phone: download the file `dist/EndlessFactory-Visual-001.html` and open it in Chrome. The gear opens the test menu,
the eye hides the controls (observation mode), a tap on the picture brings them back.

## Visual Prototype 003 – technical foundation (2026-12-28)

Report: [docs/PROTOTYPE-003.md](docs/PROTOTYPE-003.md). Handover for ChatGPT: [dist/EndlessFactory-Visual-003-Handover.zip](dist/EndlessFactory-Visual-003-Handover.zip)

## Visual Prototype 004 – mechanical realism, physics, 3D foundation

Prototype only; the published game is untouched. The whole production chain runs as one mechanical simulation
(`tools/handover/mech/`): every lump of ore and every ingot is one tracked object, hand-overs keep position and velocity,
independent monitors check each step. The level-40 mine exists as a script-built 3D model with all render passes
(`handover/3d/mine_s3/`). The painted scene is unchanged; the new mechanics are shown as an interactive blueprint
(menu → "Mechanik als Bauplan ansehen", or `handover/mechanism-preview.html`).

    node tests/physics.check.js --report     # 34 scenario checks, writes handover/PHYSICS_VALIDATION.md
    node tests/mechanism.check.js            # browser check of the preview (needs Playwright)
    node tools/handover/build.js             # GEOMETRY.json, manifest, templates, preview page
    python tools/blender/mine_s3.py handover/3d/mine_s3/design.json handover/3d/mine_s3 64 && python3 tools/blender/post_mine.py handover/3d/mine_s3
    node tools/build.js && node tools/handover/pack.js

Report: [docs/PROTOTYPE-004.md](docs/PROTOTYPE-004.md). Handover for ChatGPT: [dist/EndlessFactory-Visual-004-Handover.zip](dist/EndlessFactory-Visual-004-Handover.zip).
Open problems: [handover/KNOWN_ISSUES.md](handover/KNOWN_ISSUES.md). Not tested on a phone.
(contents also in [handover/](handover/), start with `handover/README_FIRST.md`).

* Empty ("black") frames after a change of canvas size: cause found, fixed and covered by a test.
* Permanent 2:1 dimetric geometry in one place; painted buildings are placed by their connection places.
* The whole production chain as a tested, animated wireframe: `handover/mechanism-preview.html` (in the preview: gear → "Mechanik als Bauplan ansehen").
* Construction templates, `GEOMETRY.json`, `ASSET_MANIFEST.json` and an asset validator, all generated from `tools/handover/geometry.js`.

    node tools/handover/build.js     # templates, JSON, mechanism preview (needs Playwright for the PNG files)
    node tools/build.js              # the prototype as one HTML file
    node tools/handover/pack.js      # the ZIP
    node tests/mechanism.check.js    # material balance and congestion of the chain

The pictures are still temporary and not approved.

## Prototype 005 — the whole visible world

Report with status matrix: `docs/PROTOTYPE-005.md`. Open the app (`dist/EndlessFactory-Visual-001.html`), then Menü → "Welt 005 (neu)".
The world page alone is `handover/world-preview.html`; the four game screens on in-memory storage are `handover/screens-harness.html`.

```
node tools/handover/build.js && node tools/build.js     # builds previews, harness and the app
node tests/physics.check.js --report                    # 40 checks
node tests/world.check.js --report                      # 69 checks, six viewports, negative controls
node tools/handover/pack.js                             # dist/EndlessFactory-Visual-005-Handover.zip
```

Sources: `tools/handover/mech/` (design, simulation, monitor, shared drawing), `tools/handover/world/` (environment, site plan,
workers, renderer, sound, page, harness). Nothing here touches `Development/`.

## Workflow since 2026-12-28: one task at a time

Rules, backlog and the active task are in `docs/`: `DEVELOPMENT_WORKFLOW.md`, `MASTER_BACKLOG.md`, `CURRENT_TASK.md` (closed tasks: `TASK_001_CAMERA.md`, `TASK_002_LOADING.md`), `DESIGN_DECISIONS.md`, `QUALITY_STANDARDS.md`, `KNOWN_ISSUES.md`, `CHANGELOG.md`.
Closed: **TASK 001 — camera, zoom and inspection** (approved 2026-12-28; `docs/TASK_001_CAMERA.md`, handovers `docs/HANDOVER_TASK_001.md`, `docs/HANDOVER_TASK_001a.md`).
Closed: **TASK 002 — loading bay** including round 002a (approved 2026-12-29; `docs/TASK_002_LOADING.md`, handovers `docs/HANDOVER_TASK_002.md`, `docs/HANDOVER_TASK_002A.md`).
Active: **TASK 003 — mine and hoisting mechanics** (ready for review). Handover: `docs/HANDOVER_TASK_003.md`, ZIP `dist/EndlessFactory-Task-003-Mine.zip`. Quick look: open `handover/world-preview.html` (level 40) and zoom to the mine; `#mine=39` / `#mine=60` show the neighbouring levels with the same simulation. Rebuild of the 3D model: `handover/3d/mine_s3/README.md`.

## Object registry (since TASK-003a)

Every object of the prototype has a stable ID: `registry/` (data), `docs/OBJECT_REGISTRY.md` (the permanent rules), `registry/INDEX.de.md` / `INDEX.en.md` (generated review index), `registry/COVERAGE.md` (coverage and findings). Validate with `node tools/registry/build.js --check`; test with `node tests/registry.check.js`. Test-only name overlay of the world page: `handover/world-preview.html#ids=1`.
