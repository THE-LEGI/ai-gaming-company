# Visual Prototype 002 – painted asset integration (S3 art trial 01)

> **Correction, 2026-12-28.** The asset package was audited afterwards and is **not approved**: see
> `ASSET-AUDIT-S3-trial-01.md`. The pictures are TEMPORARY diagnostic art. Statements below that are withdrawn are marked.

Status words: **Implemented**, **Tested** (automated check or looked at on rendered pictures), **Simulated** (desktop
imitating a phone), **Missing**, **Pending owner validation** (needs the owner's phone).
Nothing here ran on a physical phone. The published game, its saves and its release pipeline were not touched.

## 1. Result in one paragraph

The six delivered pictures are integrated for level 40. ~~They raise the quality of the buildings to the level of the
concept reference.~~ (Withdrawn: true for surface and colour only; the geometry is defective.) All moving parts run on them. The buildings did not fit the planned connection points, so each got a local
visual adapter (section 3). Everything that is still code-drawn (trees, vehicles, crane, workers, ore, ingots, belt, rollers)
now looks clearly simpler than the buildings; that is the largest remaining gap.

Files: `dist/EndlessFactory-Visual-001.html` (one file, 443 KB, offline; 122 KB before the pictures),
pictures as delivered in `assets/source/S3-trial-01/`, compact copies used by the page in `assets/painted/` (WebP, 229 KB
together), code in `src/painted.js`, pictures in `docs/screenshots/v2/`, video `docs/demo-v2.mp4` (30 s).

## 2. Requirements of the assignment

| # | Requirement | Status |
|---|---|---|
| 1 | Keep the procedural graphics as fallback | Implemented, tested. Levels other than 40–59 are code-drawn as before; if the pictures fail to load the page runs code-drawn. |
| 2 | Painted assets for level 40 | Implemented, tested (stage 3 = levels 40–59, each building on its own). |
| 3 | Animated parts aligned with the pictures | Implemented with the delivered ports plus own measurements (listed in `PORTS` in `src/painted.js`). |
| 4 | Connection differences solved locally | Implemented. `VP.LAYOUT` and `sim.js` unchanged (8 of 8 simulation tests pass unchanged). |
| 5 | Pulleys, cables, cage, ore, fire, smoke, casting, stock, crane, vehicles | Implemented, see section 4. |
| 6 | Stock between back and front layer | Implemented: back, stock clipped to `stockClip`, front. Tested empty, half, full. |
| 7 | Miniatures from the new pictures, no frames | Implemented, tested (miniature changes with stage and with the switch). |
| 8 | Ground textures, repetition and seams | Implemented. ~~No seam found.~~ Withdrawn: the stone texture has a visible cross-faded join (audit 2.5). The stone rows repeat every 3.4 tiles; visible as a faint regular pattern in observation mode. Grass was too saturated next to the rest and is toned down with a 42 % colour veil. |
| 9 | Day, sunset, night, weather | Implemented, tested on pictures. |
| 10 | Switch painted / procedural | Implemented: test menu "Gebäudebilder", or `#art=procedural` in the address. |

Mobile interface fixes:

| Problem | Fix | Tested |
|---|---|---|
| Navigation covered the warehouse card | The controls now take the height the three cards need; the factory picture gives way first; on very short screens the card list scrolls inside itself. Page height follows the visible browser area. | 320×568, 360×640, 360×740, 412×915, 412×700, 360×520: navigation on screen, last card not covered |
| Status text cut off | Texts wrap; shorter wording; status line only when something is wrong | no element with cut text on all six sizes |
| Upgrade preview showed identical values | Capacity with two decimals ("Leistung 4,00 → 4,05 /s") | before and after always differ |
| Capacity vs income | Second line: "Gewinn +0,50 Geld/s", or "Gewinn +0 · Engpass: Ofen" when the upgraded machine is not the slowest one | yes |
| Performance overlay too large | One short line, off by default; full numbers only in the test menu | hidden by default |
| Touch targets | Buy, navigation, gear, eye, menu buttons ≥ 48 px. ×1/×10/Max are 30–34 px high with an enlarged touch area of 48 px | yes |

Measured split (factory picture / controls): 412×915 51 % / 40 %; 360×740 47 % / 43 %; 412×700 45 % / 45 %;
360×640 40 % / 49 %; 320×568 33 % / 54 %; 360×520 27 % / 59 %. The factory is scaled down on low pictures so nothing is cut off.
Capacity and income numbers are the prototype's own stand-in values, not the economy of the published game.

## 3. Integration problems and how each was solved

Canvas, anchor (512,300), scale (120 × 60 px per tile), transparency, light direction and the two warehouse layers were
correct and usable as delivered. The problems are all about **where things connect**:

| # | Problem | Local adapter | Effect |
|---|---|---|---|
| 1 | Mine spout at (711,490), 1.3–1.5 tiles beyond the planned belt start (620,444). A chute back to the planned point would run uphill. | Picture drawn 1.3 tiles to the upper left; belt starts under the spout. | Believable. Mine touches the left picture edge (4 design px spare). |
| 2 | Furnace intake box at (260,411) is on the front left corner at ground level; planned intake (323,323) lies inside the wall. The belt would vanish behind the building. | Picture drawn 1.65 tiles to the upper right so the box lies on the belt line; belt ends low at the box. | Believable. The box is painted as an air louvre, not as an ore intake. |
| 3 | All three pictures open towards the lower left. The plan brought the cooling bed into the warehouse from the upper left, a side that cannot be seen; the painted roof hid the whole bed and the casting place. | Warehouse drawn 1.2 tiles towards the viewer. Bed starts in front of the arch, runs towards the viewer, turns and ends in front of the open side. Road, crane and truck stop moved 1.2 tiles with it. | Believable. Ingots reaching the bed end are counted into stock without a visible move into the hall. |
| 4 | Pictures are larger than the code-drawn buildings. | View widened from 360 to 400 design pixels; fit by height on low pictures. | Buildings about 10 % smaller on screen than they could be. |
| 5 | Mine shows a headframe and a tunnel portal. | Tub rolls out of the dark portal when the cage is at the top (clipped to a hand-measured opening); ore tips from the tower into the hopper. | An interpretation; a real mine has one or the other. |
| 6 | No mask for the tower: ropes are drawn over the braces. | Thin ropes from the wheels to the deck and to the engine house. | Small inaccuracy. |
| 7 | No light or window masks. | Soft glow dots at hand-measured window positions at night; fire fills `fireClip`. | Windows do not light as shapes. |
| 8 | No roof mask. | Snow only as a thin line on upper edges. | Painted roofs stay free of snow while the ground is white. |
| 9 | Rebuild from 39 to 40 and 59 to 60 fades between code-drawn and painted pictures at different positions. | none | Short jump during the construction animation. |

Positions of the adapters: `art.OFF` and `FRONT` in `src/painted.js`. The test menu entry "Anschlusspunkte zeigen" draws
planned points (blue), used points (pink) and delivered ports (yellow): `docs/screenshots/v2/ports.jpg`.

## 4. Animation on the painted buildings

- Mine: two yellow pulley wheels at the bearings turning in opposite directions, reversing with the cage; rope marks
  running; tub in the portal; three lumps tipping into the hopper per load with dust; waiting ore visible in the hopper.
- Belt: unchanged logic (irregular gaps, stop, restart, each lump keeps its look), from the spout to the intake box.
- Furnace: fire in the arch following activity, off when stopped, dim on shortage; smoke at both rims; sparks; pouring
  stream from the sill along a runner into the mould; glowing ingots cooling on the bed.
- Warehouse: 10 places × 2 layers inside the opening; gantry crane in front of the open side; truck.
- Reduced motion: wheels, particles, sway and flicker stop; state changes still show.
- Clipping: belt and bed end under picture edges; workers' rounds avoid belt, bed and road with painted buildings.

## 5. Tests

- `node --test tests/sim.test.js`: 8 of 8 pass.
- `node tests/visual.check.js`: passes (six screen sizes, every test-menu button, purchase with rebuild 39 → 40 into a
  painted building, switch, card lines, tap selection, observation mode, offline, no storage, no network request).
- Looked at on pictures (`docs/screenshots/v2/`): level 40 day, sunset, night, rain at night, snow (each painted and
  procedural); low and high production; stopped; congested; empty and full warehouse; mixed levels 20/40/60, 60/20/40,
  40/60/20; reduced motion; LOW profile; observation mode; close-ups of the four hand-over places and the pulleys;
  320×568, 360×640, 412×700.

## 6. Performance, painted against procedural (simulated)

Headless desktop Chromium **without graphics chip**, 412×915 at ratio 2.625, level 40, 6 s per run, resolution adaptation
off. "heavy" = high production, rain, night. cpu/4 = processor slowed four times. Not a prediction for a phone.

| Processor | Profile | Scene | Painted: pictures/s, frame avg | Procedural: pictures/s, frame avg |
|---|---|---|---|---|
| full | LOW | day | 30.0, 33.3 ms | 30.0, 33.3 ms |
| full | LOW | heavy | 30.0, 33.3 ms | 30.0, 33.3 ms |
| full | STANDARD | day | 60.0, 16.7 ms | 60.0, 16.7 ms |
| full | STANDARD | heavy | 60.0, 16.7 ms | 60.0, 16.7 ms |
| full | HIGH | day | 51.3, 19.5 ms | 59.7, 16.8 ms |
| full | HIGH | heavy | 50.2, 19.9 ms | 55.8, 17.9 ms |
| cpu/4 | LOW | day | 30.0, 33.3 ms | 30.0, 33.3 ms |
| cpu/4 | LOW | heavy | 29.9, 33.4 ms | 30.0, 33.3 ms |
| cpu/4 | STANDARD | day | 20.6, 48.5 ms | 27.8, 36.0 ms |
| cpu/4 | STANDARD | heavy | 18.0, 55.5 ms | 22.3, 44.8 ms |
| cpu/4 | HIGH | day | 11.9, 84.3 ms | 12.4, 80.9 ms |
| cpu/4 | HIGH | heavy | 8.7, 115.4 ms | 9.8, 102.3 ms |

Own drawing work per frame: 0.8–1.0 ms painted, 0.6–0.9 ms procedural (full speed); 3.0–6.8 ms against 2.8–6.0 ms
(cpu/4). First picture after 175–231 ms painted, 71–115 ms procedural (decoding six pictures). JavaScript heap 4–11 MB
(decoded pictures are held outside it: four pictures of 1024 × 1024 are about 16 MB, plus the scaled copies).
The painted version costs 0–25 % more frame time in software drawing; the picture itself is also 9 % taller than in
prototype 001 because the controls became lower. Phone numbers: **pending owner validation**.

## 7. Remaining deviations from the desired quality

1. Trees, rocks, flowers, river, truck, crane, hand-over place, workers, ore lumps, ingots, belt, rollers and smoke are
   code-drawn and visibly simpler than the buildings.
2. Light on the painted buildings is one colour tint per time of day: no warm rim light, no cast shadows from the real
   shapes (shadows are simple blocks on the ground), no reflections of buildings in puddles.
3. Night windows are glow dots; snow does not lie on painted roofs (section 3, rows 7 and 8).
4. Only level 40 is painted. Mixed levels put painted and code-drawn buildings side by side.
5. Buildings stand apart instead of overlapping as in the concept reference; with all three opening to the lower left the
   line needs about 17 tiles across.
6. Stone texture shows a faint regular pattern; grass needed toning down.

## 8. Exact requirements for the next assets

Withdrawn. The connection places of trial 01 are defects, not a standard. Current requirements: `ASSET-AUDIT-S3-trial-01.md`,
sections 9 and 10.

## 9. Test on the phone (owner)

1. Open the preview link.
2. Check: all three cards are fully visible above the navigation; no text is cut off.
3. Gear → "Ausbaustufe" 40. Watch one minute.
4. Gear → "Gebäudebilder" → "Vom Programm", then "Gemalt": compare.
5. Gear → "Messwerte im Bild" → "An". Note the number before "Bilder/s" with "Gemalt" and with "Vom Programm".
6. Report phone model, both numbers, and anything that looks wrong.
