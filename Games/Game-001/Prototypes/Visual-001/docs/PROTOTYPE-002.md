# Visual Prototype 002 – asset integration, package "S3 v2"

Date 2026-12-28. This replaces the first attempt (package "S3 trial 01"), which was discarded together with its
integration. The audit of the discarded package stays as a record: `ASSET-AUDIT-S3-trial-01.md`.

Status words: **Implemented**, **Tested** (automated check or looked at on rendered pictures), **Simulated** (desktop
imitating a phone), **Missing**, **Pending owner validation**. Nothing ran on a physical phone. The pictures are
**TEMPORARY ART, not approved** until reviewed on the owner's phone. The published game, its saves and its release
pipeline were not touched.

Files: `dist/EndlessFactory-Visual-001.html` (one file, 339 KB, offline; 122 KB without pictures), package as delivered
in `assets/source/S3-v2/`, compact copies used by the page in `assets/painted/` (WebP, 143 KB), code `src/painted.js`,
pictures `docs/screenshots/v2/`, video `docs/demo-v2.mp4` (30 s).

## 1. Audit of package S3 v2 (before integration)

Method as in the first audit: every file at full size, enlarged, at phone size, on grey; straight edges measured
(`tools/audit-lines.py`); transparency counted. Evidence: `docs/audit/11-v2-edge-directions.jpg`
(green = correct direction within 1.5°, orange = too flat, pink = too steep).

### Fixed compared with trial 01 (confirmed by measurement)

- Mine: long edges 25.3°–28.1° (correct: 26.57°). Trial 01: about 21°.
- Roofs of furnace and warehouse are straight and regular. No kinked lantern, no bent ridge.
- Furnace has an open intake hopper where the belt arrives. Fire mask fits the arch.
- Pulley bearings are a proper pair on one axle line; the wheel is a separate picture; the given wheel transform works.
- Outlet of the mine is at x 614 (planned 620).
- Cut-out: fully opaque pixels now exist (alpha 255), stray pixels 158–258 per file (before 1,772–3,593), no colour fringe.
- Warehouse layers: 0 overlapping pixels; side wall eave and base parallel within 1°; windows equal.

### Remaining defects of the pictures

| # | Picture | Defect | Size |
|---|---|---|---|
| 1 | furnace_s3 | Eave of the right wall is too flat: 22.2° against 24.6°–26.0° for sill and plinth of the same wall. Plinth of the arch wall 28.3°. | 4° = 17 px over the wall |
| 2 | depot_s3_front | Beam over the opening 20.0°, floor edge 26.5°: the opening is lower on the right. | 6.5° = 30 px |
| 3 | depot_s3_front | Slate rows 23.8°–25.1°, eave 25.8°: rows fan slightly. | 2° |
| 4 | depot | Visible interior is 1.85 tiles deep, the outside wall 4.4 tiles long. Stock area 3.8 × 1.85 tiles. | – |
| 5 | mine_s3 | Still no shaft, no rope passage through the deck, no winding engine or rope entry. Headframe over a tunnel portal. | function |
| 6 | mine_s3 | No path for ore from tower or portal into the hopper. | function |
| 7 | all | Outlet and intake lie 70 px lower than the planned belt line (see 2.1). | 1.05 tiles |
| 8 | all | No masks for window light, roof snow, or parts in front of moving parts (tower braces, portal trim). | – |
| 9 | ground_yard_stone | Unchanged: visible cross-faded join, wall bond pattern, baked edge light, repeat every 3.4 tiles. | – |
| 10 | ground_grass | Unchanged: flat colour (variation 0.9 of 255), saturation 190 of 255. Toned down in the scene with a 42 % veil. | – |
| 11 | furnace_s3 | Arch opens into an empty room; pipes and tank without function. | function |

README of the package states the limits itself ("no claim of exact 3D reconstruction"); rows 1–3 are the measured size
of that.

## 2. Integration

### 2.1 The one registration adapter (not silent)

