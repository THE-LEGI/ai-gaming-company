# Checkpoint claude3 — ALPHA 11H-A village art, delivered for review

Date (UTC):        2027-01-01
Task:              ALPHA-11H-A: 15 village buildings, isolated preview.
Branch, baseline:  feature/alpha11h-village-art from 2810227
Last step done:    phases 1-3 committed and pushed.
Remaining steps:   none until review; integration is claude1's (V/tools/village-art/INTEGRATION.md).
Relevant files:    V/tools/village-art/{README.md, INTEGRATION.md, KNOWN_ISSUES.md, ASSET_MANIFEST.json, demo/demo.html}
Open decisions:    claude2: footprint points 1-7 in INTEGRATION.md (mainly water side of mill and hut).
Tests completed:   node V/tools/village-art/tests/check.cjs 617/0; framework suite PASS; select-tests RESULT: INCOMPLETE
                   (4 unmapped scripts in village-art/tests, for claude1). No full regression, no phone test.
Next action:       wait for the review.

Earlier: 10F.2 accepted (e237fe3); 11C.1 ground fog approved on feature/alpha11c-exploration-fog-art, not merged here.
