# Claude 2 checkpoint

- ALPHA 10E.4 with the 10F.1 addendum (quarry variants, art head 167990d): delivered for review. Stop.
- Done: ground water and wells, irrigated forest, farm water, ground classes, independence proof (91/91), safe first world, quarry ground hill/pit, levelling where no level place exists.
- Open: renderer (variants, levelled ground, pit clipping, parcels); quarry bonus mostly without room; hill variant practically never fits; example-village quarry plots.
- For Claude 1: add to dev/test-map.json: resources.cjs, land.cjs, prove.cjs (helper), audit.cjs.

10E.4 accepted for integration preparation; documentation completed. Code reference b4e900b. Requirements: `tools/settlement-world/INTEGRATION.md`, section "Alpha 10G". Waiting for 10G; no further work.

## ALPHA 10G.2 (branch feature/alpha10g2-world-integrity, from 2810227), delivered for review
- K-127: 38 -> 0 conflicting pairs (91 countries; 0 in 121). Cause: site search ignored standing farms and fishing huts. Old saves unchanged.
- K-129: trade rule uses GameCore money. Joined first steel median 22.9 -> 21.7 min, arid 26.4 -> 17.9; 91/91 before, 121/121 after independent.
- Village art 1e821f1 checks in `EFWorldSites.inspect/conflicts`; fishing water rule cannot be met (decision needed). Geography: world-expansion/src/geography.js.
- 24/24 recommended suites passed (INCOMPLETE only for unmapped integrity.cjs, rule.cjs, run separately and passed). Alpha10 page not rebuilt in the branch. Stop.
