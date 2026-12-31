# ALPHA 10F.1 — integration notes for Alpha 10G (mainly Claude 1)

Review 2026-12-31: accepted as the foundation. Decisions: both quarry variants, chosen by terrain; the new night; doors and ground
floors raised together; human scale and Style B unchanged; camera 70 %, 85 % on small screens; mixed nature B with selected mature
trees. Source: branch `feature/alpha10f-visual-study`. All paths below are under `V/tools/`.

`visual-study/build.cjs` shows the whole wiring: it takes the page of `handover/build.js --world`, puts the early-industry sources,
`world-logic-audit/rules.js`, `vegetation.js`, `scene.js` before the page controller and `study.js` after it, and patches three
strings. **The study overrides things from outside; integrate the behaviour, do not copy the overrides.**

## 1. Camera (`visual-study/src/study.js`)
- `view()`: distance z around the screen centre, relative to `ref` (the game's own start framing, `R.base` before widening).
- `widen()` / `refit()`: the country is opened (`R.land.RECT` y ± 2000, then `R.setSite`) only after the reference framing is taken.
- `build.cjs` `BOUNDS`: `handover/world/site.js` bounds become x [-52, 70], y [-54, 80] for the wide views (more ground, same seed).
- Start: `innerWidth < 380 ? 'B' (0.85) : 'C' (0.7)`; range 0.4 to 3.0. In the game this belongs in `handover/world/camera.js`
  (today min 1, max 3). Cost of the wider ground was measured on desktop only.

## 2. Night (`build.cjs` hooks, `study.js` `VSNight`, `glow()`)
- In `handover/world/render.js` `light()`, after `lightK` is set, with n = env.dark: `amb += 0.2·n`,
  `ambC = [ambC0·(1+0.04n), ambC1·(1+0.2n), ambC2·(1+0.3n)]`.
- In `render.js` `glow()`: alpha × 0.72 at night only (1 by day).
- Ground tiles hold the light: call `R.land.invalidate()` when the value changes (`study.js` `time()`).

## 3. Nature (`visual-study/src/vegetation.js`, `world-logic-audit/rules.js`, `study.js` `vegetation()`)
1. `VSVegetation.vary('B', { trees, shrubs, keep, free, height, water })` — age stands (`AGES.B`); grown trees are held back where
   they would cover a `keep` rectangle or water. `keep` comes from `scene.js` (works, plots, houses).
2. Then `VSRules.keepGreen(list, site.fields, site.props.powerPoles, height)` on trees and shrubs.
   Permanent place: `handover/world/site.js` after `fields.push.apply(fields, land.fields)`.
3. Three extra flower meadows: `[x, y, rx, ry]` in `land.meadows` (see `vegetation()`).

## 4. Quarry (`early-industry/src/`)
- Scripts in this order: `scale-spec, figure, spec, process, kit, common, forestry, sawmill, quarry, adapter`; then `EFEI.register()`.
- `EFEI.object('quarry', { x, y, z, id, stage, region, variant: 'hill' | 'pit', access })`; `access.path` = world points to the road
  (`scene.js` `make()`). Host calls `EFEI.step` and, when `EFEI.staticKey(o)` changes, `R.land.invalidate()`.
- `process.js`: `VARIANTS`, `variantGround(variant, w, d)`, `orders.back` (set for the pit in `adapter.js` `state()`).
- `kit.js`: `G.shift(dz, db)` = the same pen lower or further back. `footprints.json` → `quarryVariants[].ground` (Claude 2).
- **Choosing the variant by terrain is not implemented.** Conditions: `early-industry/QUARRY.md`.

### Drawing order
The landscape (`handover/world/landview.js`, list "everything that stands") orders whole objects by their ground box; the adapter's
`box()` includes the variant's extra ground. Inside one quarry:
1. Static, kept in the ground tiles (`adapter.js` `draw`; skipped in the snow cut-out pass): `Common.ground`, then `quarry.back`.
   - hill: `mesh` behind the face and left flank → `firs` → `cliff` faces and benches → `strata` → side wall of the cutting →
     right-flank `mesh` → `firs` → loose stone and fittings.
   - pit: `pit()` only: inside `inPit` (clip to the opening) floor → far walls (`cliff`, level) → soil band → ramp; then edge,
     lip stones and guard rail unclipped.
2. Live (`adapter.js` `live` → `quarry.live`): working face first (pit: shifted down and back, clipped by `inPit`), then the items
   sorted by their depth key (`items.sort`): workers, block, track, trolley, engine and crusher, bin, derrick, cart, lamps, dust.
   Pit: foreman, face dust and sparks are drawn inside `inPit`; block and hook rise from `-depth` with the lift.
3. Lights: `quarry.lights(D)` via `adapter.js` `lights`.

Limits: the hill's firs are part of the drawing (no snow or wind of the world's trees); hill needs flat ground; nothing of other
systems may stand or walk in the pit opening; the pit ramp is for people only. Tests: `early-industry/tests/variants.cjs`.

## 5. Doors and ground floors (not built in the study)
Accepted, but no code exists for it. Targets in `RECOMMENDATIONS.md` (door 1.05–1.08 tiles, wall about 1.3 and more).
- `handover/world/landart/village.js`: `door()` defaults (h 0.72, w 0.36) and the calls that pass their own size (e.g. the 0.82 door).
- `handover/world/regionalart/buildings.js`: the `door(...)` calls (h about 0.48–0.62) together with wall and eave heights and window z.
- To check with it (not examined): object box heights used for ordering and for tree hiding, chimneys, lean-tos, balconies.
- Figures keep their size.

## Order and checks
Scale (5) and `rules.js` in `site.js` first, then camera and nature, then quarry placement with Claude 2's footprints, night last.
Still needed at integration: the full regression (`node dev/select-tests.mjs --all --slow --run`, more than one hour here) and a
phone test. Open findings stay in `DEFECTS.md`. `dev/DECISIONS.md` is Claude 1's: request to record the decisions above.
