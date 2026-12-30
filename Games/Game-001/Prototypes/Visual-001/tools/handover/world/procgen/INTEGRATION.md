# Integration (for the owner of the shared files)

Nothing here has been done; every step outside `procgen/` is for the integration owner after ALPHA 08A. The module was tried in a temporary copy of the 08A branch at `bc36f22`: the page builds, all three test worlds run and the works behave the same. The first three changes of the table below were also made there: the Alpha 07 country, an alpine and an arid plan were drawn without an error.

## The world of Alpha 07 stays
Do nothing and it stays: `EFLand.plan` and `EFSite.create` are not touched and do not know this module. Keep it as the standard and use a generated country only behind a switch, when a plan is present. The generator does **not** reproduce the Alpha 07 country; that one is hand-planned. A save without generator data therefore means "Alpha 07 country", not "seed 1000".

## Order of loading
`core.js`, `catalog.js`, `biomes.js`, `factory-contract.js`, `generator.js`, `validate.js`, `procgen.js`, and for drawing `renderer-adapter.js`, all before the start script of the page.

## Existing files to change
| File | Change |
|---|---|
| `tools/handover/build.js`, `worldPage` | add the eight files to the `SITE` part, after `world('site.js')` |
| `world/page.src.html`, `setup` | after `EFSite.create(...)`: `if (ui.plan) site = EFProcGenAdapter.site(ui.plan, site);` with `ui.plan = EFProcGen.once(EFProcGen.config({ ... }))` made once, outside `setup` |
| `world/render.js`, line with `LV = root.EFLandView.create(api, {...})` | wrap: `LV = root.EFProcGenAdapter ? EFProcGenAdapter.landView(LV, api, I) : LV`, where `I` is the object given to `create`. For the Alpha 07 country `landView` returns the view unchanged |
| the same place | set `ui.biome` to the biome of the plan, so that climate and the name of the landscape on the page fit |
| build script and page of the playable alpha | same files; the switch |
| save file (later) | `{ generator, seed or locationId, biome }`, never the plan |

`page.src.html`, `build.js` and `render.js` are also changed by 08A: make these changes on the merged state. `land.js`, `site.js` and `landview.js` need no change.

Until then `EFProcGenAdapter.install(plan)`, called before the start script, does the same without any change of a file. The preview works this way (`preview/page.cjs`). It replaces `EFSite.create` and `EFLandView.create` for that page and is meant for previews and tests only.

## Protected geometry of the works
`EFProcGen.factory()` returns the frozen geometry; `EFProcGen.config()` uses it.

| Field | Meaning |
|---|---|
| `factory.id` | name and version, `alpha07/1` |
| `factory.areas` | polygons nothing may enter: `kind` works or traffic, with `margin` in tiles. Needed: `yard` |
| `factory.view` | polygons that must not be hidden by tall things |
| `factory.roads` | fixed roads with width and line. Needed: `main`, straight, on one y |
| `factory.props`, `poles`, `solids` | fixed small things, the power line (`fixed: false` may be moved), blocks of the works |
| `connections` | `open: true`: the generator continues here (`branch`, `culvert`); `false`: must stay as it is |

When the works change their ground: run `node make-contract.cjs`. It compares the contract with the real modules at all five stages and fails on a difference. A new geometry changes the countries, so give it a new `factory.id` and a new generator version, and keep the old contract for old saves. Taller buildings on the same ground (08A) need no change; whether they hide more of the country behind them should be looked at in the merged version.

## Drawing
- The plan holds data only; the adapter turns it into the `site` and `site.land` the renderer already reads. Nothing in the renderer is copied.
- For an own renderer use `EFProcGen.index(plan).visible(rect)`; it returns only what touches the rectangle, from back to front.
- `site.land.plan` is the plan, so discoveries can be read from there.

## Proposed registry additions
Not made here. Numbers are given by the integration owner.

| Key | Kind | Note |
|---|---|---|
| `procgen.generator` | system | `EFProcGen`, version 1, source `world/procgen/` |
| `procgen.terrain` | part type | heights and cover |
| `procgen.river`, `procgen.lake`, `procgen.stream` | part types | brook, canal, wadi |
| `procgen.road`, `procgen.bridge`, `procgen.path` | part types | road, lane, foot, ford |
| `procgen.settlement` | part type | village, hamlet, farm; uses the existing records of house, church, barn, well |
| `procgen.field`, `procgen.orchard`, `procgen.meadow` | part types | |
| `procgen.discovery` | part type | eight types |

Objects of a plan are not single registry instances: there are up to about 1800 per country. Their lasting name is generator version, seed, biome and `id`.

## Check after integration
`node make-contract.cjs`, `node tests/plan.check.cjs`, `node tests/seeds.check.cjs 120`, `node tests/browser.check.cjs`, then the suites of the prototype.
