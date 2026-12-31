# Quarry with its own terrain (ALPHA 10F.1): geometry and placement requirements — for Claude 2

The same works (drill, wedge, derrick, trolley, jaw crusher, cart) with two settings: `EFEI.object('quarry', { x, y, variant })`.
Without `variant` the old drawing is used (kept only for comparison: its face stands free on flat ground, defect WL-001).
`footprints.json` → `quarryVariants[].ground` gives the ground each one needs, in local tiles [a0, b0, a1, b1]; the plot stays 6.2 × 5.2.

## Research used
Quarries work stepped benches that reach up to the original surface and get deeper bench by bench; a single bench is the simple case;
small dimension-stone works use low benches; haul roads for trucks are usually kept to about 10 % grade.
- https://www.atlascopco.com/en-ae/mrba/industry-solutions/construction/quarrying-and-surface-construction/Dimension-stone-industry
- https://courses.ems.psu.edu/mng230/node/877
- https://armyengineer.tpub.com/en5463b/en5463b0038.htm
Derrick working and overburden stripping in historical works were not found in that search; those parts are design judgement.

## A. `variant: 'hill'`
- Ground: [-1.9, -3.6, 8.1, 5.2]. The hill is 2.3 tiles (4.6 m) high along the face, two benches, and falls to the plain behind and at both sides.
- Placement: flat ground (height span <= 0.2) over the whole rectangle; no road, water, field, building or wire in it; the loading lane
  (b = the plot's front) opens to a road. Best against ground that already rises toward low x / low y; then lay the hill on it.
- Not done: the hill does not merge with a sloping terrain; the generator has to give flat ground or take the hill into its height field.

## B. `variant: 'pit'`
- Ground: [-2.4, -0.3, 6.2, 5.2]. Floor 0.95 tiles (1.9 m) below ground, opening a 0.2–4.8, b -0.05–3.14, soil band over rock, guard rail at the far edges.
- Entrance: a cleated ramp for people and hand barrows, 2.4 tiles west of the plot, about 33 % — **not a vehicle ramp**. Stone leaves by the
  derrick; machines are lifted the same way. A vehicle ramp at 10 % would need about 9.5 tiles of length.
- Placement: flat ground, water table below the floor (not within 2 tiles of water), rock near the surface, ramp side free.
- Renderer need: the pit is painted over the flat ground (clipped to its opening). Snow, shadows and people of other systems do not know
  that the ground is lower there; nothing else may be placed or routed inside the opening.