Drawn exactly on their plots, the mine outlet and the furnace intake lie on one straight line, but 70 picture pixels
(1.05 tiles) below the planned belt line. A chute cannot bridge that, because the planned belt would be above the
outlet. Solution: **mine and furnace pictures are drawn 1.05 tiles straight up the screen** (`art.OFF`), so outlet and
intake meet the planned belt line (belt start x 5.17 against planned 5.1). The warehouse is on its plot. The
simulation and `VP.LAYOUT` are unchanged. A clean fix needs a decision: move the planned belt line or the plots.

Other local adapters: the belt rises from the outlet (height 0.24) to above the intake (0.82), about 18°; the cooling
bed starts in front of the arch, runs towards the viewer and turns to end in front of the open warehouse side
(`FRONT`), because the planned bed entered the warehouse on a side that cannot be seen.

### 2.2 Requirements

| # | Requirement | Status |
|---|---|---|
| 1 | Procedural fallback kept | Implemented, tested. Other levels are code-drawn; without pictures the page runs code-drawn. |
| 2 | Pictures for level 40 | Implemented, tested (levels 40–59, each building on its own). |
| 3 | Animated parts aligned | Implemented with ports.json plus own measured clips (`PORTS` in `src/painted.js`). |
| 4 | Local adapters, simulation untouched | Implemented, see 2.1. 8 of 8 simulation tests pass unchanged. |
| 5 | Wheels, cables, cage, ore, fire, smoke, casting, stock, crane, vehicles | Implemented, see 2.3. |
| 6 | Stock between back and front layer | Implemented, tested empty, half, full. |
| 7 | Miniatures from the pictures, no frames | Implemented, tested. |
| 8 | Ground textures, repetition and seams | Implemented; defects in section 1, rows 9–10. |
| 9 | Day, sunset, night, weather | Implemented, tested on pictures. |
| 10 | Switch | Implemented: test menu "Gebäudebilder", or `#art=procedural`. Preview opens on level 40. |

