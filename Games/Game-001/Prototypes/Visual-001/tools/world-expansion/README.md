# world-expansion (ALPHA 10E)

The country of Alpha 08C stays the unchanged centre; around it lies new ground, twice as wide and twice as high (four times the area). Isolated: nothing of the
game, the renderer, the camera or another module's files is changed here. Status: development foundation for review, not integrated.

| What | Where | Status |
| --- | --- | --- |
| New ground in 32 x 32 tile chunks: height, river, continued roads and streams, scenery | `src/expand.js` | IMPLEMENTED |
| Plots of the old picture kept, missing ones found in the wider one, further areas outside (`r2.*`) | `index.js` + `../settlement-world` | IMPLEMENTED |
| Real sizes and lanes of forestry, sawmill, quarry (Claude 3, commit 3e47252) | `../settlement-world` option `footprints` | IMPLEMENTED |
| What a country has for steel and what it lacks; protected areas, corridors, parcels | `src/supply.js` | IMPLEMENTED (data only) |
| Trade, import interface, further iron deposits, ownership of the new land | - | PLANNED |
| German offline review page | `preview/EF-Expandable-World.html` | IMPLEMENTED |

Run: `node preview/build.cjs` (`--check`), `node preview/shots.cjs`, `node tests/check.cjs tests/check-report.json`, `node tests/faults.cjs`, `node tests/compat.cjs`.
The builds read the world from commit ad2a4aa and the early industry from commit 3e47252 with `git`; both commits must be in the clone.

Documents: API.md, INTEGRATION.md, FOOTPRINT_COMPATIBILITY.md, CAPACITY.md, KNOWN_ISSUES.md.
