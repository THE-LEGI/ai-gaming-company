# WORLD_SCALE (proposal, ALPHA 10A.1) — for integration by Claude 1

Status: PROPOSED. Implemented only inside `tools/early-industry`. Code form: `src/scale-spec.js`.

## World units
1 tile = 2 m on both ground axes and vertically. Projection unchanged (2:1 dimetric; 1 tile of height = 73.485 source px). The world is not rescaled; objects are drawn at their size.

## Reference dimensions
| What | Metres | Tiles |
|---|---|---|
| Average adult (top of head) | 1.76 | 0.88 |
| Adults | 1.60–1.90 | 0.80–0.95 |
| Residential door, w × h | 0.96 × 2.16 | 0.48 × 1.08 |
| Door handle | 1.04 | 0.52 |
| Industrial gate, w × h | 2.4 × 2.7 | 1.2 × 1.35 |
| Eaves over a ground floor (min) | 2.5 | 1.25 |
| Window sill; w × h | 0.96; 0.66 × 0.76 | 0.48; 0.33 × 0.38 |
| Table / seat | 0.76 / 0.46 | 0.38 / 0.23 |
| Stair rise / going | 0.18 / 0.28 | 0.09 / 0.14 |
| Railing, fence | 1.04 | 0.52 |
| Yard lamp | 2.4 | 1.2 |

Headwear and equipment are added on top (hat about 0.08 m). Exceptions: historical lorry cab 2.4 m roof; boiler and shed doors use the residential door.

## Character proportions (style B)
About 5.75 heads tall (head 0.306 m at 1.76 m), shoulder at about 0.78 H, hip 0.48 H, upper arm 0.17 H, forearm and hand 0.20 H. Height 0.92–1.07 × average, width 0.94–1.10. Trade shown by clothing: apron (sawyer, mason), vest and hard hat (stage 3), tool in the hands. Face: eyes, nose, mouth; visible only when zoomed in.

Figure (`src/figure.js`): fixed bone lengths; each shoulder has its own hand (sides −1 and +1); the back tilts up to 65° towards a low or far target; seen small (head radius under 3.6 px) only silhouette, clothing colours and hat are drawn, outlines from 7 px. Final artwork is provisional.

## Contact points and clearance
- Feet on the supporting surface (z of the position). Seated: hips at seat height, hands at table height.
- A hand reaches at most upper arm + forearm from the shoulder. A handle is held only while in reach.
- Door ≥ tallest adult + hat + 0.08 m. Roof or beam over a walkway ≥ tallest adult + hat + 0.10 m.
- A swinging leaf may not pass through a person.

## Zoom behaviour
Sizes are identical at every zoom. No minimum pixel size for body or head. Eyes have a 0.5 px floor. Lines of tools and posts keep the existing small floors of the pen. EFLOD (09B.1) is not on this baseline; a distant level can drop face, belt and apron and keep silhouette, shirt, legs and hat colour.

## Object identity
Each physical object: identifier, name, purpose, dimensions, position, support (`src/registry.js`).

Reference scene objects (preview only, plot 7 × 5 tiles, `#b=scale`):
| id | object | size (m) | position (tiles a,b) | support |
|---|---|---|---|---|
| scale.house | house with residential door and window | 4 × 2.4, eaves 2.5 | 0.3,0.2 | ground |
| scale.gate | industrial gate in brick wall | 2.4 × 2.7 | 3.2,0.65 | ground |
| scale.machine | two wheels and belt | wheel 1.6 | 5.4,1.3 | stone bed |
| scale.people | four adults (heights 1.62–1.88) | — | 3.0–4.65,1.9 | ground |
| scale.stairs | six steps with rail | rise 0.18 | 5.86–6.7,2.0 | ground |
| scale.table | table, chair, seated adult | 0.76 / 0.46 | 3.9–4.75,2.7 | ground |
| scale.fence | fence | 1.04 | 0.3–2.3,3.3 | ground |
| scale.tools | shovel, logs, boards, stones | log 0.52 dia. | 3.0–6.4,3.0–3.9 | ground |
| scale.vehicle | stage-3 lorry | cab roof 2.4 | 0.5,4.5 | ground |

## Validation
`node tests/scale.cjs` (dimensions, door and lean-to clearance for all stages, door demonstration, workers not inside houses). Visual: `evidence/scale/` at 100 / 200 / 300 %, before and after; `evidence/workers/`. `node tests/figure.cjs` checks arms, bone lengths and contacts.

## Found in other modules (not changed; for Claude 1)
| Where | Now | Note |
|---|---|---|
| `world/regionalart/buildings.js` residential doors (e.g. lines 19, 46, 49, 77–78) | h 0.48–0.62 tiles = 0.96–1.24 m | an adult must bend; target 1.08 |
| same, lines 27, 40, 84; `finds.js:41` | 1.04–1.24 m | same |
| `world/regionalart/buildings.js` wide gates (lines 33, 55, 81) | 1.44–1.52 m | too low for people and carts |
| `world/scene.js` `person()` | head centre 0.86 × build tiles, about 1.8–2.0 m with helmet; schematic body | adopt this body or scale by 0.92 |
| `world` default door in the regional kit (`kit.js` `door`) | 0.70 tiles = 1.40 m | raise the default |

Remaining corrections there, for Claude 1:
1. Raise the regional default door to 1.08 tiles and the listed doors with it.
2. After that, raise eaves to at least 1.25 tiles where a door needs it, and move windows to a sill of about 0.48.
3. Widen and raise gates that carts use to at least 1.2 × 1.35 tiles.
4. Use one figure for all modules (`figure.js` can be called with any pen that offers `px`, `col`, `line`, `foot`, `soft`), or scale the works' figure by about 0.92.
Not measured here: eaves, windows, fences and vehicles of the other modules.
