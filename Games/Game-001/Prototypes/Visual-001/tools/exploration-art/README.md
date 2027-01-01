# Exploration art (ALPHA 11C)

Visual prototype only: fog over unexplored land and markers. An **overlay canvas above the game's picture**; the shared renderer,
simulation and saves are untouched. No gameplay: the host supplies everything. Open `demo.html` (offline, German). Its
expeditions, discoveries and homes are invented example data.

## Use
Load `fog.js`, `markers.js` (figures also need early-industry `scale-spec.js`, `figure.js`, `kit.js`).

    const fog = EFFog.create({ bounds: { x0, y0, x1, y1 }, seed });          // tiles; larger than every explored area
    const view = { sc, ox, oy, z, tx, ty, w, h };                             // renderer base + camera, canvas px (see control.js)
    fog.draw(ctx, view, { areas, style: 'A'|'B'|'C', t, dark, reducedMotion });
    EFExplore.draw(ctx, view, state, (x, y) => fog.knowledge(x, y, state), canvasPxPerCssPx);

| state | content |
|---|---|
| `areas` | `{x, y, r, progress?}`; progress 0..1 while being discovered |
| `groups` | `{id, way: [[x,y],..], progress, returning?, size?}` |
| `discoveries` | `{id, x, y, kind: 'resource'|'settlement'|other, fresh?}`; shown on known land only |
| `mysteries` | `{id, x, y}`; shown on unknown land only. Extra fields are never drawn. Rarity is the host's decision |
| `homes` | `{id, x, y, z?, kind: 'news'|'return'|'wish'}`; known land only |

Detail: `EFExplore.lodOf`: far = pins only, mid = figures and pin, near = figures. Reduced motion: no drift, bob, walking or ring;
a discovery fades in instead of growing.

## Styles
- **A, dark mist:** strong contrast and mystery; heavy, and nearly black at night.
- **B, drawn map:** reads clearly as "not yet surveyed", cheapest; least alive. Its signs are random, never the real land.
- **C, clouds (recommended):** cozy and alive, matches the art; bright by day, most draw time.

## Limitations
- Overlay on flat ground: terrain height is ignored, and tall objects near a border can be covered, or stick out, wrongly.
  Correct occlusion needs the renderer to skip objects on unknown land or draw the fog in depth order (claude1).
- Areas are circles with noisy edges; a cell-based explored set (10E) needs an adapter.
- Hidden objects are only covered (96.5–99 % opaque), not withheld from the picture.
- Expedition ways are straight segments as supplied; no path finding, no terrain or water check. Marker taps are not handled.
- Not integrated; no phone test. Desktop overlay time per frame at 412x700 CSS px, scale 2: 5–12 ms (`evidence/results.json`).

## Build and test
`node build.cjs`; `node tests/check.cjs`; `node tests/pictures.cjs` (pictures a–m and pixel checks).
