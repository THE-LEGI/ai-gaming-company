# registry/

The permanent object registry of the visual prototype. Rules and commands: `../docs/OBJECT_REGISTRY.md`.

- maintained by hand: `registry.json`, `definitions.json`, `materials.json`, `systems/*.json`
- minted once, then only extended (`node tools/registry/mint.js`): `LOCK.json`, `instances/mine.s3.json`
- measured from the model, never edited (`tools/registry/mine_dump.py`): `measured/mine_s3_objects.json`
- generated (`node tools/registry/build.js`): `INDEX.de.md`, `INDEX.en.md`, `index.csv`, `instances.csv`, `COVERAGE.md`, `overlay.json`
