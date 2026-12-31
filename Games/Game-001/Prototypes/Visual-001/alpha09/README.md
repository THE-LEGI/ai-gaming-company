# ALPHA 09A - working furnace, open for inspection, dynamic detail (test)

`EF-Alpha09.html` is one self-contained page that runs offline (`python3 build.py`). It holds everything of ALPHA 08C (below) plus:

| Part | Where |
|---|---|
| Smelting process: charge, melt, tap, cast; what is realistic and what is compressed | `../docs/SMELTER.md`, `tools/handover/mech/smelter.js`, `sim.js`, `design.js` (`D.smelt`) |
| Inside of the furnace, five looks, opens at the zoom of the warehouse | `tools/handover/world/smelter/vessel.js`, `hall.js`, `shell/furnace.js` |
| Dynamic ground detail from ALPHA 09B.1: review setting "Dynamische Details (Test)", default off, no AUTO | `tools/handover/world/render.js` `soft()`, `testland.js`, `screen.html`, `bridge.js` (`efLod`) |
| Object records of the new parts | `registry/systems/smelter.json` (written by `tools/registry/smelter.js`) |

    node lod.check.cjs; node landscape.ui.check.cjs            # setting, messages (Node)
    NODE_PATH=... node lod.browser.cjs                         # PART=same|works|land|time|light|fail|art|switch|place|ui; LIGHT=day|night|snow
    NODE_PATH=... node vessel.browser.cjs; node hall.browser.cjs      # painters of the furnace and the hall
    NODE_PATH=... node inside.browser.cjs                      # PART=opens|fade|closed|wet|closedRun|looks|looksWet|hung|change|changeDark|changeSnow|opening|rain|light|people|cost|costTall
    NODE_PATH=... LOD=1 node measure09a.cjs                    # times and memory (idle machine); without LOD=1: detail off
    node ../tests/smelter.check.js                             # process and material conservation (Node)

The audits `tests/audit.landscape.js`, `audit.world.js` and `tests/camera.check.js` accept `PAGE=<world page file>`.

    NODE_PATH=... node pictures09a.cjs                         # evidence pictures a to l
    NODE_PATH=... node record09a.cjs inspect|production <file.mp4>   # evidence videos (needs ffmpeg)

Evidence (`evidence09a/`): `measurements.md` with raw lines; pictures of the real page (desktop browser, one small letter each): `a` start, `b` to `f` the open furnace in the five looks, `g` night, `h` rain, `i` lowland with dynamic detail, `j` the setting, `k` 320x568, `l` 360x740; `inspection.mp4` (closed, opening, charging, melting, tapping, casting, transfer) and `production.mp4` (the works at normal speed). Nothing was tried on a phone.

Alpha 09A.1: while one finger pans or the picture glides, the inspected building does not change (`panning.browser.cjs`).
Measurements: `evidence09a1/`.

Known limits: K-109 to K-119 in `../docs/KNOWN_ISSUES.md`.

# ALPHA 08 - the playable page

`EF-Alpha08.html` is one self-contained page that runs offline. Since ALPHA 08C it holds three parts: the building progression of 08A (below), the
generated countries of 08B.1 (`tools/handover/world/procgen/`) and the regional art of 08D.1 (`tools/handover/world/regionalart/`).

## ALPHA 08C - integration

**Test landscape.** Settings, section "Testlandschaft" (only for trying out): original world, alpine, lowland or arid country, a number (seed) of
one's own or another one, apply, back to the original world, regional drawings on or off, picture quality. Money, goods, machines, research, contracts,
company and achievements are not touched. The choice is kept in the browser under `ef-alpha-landscape`, never in the save. Without a choice the page shows
the hand-made country of Alpha 07, pixel for pixel as in 08A on a fresh page (after journeys see K-107); an Alpha 07 save simply goes on.

| Part | Where |
|---|---|
| Which country is shown, and the way back when it cannot be shown | `tools/handover/world/landscape.js` |
| Exchange of the country in the running picture | `tools/handover/world/render.js` `setSite()`, `landview.js` `adopt()`, `dispose()`, `page.src.html` `setWorld()` |
| Section of the settings and its record | `testland.js`, `screen.html` |
| Messages between page and picture | `bridge.js` `land()`: `efWorld { n, record, art }`, `efQuality`, answer `efLand` |

