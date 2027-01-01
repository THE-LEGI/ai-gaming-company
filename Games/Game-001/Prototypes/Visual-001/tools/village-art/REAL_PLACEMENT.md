# The village buildings on real places (Alpha 12 G2)
Places: settlement-world and world-expansion at eee4943 (10G.3), 91 countries (`node tests/real.cjs <export>`, data in
`REAL_PLACEMENT.json`). Pictures of the original country: `evidence/real/` a homes by day, b by night, c shore, d station.

## What the generator places
| Type | Places | Ground not level (> 0.15 tiles) | > 0.3 tiles | Door side |
|---|---|---|---|---|
| house | 364 | 234 | 101 | fits (gap up to 0.85) |
| timber house | 352 | 212 | 83 | fits (gap up to 0.80) |
| farm | 147 | 74 | 14 | fits (gap up to 0.75) |
| fishing hut | 61 | 19 | 4 | 37 have no shore place |
| station | 54 | 19 | 4 | **wrong in all 54** |
The other ten types are never placed by this generator; they have no real places to check.

## Findings
1. **Sloped ground** (claude1, claude2): the drawings are flat. Height differs under more than half of the house parcels,
   up to 0.55 tiles (1.1 m). The host has to level a pad under the parcel, or village-art needs a foundation skirt.
   Not decided; nothing was changed and no threshold relaxed.
2. **Station** (claude2): the way of the world starts at the +b side (47 times axis x, 7 times axis y), which is the
   track side. The drawing is left at the +a end (`ART.station.step`, [3.3, 0.26]); the way should start there.
3. **Station track** (claude2, claude1): no rail line leads to it; it ends in grass on both sides (picture d).
4. **Fishing hut** (claude2): 37 of 61 stay where no still water is (`shore: false`); a replacement is needed there
   (plan I2 / I4). The other 24 pass the water test.
5. **Doors and figures:** doors 2.16 m against adults of 1.76 m in every type; nothing was made smaller.
6. **Roads and parcels:** no parcel lies on a road and none overlaps another placed thing.
7. **Night and shadows** (pictures a, b): lit windows and door lamps read well; shadows fall on the ground of the parcel.
Not checked: terrain of the 90 other countries in pictures; roofs hiding things behind them in the finished game.
