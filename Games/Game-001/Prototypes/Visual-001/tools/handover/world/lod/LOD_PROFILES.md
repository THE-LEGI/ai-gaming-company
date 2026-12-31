# Profiles

Sizes are heights on the screen in picture elements, divided by the square root of the pixel density, times `weight` × quality × AUTO. Between the two ends a group of features comes in evenly by the logarithm of the size.

Tiers: 0 Distant, 1 Standard, 2 Detailed, 3 Close, 4 Inspection. `tiers` gives the borders between them.

| Kind | weight | tiers | fine | close | At work now |
|---|---|---|---|---|---|
| industrial | 1.5 | 14 32 80 200 | 16–34 | 55–100 | visibility and transitions; the works draw themselves in full at every size |
| building | 1.2 | 14 32 80 180 | 18–36 | 55–105 | yes: regional houses |
| mechanical | 1.4 | 6 16 44 110 | 8–20 | 30–64 | profile only. Machines always follow the simulation exactly |
| resource | 1.3 | 3 7 18 44 | 4–9 | 14–30 | profile only |
| vehicle | 1.2 | 8 20 50 120 | 10–22 | 36–76 | profile only |
| person | 1.1 | 6 14 34 80 | 8–18 | 26–54 | profile only |
| wildlife | 1 | 5 12 28 64 | 7–15 | 22–46 | profile only |
| tree | 1 | 10 26 72 170 | 12–28 | 50–110 | yes: main demonstration |
| bush | 1 | 5 12 28 60 | 4–10 | 18–38 | yes |
| grass | 1 | 2 5 11 26 | 2.5–6 | 9–20 | yes; may thin out between 0.5 and 1.7 (`presence`), never from 100 % on |
| crop | 1 | 2 5 11 26 | 1.2–3 | 9–20 | yes: rows stay visible from afar |
| terrain | 1 | 6 16 44 110 | 8–20 | 28–60 | yes: stones, fences, walls |
| discovery | 1.2 | 8 20 52 120 | 10–22 | 36–78 | yes |
| effect | 0.8 | 4 10 28 70 | 5–14 | 24–54 | profile only, prepared |

Things that carry colour (apple, rowan, alpine rose, blossoming bushes, palm) count 2.2 times as large. Silhouette, proportions, colours, light and shadow do not depend on the tier.

| Quality | size × | border of tiles | ms per frame for painting ahead | change | most kept pictures |
|---|---|---|---|---|---|
| LOW | 0.72 | 0.4 | 0 | 120 ms | 56 |
| STANDARD | 1 | 0.6 | 3.5 | 160 ms | 72 |
| HIGH | 1.25 | 0.6 | 5 | 180 ms | 72 |

The change is that of a slow, even look. Since 09B.1 it is shortened by what the camera does: while zooming slowly × 0.75 (STANDARD 120 ms), quickly × 0.5 (80 ms), standing × 0.7 (112 ms, because the fingers have left and sharpness counts). New light always 400 ms. Reduced motion: at most 90 ms.

AUTO steps, each including the ones before: 1 particles; 2 growth × 0.8, fewer plants in the wind; 3 growth × 0.72, decoration 30 instead of 60 states; 4 reflections and shadows; 5 background at 0.8 of the size, no plants in the wind. Parts of 1, 3 and 4 need hooks, see INTEGRATION.md.
