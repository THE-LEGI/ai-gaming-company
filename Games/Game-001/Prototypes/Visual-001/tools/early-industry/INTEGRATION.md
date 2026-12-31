# Integration (for Claude 1 / Claude 2)
1. Include after the world sources, in this order: `src/scale-spec.js, spec.js, process.js, kit.js, common.js, forestry.js, sawmill.js, quarry.js, adapter.js`. Needs `EFRegionalKit`. `scale.js` is preview and test only.
2. `EFEI.register()`; push `EFEI.object(...)` into `site.land.objects` before the renderer is created.
3. Each frame the economy sets `o.ei.mode`, `o.ei.stock` `{input, output}` and optionally `o.ei.orders` `{collect, deliver}` (false forbids), then call `EFEI.step` with simulation seconds. Invalidate the view when `EFEI.staticKey(o)` changes.
4. `EFEI.status(o)`: running, finishing, waiting_supported, waiting_output, waiting_input, idle, paused. A running building with a full store is treated as blocked, an empty sawmill input with `deliver: false` as shortage. The module keeps no stock of its own: change `output`/`input` at the process marks (`PR.MARKS`, e.g. sawmill `boards_collected`, `log_delivered`, `boards_stacked`), otherwise pictured goods disappear again at the cycle wrap.
5. Access point: `o.ei.access = {x, y}` (world, where the lane joins the road), `false` for none, unset = preview fallback (road edge y 12.65).
6. Placement (Claude 2): `footprints.json`. Footprints unchanged (6 × 5, 6.2 × 5.2, 6.2 × 5.2 tiles). New fields `external` (vehicle envelopes: up to 1.6 tiles before and 2.5 after the plot along +a on the lanes) and `local` (walkable areas, occluders with depth, backgrounds, obstructions, entrances). Some envelope heights grew with the taller houses; horizontal boxes of houses are unchanged.
7. Depth and people: Claude 1 owns global sorting. Rule inside a plot: compare a + b of a person with `occluder.depth`; smaller draws behind.
8. Clear shared trees and decorations on the plot and a strip in front of it (`preview/ui.js` `taken`).
Economy IDs `forestry`, `sawmill`, `quarry` are reused.
