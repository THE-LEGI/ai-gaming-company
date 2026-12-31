# Known issues and limits

**Not built, on purpose:** choosing a place on the map, grid, paths and vehicles, a finished screen, regions as such, terraforming, power. See the last table in INTEGRATION.md.

1. **All numbers are experimental**, tested with simulated players only.
2. **Upgrades hardly speed up the start**, because vehicles are the limit (BALANCING.md).
3. **Without GameCore** the steelworks make far less than in the game, since their ore and steel are driven by the same three vehicles. The steelworks of the preview are a stand-in; the preview is not connected to GameCore.
4. **Taking back a sale** (INTEGRATION.md): for part of a second GameCore had the money, so an achievement about earnings could be reached up to one second early.
5. **An older program drops the economy** when it saves. Steel already handed over and buildings are then lost.
6. **Distances are straight lines** between fixed places. A building placed freely with `{ x, y }` changes journey times, but its forest or quarry does not have to be there.
7. **Discovered places** are only data: bridge, windmill, watermill, tower, station and mine are defined, but the generated landscape has no mine, watermill or station object yet. The tower has no effect so far.
8. **One crew.** It goes to the first project that can work. More crews are a number (`CONFIG.crews`), but there is no command for it.
9. **Demolition with full stores waits** until there is room, and shows it only through the status. A demolished sawmill, quarry or forestry may leave the player without that resource until it is built again; the game should ask before.
10. **Contracts** of the module (wood, stone) can be accepted but not cancelled. Goods delivered to one are gone.
11. **Export** ends in the regional store. Nothing uses it there yet, and nothing comes back on its own except as building material.
12. **Command identifiers:** the last 200 are remembered. The caller must not repeat an older one.
13. **Absence** is calculated second by second: 8 hours take about half a second on the test computer. Not measured on a phone.
14. **The checksum** does not stop somebody who changes the save on purpose.
15. **The preview** saves only under `ef-economy-preview` in the browser and never touches the game.
