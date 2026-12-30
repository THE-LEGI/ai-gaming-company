# Integration (for the owner of the shared files)

Nothing here has been done in the shared files. It needs Alpha 08B.1 (`procgen/`) and works after it. It does not know Alpha 08C and shares no file or global name with it as far as this branch shows; the combination was not tried.

1. **Load** after `procgen/renderer-adapter.js`, in this order: `variants`, `kit`, `plants`, `buildings`, `finds`, `regionalart` (155 KB of source).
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
- `landView` exchanges `draw` in `view.things` after the sorting, so the order stays. **`object.type` is never changed**: a house stays `house`. The look is chosen from the object by `resolve`; the only new fields on the copied objects are `vary` (number, other look than the neighbour's) and `subject` (what a discovery shows). For light and smoke the view asks `EFLandArt[type]`; only for the length of `view.paintLive` and `view.lights` those entries answer for the regional drawings and are put back at once, also after an error.
- While `view.standing` paints, `K.contact` and `K.poly` are replaced for each step and put back before it returns: uneven spots below trees and a soft cast shadow instead of the wedge.
- Wind: grass and plants behind the works are drawn inside `lakeLive` (under rain, snow and cloud shadows), plants before the works in `paintLive(g, true)`. No own timer. It uses `env.wind.vec` and `K.tNow`.

Changed since `e888b8a`: `object.was` and the type `regional` are gone. Code outside asks for `object.type` as always; no adjustment is needed.

The page may be set up again with `enabled` true or false as often as wanted; `enabled` is read when a site is made. A drawing missing in `EFRegionalArt.DRAW` means the original is shown (or, for added things such as hedges, nothing).

## Wishes that need the shared files (not done)
- Edges of paths, lanes and roads are one smooth ribbon from `render.js` (`LV.paths`, `ribbon`). Stones and tufts beside them soften the look; a really uneven edge needs a jittered outline there.
- The ground is coloured facet by facet in `LV.terrain`. The soil patches of this folder run across the facets; blending the colours of neighbouring facets would have to happen there.
- The strip of 17 lines at the lower edge (see KNOWN_ISSUES.md) comes from `landview.js` / `render.js`.

## Checks after the integration
`node tests/check.cjs` and `node tests/safety.cjs` here, then the tests of the shared page.
