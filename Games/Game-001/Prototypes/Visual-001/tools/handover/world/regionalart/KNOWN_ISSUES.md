# Known issues

**Of this module**
- Speed on a real phone is **unverified**. Measured only in headless Chromium without a graphics card, see ASSET_CATALOG.md.
- Painting the ground anew takes longer than in Alpha 08B.1: about a third in the lowland at 200 % (206 to 279 ms; it was 530 ms before 08D.1). The game spreads it over frames; the longest single frame is as long as in 08B.1 (about 55 ms in this browser), but the sharp picture comes a few frames later (21 instead of 15).
- Wind moves the crown over the resting picture of the same tree. The resting edge can show for a few pixels in strong wind. Trees with more than three things before them, very small ones, and all plants on snow stand still.
- When the light changes, moving plants are renewed three per frame.
- Snow lies on trees and stones, not on roofs. The original roofs have none either.
- Lowland and alpine keep the original church, well and pasture fence; mills, lookout towers, animals and vehicles are the original ones in all regions.
- Crops, ditches and hedges are drawings. They are not in the plan and do not block anything.
- Neighbouring houses differ by a choice of seven looks each. In a dense village single features (a roof, a door) still repeat.
- A missing bench of a viewpoint is placed at the nearest free ground, up to about 4 tiles from the end of the path. In the seeds tried (alpine 6, 9, 10; arid 1, 2, 7) every one got its bench. Lasting solution: the generator should allow a seat nearer to the edge or move the viewpoint inwards.

**Found in Alpha 08B.1, not changed here**
- Water of a pond on a slope is painted over the higher ground before it. A bench on that bank then seems to stand in the water (arid, seed 2).
- Contact shadows of power poles lie at the wrong height on hills.
- With the whole country on the screen a strip of 17 lines at the lower edge depends on what was shown before (412 x 17 pixels, up to 255 steps). Alpha 08B.1 does this alone, without any file of this folder.
- The ground tiles are painted for as long as time allows. Two loads can therefore differ in one small spot with the whole country on the screen when not everything kept was painted anew (seen: 60 x 14 pixels). `tests/check.cjs` still allows for that.

**Differences of the art itself: none found.** `tests/safety.cjs` compares under controlled conditions (same seed, camera, moment, weather; everything kept thrown away and finished). Second load: 0 pixels, every line counted. Painted anew in the same page: 0 pixels wherever Alpha 08B.1 is steady itself. Wind running, same moment: 0 pixels.
