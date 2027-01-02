# Android 3.6 functions in the game sources (ALPHA 12 I4)

The app 3.6 (branch `alpha10p-performance-36`, commit 6c659e5) patches the finished 10G.1 page. A newer page would have lost those patches, so they are now
part of the sources. The app itself (shell, channel, signing) is unchanged.

| Function of 3.x | Where it is now | State |
|---|---|---|
| Fine detail stays as at the old start size: the wider start view had left it out on some phone widths (roof boards, small details of nature and moving things) | `alpha10/build.py`, game page only: the limit 0.3 is 0.275 there | `world.browser`: the warehouse roof shows its boards on a wide phone |
| Loading screen leaves at the first picture of the running game, once every building has its place | `alpha10/{bridge.js, ui.js}` | tested |
| Country kept on the device (`top.EFMap`), village in the very first picture | `alpha10/{bridge.js, world10.js, ui.js, build.py}` | tested |
| 'Leistung' panel, 'Bildautomatik' | `alpha10/mobile10.js`, `build.py` | tested (switches); the automatic lowering itself not measured |
| 'Dorf-Turbo' | replaced by I4's kept front pictures (`handover/world/landview.js`), same switch | DIFFERENCE: on by default (3.6: off) |
| No old light after a sudden day/night change | `handover/world/{landview.js, lod/ground.js}` | tested (fails without the fix: 104 of 255, limit 25) |
| Wider start view (65 %, narrow screens 78 %), at most 200 % | `alpha10/build.py` | tested; was 70 % / 85 %, 300 % |
| Drawing shortcuts (ground height, lamps, water, tiles, leaves, centre hit test) | `handover/world/*` | only the regression covers them |
| Fewer layers on small firs | `alpha10/build.py` (game page only: in the shared sources it changed the older pages against their reference) | only the regression covers it |
| 10G.4 geometry shortcuts | already there through 10G.4 | - |
| Update: save first (`saveForAlphaUpdate`) | put in by `channel.js`, the page keeps what it looks for | tested |

Test: `tests/android.browser.cjs` runs the page inside the app's own `shell.html`, `localmap.js` and `channel.js` (copies in `tests/fixtures/android36/`).

The key of a kept country now carries a stamp of the page's code (`EF10_LAND`), so a new build never shows the country worked out by an older one.

## For packing (K-146)

Bundle the new `EF-Alpha10G.html` into `shell.html` as it is: no `clarity.py`, no `optimize.py`, no baseline hash check.

Not tested on a phone.
