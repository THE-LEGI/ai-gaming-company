# Integration (for the owner of the shared files)

Nothing here has been done in the shared files. It needs Alpha 08B.1 (`procgen/`) and works after it. It does not know Alpha 08C and shares no file or global name with it as far as this branch shows; the combination was not tried.

1. **Load** after `procgen/renderer-adapter.js`, in this order: `variants`, `kit`, `plants`, `buildings`, `finds`, `regionalart` (146 KB of source).
2. **Site**, in `setup` of `page.src.html`, directly after the line with `EFProcGenAdapter.choose(...)`:
```js
if (window.EFRegionalArt) site = EFRegionalArt.site(site);
```
3. **View**, in `render.js`, directly after `LV = root.EFProcGenAdapter.landView(LV, api, I);`:
```js
if (root.EFRegionalArt) LV = root.EFRegionalArt.landView(LV, api, I);
```
`I` must be the same object that `EFLandView.create` got: the trees are exchanged there.

Without the two lines, with `EFRegionalArt.enabled = false` before `setup`, or without a generated plan (the Alpha 07 country), everything passes through untouched. `EFRegionalArt.install()` does steps 2 and 3 by wrapping `EFSite.create` and `EFLandView.create`; it is meant for the preview and tests.

## API and where it differs from the proposal
| Call | Meaning |
|---|---|
| `resolve(object, context)` | the variant `{ art, seed, ... }` or `null` (original stays) |
| `supports(type, biome)` | trees are `tree.pine`, `tree.spruce`, `tree.broadleaf`, `tree.orchard`; a `bench` changes only as seat of a viewpoint or fishing place |
| `draw(c, object, { K, context })` | the environment is the helper object `K` of the renderer (it carries scale, light and projection) and the context; `false`: not supported |
| `bounds(object, context)` | `{ box, rect }`: `box` is the **original** ground box, because depth order and clipping rely on it; `rect` is the larger picture in design pixels |
| `context(site)` | *added*: `{ biome, wet(x, y) }`, distance to water for palms, willows, canal houses |
| `site(site)`, `landView(view, K, I)` | *added*: the renderer keeps finished tiles, sorts once and draws small things itself; a per-object `draw` alone could not reach those |

## What the hooks do
- `site` returns a copy. Objects are copied; place, size and id stay. Rocks, bushes, grass, reeds and dead wood leave the renderer's lists and are drawn by the regional view in the same place. Added on top: loose grass, edges and rows of fields, patches of ground, and a bench for a viewpoint that has none.
- `landView` exchanges `draw` in `view.things` after the sorting, so the order stays. Buildings with light or smoke get the type `regional` (the old one is in `was`) and one additive entry `EFLandArt.regional`.
- Wind: grass and plants behind the works are drawn inside `lakeLive` (under rain, snow and cloud shadows), plants before the works in `paintLive(g, true)`. No own timer. It uses `env.wind.vec` and `K.tNow`.

Code outside this folder that asks for `object.type === 'house'` in the running site has to ask for `object.was || object.type`.

## Checks after the integration
`node tests/check.cjs` here, then the tests of the shared page.
