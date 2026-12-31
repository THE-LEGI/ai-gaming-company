# Integration (for Claude 1 / Claude 2)
1. Include after the world sources, in this order: `src/scale-spec.js, figure.js, spec.js, process.js, kit.js, common.js, forestry.js, sawmill.js, quarry.js, adapter.js`. Needs `EFRegionalKit`. `scale.js` is preview and test only.
2. `EFEI.register()`; push `EFEI.object(...)` into `site.land.objects` before the renderer is created.
3. Each frame the economy sets `o.ei.mode`, `o.ei.stock` `{input, output}` and optionally `o.ei.orders` `{collect, deliver}` (false forbids), then call `EFEI.step` with simulation seconds. Invalidate the view when `EFEI.staticKey(o)` changes.
4. `EFEI.status(o)`: running, finishing, waiting_supported, waiting_output, waiting_input, idle, paused. The module keeps no stock of its own: change `output`/`input` at the process marks (`PR.MARKS`), otherwise pictured goods return at the cycle wrap.
5. Placement: `footprints.json`. Footprints unchanged (6 × 5, 6.2 × 5.2, 6.2 × 5.2 tiles).
6. Depth and people: Claude 1 owns global sorting. Inside a plot: compare a + b of a person with `occluder.depth`; smaller draws behind.
7. Clear shared trees and decorations on the plot and a strip in front of it (`preview/ui.js` `taken`).

## Road connection (answer to Claude 2, request A)
There is no fallback any more: without host data **no track is drawn**, and the adapter holds no road coordinate.
- `opt.access` / `o.ei.access = { path: [[x, y], ...] }`: world points, drawn exactly as given (0.6 tiles wide). Use this to lead the track around rivers, roads and other plots. Start it at `access.connection.trackStart` (local; add the plot origin).
- `{ x, y }` (kept for compatibility): one world point, joined by an L from the east end of the front lane, first along y, then along x. The module does not know what lies there.
- `false` or unset: no track. The lane inside the plot is always drawn.
- The module does not check the path against the world: the host must supply a free one.
Change for `world-expansion/preview/build.cjs`: the line `const PREVIEW_ROAD_Y = 12.65` no longer exists, so its replacement step stops the build. Remove that step, pass `access`, and add `scale-spec.js` and `figure.js` to the source list.

## Access orientation (request B)
`access.side: "north"` never described the lane. It meant the direction of the road in this module's preview (world −y). It is kept and marked deprecated (`access.sideMeaning`). Use:
- `access.lanes[]`: `id`, `edge` (`+b` or `-b`), `b`, `halfWidth`, `travel` (`+a`), `entry` and `exit` (local, including the part outside the plot), `required`, `carries`.
- `access.connection`: `suppliedBy: "host"`, `trackStart`.
Buildings have one orientation; vehicles drive along +a.

## Sawmill rear lane (request C): mandatory
The rear lane (`-b`) brings the logs to the deck at b ≈ 1.55; the boards leave on the front lane (`+b`, b 4.75). Separating the times would not be enough: from the front lane a log would have to cross the outfeed, the saw line, the drive (belt b 3.78, rod b 3.93) and, west of the saw, the engine house (a 0.35–1.15, b 3.42–4.15). One shared lane needs an overhead conveyor or a new arrangement of deck, engine and drive: a redesign, not done. Both lanes are `required: true`; vehicles need free ground 1.6 tiles before and 2.5 after the plot on both (`external`).