A country is built once per order (`EFProcGen.tryGenerate`, generator version 2, about 0.2 s on a desktop computer); camera, zoom, purchases, conversions, menus, quality, day and night never build it
again. The works, simulation, people, camera, clock, weather and lorries go on when the country is exchanged; the kept pictures of the old country are given back at once.

When a request cannot be used (number, region, layout, version, failed generation, adapter, drawing), the works and the progress stay, the country of Alpha 07 is shown, or the same country
without regional art when only a drawing failed; a short message says so, the request is kept, and reason, problems and diagnostics are recorded
(`EFWorldPage.landscapeLog` and `problem` in the record).

    node landscape.check.cjs                                # choice, fallback, log (Node)
    node landscape.ui.check.cjs                             # section of the settings, messages, record (Node)
    NODE_PATH=... node landscape.browser.cjs                # the same with taps in the browser (PART=choose|state|wait|rest|light|fail|memory|save, W=320x568|...)
    NODE_PATH=... node biomes.browser.cjs                   # building stages in all generated countries
    NODE_PATH=... node upgrade.browser.cjs                  # a game played in the real page of Alpha 07 goes on in this one, and back; start without a network
    NODE_PATH=... node measure08c.cjs                       # times and memory (idle machine)
    NODE_PATH=... node landscape.pictures.cjs <folder>; node landscape.record.cjs <file.mp4>       # evidence

Results, measurements, pictures a to n and a recording: `evidence08c/`; runs that failed on the way, with their causes: `evidence08c/failed/`. Decisions: D-062 to D-075 in `../docs/DESIGN_DECISIONS.md`; known limits in `../docs/KNOWN_ISSUES.md`. The page as delivered with 08A: commit `641bcc3`.

# ALPHA 08A - building progression and production animation

Builds on [Alpha 07](../alpha07/README.md) (accepted as development baseline). Same rules of the game (`game-core.js` of 8.1, read from
`Development/web`), same save names and format, so an Alpha 07 game simply goes on. Published game, its saves, keys and release workflow are
not touched.

    python3 build.py                          # builds the world page from tools/handover/ and writes EF-Alpha08.html
    node progress.check.cjs                   # rules: milestones, parts with purpose, support and space, pace, next improvement
    NODE_PATH=... node progress.browser.cjs   # simulation unchanged, measured pace, conversion, signs (PART=trace|pace|change|halves|light|mechanic|still|signs)
    NODE_PATH=... node progress.pictures.cjs <folder>; node progress.record.cjs <file.mp4>       # evidence
    node progress.ui.check.cjs; node same.check.cjs         # cards, icons, messages; same figures and same save as Alpha 07 over the same play
    NODE_PATH=... node progress.ui.browser.cjs              # the same in the browser, at W=320x568|360x640|360x740|412x915
    NODE_PATH=... node mine.browser.cjs; node furnace.browser.cjs; node depot.browser.cjs      # the pictures of each building in every look

The checks taken over from Alpha 07 (`check`, `ui`, `max`, `store`, `preview`, `income`, `company`, `contracts`, `land`, `gameplay`, `browser`, `design`, `explore`,
`river`) are called the same way. Results of the delivered file: `evidence/test-results.txt`.

## How a building develops
Each building follows its own number of machines (not the speed level, not the other buildings, not the company level).

