# Checkpoint claude3 — Alpha 12: G1-G5 delivered, G6 waits for I6

Date (UTC):        2027-01-01
Task:              ALPHA-12-G (dev/alpha12/PLAN.md on coordination/alpha12; never merge that branch).
Branches:          feature/alpha12-village-art from f6710b1 (G1-G3, head 8870230)
                   feature/alpha12-fog-d from 5754345 (G4 9d76045, G5 497e124; this file is current on this branch)
Last step done:    G5, committed and pushed.
Remaining steps:   G6 after I6: picture errors over all regions and zoom levels on the playable page.
Relevant files:    V/tools/village-art/{INTEGRATION.md, KNOWN_ISSUES.md, REAL_PLACEMENT.md};
                   V/tools/exploration-art/{README.md, mist.js, cells.js, evidence/d, evidence/g5}
Open, claude1:     renderer hooks for fog (README there); bridge/moving silhouettes; test-map lacks the test scripts of
                   village-art and exploration-art. claude1/claude2: real ways for expeditions, party position/progress.
Open, claude2:     watermill water area (village-art INTEGRATION.md point 3); station way starts on the track side and
                   sloping sites (REAL_PLACEMENT.md).
Tests:             village check 639/0, exploration check 62/0, browser checks in pictures-d/-g5/pictures green.
                   select-tests: RESULT: INCOMPLETE (unmapped). No full regression, no phone test.

Fog D decision (owner): A at the border, B over unexplored land, C far away, by world distance; local density ±15-25 %;
darker warm grey by day, blue-grey by night; hide unknown buildings, resources, discoveries; reduced motion, performance.
Art direction (owner approved): V/docs/art-direction/ on docs/visual-reference-pq, commit 24fbecd.
