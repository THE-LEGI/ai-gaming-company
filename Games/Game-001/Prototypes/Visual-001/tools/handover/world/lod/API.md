# API

Order of the files: `profiles.js`, `lod.js`, `auto.js`, `ground.js`, `adapter.js`. The first three also run in Node.

## EFLOD

```js
const lod = EFLOD.create({ quality: 'STANDARD', reducedMotion: false, most: 4000, hysteresis: 0.14 });
lod.update({ sc, ox, oy }, { w, h, density }, { now });    // once per frame. sc: design pixel -> picture
if (lod.visible(rect, { kind: 'tree' })) {                 // rect [x0, y0, x1, y1] in design pixels; shadow, sway, smoke and motion of the kind are added
  const e = lod.evaluate(object, rect, { kind: 'tree' });  // rect or { height }
  // e.tier 0..4 (with hysteresis)  e.detail 0..4 continuous  e.fine e.close e.presence 0..1  e.progress 0..1 of the change  e.hz
}
```

| Call | Returns |
|---|---|
| `weights(px, kind, density, weight)` | `{ fine, close, presence }` without memory. For kept pictures: same size, same picture |
| `detail(o)`, `tier(o)`, `transition(o)` | last state of an object; `transition` is 1 when nothing changes |
| `clock(t, hz)` | time for a decorative movement renewed `hz` times a second. Cut from the running time, so nothing is reset |
| `release(o)`, `stats()`, `dispose()` | forget one; numbers; forget all |
| `quality`, `bias` (0.3–2), `reducedMotion` | may be set at any time |

Id of an object: its `id`, otherwise one given to it from outside (WeakMap); objects are never written to. States not seen for 600 frames are swept, at once above `most`.

`EFLOD.index(cell)`: `add(item, rect)`, `query(rect)` in the order of adding. `EFLOD.size(px, density)` divides by the root of the pixel density.

## EFLODAuto

`create({ target: 16.7, window: 120, cooldown: 4000, room: 10000 })`, then `push(interval, work, now)` per frame -> step 0–5. `limits` = what the step takes away, `log`, `reset()`. Down: 80th percentile of the intervals and the middle of the last 20 frames above 1.3 × target. Up: 95th percentile of the work below 0.62 × target for 10 s, doubling up to 120 s if it did not last. Intervals above 250 ms count as a pause.

## EFLODGround

`create(view, K, I, { lod, key, background })` -> `ensure, blit, invalidate, memory, canvas, stats, settled(), dispose()`: same meaning as in `landview.js`.

## EFLODAdapter

`install({ enabled, auto, parts: { ground, index, detail } })` -> function that takes it out again (for pages set up afterwards). `view.lod`: `lod, ground, auto, stats, limit(q), detach()`.