| Machines | Mine | Furnace | Warehouse |
|---|---|---|---|
| 1 | **timber headframe**: headframe and engine house of timber on field stones | **field stone furnace**: field stone walls, shingle roof, short chimney | **timber shed**: board walls on a stone base, shingle roof |
| 20 | **braced headframe**: timber with steel straps and braces, masonry foundations | **brick furnace**: reinforced brick walls with ties, higher chimney | **brick warehouse**: masonry walls, reinforced foundations, solid door |
| 40 | **steel headframe**: riveted steel headframe on concrete, platforms with railings, steel stairs | **steel framed furnace hall**: steel frame, sheet roof with vent, gas line | **steel hall**: steel beams, sheet roof, loading edge |
| 60 | **guarded plant**: guards over the drives, cased lines, brighter lamps | **heat shields and exhaust plant**: heat shields at the mouth, exhaust duct with filter, service platform | **skylight hall**: panel walls, roof lights, safety markings, floodlights |
| 80 | **modern shaft plant**: box girders, sheet facade, control room and LED light | **modern smelting plant**: metal facade, insulated chimney with platforms, industrial door | **modern steel store**: metal facade, sectional door, crane control stand, bright lighting |

Between these milestones single parts are added (94 in all: 16 for the mine, 38 for the furnace, 40 for the warehouse). Every part has an identifier, a German and an English name, a purpose, a range of
counts, a box in world tiles and something it stands on: `tools/handover/world/shell/<building>.parts.js`. The picture, shadows, walking
routes, lamps, texts, checks and the object register (system `looks`) read the same line.

<details><summary>Mine parts</summary>

| Part | Machines | Purpose |
|---|---|---|
| `mine.drain` drain channel | 5 and more | Carries rain and pit water off the shaft slab. |
| `mine.fire_buckets` fire buckets | 10 to 44 | Sand and water stand ready to put out a fire quickly. |
| `mine.sign` warning sign | 15 and more | Warns of the open shaft. |
| `mine.bell` signal bell | 15 and more | Tells the engine man when the cage may move. |
| `mine.lube` lubrication point | 25 and more | Grease barrel with hand pump for drum and sheave bearings. |
| `mine.fan` pit fan | 30 to 74 | Pushes fresh air into the shaft. |
| `mine.fan_duct` air duct | 30 and more | Leads the air from the fan under the way to the shaft. |
| `mine.belt_guard` belt guard | 35 and more | Keeps hands off the lower belt rollers. |
| `mine.fire_point` fire extinguisher | 45 and more | Replaces the buckets: also puts out grease and cable fires. |
| `mine.lightning` lightning rod | 50 and more | Leads lightning down the outside of the frame into the ground. |
| `mine.spray` spray bar at the hopper | 55 to 79 | A fine mist binds the dust while tipping. |
| `mine.belt_walk` walkway at the belt | 65 and more | Safe, dry way for the upkeep of the belt. |
| `mine.level` level indicator | 70 and more | Shows how much ore lies in the hopper. |
| `mine.fan_silent` silenced pit fan | 75 and more | More air for the shaft and less noise in the yard. |
| `mine.belt_scale` belt scale | 90 and more | Measures how much ore runs over the belt. |
| `mine.camera` camera at the tippler | 100 and more | The control room sees whether the tub is empty. |

</details>

<details><summary>Furnace parts</summary>

