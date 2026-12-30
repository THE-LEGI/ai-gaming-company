# More than one layout of the works (plan, not implemented)

Today every country has the same works, main road and general river line. Colours, relief, settlements and paths change; the skeleton does not. This note says what holds it in place and in which order it can be loosened.

## What is fixed, and by what
| Fixed today | Held by |
|---|---|
| yard, crane, loading lane, gate, waiting place | `mech/design.js`, truck route in `mech/sim.js`, frozen in `factory-contract.js` |
| main road straight on y 12.35 | truck route and `world/render.js`; the generator uses one number, `mainY`, for road, sectors and vans |
| river behind the works, one line y = c(x) | `site.river` is read as a function of x by `render.js`; the drain of the works ends in it |
| branch road one line x = b(y), one bridge | `branchX(y)`, `bridge` and its ramps in `render.js` |
| world size and visible rectangle | camera and `EFLand.RECT` |

## The idea: a layout is data with a name
A layout is what `factory-contract.js` is today: protected areas, fixed roads, connection points, areas to keep visible, plus a few new fields. It has an id and a version (`alpha07/1`), it is chosen by the configuration, and it is stored in the save. A layout is made by hand and tested; the generator does not invent works.

New fields it would need: allowed corridors for the river, allowed kinds of main road, number and side of branch roads, allowed biomes, and which corner of the world the relief may rise in. Rules: a layout never changes after release; a new form is a new version. The seed first chooses among the layouts that fit the biome, from a stream of its own name, so that adding a layout does not disturb the others; an existing save names its layout and is not affected.

## Steps
| Wish | In this module | In shared files | Size |
|---|---|---|---|
| **Different settlements** | ready: patterns (street, square, scattered farms, workers' row near the gate) as entries in `biomes.js`; number and sectors by seed | none | small |
| **Optional lakes** | the chance per biome exists. More than one lake, or a reservoir: placing works, `land.lake` of the adapter describes only the first | reflections and birds for several lakes | small |
| **Mountains and valleys** | a direction for the ridge, a basin, a pass, a plateau behind the works; `relief.shape` is the place for it. Tall ground must stay behind the works, or the picture hides them | haze and hill colour depend on "behind"; checks of visibility | medium |
| **Other surroundings** of the works | workers' houses, a siding, storage yards, spoil heaps, old pits as a new kind of settlement with its own rules | drawings and registry records | medium |
| **Different river** | river before the works, crossing the corner, or a fork. First inside today's form: other corridors behind the works and other widths. Then a free line of points instead of y = c(x) | `site.river` as a line of points in `render.js` and `landview.js`; a drain that can end elsewhere; one more bridge on the main road | large |
| **Other main road** | bends outside the works, a junction instead of a branch, the road on another side. The part before the gate stays straight | truck route, vans, lane markings, queue; `mainY` becomes a line | large, last |

Suggested order: settlements and lakes, then relief, then surroundings (needs art), then the river as a line of points, then the main road.

## What has to be true for each new layout
- `make-contract.cjs` proves it against the real modules at all building stages; the works simulate the same as before.
- All rules of `validate.js` hold for at least 120 seeds per biome and layout. The rule `view_of_works` must use the heights of the final buildings of Alpha 08A.
- Mirrored or turned works are not a cheap way out: light, lettering and the drawings of the machines have a direction.
