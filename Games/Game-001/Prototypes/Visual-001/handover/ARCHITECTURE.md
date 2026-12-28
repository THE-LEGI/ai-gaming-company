# Long-term visual architecture – what the foundation already allows

Nothing in this file is implemented as a game feature. It records how the foundation of Prototype 003 was shaped so that the
listed features can be added later without redoing geometry, assets or the animation core.

| Future feature | What is prepared | What it will still need |
|---|---|---|
| Unlimited machine levels | A level maps to a visual stage by a table (`stages` in `GEOMETRY.json`): stage = 1 + floor(level / 20), capped at the highest stage that has pictures. Nothing else depends on the level number. | Pictures for stages above 5; until then the highest stage stays. |
| Visual improvement every 20 levels | Five stages per building with fixed connection places; file naming `<building>_s<N>_*`; the prototype already cross-fades between two stages on purchase. | The pictures. |
| Independent stages per building | Every building reads its own level; connection places are identical across stages, so a stage-1 mine fits a stage-5 furnace. Tested today with mixed levels 20/40/60. | Validator check "neighbouring stages" needs real pictures of two stages. |
| Gradual expansion of the industrial area | All positions are world tiles; buildings are placed by plot; transport lines are data (`world.lines`). The scene size is not tied to the screen: the view is fitted to a rectangle of the world. | A larger map with reserved plots, and scrolling or zoom steps (not designed). |
| More production chains and resources | Machines are state machines with input and output places; material is handed from port to port (proven by the conservation test). A new chain is new plots, lines and machines of the same kind. | Design of the chains; pictures. |
| Regions and environments | Buildings contain no ground, no vegetation, no sky colour. Ground, props and the colour of light are separate. | A set of ground tiles, props and light colours per region. |
| Seasons, weather, disasters | Per-building masks: `snow` (upward faces), `gloss` (wet shine), `lights` (windows). Effects are drawn by the game through the masks, so one set of pictures serves every season. | Seasonal ground and tree variants; disaster effects (flood, fire, storm) as further effect layers; none designed yet. |
| Sunlight by location, moon phases, shadows | Ground shadows, glows and light colour are never painted. Light is a state of the scene (colour, strength, direction of the cast shadow). | Limit to be honest about: the shading painted **on** the buildings has one fixed sun direction. The game can change colour, brightness and the direction of cast ground shadows, but cannot turn the painted light. Truly moving light would need normal maps and WebGL (see `GRAPHICS_PIPELINE.md`). |
| Collectibles and building customisation | Layering allows further overlay layers per building at the same anchor (for example `<building>_s<N>_deco_<name>.png`) and tint masks (`mask_paint`). | Naming, slots and masks to be specified when the feature is designed. |
| High production rates | Representative batches (see `ANIMATION_SPEC.md`): the picture groups, the economy counts every unit. | Rules for which rate maps to which batch size in the real game. |

## Structure of the code (prototype)

* `tools/handover/geometry.js` – the single source of geometry. Templates, `GEOMETRY.json`, manifest, validator fixtures and the
  mechanism preview are generated from it by `tools/handover/build.js`.
* `src/iso.js` – the projection constants (tile 40 x 20 design px, height 24.495) used by everything that draws.
* `src/painted.js` – painted buildings: placed by their connection places, not by hand-tuned offsets.
* `src/sim.js` – the stand-in economy of the prototype; unchanged. The published game's economy and saves are not touched.
* `tests/` – `sim.test.js` (8 tests), `visual.check.js` (layout on six screen sizes, empty-frame check, pictures, measurements),
  `mechanism.check.js` (conservation and congestion of the chain).
* No dependency at run time, no network, no storage.
