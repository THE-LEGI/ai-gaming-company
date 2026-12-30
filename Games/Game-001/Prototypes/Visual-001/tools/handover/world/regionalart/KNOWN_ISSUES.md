# Known issues

**Of this module**
- Speed on a real phone is **unverified**. Measured only in headless Chromium without a graphics card, see ASSET_CATALOG.md.
- A tile of ground takes longer to paint than before (up to twice as long in the lowland at medium zoom). It is painted in the background in small steps; after a fast zoom the sharp picture may come later.
- Wind moves the crown over the resting picture of the same tree. The resting edge can show for a few pixels in strong wind. Trees with more than three things before them, very small ones, and all plants on snow stand still.
- When the light changes, moving plants are renewed three per frame.
- Snow lies on trees and stones, not on roofs. The original roofs have none either.
- Lowland and alpine keep the original church, well and pasture fence; mills, lookout towers, animals and vehicles are the original ones in all regions.
- Crops, ditches and hedges are drawings. They are not in the plan and do not block anything.
- `EFLandArt.regional` belongs to the view made last. Two renderers with different countries in one page would share it.
- A missing bench of a viewpoint is placed at the nearest free ground, up to about 4 tiles from the end of the path. In the seeds tried (alpine 6, 9, 10; arid 1, 2, 7) every one got its bench. Lasting solution: the generator should allow a seat nearer to the edge or move the viewpoint inwards.

**Found in Alpha 08B.1, not changed here**
- Water of a pond on a slope is painted over the higher ground before it. A bench on that bank then seems to stand in the water (arid, seed 2).
- Contact shadows of power poles lie at the wrong height on hills.
- The ground tiles are painted for as long as time allows. Two loads of the same country can therefore differ in one small spot with the whole country on the screen (seen: 60 x 14 pixels, up to 14 steps of 255; with the regional art up to 21), and the lowest 16 lines depend on what was shown before. The tests allow for exactly that.
