# World logic audit (ALPHA 10F.1)

Reads the worlds of the other modules (read only) and reports spatial facts that break physical logic.

    node audit.cjs          measure all 18 worlds -> findings.json
    node register.cjs       -> defects.json, DEFECTS.md
    node tests/check.cjs    every check fires on a planted fault and is silent on a clean world
    node map.cjs            diagnostic top views -> evidence/   (needs NODE_PATH=$(npm root -g))

Files: INTEGRATION.md (handover for Alpha 10G), DEFECTS.md (register), RECOMMENDATIONS.md (scale, generator, renderer), rules.js (planting rules as pure functions).

## What the checks can and cannot say
A finding is a measurement in world coordinates, so overlap that only exists in the projection is never reported. Not measured by
this tool: depth ordering, drawing through solid walls, contact shadows, animals, vehicle clearances, interiors, stairs, furniture,
terrain transitions. Claude 2's expanded terrain (10E) and Claude 1's smelting branch (09A) were read for interfaces only, not audited
world by world.
