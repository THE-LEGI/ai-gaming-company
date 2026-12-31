# Putting it into the game

For Claude 1. Checked against `feature/alpha08c-integration` at `de790be` with `tests/with08c.cjs` (12 of 12): the files of that commit are taken into a temporary folder, the line below is added there, the page is built and run; the branch itself was only read. If the branch has moved on, run it again: `node tests/with08c.cjs - <commit>`.

## 1. The one line

Alpha 08C puts the view together itself, in `openLand()` of `render.js`. EFLOD goes **between** the two calls that are there:

```js
let v = root.EFLandView.create(api, I);
if (root.EFProcGenAdapter) v = root.EFProcGenAdapter.landView(v, api, I);
if (root.EFLODAdapter)     v = root.EFLODAdapter.landView(v, api, I);        // new
if (root.EFRegionalArt)    v = root.EFRegionalArt.landView(v, api, I);
```

The order matters: EFLOD must see the finished list of things, and the regional art must wrap the finished view.

## 2. The files

In `worldPage()` of `build.js`, after the list `countries` (it contains `regionalart/kit`, which must exist first) and before the start script of the page: `lod/profiles.js`, `lod/lod.js`, `lod/auto.js`, `lod/ground.js`, `lod/adapter.js`.

## 3. Switching it on and off

`EFLODAdapter.enabled` is **false** when the files are loaded. Then `landView` hands the view back untouched and the picture is that of 08C to the pixel (tested).

- On: `EFLODAdapter.enabled = true` before the first `openLand()`. In the running game: set it, then `R.setSite(R.site)` or the existing `setWorld(record, art)`; the next view has it.
- Off: `false`, then the same.
- Rollback: remove the line. Nothing is saved, no other file knows of EFLOD.

## 4. What must not happen

- **Do not also call `EFLODAdapter.install`.** That wraps `EFLandView.create` for the page of Alpha 08D.1, which has no `openLand()`. A view that already has EFLOD is handed back untouched, so a second call does no harm, but one way in is enough.
- **One keeper of tiles.** While EFLOD is on, it answers `ensure`, `blit`, `invalidate`, `memory`, `settled`; the tiles of `landview.js` are never painted. Do not add a third one.
- `setSite` needs nothing extra: `old.dispose()` also takes EFLOD out (0 MB left, tested), `adopt` goes through, and a new view that fails leaves the old one at work (tested).
- A new `I` for every view, as `openLand()` does it, is required.

## 5. Later, when it has proved itself on a phone

| Where | Change |
|---|---|
| `landview.js` `ensure / blit / invalidate / memory` | replace by `EFLODGround.create`, drop the old tiles |
| `landview.js` loops over `things`, regional `cover` | ask `EFLOD.index`; the adapter does it through `Symbol.iterator` and a getter |
| `regionalart/kit.js` `pen`: `fine: s > 0.3, close: s > 0.62` | the weights as in `dress()` of `adapter.js` |
| `scene.js` `spawn`, `precipitation`; `render.js` glitter, reflections | also ask `limits.particles / reflections / shadows` (AUTO) |

## 6. Recommended start

STANDARD, `enabled: true` only as a hidden or experimental choice until somebody has seen it on a phone; AUTO not loaded into any menu; `EFLODGround.TUNE` as it is.

## 7. How to tune AUTO with a real phone

AUTO is off and unchanged in this round. To decide about it, measure on at least one weak, one middle and one good phone, warm (after ten minutes of play), STANDARD, same country and seed:

1. `requestAnimationFrame` intervals **and** work per frame (`performance.now()` at the beginning and end of the frame), 60 s each: at rest, slow zoom, quick zoom, travelling through dense forest.
2. The rate of the display: `target` = 1000 / rate, not always 16.7.
3. For each step 0–5 fixed by hand: the same four runs. A step that does not lower the 80th percentile of the intervals by at least 1 ms on the weak phone is to be **removed**, not tuned. Here steps 1–4 brought next to nothing and step 5 was slower.
4. Only then the thresholds: down at the 80th percentile > 1.3 × target; up at work < 0.62 × target for 10 s. If a phone goes to and fro, raise `room`, not `cooldown`.
5. While EFLOD paints new tiles (`!view.settled()`), frames are long on purpose. If the measurement shows AUTO stepping down only because of zooming, do not feed those frames into `push`.
6. If intervals are long while the work is short, the graphics card is the limit: only fewer picture elements (step 5) help there.

## 8. A common budget for memory (recommendation, nothing built)

Today every system has its own limit and knows nothing of the others. Suggested: one small book-keeper, `budget.ask(name, bytes)` / `budget.free(name)`, with a limit per quality and an order in which things are given back.

| System | Today | Given back |
|---|---|---|
| Pictures needed for this view (tiles) | 4 bytes × 384² = 0.56 MB each | never while in view |
| Buffer for transitions (`hold`, one sheet) | at most one picture size per layer; let go as soon as everything is settled | 1st |
| Tiles of other sizes and outside the view | up to `canvases` in `profiles.js` | 2nd, longest unused first |
| Pictures of the wind layer | own limit in `regionalart.js` | 3rd: fewer plants move |
| Small copy of the country | 7 MB, 14 with snow; for a moment twice while it is renewed | never: it is what is shown when all else is missing |
| Drawings of the mine (Alpha 08A) | decoded pictures, loaded once per look | only looks not shown |

`view.memory()` already gives the numbers for tiles, small copy and buffers. Without a measurement on a phone no figure for the limit should be fixed; as a first value for STANDARD take the peak in PERFORMANCE.md and keep it below 100 MB over all canvases together.
