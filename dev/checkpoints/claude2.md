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

## ALPHA 10G.3 (same branch, from 3ba587b), delivered for review
- `EFWorldSites.SHORE/shoreCheck/shoreFind` (village-art 1e821f1). New games move the fishing hut to the shore: 32/80; 29 river only, 19 lake shore taken. Those stay as before.
- 121 countries: 0 conflicting pairs, wood and stone sites everywhere, 121/121 steel and independent, first steel per country unchanged. Water mill has a valid place in 27 of 81 river countries.
- 17/17 recommended suites, integrity.cjs and rule.cjs passed (INCOMPLETE only for the unmapped two). Art correction: settlement-world/KNOWN_ISSUES.md. Stop.

## ALPHA 10G.4 (branch feature/alpha10g4-performance, b5e3add), delivered for review
- New game until playable 37.7 -> 27.2 s, longest freeze 24.5 -> 14.6 s (emulation); saved game unchanged. 19/19 suites, integrity.cjs, rule.cjs passed.
- Open: tools/economy/PERFORMANCE_10G4.md. Integration by Claude 1 (integration/alpha11d1-usability).
- Alpha 12 (coordination/alpha12, not merged): claude2 owns W1-W6.

## Alpha 12 (plan on coordination/alpha12)
- W1 measured (tools/economy/PERFORMANCE_10G4.md). W2: 10G.4 is the fix made; catch-up after time away not improved (tried, no gain).
- W3 areas with neighbours (world-expansion/src/geography.js). W4, W5 on feature/alpha12-expedition-supplies (exploration/src/supplies.js).
- Open for the owner: equipment prices; do absent residents still eat at home. W6 waits for I5.
- 121 countries (EF_PER=40, trade/tests/countries.cjs) with W4/W5: 121 steel, 121 independent, none unplayable.

## W5.1 (owner 2027-01-01)
- Done: trial prices; absent do not eat; time away in order and in pieces; ways only over walkable ground; groundwork(); station data for village-art.
- Changed test: economy/tests/faults.cjs, the planted fault "absence without a limit" follows the new code line (37/37).
- 19 selected suites pass (economy:all after that fix), 121/121 countries. Open for the owner: move dry fishing huts (changes existing worlds)?

## Alpha 12 world logic and reach (branch feature/alpha12-world-logic, from 84f669e)
- Done: new fishing land only at water; levelling data (pads); gear on real ways; promised discoveries; catch-up in steps; country audit (world-expansion/tests/logic.cjs).
- 121 countries: 121 steel and independent; audit 0 contradictions, 665 of 1675 buildings to level (264 with a wall), 32 fishing parcels all at water.
- Open: drawing of the levelling (host); no marsh (superseded by the addendum below); arid has no forest. 14 test scripts not in dev/test-map.json.

## Alpha 12 addendum: wetlands (same branch)
- Done: marsh from the ground (rules 2, none in dry country); shop offers only useful gear; areas classed open/equipment/infrastructure/natural/fault; edge slivers are scenery; audit covers whole ground plans, ways, bridges, resource land, movement.
- 121 countries: 57 with marsh (62 before the distance fix of the wetland rule); areas open 22710, equipment 3726, infrastructure 85, natural 226, fault 0 (12 edge slivers dropped); audit 0 contradictions; 121/121 steel and independent.
- Open: host stores region.rules in new saves; drawing of reeds and levelling (claude1/claude3).
- Review fix: water counts only within 1.5 tiles in a straight line, and every water square there is looked at (tests in world-expansion/tests/geography.cjs).