Phone interface fixes (all six sizes tested: 320×568, 360×640, 360×740, 412×915, 412×700, 360×520): navigation never
covers a card; no text cut off; capacity with two decimals ("Leistung 4,00 → 4,05 /s"); income separate ("Gewinn +0,50
Geld/s" or "Gewinn +0 · Engpass: Ofen"); measurements overlay one line, off by default; touch targets ≥ 48 px
(×1/×10/Max 30–34 px high with a 48 px touch area). Factory picture share: 51 % at 412×915, 47 % at 360×740, 40 % at
360×640, 33 % at 320×568. Capacity and income numbers are stand-in values of the prototype.

### 2.3 Animation

- Mine: delivered wheel on both bearings with the given transform, turning in opposite directions and reversing with the
  hoist; ropes with fixed contact points (short run down to the deck, one run to the shed); tub in the portal, cut to the
  opening; ore tipping into the hopper; waiting ore visible in the hopper.
- Belt: irregular loading, stop and restart; ore leaves the outlet, climbs, falls into the intake; the near walls of the
  intake cover it.
- Furnace: fire in the arch by activity (off when stopped, dim on shortage), smoke at both rims, sparks, pouring stream
  from the sill to a mould, glowing ingots cooling on the bed.
- Warehouse: stock inside the opening; gantry crane and truck in front.
- Reduced motion: wheels, particles, sway and flicker stop; state changes still show.

### 2.4 Tests

- `node --test tests/sim.test.js`: 8 of 8.
- `node tests/visual.check.js`: passes (six sizes, every menu button, purchase with rebuild 39 → 40, switch, card
  lines, tap, observation mode, offline, no storage, no network).
- Looked at on pictures: level 40 day, sunset, night, rain at night, snow (painted and procedural); low, high, stopped,
  congested; empty and full warehouse; mixed 20/40/60, 60/20/40, 40/60/20; reduced motion; LOW profile; ports overlay;
  six close-ups; three small screens.

### 2.5 Performance, pictures against code-drawn (simulated)

Headless desktop Chromium without graphics chip, 412×915 at ratio 2.625, level 40, 6 s per run. "heavy" = high
production, rain, night. Not a prediction for a phone.

| Processor | Profile | Scene | Pictures: frames/s, frame avg | Code-drawn: frames/s, frame avg |
|---|---|---|---|---|
| full | LOW | day / heavy | 30.0, 33.3 ms / 30.0, 33.3 ms | 30.0, 33.3 ms / 30.0, 33.3 ms |
| full | STANDARD | day / heavy | 60.0, 16.7 ms / 60.0, 16.7 ms | 60.0, 16.7 ms / 60.0, 16.7 ms |
| full | HIGH | day / heavy | 48.0, 20.8 ms / 47.2, 21.2 ms | 60.0, 16.7 ms / 56.7, 17.6 ms |
| 4× slower | LOW | day / heavy | 30.0, 33.3 ms / 29.9, 33.4 ms | 30.0, 33.3 ms / 29.8, 33.5 ms |
| 4× slower | STANDARD | day / heavy | 23.5, 42.6 ms / 18.9, 52.8 ms | 27.1, 36.9 ms / 21.1, 47.5 ms |
| 4× slower | HIGH | day / heavy | 12.3, 81.1 ms / 10.7, 93.1 ms | 15.0, 66.8 ms / 11.4, 87.7 ms |

Own drawing work per frame 0.7–1.0 ms against 0.6–0.9 ms (full speed). First picture after 174–264 ms against 69–103 ms.
JavaScript heap 3–10 MB; decoded pictures are held outside it (about 4 MB per 1024 × 1024 picture).

## 3. Remaining deviations from the desired quality

1. Picture defects of section 1.
2. Everything else is code-drawn and visibly simpler than the buildings: belt, rollers, mould, runner, ore, ingots,
   crane, truck, workers, trees, rocks, river, smoke.
3. No snow on the painted roofs; night windows are soft glow dots at hand-measured places (no masks).
4. Ropes are drawn over the tower and end on the deck and on the shed roof, because the picture has no rope passage.
5. The cage is shown as a tub in the portal (as the package README asks); a headframe would lift a cage in a shaft.
6. Ingots that reach the end of the bed are counted into the stock without a visible move into the hall.
7. Light on the pictures is one tint per time of day; shadows on the ground are simple blocks.
8. Rebuild 39 → 40 and 59 → 60 fades between a code-drawn and a painted building at different positions.
9. Only level 40 is painted.

## 4. Requirements for the next assets

1. Decide the belt line (2.1), then deliver all later stages with outlet, intake, arch sill and warehouse opening at
   fixed, agreed pixels.
2. Correct furnace eave (row 1) and warehouse opening beam (row 2).
3. Masks on the same canvas for each building: window panes (light), upward-facing surfaces (snow), and for the mine
   the parts in front of moving parts (portal trim, hopper front walls, front braces).
4. Mine: a visible way for ore into the hopper (tipping chute), a rope opening in the deck and in the shed.
5. Ground: new stone tile (top-down paving, no join, no edge light, irregular slabs); new grass (lower saturation, real
   variation, patches).
6. Next pictures in the same style: gantry crane, truck (empty and loaded), ingot, ore lumps, belt segment, roller bed
   segments and corner, mould with runner, trees, rocks, worker.
7. The alternative production method (3D-rendered sprites) is described in `ASSET-AUDIT-S3-trial-01.md`, sections 7–10.

## 5. Test on the phone (owner)

1. Open the preview. It starts on level 40 with the pictures.
2. Check: three cards fully visible above the navigation, no text cut off.
3. Watch one minute: wheels, belt, fire, casting, warehouse, truck.
4. Gear → "Gebäudebilder" → "Vom Programm", then "Gemalt": compare.
5. Gear → "Messwerte im Bild" → "An": note the number before "Bilder/s" for both.
6. Report phone model, both numbers and anything that looks wrong.
