# ALPHA 12 I6: ground fog over unknown land

Merged: `feature/alpha12-fog-d` (claude3, `c7b17d7`, fog D over real areas). Taken on top: `tools/exploration-art` of `ac44b15` (G5.2b, the fog's camera picture made in pieces). claude3's module is unchanged.

## What is connected (IMPLEMENTED)
| Point | How |
|---|---|
| Real areas | The game says which areas are known (`knownAreas`): the works, land that is the player's or reachable, and what expeditions have seen. |
| No second map, no second tiles | An area is the square of `geography.js`. The fog paints on the picture of the world after each picture; the renderer's own kept tiles are used. |
| Unknown things hidden | Buildings, deposits, loose stones, bushes, vans and lake glints of unknown land are not drawn (trees stay as silhouettes). |
| Player's things | Never covered, nor their buildings. |
| Switch | "Welt" > "Nebel über unbekanntem Land" An/Aus, kept on the device. |

Host: `alpha10/veil10.js`; renderer changes in `alpha10/build.py` (game page only, each must match once).

## Halts found and removed
| Cause | Before | After |
|---|---|---|
| A newly known area threw the whole kept ground away (`land.invalidate`) | 0.65 s in one piece | painted piece by piece behind the old picture, as for a new light |
| The fog asked millions of times which tile is known | part of the 0.65 s | each tile looked up once |
| Every new building recomputed the fog's shape | every time | only when it adds unknown tiles |

Left: about 0.2 s once when a place becomes known (K-155).

## Measured (headless desktop Chromium, 412x915 at 2.625; not a phone)
Forced-out picture, median / worst, two rounds each: fog off 9 and 8 / 20 and 12 ms, fog on 15 and 9 / 24 and 15 ms; moving camera off 25 and 19 / 56 and 79 ms, on 30 and 22 / 65 and 76 ms.

## Pictures
`a` start view, `b` whole country, `c` the same with the fog off, `d` at night.

## Not done
No phone test. Parties are not drawn (K-157). Counting a long absence in slices stays open (K-149).
