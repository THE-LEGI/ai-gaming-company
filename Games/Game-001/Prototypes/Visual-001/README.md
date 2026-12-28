# Endless Factory – Visual Prototype 001

An independent graphical and technical prototype. It is **not** part of the published game: it shares no code, no save data
and no release pipeline with `Games/Game-001/Development/`, stores nothing on the device and is never built into the app.

**Prototype 002 (painted assets for level 40): see `docs/PROTOTYPE-002.md`.** The three buildings of level 40 and two ground
textures are pictures delivered by the art direction. **They failed the audit (`docs/ASSET-AUDIT-S3-trial-01.md`) and are
TEMPORARY diagnostic art, not approved for production.** Everything else is temporary art drawn by code.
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
