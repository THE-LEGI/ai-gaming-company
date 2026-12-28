# Visual Prototype 001 – technical report

Status words used here: **Implemented** (in the code), **Tested** (checked by an automated test or by looking at rendered
pictures), **Simulated** (measured on a desktop computer imitating a phone), **Theoretical**, **Missing**,
**Pending owner validation** (needs the owner's phone).

Nothing here was run on a physical phone. Every number below is desktop or simulated.

## 1. What exists

Implemented and tested (automated browser check `tests/visual.check.js`, 320×568 and 412×915, offline):

- One portrait screen: top bar (settings, "Fabrik", weather and temperature, ore / steel / money), factory picture, three
  machine cards, navigation Fabrik / Forschung / Aufträge / Unternehmen. Measured split at 412×915: 10 % top, 47 % factory,
  44 % controls (the controls overlap the picture by 10 px). At 320×568: 16 / 44 / 42 %. No page scrolling. Fixed camera, no zoom.
- One connected production line with fixed connection points for every building stage:
  mine cage → hopper → conveyor → furnace intake → smelting → casting in front of the furnace mouth → cooling bed (rollers) →
  warehouse door → stock → hand cart or gantry crane → pallet → truck (or train from warehouse stage 4) → sale (money text).
- Simulation separate from drawing (`src/sim.js`, 8 unit tests): each resource is an object that keeps its identity and look
  from the hopper to the furnace; conveyor with irregular gaps, stop and restart, congestion when the furnace is busy; furnace
  slows down and its fire dims on ore shortage; cooling bed stands when the warehouse is full; vehicles arrive, wait, are
  loaded and leave; production modes low / medium / high / stopped / shortage / bottleneck.
- Mine: turning pulley wheel(s), cable, cage going up and down, tipping into the hopper, dust. Furnace: fire glow that follows
  activity, sparks, smoke drifting with the wind, pouring, glowing ingots that cool from yellow to grey on the bed.
  Warehouse: stock that grows and shrinks, cart or crane carrying one load at a time, truck/train.
- Resource variation, deterministic from a seed: 12 lump outlines × 5 sizes × 6 colours × 8 surface patterns × 8 turns
  (drawn on demand, cached; at most a few dozen exist at once). Ingots are uniform with small differences.
- Five building looks per building (levels 1, 20, 40, 60, 80), independent per building, footprint and yard grow with the
  stage, rail track appears with warehouse stage 4. Crossing a threshold runs a construction animation (scaffold, dust),
  then the new building, a message, and the miniature in the card changes. Stages beyond 80: add an entry to `VP.STAGES`
  and one drawing function per building.
- Environment: swaying trees, flowing river, cloud shadows, birds, smoke, puddles and reflections in rain, snow cover and
  snow caps, fog; day, sunset, night with window light, lamps and fire glow. Weather and time are chosen by hand in the test
  menu; the indicator top right follows. No weather service, no effect on production.
- Interaction: tap a building or a card to select it (outline in the picture, highlighted card, name and stage shown);
  buy with ×1 / ×10 / Max; card shows level, yield now → after purchase, state, price, and how much money is missing.
- Observation mode (eye button): hides top bar, cards, navigation and labels; the factory fills the screen; a tap returns.
- Test menu (gear): all stages together or per building, production modes, empty / full warehouse, time, weather, graphics
  profile, reduced motion, simple icons instead of building pictures, live measurements, money. Uses no storage at all
  (the check asserts that the file contains no `localStorage`, `indexedDB`, `fetch` and makes no network request).
- Profiles LOW / STANDARD / HIGH (particles 50 / 130 / 260, picture resolution ×1.25 / ×2 / ×3 at most, 30 / 60 / 60 pictures
  per second, shadows and reflections off in LOW), automatic lowering of the resolution when frames take too long, drawing
  stops while the page is hidden.

Missing or only partly there:

- **Painted artwork.** Everything is drawn by code. See section 5.
- Workers only walk between fixed points (2–3 figures); no carrying, operating or repairing poses.
- Mine start-up/shut-down is a speed ramp only; no separate vibration animation.
- Furnace intake is the batch disappearing into the hopper; molten metal is a glowing stream and mould, no ladle.
- Warehouse doors do not open and close. Loading states are: waiting, being loaded, leaving.
- Seasons, wildlife, snow melting over time, location-based sun/moon: not implemented. The light is a named setting
  (`day`, `sunset`, `night`); a later sun-position model would feed the same tint and light-strength values.
- "Forschung", "Aufträge", "Unternehmen" only show a notice.
- The simulation is a visual stand-in with its own simple numbers. It is **not** the economy of the published game and
  not balanced; at "medium" a machine may briefly wait. Yields and prices in the cards are placeholders.
- No sound.

## 2. Architecture and why

Evaluated options for the factory picture:

| Option | Assessment for this picture |
|---|---|
| SVG / DOM elements | Good for a few crisp shapes and for the interface. Poor here: hundreds of moving resources, particles, per-frame light blending; every element costs layout and style work in Android WebView, painted bitmaps gain nothing from SVG. Not used for the scene. |
| Canvas 2D | One element, direct bitmap drawing, cheap sprite blits, blend modes for light (`multiply`, `lighter`), works in every WebView since Android 7 (minSdk 24 of the app), hardware-accelerated on phones. Limits: no per-pixel shaders (heat haze, real water refraction), large full-screen blends cost fill rate. **Chosen.** |
| WebGL | Fastest for thousands of sprites and real shader effects. Costs: an own renderer or a library (new dependency), context loss handling, texture atlases, more code to maintain; not needed at the current count (under 300 moving things). Sensible later for heat haze or large particle counts; the scene code is separated so a WebGL back end could replace `scene.js` without touching the simulation. |
| Hybrid (Canvas scene + DOM interface) | Interface text stays sharp, accessible, and uses the game's existing HTML/CSS; the scene stays one canvas. **This is what is built.** |

Modules (`src/`, plain scripts on one global `VP`, no libraries, 122 KB in one file, no image files yet):

| File | Responsibility |
|---|---|
| `core.js` | maths, seeded random numbers, colours, stage thresholds |
| `iso.js` | projection, procedural textures, painter for isometric shapes, sprite cache record with light points |
| `buildings.js` | **layout and connection points** (`VP.LAYOUT`), five looks per building, their moving-part data |
| `assets.js` | resources, ingots, wheels, trees, vehicles, workers |
| `env.js` | ground, yard, river, forest, wet and snow variants (one static layer, repainted only when something changes) |
| `sim.js` | production state; knows nothing about drawing |
| `scene.js` | draw order, animation, particles (pooled, capped), light and weather passes, hit test, miniatures |
| `perf.js` | frame statistics, adaptive resolution |
| `ui.js` | DOM interface, test menu, main loop |

Drawing per frame: static ground bitmap → water → trees behind → conveyor → mine → furnace → casting and cooling bed →
warehouse back, stock, front → yard objects sorted by depth → trees in front → particles → cloud shadows, birds →
light (one `multiply` tint, then additive lights) → weather → selection and texts. Buildings and trees are bitmaps made once
per stage and size; only moving parts are drawn as shapes.

Painted assets replace the procedural bitmaps one by one: `VP.buildingSprites(name, stage, scale)` returns
`{canvas, ax, ay, lights}`; a loader that returns the same record from a PNG is all that changes. Moving parts stay code or
become separate small sprites at the anchor points listed in the manifest.

## 3. Measurements

Environment: headless Chromium (Playwright), Linux server **without a graphics chip** (all drawing in software),
viewport 412×915 at device pixel ratio 2.625 (Galaxy A54-like), 6 s per run, resolution adaptation switched off.
"cpu/4" = processor slowed down four times by the browser's developer tools. These are **simulated** numbers. They show how
the profiles compare. They do not predict a phone: a phone draws canvas on its graphics chip, this server does not.

| Processor | Profile | Scene | Picture px | Pictures/s | Frame avg / 95 % | Frames > 34 ms | Own drawing avg / max |
|---|---|---|---|---|---|---|---|
| full | LOW | stage 20, day | 515×539 | 30.0 | 33.3 / 33.4 ms | 0 % | 0.6 / 1.1 ms |
| full | LOW | stage 80, high production, rain, night | 515×539 | 30.0 | 33.3 / 33.4 ms | 0 % | 0.9 / 1.8 ms |
| full | STANDARD | stage 20, day | 824×863 | 60.0 | 16.7 / 16.7 ms | 0 % | 0.6 / 1.7 ms |
| full | STANDARD | stage 80, high, rain, night | 824×863 | 60.0 | 16.7 / 16.7 ms | 0 % | 0.9 / 2.9 ms |
| full | HIGH | stage 20, day | 1082×1132 | 60.0 | 16.7 / 16.8 ms | 0 % | 0.6 / 1.4 ms |
| full | HIGH | stage 80, high, rain, night | 1082×1132 | 40.8 | 24.5 / 33.4 ms | 2.4 % | 1.2 / 3.3 ms |
| cpu/4 | LOW | stage 20, day | 515×539 | 30.0 | 33.3 / 33.4 ms | 0 % | 2.4 / 5.5 ms |
| cpu/4 | LOW | stage 80, high, rain, night | 515×539 | 30.0 | 33.3 / 33.4 ms | 0 % | 3.5 / 10.6 ms |
| cpu/4 | STANDARD | stage 20, day | 824×863 | 31.2 | 32.1 / 50.0 ms | 5.9 % | 2.5 / 5.6 ms |
| cpu/4 | STANDARD | stage 80, high, rain, night | 824×863 | 18.3 | 54.5 / 66.7 ms | 98 % | 4.5 / 11.2 ms |
| cpu/4 | HIGH | stage 20, day | 1082×1132 | 16.2 | 61.9 / 83.3 ms | 100 % | 2.9 / 6.7 ms |
| cpu/4 | HIGH | stage 80, high, rain, night | 1082×1132 | 10.9 | 91.4 / 116.7 ms | 100 % | 5.0 / 9.2 ms |

Reading: the script's own work is small (under 5 ms even slowed down four times); the rest is the browser filling pixels in
software, which grows with the picture size. That is why the automatic resolution step exists and why LOW holds 30 pictures
per second in every run. Memory (JavaScript heap): 5–8 MB. Time to first picture: 57–111 ms. Particles at most 231 (limit 260).
Size: one HTML file of 122 KB, no image assets. Painted assets will add memory: a 1024×1024 sprite is about 4 MB when decoded;
15 building sprites loaded at once would be about 60 MB, so only the three current stages should be kept decoded.

Not measured: Galaxy A52 5G, Galaxy A54 5G, Android WebView, battery, heat, long sessions. **Pending owner validation.**

## 4. Tests

- `node --test tests/sim.test.js`: 8 of 8 pass (flow keeps going, shortage empties the line, a full warehouse backs up to the
  furnace, stopped stands still, a batch keeps its look, stage thresholds, purchase and rebuild, same seed gives same run).
- `node tests/visual.check.js`: passes. Per screen size: no scrolling; touch targets at least 44 px wide and 30 px high
  (the ×1/×10/Max buttons are 48×30; all others at least 44×44); every button of the test menu pressed without an error;
  purchase over a threshold runs the rebuild and changes the miniature; nothing can be bought without money; tapping the
  furnace selects its card; observation mode hides the controls and a tap restores them; no network request; no storage.
- Looked at by eye: the pictures in `docs/screenshots/` and `docs/demo.mp4` (30 s: three purchases with rebuilds from stage
  20 to 40, sunset, night with rain, observation mode).

## 5. Comparison with the concept reference

`docs/screenshots/comparison-reference-vs-prototype.jpg` (left: reference, right: prototype, stage 60, sunset).

| Aspect | Reference | Prototype | Verdict |
|---|---|---|---|
| Screen structure, proportions, colours of the interface | petrol, ivory, gold, three cards, four tabs | same structure and palette; cards carry more text (yield after purchase, state) | close |
| Order of the production line | mine left back → furnace centre → warehouse right → crane, truck in front | same order and directions | close |
| Camera | low isometric view, buildings large, overlapping | same projection family; buildings smaller, more ground visible | partly |
| Building design | hand-painted, rich detail (pipes, tanks, railings, timber frame, stacked ingots) | simple block shapes with flat textures | **far below** |
| Materials and light | painted wet stone with reflections, warm rim light, depth haze | flat tints, glow circles, simple puddles | **far below** |
| Vegetation, rocks, flowers | varied, painted | few repeated shapes | **far below** |
| Icons and miniatures | painted | reduced copies of the code-drawn buildings | below |
| Motion | none (still picture) | everything listed in section 1 moves | beyond the reference |

Conclusion: the technical side (layout, flow, animation, light, weather, interface, performance profiles) works. The visual
quality target cannot be reached with code-drawn graphics; it needs painted assets as listed in `ASSET-MANIFEST.md`.
This is stated here so that the quality is not lowered silently.

## 6. Recommended next steps

1. Art direction delivers the three "minimum set" building sprites (manifest group A) and one ground tile set; integrate and
   compare again. This decides whether the painted style holds when cut into layers.
2. Owner test on the phone (section 8) to replace the simulated numbers.
3. Move the camera closer / enlarge buildings once painted sprites exist (one constant, `VIEW` in `scene.js`).
4. Worker poses, warehouse doors, ladle casting.
5. Only if step 2 shows a need: WebGL back end for particles and light.

## 7. Integration estimate (into the published game)

Not started; nothing in the game was changed. Rough size, in order:

| Step | Size | Risk |
|---|---|---|
| Drive the scene from the real game state (levels, production per second, stock) instead of `sim.js` | medium | the real game produces continuously, the picture needs discrete loads: a mapping layer is required; must not alter the economy |
| Replace the current factory picture and cards in `web/index.html` / `ui.js` | medium | 48 phone layouts of the existing experience check must pass again |
| Ship image assets inside the APK and inside the `.game` update file | medium–large | the update file is one HTML page today; images of several MB change its size and the update check |
| Performance on real devices, quality setting in the menu | small | needs device data |
| Save compatibility | none expected | visual settings would be one new field in the settings record |

## 8. Test on a real phone (owner)

1. Open the link to `EndlessFactory-Visual-001.html` in Chrome on the phone and download the file, then open it
   (or open the preview page link from the report).
2. Tap the gear → "Messwerte im Bild" → "An" → "Schließen".
3. Watch for one minute. Note the first line top left: "… Bilder/s".
4. Gear → "Ausbaustufe" 80, "Produktion" Hoch, "Wetter" Regen, "Tageszeit" Nacht. Note the number again.
5. Gear → "Grafik" Hoch, then Niedrig. Note both numbers and whether the picture looks blurred.
6. Report: phone model, the numbers, anything that stutters, looks wrong or is too small to tap.

Chrome on the phone is close to, but not the same as, the WebView inside the app.
