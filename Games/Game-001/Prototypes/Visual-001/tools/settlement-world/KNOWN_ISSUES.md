# Known issues and limits

* Missing plots are real: see WORLD_CAPACITY.md. They are reported, never faked. `instead` names the outside road; the village has no rule for using it yet.
* A railway plot fits in only 10 of 90 generated countries (all of them lowland).
* Sizes of buildings without drawings are provisional; no player building controls or artwork exist.
* The raster has half tiles. Walls are checked exactly, slopes on the whole footprint, ground types per square.
* `remaining.houses` is an estimate and lower than what `Capacity.fill` really places.
* Player roads and bridges exist only in this module; the renderer does not draw them.
* A way may cross a carrier waiting place on the country's own foot path (as people do there); carts and new ways do not.
* Times and memory are from a desktop container and desktop Chromium, **not** a phone.
* The page offers four country kinds with three example seeds each, not every seed.
* The village states offered in the page come from the scripted reference player, not from a real game.
* The iron plot is the existing works.

## Alpha 10E.3

- See `../world-expansion/AUDIT.md`.
- Finding the region takes a median of about 0.3 s and at most 1.3 s per country (before: 0.07 / 0.37 s).
- A pit is offered only where no natural quarry has a site, an irrigated forest only where no natural forestry has one.

- 10G.2: games started before keep their overlapping land (K-127); new games have none.
- 10G.3, art correction needed (village-art 1e821f1, fishing_hut): the route runs at b 0.32, over the water required from b 0.24. Use door -> (-0.06, 0.04) -> (-1, 0.04) and move the barrel at (-0.76, 0.12), which stands on that line, e.g. to (-0.92, -0.3). Art dry ground ends at b 0.2.
- 10G.3: fishing sites without a water place keep the old dry position (drawing would show the jetty on grass): countries with river only (no still water: ask for a river variant) and lakes whose usable shore is taken by path, landmark, jetty, building or field. Counts in the 10G.3 report.
