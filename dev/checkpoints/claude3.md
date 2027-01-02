# Checkpoint claude3 — Alpha 12: G5.1 delivered, G6 waits for I6

Date (UTC):        2027-01-01
Task:              ALPHA-12-G and G5.1 (dev/alpha12/PLAN.md on coordination/alpha12; never merge that branch).
Branches:          feature/alpha12-village-art (G1-G3 8870230, G5.1 village d57cb49)
                   feature/alpha12-fog-d (G4 9d76045, G5 497e124, G5.1 fog and performance; this file is current here)
Last step done:    G5.1 items 1-6, committed and pushed.
Remaining steps:   G6 after I6: picture errors over all regions and zoom levels on the playable page.
Relevant files:    V/tools/village-art/{INTEGRATION.md (points 6-8), REAL_PLACEMENT.md};
                   V/tools/exploration-art/{README.md, mist.js, visibility.js, build.cjs, evidence/g51}
Open, claude1:     renderer hooks for fog incl. rocks/shrubs (README there); real ways for expeditions; test-map lacks the
                   test scripts of village-art and exploration-art.
Open, claude2:     proposals sent 2027-01-01, no answer yet: levelling of sloping parcels, station step and rail line,
                   moves for fishing huts (village-art INTEGRATION.md points 6-8).
Open, own:         new camera picture up to ~100 ms at far zoom.
Tests:             village check 639/0, exploration check 66/0, browser checks pictures-d/-g5 green.
                   No full regression, no phone test.

Fog D decision (owner): A at the border, B over unexplored land, C far away, by world distance; local density ±15-25 %;
darker warm grey by day, blue-grey by night; hide unknown buildings, resources, discoveries; reduced motion, performance.
Art direction (owner approved): V/docs/art-direction/ on docs/visual-reference-pq, commit 24fbecd.
