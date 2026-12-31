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

`view.memory()` also gives `buffers` (MB of the sheets for transitions, gone when everything is settled). `EFLODGround.TUNE`:

| Key | Value | Meaning |
|---|---|---|
| `quiet` | 34 | ms without a change of size after which the final size is painted (09B and the original: about 84) |
| `start`, `most`, `room`, `roomLow` | 8, 12, 22, 36 | ms per frame for missing pictures while the camera stands. Less after a frame longer than `room`, more otherwise, never less than the renderer itself would take |
| `step` | 24 | most ms a change goes on in one frame; after a long frame it does not jump |
| `slow`, `quick`, `rest` | 0.75, 0.5, 0.7 | share of the fade of the quality while zooming slowly, quickly, standing |
| `calm` | 90 | longest fade with reduced motion |
| `ahead`, `focus`, `hold`, `really` | true | painting ahead; order from the point of attention; pictures below held as one sheet; small copy painted in the slices it is made in. For comparisons |

## EFLODAdapter

`enabled` is false after loading.

`landView(view, K, I)` for a renderer that puts the view together itself (Alpha 08C): gives the view back with EFLOD in it, or untouched when switched off or already there. `view.dispose()` takes it out.

`install({ enabled, auto, parts: { ground, index, detail } })` -> function that takes it out again (for pages set up afterwards). `view.lod`: `lod, ground, auto, stats, limit(q), detach()`.
