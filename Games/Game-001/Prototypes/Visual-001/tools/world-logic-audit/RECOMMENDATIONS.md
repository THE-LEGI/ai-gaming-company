# Shared scale and generator recommendations (ALPHA 10F.1) — for Claude 1 and Claude 2

1 tile = 2 m, 2:1 dimetric. Keep figure bodies and real building dimensions; raise what is too small.

## Scale table
| Thing | Recommended | Found today | State |
|---|---|---|---|
| Adult | 1.60–1.90 m (0.80–0.95 tiles) | village figures about 1.62–1.88 m, early industry 1.76 m | ok |
| Door (w × h) | 0.96 × 2.1–2.16 m (0.48 × 1.05–1.08) | village 0.72 × 1.44 m, grand 0.92 × 1.64 m; regional h 0.96–1.24 m | too low |
| Window sill / head | 0.9 m / 2.1 m | sill about 0.7–0.9 m, head often below 1.7 m | check with the doors |
| Storey | 2.6–3.0 m (1.3–1.5) | walls of small houses about 1.0 tile | too low once doors grow |
| Barn or cart door | >= 2.6 m wide, >= 2.8 m high | not measured | open |
| Platform / walkway railing | 1.0–1.1 m | early industry 1.04 m; others not measured | partly checked |
| Stair rise / going | 0.18 / 0.28 m | not measured | open |
| Work position at machines | 0.6–0.9 m free | early industry checked by its own tests | partly checked |
| Cart road | >= 3 m (1.5) | main 3 m, branch 2.4 m, service narrower | branch: one-way width |
| Footpath | >= 0.6 m | 0.64 m trodden | ok |
| Footbridge / road bridge width | 1.2 m / 2.6 m + rail | road bridge 2.6 m | ok |
| Power pole / wire | 6 m / >= 5 m | 3.8 m / 3.1–3.6 m | too low |
| Mature conifer | 8 m and more reads as forest; real 20–30 m | median 3.5 m | owner's taste |
| Furniture, small objects | seat 0.45 m, table 0.75 m | not measured | open |

Order: doors and ground-floor walls together, then power line, then tree heights (taste). Animals, vehicles' loading heights and
interiors were not measured in this audit.

## Generator and renderer changes (not made here)
1. Fields exclude trees and shrubs, also the fields appended from `land.js` (`world/site.js`) — WL-006.
2. The overland wire follows the ground of its poles; poles and wire higher (`world/landview.js`, `world/render.js`) — WL-003/004.
3. Spans keep trees and roofs out; `world-logic-audit/rules.js` `keepGreen` is a working reference — WL-005/010.
4. Ways end at a target; a footpath to every door — WL-012/013.
5. Night light: the study's variant is `amb += 0.2·dark`, ambient colour × (1 + 0.04·dark, 1 + 0.2·dark, 1 + 0.3·dark), lamp halos × 0.72
   (`visual-study/src/study.js`, `build.cjs`). Owner's decision.
