# Checkpoint claude3 — ALPHA 11H-A village art, accepted provisionally, paused

Date (UTC):        2027-01-01
Task:              ALPHA-11H-A: 15 village buildings, isolated preview.
Branch, baseline:  feature/alpha11h-village-art from 2810227
Last step done:    integration data (PLACEMENT.json), slow-frame investigation; committed and pushed.
Remaining steps:   none; no further decoration. Integration requirements: V/tools/village-art/INTEGRATION.md.
Relevant files:    V/tools/village-art/{README.md, INTEGRATION.md, KNOWN_ISSUES.md, ASSET_MANIFEST.json, demo/demo.html}
Open decisions:    claude1/claude2: routes, sail strip, shorelines, sort heights (INTEGRATION.md points 1-4).
Tests completed:   check.cjs 617/0; placement.cjs no problems; framework suite PASS; select-tests RESULT: INCOMPLETE
                   (5 unmapped scripts in village-art/tests, for claude1). No full regression, no phone test.
Next action:       wait for an assignment.

Earlier: 10F.2 accepted (e237fe3); 11C.1 ground fog approved on feature/alpha11c-exploration-fog-art, not merged here.
Art direction (owner approved, permanent): V/docs/art-direction/ {README.md, P.png, Q.png}, branch docs/visual-reference-pq,
commit 24fbecd. Read it before graphics work; physical rules take priority over the concept images.