| Part | Machines | Purpose |
|---|---|---|
| `furnace.shutters` window shutters | 1 to 19 | Keep cold and rain out at night. |
| `furnace.gutter` rain gutter | 5 and more | Catches the rain from the roof so that it does not run into the hot mouth. |
| `furnace.water_barrel` water barrel | 5 to 44 | Collects rain water to cool the tongs. |
| `furnace.hatch_iron` iron charging hatch | 10 and more | Withstands sparks and the blows of the ore. |
| `furnace.tool_rack` tool rack | 10 to 59 | Keeps bars and tongs for tapping at hand. |
| `furnace.stone_buttress` buttress | 15 to 19 | Supports the corner of the house beside the hot mouth. |
| `furnace.corner_buttress` corner buttress | 20 to 39 | Supports the corner below the charging hatch; replaces the field stone pier. |
| `furnace.buttresses` brick buttresses | 20 to 39 | Take up the thrust of the higher furnace walls. |
| `furnace.wall_ties` wall ties | 20 to 39 | Iron rods hold opposite walls together. |
| `furnace.spark_arrester` spark arrester | 25 to 39 | Keeps glowing sparks inside the chimney. |
| `furnace.gauge_board` furnace thermometer | 30 to 59 | Shows how hot the furnace is. |
| `furnace.air_fan_2` second air fan | 35 and more | Blows more air into the fire so that the ore melts faster. |
| `furnace.ridge_vent` ridge vent | 40 to 79 | Lets the hot air out at the top of the hall. |
| `furnace.gas_line` gas line | 40 and more | Supplies the burners at the mouth with gas. |
| `furnace.chimney_ladder` chimney ladder with cage | 40 to 79 | Safe way up to inspect the chimney. |
| `furnace.cooling_pipe` cooling water pipe | 45 to 59 | Cools the frame of the mouth; replaces the water barrel. |
| `furnace.roof_walkway` roof walkway | 50 and more | Firm way to the charging hatch and the chimney. |
| `furnace.roof_ladder` roof ladder | 50 to 59 | Leads from the yard up to the roof walkway. |
| `furnace.pit_light` work light | 55 and more | Lights the mouth and the casting runner at night. |
| `furnace.heat_shield_left` heat shield, left | 60 and more | Water cooled plate protects wall and workers from the heat; replaces the cooling water pipe. |
| `furnace.heat_shield_right` heat shield, right | 60 and more | Water cooled plate protects wall and pipes from the heat. |
| `furnace.hood` exhaust hood | 60 and more | Catches smoke and heat above the mouth. |
| `furnace.temp_display` temperature display | 60 and more | Shows the furnace temperature from afar; replaces the thermometer. |
| `furnace.exhaust_duct` exhaust duct | 60 and more | Leads the smoke from the hood to the filter. |
| `furnace.filter` exhaust filter with fan | 60 and more | Draws in the smoke and holds back the dust. |
| `furnace.gallery` service platform with stair | 60 to 79 | Access to the hood, the exhaust duct and the roof. |
| `furnace.duct_bridge` step-over | 60 to 79 | Leads from the platform over the exhaust duct to the walkway; replaces the roof ladder. |
| `furnace.filter_2` second filter chamber | 65 and more | Cleans more smoke; one chamber works while the other is emptied. |
| `furnace.heat_curtain` heat curtain | 70 and more | Stays open while the furnace runs; during breaks it holds back the heat. |
| `furnace.sensor_mast` sensor mast | 75 and more | Measures wind and exhaust gas above the roof. |
| `furnace.roof_monitor` roof monitor with glass band | 80 and more | Brings daylight into the hall and lets heat escape; replaces the ridge vent. |
| `furnace.roof_hatch` roof hatch | 80 and more | Leads from the hall to the roof walkway; replaces the step-over. |
| `furnace.stack_platforms` chimney platforms | 80 and more | Firm places for measuring at the chimney; replace the ladder. |
| `furnace.warning_light` warning lights | 80 and more | Make the high chimney visible to aircraft at night. |
| `furnace.big_door` large industrial door | 80 and more | Lets fork lifts with new furnace bricks into the hall; replaces platform and stair. |
| `furnace.status_lights` status light | 80 and more | Shows: green ready, yellow melting, red tapping. |
| `furnace.cable_tray` cable tray with switch box | 90 and more | Carries power to the door and collects the readings of the furnace. |
| `furnace.control_room` control room | 100 and more | The furnace is controlled from here with a view of the casting line. |

</details>

<details><summary>Warehouse parts</summary>

