# EFLOD – dynamic level of detail (Alpha 09B.1)

Makes the country change its detail softly while somebody zooms, instead of jumping in tile by tile. Built on `ab665bc` (Alpha 08D.1). Nothing outside this folder is changed; the game and the existing preview do not load it, and `EFLODAdapter.enabled` is false until somebody sets it. How to build it in: INTEGRATION.md.

## Look at it

Open `preview/index.html` (one file, works from a folder). Buttons: 08D.1 / 09B / 09B.1 / all three side by side, slow zoom, rapid zoom, around a border, travelling, three countries, LOW / STANDARD / HIGH / AUTO, day / night, reduced motion, diagnostics. Zooming by hand in one picture moves the others too.

Everywhere from left to right: Alpha 08D.1 (original), Alpha 09B, Alpha 09B.1. In `preview/pictures/`:

- `release-forest`, `release-village`, `release-works` (rapid zoom in) and `release-out` (rapid zoom out): a at the moment the fingers leave the glass, b, c, d, e the first frame after 50, 100, 200, 400 ms. Every version ran alone and counted its own time.
- `steps/a–i` = 100, 125 … 300 % at rest; `places/` a, b dense forest, c, d works, e arid, f machinery, g settlement at night.

Recordings in `preview/videos/`: slow-in, slow-out, rapid, reversal (repeated change of direction), explore (through the forest), building (approach to the works), border.

## What it does

| File | Task |
|---|---|
| `lod.js` | `EFLOD`: size on the screen -> detail, tiers with hysteresis, visibility, transitions, grid index. No canvas, no game |
| `profiles.js` | sizes per kind of object, qualities |
| `ground.js` | kept pictures of the ground: soft change between up to four sizes, order of painting, time budget, bounded, disposable |
| `auto.js` | `EFLODAuto`: the profile AUTO, off unless asked for |
| `adapter.js` | connects the above to the existing renderer without editing it |

- **Soft change.** A new picture is laid over the old one for 80 to 120 ms in STANDARD, by what the camera does. The ground below stays opaque; of the layers with holes one of the two is always whole. Only while something arrives is anything drawn twice.
- **Sharp sooner (09B.1).** The final size is begun 34 instead of 84 ms after the last movement; the time per frame follows the frames that were really measured and is never less than the renderer itself would take; the small copy of the country steps aside; what lies at the point of attention comes first: between the fingers, at the mouse, at the building the camera travels to, ahead of a pan, otherwise the middle. Everything in view comes before the border, so nothing starves.
- **Painting ahead** while zooming slowly, only in steps of 1.3 and only when there is time for it; a turn of direction drops the job.
- **Detail by size of each object**, not by zoom: a church gets its fine lines before a flower does. The step differs a little from tree to tree, so a wood gets finer tree by tree.
- **Grid index**: a tile asks about 30–125 things instead of 1,470–2,340.
- **AUTO**: five steps, one at a time, at least 4 s apart; back only after 10 s of room, and ever more rarely if it did not last.

## What was found out

| Technique | Verdict |
|---|---|
| Detail by projected size, hysteresis, short cross-fade | used. Usual practice in engines (Unity LOD Group: relative height on the screen, animated cross-fade) |
| Changing objects one by one instead of blending everything (Cesium does it per pixel with a pattern) | used per object: `adapter.js`, `step()` |
| Fading in new tiles (Mapbox `raster-fade-duration`) | used; shorter than the 300 ms there |
| Tiles, slices with a time budget, drawing old sizes enlarged, reuse of canvases, bitmaps of the works | were already there; taken over, not built again |
| View culling per object | was already there as a pass through the whole list; now with a grid |
| Occlusion | not worth it: 0.03–0.12 % of all things are wholly hidden (`tests/experiments.cjs`) |
| Several resolutions of each object as sprites | not used: the tiles already hold every size exactly; sprites would cost memory a second time |
| Fewer steps per second for small movements | only prepared (`lod.clock`): the canvas is painted anew each frame, so an unchanged state saves nothing until such things are kept as pictures |

Sources (search summaries were read, not every page in full): docs.unity3d.com Manual LOD Group / LOD transitions, dev.epicgames.com LOD screen size, cesium.com blog 2022-10-20, docs.mapbox.com raster-fade-duration, developer.mozilla.org Optimizing canvas, web.dev canvas performance, developer.android.com ADPF best practices.

## Tests

`node tests/unit.cjs` 25/25, `tests/check.cjs` 65/65 (browser), `tests/with08c.cjs` 12/12 (in the page of Alpha 08C), `tests/preview.cjs` 17/17, `tests/sharp.cjs` (when is it sharp, jumps, frame times, wasted work), `tests/memory.cjs`, `tests/speed.cjs` and `tests/experiments.cjs` (09B). Results in `tests/reports/`. `node preview/page.cjs review` builds the preview, `node preview/evidence.cjs pictures|videos` the evidence (needs ffmpeg).

### What failed on the way, 09B.1

- **"5 frames in the original" was wrong.** The measure of 09B asked a value the original does not have, and its pictures were already there. Compared with the finished picture and without kept pictures, the original needs 14 to 22 frames. `tests/transitions.cjs` is gone, `tests/sharp.cjs` takes its place with one measure for all versions.
- The same test ran with reduced motion switched on and so showed shorter changes than a player sees.
- Two half-finished sizes pushed the complete old one out, and the coarse copy flashed up (about 7,000 pixels). Now the size that got least far goes first.
- A time budget taken from the work of the script alone gave frames of 50 to 66 ms: the browser paints much of it only when showing. Now it follows the time between frames.
- That budget first shrank to its smallest value on a slow device: 4.1 instead of 1.9 s until sharp after zooming out, seen only in the run four times slowed. Now it never goes below that of the renderer.
- The small copy of the country was really painted only when first shown: one frame of 54 to 84 ms in the middle of a zoom out. Now after every slice.
- At the border of the country the camera leans against it, and the reckoned point of attention jumped into a corner. Such a point no longer counts.
- Tried and dropped: longer steps of the fade clock (32 ms: more jumps, no gain), shorter fades when zooming out, emptying reused canvases (the picture at rest changed).
- The first recordings ran all versions at once, which slowed them unevenly. Now one after the other.

### What failed on the way, 09B

- First version doubled the frame times while zooming (p95 14.6 -> 33 ms): own sheet for every layer, better smoothing, painting ahead without looking at the clock. Now plain overlay and a budget.
- Taking the old layer away at the end of the change was itself a jump (up to 860 pixels): now two halves.
- Fields, blossom and fruit vanished when small: own kind `crop`, extra weight for things that carry colour.
- After a quick zoom out a great oak showed another outline for a moment: the small copy of the country was painted at 0.2, where the plants use fewer parts. Now 0.31. Costs 1 to 4 MB, and a new small copy (new light, new weather) takes about 80–190 instead of 45–65 ms, spread over about 50 frames.
- Reusing the canvases of the small copy cost 8 MB: dropped.
- AUTO took one more step after the page had already recovered: the last 20 frames must be slow, too.
- Mistakes of the tests themselves: the test clock stood still for everything outside a frame (made repainting look 33–48 % faster) and ran backwards once at the start (made LOW look stuck). Both corrected, everything that uses the clock measured again.
- Relaxed on purpose: "same picture at rest" allows 20 pixels that do not differ clearly. Eleven of the twelve places have 0; arid at 170 % has 6 since the small copy was enlarged, most likely because the outline of the river is taken from it.
