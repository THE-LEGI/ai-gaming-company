# Putting it into the game

For Claude 1, after the combined Alpha 08C has been reviewed. Not tested together with Alpha 08C: its branch was only read (`722242e`; its changes to `landview.js` and `render.js` do not touch the hooks below).

## Without editing the renderer

1. Load after `landview.js` and the regional art: `profiles.js`, `lod.js`, `auto.js`, `ground.js`, `adapter.js`.
2. Call in this order, before the page creates the world:

```js
EFProcGenAdapter.install(plan);
EFLODAdapter.install({ enabled: true });   // auto: leave out
EFRegionalArt.install();
```

EFLOD must lie **between** the two: it wraps `EFLandView.create`, and `EFRegionalArt` must wrap the result. With `enabled: false` the picture is that of Alpha 08D.1 to the pixel. Setting up the world again (`setup`) disposes the old instance by itself.

## Better: built in

Then the wrapping disappears. In this order of value:

| Where | Change |
|---|---|
| `landview.js` `ensure / blit / invalidate / memory`, tiles and small copy | **replace** by `EFLODGround.create`. Do not keep both |
| `landview.js` loops over `things`, regional `cover` | ask `EFLOD.index`; the adapter does it through `Symbol.iterator` and a getter, which nobody should have to read later |
| `regionalart/kit.js` `pen`: `fine: s > 0.3, close: s > 0.62` | the weights as in `dress()` of `adapter.js` |
| `regionalart/plants.js`: `F.s < 0.3` (16 times, once in `finds.js`) | by size of the object, too. Then the small copy can go back to 0.2 |
| `scene.js` `spawn`: `cap`; `precipitation`: `n` | multiply by `limits.particles` (AUTO 1) |
| `render.js`: `Q.level !== 'LOW'` for glitter and reflections | also ask `limits.reflections`, `limits.shadows` (AUTO 4) |
| decorative movements | `lod.clock(t, limits.decorHz × 60)`, only for things kept as pictures |

**Reuse unchanged:** `I.buildGround`, tile size 384, slices, `I.withView`, bitmaps of the works, wind layer of the regional art.

## Check afterwards

`tests/check.cjs` against the combined page; look of the buildings of Alpha 08A (`shell.groundKey` is part of `contentKey`, which EFLOD uses, so a change repaints); a real phone, above all memory and the first second after zooming out. AUTO only as a choice of the player, after it has been seen on a phone.
