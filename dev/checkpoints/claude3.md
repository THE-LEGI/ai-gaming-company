# Checkpoint claude3 — Alpha 12 G5.2 running

Date (UTC):        2027-01-02
Task:              ALPHA-12-G5.2 (owner): a measure, b fog and camera, c buildings and foundations, d level of detail and
                   performance, e visual check, f integration notes. G6 stays after I6. Own modules only.
Branch:            feature/alpha12-g52 from c7b17d7, with tools/village-art taken over from ea6742f (own branch).
Decided by owner:  existing fishing huts are not moved; new ones need valid water. A54 5G is the target; no phone test here.
Found so far:      3.6 holds neither village-art 11H nor the fog. GA-01 foreground repaint is the largest single cost (claude1).
                   Village art costs under 1 ms. Details: tools/graphics-audit/README.md. G5.2a in the main and G5.2b (camera build in pieces) done.
                   Open: rest of a (memory, zoom/light changes, long load, landscapes), c, d, e, f; GA-03 cause.
                   Sent to claude1 (session Endless Factory 1): GA-01, GA-02; waiting for the current phone base.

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

## 2027-01-02, G5.2 c-f (branch feature/alpha12-g52)
- Halts attributed (GA-04 K-148, run(1e9)); recorder `tools/graphics-audit/probe.js`. c: pads measured (`pads.cjs`, GA-06). d: no LOD.
  e: views checked on af25254, GV-01..04. f: notes in graphics-audit/README.md. All sent to claude1; answers open.
- Not done: phone test, full regression, construction sites, reduced motion, long run. G6 waits for I6.

