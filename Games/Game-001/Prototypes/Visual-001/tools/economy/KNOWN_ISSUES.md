# Known issues and limits

**Not built, on purpose:** choosing a place on the map, grid, paths and vehicles, a finished screen, regions as such, terraforming, power. See the last table in INTEGRATION.md.

1. **All numbers are experimental**, tested with simulated players only.
2. **Transport only or storage only** hardly pays on the way to steel; they need production beside them (BALANCING.md). The skilled target (14–17 minutes) is met without much room: some variations need up to 17.7.
3. **Without GameCore** the steelworks make far less than in the game, since their ore and steel are driven by the same three vehicles. The steelworks of the preview are a stand-in; the preview is not connected to GameCore.
4. **A clock set far ahead** by mistake and then put right: no time away is credited until the real time has passed that moment. This is the price for never crediting twice. Playing itself is not affected.
5. **An older program** writes the save without the economy. The vault brings it back, but only where it is built in, and only in the same browser storage. With several older saves in between and a broken write the player is asked (SAVE_FORMAT.md).
6. **Distances are straight lines** between fixed places. A building placed freely with `{ x, y }` changes journey times, but its forest or quarry does not have to be there.
7. **Discovered places** are only data: bridge, windmill, watermill, tower, station and mine are defined, but the generated landscape has no mine, watermill or station object yet. The tower has no effect so far.
8. **One crew.** It goes to the first project that can work. More crews are a number (`CONFIG.crews`), but there is no command for it.
9. **Demolition with full stores waits** until there is room, and shows it only through the status. A demolished sawmill, quarry or forestry may leave the player without that resource until it is built again; the game should ask before.
10. **Contracts** of the module (wood, stone) can be accepted but not cancelled. Goods delivered to one are gone.
11. **Export** ends in the regional store. Nothing uses it there yet, and nothing comes back on its own except as building material.
12. **Command identifiers:** the last 200 are remembered. The caller must not repeat an older one.
13. **Absence** is calculated second by second: 8 hours take about 0.4 seconds on the test computer. Not measured on a phone.
14. **The checksum** does not stop somebody who changes the save on purpose.
15. **The preview** saves only under `ef-economy-preview` in the browser and never touches the game.
16. **Prices of improvements** fit the way to steel. In a works with thousands of money from GameCore they are soon all bought.
17. **The forecast** assumes that the player does nothing else. In a very large works it takes longer; the preview works out one purchase per picture.
18. **The vault is not connected to anything yet.** It was tested in Node with the real `alpha08/store.js`, not in a browser.
