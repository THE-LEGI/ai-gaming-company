# Claude 2 checkpoint

- ALPHA 10E.4 with the 10F.1 addendum (quarry variants, art head 167990d): delivered for review. Stop.
- Done: ground water and wells, irrigated forest, farm water, ground classes, independence proof (91/91), safe first world, quarry ground hill/pit, levelling where no level place exists.
- Open: renderer (variants, levelled ground, pit clipping, parcels); quarry bonus mostly without room; hill variant practically never fits; example-village quarry plots.
- For Claude 1: add to dev/test-map.json: resources.cjs, land.cjs, prove.cjs (helper), audit.cjs.

10E.4 accepted for integration preparation; documentation completed. Code reference b4e900b. Requirements: `tools/settlement-world/INTEGRATION.md`, section "Alpha 10G". Waiting for 10G; no further work.

## ALPHA 11A (branch feature/alpha11a-resident-identity, from 469441d)
- Delivered for review in `Games/Game-001/Prototypes/Visual-001/tools/identity/`. Stop. Not integrated; 10G untouched.
- Unmapped tests: identity/tests/check.cjs, preview.cjs, perf.cjs.
- 11A.1 (baseline 3c59318): relocation, departures, GD-016 clock (save schema 2), workers. Delivered for review.
- 11A.2 (baseline 1251ef3): leavers keep their address; minors never leave alone. Delivered for review.

## ALPHA 11B (branch feature/alpha11b-exploration, from 537b13c)
- tools/exploration delivered for review. Stop. Not integrated. Unmapped: exploration/tests/check.cjs, preview.cjs.

## ALPHA 11B.1 (from 16b3d4a)
- Forage by terrain, separate supply owners, host geography and detours, workforce/notice interfaces; save schema 2. exploration 22/22, page 7/7. Stop for review. Not integrated.

## ALPHA 11B.1 provisionally accepted (code reference d7c4041)
Integration requirements (owner's brief; none implemented yet):
1. `needed()` includes seasonal equipment (today: terrain needs only; winter warm_clothes for hills/forest is missing).
2. Equipment is obtainable before any mandatory exploration.
3. Resource transactions are atomic; workforce is integrated (`absent()`, `host.canLeave`).
4. Existing playable game saves are preserved.
Paused until the next assignment. No development, merge or PR.
