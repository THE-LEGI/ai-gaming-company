# Changelog

## Alpha 12 G5.1
- Stone foundation course round every building, carried down to uneven ground (`EFVillage.seat`).
- Fishing hut: shore variants `lake`, `short`, `river`, `store` (`EFVillage.fit`); no made water.
- Station rebuilt: access on the +b (road) side, track behind the platform, buffer stops where no line goes on.
## 11H-A (first version)
- Phase 1 residential, phase 2 food and agriculture, phase 3 storage and infrastructure.
- Placement check (level ground, overlap, road, water), roof snow, sprite cache for repaints.
## 11H-A integration data
- PLACEMENT.json, integration requirements, slow-frame investigation; measure.cjs times with and without flush. No art change.
## Alpha 12 G1
- Fishing hut: walking line at b 0.04 on dry ground, barrel, crate and rods out of the way.
- Placement check tests whole shoreline areas; demo places mill and hut by it.
## Alpha 12 G2
- Buildings evaluated on the real places of 10G.3 (91 countries): REAL_PLACEMENT.md. Preview layout `real`. No art change.
## Alpha 12 G3
- measure.cjs: fresh page per variant, five runs. Buildings add about 1 to 2.5 ms per frame on desktop; no art change.