| Part | Machines | Purpose |
|---|---|---|
| `depot.door_plank` plank door | 1 to 19 | Entrance for the workers beside the open crane portal. |
| `depot.gutter` rain gutter | 5 and more | Collects the rain of the roof so that it does not drip in front of the door. |
| `depot.downpipe` downpipe | 5 and more | Leads the water of the gutter into the ground. |
| `depot.ridge_vent` timber ridge vent | 10 to 39 | Lets the heat of the cooling ingots out through the roof. |
| `depot.door_lamp` door lamp | 15 and more | Lights the door and the way to it at night. |
| `depot.door_solid` reinforced door | 20 to 39 | Solid door with steel straps, withstands knocks and weather. |
| `depot.loading_edge` small loading edge | 20 and more | Dry step at the door to set down tools and spare parts. |
| `depot.post_guard_west` impact guard at the portal (west) | 25 and more | Protects the portal post from vehicles and swinging loads. |
| `depot.post_guard_east` impact guard at the portal (east) | 25 and more | Protects the portal post and the corner of the hall from vehicles. |
| `depot.canopy` canopy | 30 and more | Keeps door and loading edge dry in rain and snow. |
| `depot.tool_board` tool board | 30 and more | Spanners, hammer and oil can for the upkeep of the crane hang ready to hand. |
| `depot.scale_display` display of the crane scale | 35 and more | Shows in large figures how heavy the load on the crane is. |
| `depot.door_sliding` steel sliding door | 40 to 79 | Opens wide on its rail without standing in the way. |
| `depot.ridge_vent_steel` continuous ridge vent | 40 to 79 | Lets warm air out along the whole length of the store. |
| `depot.dock_edge` loading edge at the lane | 40 and more | Low edge along which the lorry always stops at the right distance to the crane. |
| `depot.dock_buffers` rubber buffers at the loading edge | 45 and more | Catch a tyre before it damages the edge. |
| `depot.conductor_bar` conductor bar of the crane | 45 and more | Feeds the crane along its whole travel without a trailing cable. |
| `depot.vent_turbines` two wind-driven vents | 50 to 79 | Turned by the wind, they draw hot air out of the store. |
| `depot.roof_ladder` roof ladder | 50 and more | Fixed way up to clean the gutter and the vents. |
| `depot.loading_light` loading light above the portal | 55 and more | Lights the bed of the lorry so that the crane driver sees the places. |
| `depot.parts_shelf` shelf for spare parts | 55 and more | Ropes, wheels and bolts for the crane are at hand. |
| `depot.floodlight_west` west floodlight | 60 and more | Lights the roller table and the hand-over to the crane. |
| `depot.floodlight_east` east floodlight | 60 and more | Lights the place beside the lorry where the signaller stands. |
| `depot.hazard_marks` safety marking of the crane zone | 60 and more | Yellow and black stripes show where loads hang and nobody may stand. |
| `depot.runway_braces_west` bracing of the west crane rail | 60 and more | Head braces and wall brackets take the sway when the crane brakes. |
| `depot.runway_braces_east` bracing of the east crane rail | 60 and more | Head braces at the columns make the rail stiff for heavy loads. |
| `depot.beam_stop_west` end buffer of the west crane rail | 60 and more | Stops the crane safely at the end of the rail. |
| `depot.beam_stop_east` end buffer of the east crane rail | 60 and more | Stops the crane safely at the end of the rail. |
| `depot.fire_point_door` fire extinguisher at the corner of the hall | 65 and more | Within reach from outside at once if something burns at the lorry. |
| `depot.fire_point_hall` fire extinguisher in the hall | 65 and more | At hand beside the hot ingots at the roller table. |
| `depot.column_guard` guard of the crane column | 70 and more | Takes a knock before it reaches the column of the crane rail. |
| `depot.crane_beacon` warning light of the crane | 70 and more | Flashes yellow as long as the crane is working. |
| `depot.emergency_light` emergency light beside the door | 75 and more | Shows the exit even when the power fails. |
| `depot.door_sectional` sectional door | 80 and more | Opens upwards and needs no room to swing, neither inside nor outside. |
| `depot.control_stand` control stand of the crane | 80 and more | Screens show every place of the store and where the crane is. |
| `depot.led_portal` light strip at the portal | 80 and more | Even light just where the loads pass through the portal. |
| `depot.led_north` light strip at the north wall | 80 and more | Lights up the control stand, the shelf and the rear places of the store. |
| `depot.led_west` light strip at the west wall | 80 and more | Lights up the crane rail and the tool board without glare. |
| `depot.solar` solar panels | 90 and more | Supply power for crane and lighting by day. |
| `depot.exhaust_fan` exhaust fan | 100 and more | Draws the hot air above the fresh ingots out of the hall. |

</details>

The mechanics are the same in every look: rope, drum, sheaves, cage, counterweight, hopper, conveyor, elevator, hatch, tap hole, casting machine, crane,
tongs, storage places, gate and carriers keep their measures and their simulation. A purchase never restarts the simulation.

