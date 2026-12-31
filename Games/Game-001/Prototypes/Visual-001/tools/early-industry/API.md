# API (global `EFEI`, after spec, process, kit, common, the three buildings and adapter)
- `EFEI.register()` adds `EFLandArt.ei_forestry|ei_sawmill|ei_quarry`.
- `EFEI.object(type, {x, y, z, id, stage, region, work})` -> landscape object for `site.land.objects` (add before `EFWorld.create`).
- `o.ei`: `stage` 1-3, `work` (production seconds), `mode` running|idle|shortage|blocked|paused, `stock {input, output, extraction?}` 0..1, `stand` 0..1 (forest), `inspect` 0..1 (roof), `reducedMotion`, `region`.
- `EFEI.step(o, dt)`: advances `work` by the mode rules (idle/shortage/blocked finish the started cycle, then rest; paused freezes). A host may set `work` itself instead.
- `EFEI.setStage(o, n)`, `EFEI.staticKey(o)` (when it changes call `R.land.invalidate()`), `EFEI.state(o)`, `EFEI.dispose()`, `EFEI.stats()`.
- `EFEIProcess.at(type, stage, work, stock)` pure state; `marks(type, stage, w0, w1)` look-only events such as `tree_felled`, `seedling_planted`, `block_freed`. They must not be counted as resources.
- `stock.extraction` 0..1 sets how deep the quarry face is worked (terrain itself is not changed).

## ALPHA 10A.1
`EFEI.status(o)`, `o.ei.orders`, `o.ei.access`, `EFEIProcess.drive(stage, angle)`, `EFEIScale` (dimensions, body proportions). `Kit.person` draws to real size; poses include `sit` and `open` (hand towards `aim`).

## ALPHA 10A.2
`EFEIFigure.rig(p, w, look)` returns joints (pure); `draw(G, p, w, look)` paints and returns the hands `[side −1, side +1]`. Poses: stand, walk, sit, carry, signal, open, saw, chop, hammer, push, shovel, plant, reach. `o.ei.access`: `{path}`, `{x, y}`, false or unset (no track). `SPEC.BUILDINGS[id].access.lanes`, `.connection`.
