# Integration (for the owner of the shared files)

Nothing here has been done; every step outside `procgen/` is for the integration owner after ALPHA 08A. The module was tried in a temporary copy of the 08A branch at `bc36f22`: the page builds, the test worlds run and the works behave the same.

## The world of Alpha 07 stays
Do nothing and it stays: `EFLand.plan` and `EFSite.create` are not touched and do not know this module. Keep it as the standard and use a generated country only behind a switch, when a plan is present. The generator does **not** reproduce the Alpha 07 country; that one is hand-planned. A save without generator data therefore means "Alpha 07 country", not "seed 1000".

## Order of loading
`core.js`, `catalog.js`, `biomes.js`, `factory-contract.js`, `generator.js`, `validate.js`, `procgen.js`, and for drawing `renderer-adapter.js`, all before the start script of the page.

## Existing files to change
These changes were made exactly like this in a temporary copy of 08A (`bc36f22`). There the page showed the Alpha 07 country, an alpine and an arid one; a request with generator version 1 and one with an unknown biome both gave the same picture as the Alpha 07 country, byte by byte.

**1. `tools/handover/build.js`, `worldPage`**: in the entry `SITE`, after `world('site.js')`
```js
 + '\n' + ['core', 'catalog', 'biomes', 'factory-contract', 'generator', 'validate', 'procgen', 'renderer-adapter'].map(f => world('procgen/' + f + '.js')).join('\n')
```
**2. `world/page.src.html`**: before `function setup(keepEnv) {`, once per page. `record` is null for the Alpha 07 country; otherwise only the fields `schema`, `generator`, `biome`, `seed` and `locationId` of the save (SAVE_FORMAT.md; other fields, such as `layout`, are refused)
```js
const world = record ? EFProcGen.tryGenerate(EFProcGen.config(record)) : null; if (world) ui.biome = world.ok ? world.plan.metadata.biome : 'alpine';
```
**3. the same file, in `setup`**: directly after `site = EFSite.create(...);`
```js
site = EFProcGenAdapter.choose(world, site).site;
```
For the fallback this `EFSite.create` has to be the call that makes the Alpha 07 country (alpine, seed 1000, `land: true`), as it is today.

**4. `world/render.js`**: where `LV = root.EFLandView.create(api, { ... });` stands, keep the second argument in a name
```js
const I = { ... }; LV = root.EFLandView.create(api, I); if (root.EFProcGenAdapter) LV = root.EFProcGenAdapter.landView(LV, api, I);
```
**5. page and build script of the playable alpha**: the same files, behind a switch that is off.

**6. on failure** (`world && !world.ok`): keep the record in the save, write `world.reason`, `problems` and `diagnostics` to the log, tell the player in one sentence that the usual landscape is shown.

`page.src.html`, `build.js` and `render.js` are also changed by 08A: make these changes on the merged state. `land.js`, `site.js` and `landview.js` need no change. `landView` returns the view of the Alpha 07 country unchanged.

`EFProcGenAdapter.install(plan)`, called before the start script, does the same without any change of a file. The preview works this way (`preview/page.cjs`); it is meant for previews and tests only.

## Regional look, and what needs shared work
For dry countries the adapter chooses among looks the drawings already accept (`look`, `wall`, `roof` of house, church, barn and well) and shifts colours of oak, bush, boulders, cabin and the plants at houses. For that it wraps the `draw` of five entries of `EFLandArt` when the first generated country is made. An object without `tone` is drawn exactly as before; the browser test compares the Alpha 07 picture point by point.

Cleaner later, in shared files: an optional `tone` or `rgb` in `landart/nature.js` instead of the wrapper. New drawings wanted, most useful first: flat-roofed clay house (one or two sizes), acacia and palm, old mine works and rock formations for the discoveries, a small herd for dry country in place of sheep, a ford. Reviewed and left as it is: gabled roofs, wooden lookout tower, haystacks and street lamps in dry country.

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
| `procgen.generator` | system | `EFProcGen`, version 2, source `world/procgen/` |
| `procgen.terrain` | part type | heights and cover |
| `procgen.river`, `procgen.lake`, `procgen.stream` | part types | brook, canal, wadi |
| `procgen.road`, `procgen.bridge`, `procgen.path` | part types | road, lane, foot, ford |
| `procgen.settlement` | part type | village, hamlet, farm; uses the existing records of house, church, barn, well |
| `procgen.field`, `procgen.orchard`, `procgen.meadow` | part types | |
| `procgen.discovery` | part type | eight types |

Objects of a plan are not single registry instances: there are up to about 1800 per country. Their lasting name is generator version, seed, biome and `id`.

## Check after integration
`node make-contract.cjs`, `node tests/plan.check.cjs`, `node tests/safe.check.cjs`, `node tests/seeds.check.cjs 120`, `node tests/browser.check.cjs`, then the suites of the prototype.
