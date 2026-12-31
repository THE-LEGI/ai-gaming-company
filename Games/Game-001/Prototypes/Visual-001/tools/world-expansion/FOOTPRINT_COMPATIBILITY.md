# Footprint compatibility

Sizes from `early-industry/footprints.json` at 3e47252 (same sizes at 931eb67), unchanged: forestry 6 x 5, sawmill 6.2 x 5.2, quarry 6.2 x 5.2 tiles, against the earlier provisional
3 x 2.4 (+ yard), 4 x 3 and 5 x 4. A building needs its whole rectangle level and free, the vehicle areas of 10A.1 free (1.6 tiles before the
plot, 2.5 after it; before 10E.1: 2.5 at both ends), and a cart road to a lane end.
ChatGPT's substitution result was reproduced (first column against second). Nothing was made smaller.

Plots that are not available:

| Country | provisional sizes | real sizes, old picture | real sizes, with the land around |
| --- | --- | --- | --- |
| original 0 | - | settlement | - |
| alpine 6 | agricultural, railway | agricultural, settlement, quarry, railway | quarry, railway |
| lowland 2 | railway, forestry | quarry, railway, forestry | quarry |
| arid 5 | fishing, agricultural, railway, forestry | fishing, agricultural, settlement, quarry, railway, forestry | fishing, railway, forestry |

(`railway`, `fishing` and `agricultural` have no early-industry drawing; their provisional sizes did not change.) Raw data: tests/compat-report.json.

Where a site lies beyond water, the plot is offered with the bridge its road needs. A quarry may lean its rock face (the back 1.5 tiles) against rising ground;
the rest of it, and every other drawing, must be level within the same limit as any house.


## 10E.1: asymmetric vehicle areas
Tables above were measured with 2.5 tiles at both ends. With 1.6 / 2.5 from the drawings, over the 31 countries: example buildings 443 -> 450, plots found
268 -> 272.
