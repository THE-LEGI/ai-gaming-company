# Checkpoint claude3 — ALPHA 10F.2 accepted (branch feature/alpha10f-visual-study)

Accepted as the prototype graphics foundation for Alpha 10G. Integration reference: e237fe3
(V/tools/early-industry/environment/, see its INTEGRATION.md). 10F.1 stays accepted (1abc34e).

Now: stopped, waiting for integration. No further development or repeated tests, no merge/PR/ZIP/release.

Remaining limitations:
- Spoil heap: while earthwork is unfinished it reaches 0.45 tiles beyond the ground's +x edge; 10G must keep that clear or move it.
- Irrigation: no pipe or channel connects a well to the forest's head tank.
- Excavation access: no ramp or entry; painted over flat ground, terrain height and snow are unaffected.
- Forest rendering cost: forests are painted live every frame; not measured with many parcels.
- Not wired to 10E parcels; no entrances; no phone test; full regression not run.
- tests/check.cjs and tests/pictures.cjs are not in dev/test-map.json (claude1).

A full regression rebuilds V/dist and V/handover/world-preview.html: claude1's files, restore them, never commit.