## What happens at a purchase
- A milestone is built in 2.6 seconds from the ground upwards, a smaller part in 1.3 seconds. Machines and goods go on meanwhile.
- One purchase over several milestones gives one conversion and one message, naming the last look.
- Loading, importing and starting a new game change the picture at once. Reduced motion shows the new look without the conversion.
- A sign over the building, the picture on the purchase card and the texts of the page name the improvement and the next one.

## Pace of the visible production
One factor for the whole chain, set by the least developed of the three buildings: 1.08 from the start, 1.12 from 20, 1.16 from 40, 1.20 from 60, 1.24 from 80 machines, then
+0.01 per ten machines up to 1.28 at 120. It is multiplied once with the speed tier that Alpha 07 already shows. Only the time handed to the
simulation of the picture is scaled; its step stays 1/120 s. Income, stock, contracts, research, offline income, clock, weather, people, camera
and interface keep the true time.

Measured against Alpha 07 over the same 100 seconds (`progress.browser.cjs`, part `pace`):

| Machines (mine/furnace/warehouse) | Speed level | Machine clock | Conveyor | Hoist |
|---|---|---|---|---|
| 1/1/1 | 0 | 1.080 | 1.080 | 1.080 |
| 20/20/20 | 0 | 1.120 | 1.120 | 1.120 |
| 40/40/40 | 0 | 1.160 | 1.160 | 1.160 |
| 60/60/60 | 0 | 1.200 | 1.200 | 1.200 |
| 80/80/80 | 0 | 1.240 | 1.240 | 1.240 |
| 120/120/120 | 0 | 1.280 | 1.280 | 1.280 |
| 500/500/7 | 0 | 1.080 | 1.080 | 1.080 |
| 80/80/80 | 3 | 1.240 | 1.240 | 1.240 |
| 120/120/120 | 3 | 1.280 | 1.280 | 1.280 |

## Settings
Framing B is the default for new players. A stored choice of A or B is kept (`ef-alpha-frame`).

## Prepared for Alpha 09 (furnace interior)
The furnace house is painted in named layers: ground, far, near, roof, top, outside. Every part names the layer that takes it away (`cut: 'near'` or `'roof'`).
`ui.omitShell = { furnace: ['near', 'roof'] }` already leaves both out, in all five looks: plinth, far walls, mouth and charging hatch stay. Alpha 09 can paint the
interior between `far` and `near` and drive the switch with the zoom, as the warehouse does; the outside needs no rebuilding. Charging hatch, tap hole and casting
runner keep the positions of `mech/design.js`.

## Evidence (`evidence/`)
Pictures of the packed game itself at 412x915, only the small letter in the corner is added:

| Letter | Shown |
|---|---|
| a, b, c, d, e | whole works with 1, 20, 40, 60 and 120 machines per building |
| f, g | mixed: mine 60, furnace 1, warehouse 40, by day and at night |
| h | highest works at night |
| i, j | inspection of the mine and of the warehouse |
| k, l, m | furnace before (19), during and after (20) the milestone |
| n | one purchase of the warehouse over several milestones |
| o, p, q | the five looks of mine, furnace and warehouse side by side |
| a-, c-, e- with a size | 1, 40 and 120 machines at 320x568, 360x640 and 360x740 |

`progression.mp4`: 23 seconds at normal speed, single purchases over the first milestone, then one large purchase per building. `test-results.txt`: results of all runs, failed ones included.

## Limits
All of them are listed in `docs/KNOWN_ISSUES.md` (K-075 to K-091). The most important ones:

- Nothing was measured or looked at on a physical phone. All numbers come from a headless desktop browser.
- The page is larger, 2.70 instead of 1.55 MB (K-080). A median picture is drawn about as fast as in Alpha 07, but the first pictures of a conversion contain one longer frame (K-079).
- The machinery keeps its size in every look (D-048). Growth after 100 machines is shown by the pace only.
- The furnace interior is prepared, not built (Alpha 09).
- With an active contract at 320x568 the picture of the works is small (K-076).

