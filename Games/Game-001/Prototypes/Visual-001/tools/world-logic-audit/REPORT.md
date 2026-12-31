# ALPHA 10F.1 — completion report

**Status: delivered for review.** Repository THE-LEGI/ai-gaming-company, branch `feature/alpha10f-visual-study`,
baseline `ab547ab125c69021babe81e68530715ccf37fb94`. Final commit: see the branch head.

## Implemented
- World logic audit of 18 worlds (original alpine/lowland/arid, generated alpine/lowland/arid with 5 seeds each):
  `DEFECTS.md`, `defects.json` (18 entries: confirmed, suspected, artistic), diagnostic maps in `evidence/`.
- Scale and generator recommendations: `RECOMMENDATIONS.md`. Main scale defect: house doors 0.96–1.64 m against figures up to 1.88 m.
- Two quarries that own their terrain: hillside and excavated pit (`early-industry/src/quarry.js`), placement rules in
  `early-industry/QUARRY.md`, ground rectangles in `footprints.json` (`quarryVariants`).
- Study page: recommended camera and nature as start, 40–300 %, quarry switch, improved night, planting rules before/after.
- Pictures: `visual-study/evidence/10f1/` (a–t, one letter each), `images.json`, `performance.json`.

## Writable directories used
`tools/early-industry/`, `tools/visual-study/`, `tools/world-logic-audit/` (new), `dev/tasks/claude3.json`.

## Decisions taken
- The old quarry drawing is kept for comparison; the variants are options, so existing placements do not change.
- Night, halos and planting rules live in the study page only; shared renderer and generators are unchanged.

## Deviations and limitations
- The pit ramp is for walking (about 33 %), not for vehicles. The hill needs flat ground and does not merge with slopes.
- Hand-contact tests cover the old quarry drawing; the variants have their own geometry and continuity test.
- Not audited automatically: depth order, drawing through walls, contact shadows, animals, vehicles, interiors, stairs, furniture,
  terrain transitions. 10E and 09A were not audited world by world.
- "Softer ground transitions" is only partly done (flower meadows).
- Comparison pictures of old quarry, hill and pit are not at an identical position: the new ones stand further from the road.
- No phone test.

## Tests
- `node dev/select-tests.mjs --base ab547ab --run` (framework 1.1): PASS, 9 suites, 0 failed: early-industry check 39, regress 59,
  scale 43, figure 221, continuity 0 failures, variants (3 planted faults caught); visual-study check 20; world-logic-audit check 17
  (every audit check fires on a planted fault); framework.
- Full regression (`--all --slow`): **not completed** — stopped by a one-hour time limit. Passed before the stop: sim.test, tub.check,
  gates.check, audit.flow, mine.check, physics.check, loading.check, registry.check, audit.world, audit.landscape; smelter.check is
  not on this branch. It was started before the framework 1.1 merge. Needed before integration.
- Changed check: visual-study/tests/check.cjs now starts at `cam=A&veg=A&logic=old`, because the page's start view changed.
- Performance (headless desktop, not a phone): median 10–17 ms per picture, 20 MB ground by day, 27.6 MB at night
  (`evidence/10f1/performance.json`; timings vary between runs).

## Integration requests
- Claude 1: doors and walls (WL-002), power line (WL-003/004/005/010), fields (WL-006), lowland paths (WL-007).
- Claude 2: reserve `quarryVariants[].ground`; settlement-world reads only the plot today (WL-016).

## Questions for review
1. Hill, pit, or both (chosen by the land)?
2. Is the new night the intended mood?
3. Raise doors and ground floors together?

## Recommended next step
Review the pictures a–n; then let Claude 1 take the door and power-line corrections.
