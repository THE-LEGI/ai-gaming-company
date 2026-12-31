# ALPHA 08C: speed and memory

Measured on 2026-12-31 with `measure08c.cjs` on the delivered page (`08C`, sha256 b7847a5b…) and the accepted page of Alpha 08A (`08A`, sha256 3cb163e5…), in turn, nothing else running. Desktop container with 4 cores, headless Chromium, **drawing in software**, 412x915, device scale 2, quality STANDARD. **No phone was measured**; "a quarter" is the processor slowdown of the browser and no forecast for a phone. All rows: `measurements-raw.jsonl`. The state of the branch before the work on speed (name `before`): `measurements-raw-before.jsonl`.

## Loading

| Processor | Page | Country | First playable picture, middle value (ms) | All loads |
|---|---|---|---|---|
| full speed | 08C | original | 1789 | 1813, 1789, 1801, 1765, 1745 |
| full speed | 08A | original | 1781 | 1785, 1814, 1711, 1781, 1772 |
| full speed | 08C | original | 1749 | 1771, 1749, 1763, 1722, 1665 |
| full speed | 08C | lowland 2, stored | 2196 | 2269, 2130, 2196, 2227, 2163 |
| a quarter | 08C | original | 6505 | 6565, 6505, 6381 |
| a quarter | 08A | original | 6967 | 7016, 6849, 6967 |
| a quarter | 08C | lowland 2, stored | 8230 | 8345, 8230, 8103 |

The page itself, middle value of five loads from the disk at full speed (ms):

| Page | Size | First paint | Page read | Loaded (all scripts run) |
|---|---|---|---|---|
| 08C | 3.05 MB | 120 | 140 | 277 |
| 08A | 2.70 MB | 96 | 113 | 229 |
| Alpha 07 | 1.55 MB | 100 | 82 | 153 |

## Interruptions at full speed

Time between two pictures in ms (16.7 = 60 pictures per second).

| What | Page | Median | Slowest 5 % from | Longest | Over 50 ms | Over 100 ms |
|---|---|---|---|---|---|---|
| normal factory view | 08C | 16.7 | 16.7 | 17 | 0 | 0 |
| normal factory view | 08A | 16.7 | 16.7 | 17 | 0 | 0 |
| normal factory view | 08C | 16.7 | 16.8 | 17 | 0 | 0 |
| full-screen exploration, wide view | 08C | 16.7 | 16.8 | 17 | 0 | 0 |
| full-screen exploration, wide view | 08A | 16.7 | 16.8 | 17 | 0 | 0 |
| full-screen exploration, wide view | 08C | 16.7 | 16.7 | 17 | 0 | 0 |
| fast camera movement | 08C | 16.7 | 33.3 | 50 | 0 | 0 |
| fast camera movement | 08A | 16.7 | 33.3 | 50 | 0 | 0 |
| fast camera movement | 08C | 16.7 | 33.3 | 50 | 1 | 0 |
| repeated pinch zoom | 08C | 16.7 | 33.4 | 34 | 0 | 0 |
| repeated pinch zoom | 08A | 16.7 | 33.4 | 50 | 0 | 0 |
| repeated pinch zoom | 08C | 16.7 | 33.4 | 33 | 0 | 0 |
| day and night chosen in the settings, back after 0.5 s | 08C | 16.7 | 33.3 | 50 | 0 | 0 |
| day and night chosen in the settings, back after 0.5 s | 08A | 16.7 | 33.3 | 250 | 4 | 2 |
| day and night chosen in the settings, back after 0.5 s | 08C | 16.7 | 33.3 | 50 | 0 | 0 |
| dusk running by in 20 s | 08C | 33.3 | 50 | 50 | 2 | 0 |
| dusk running by in 20 s | 08A | 33.4 | 66.7 | 67 | 67 | 0 |
| dusk running by in 20 s | 08C | 33.3 | 50 | 67 | 9 | 0 |
| all five looks one after the other | 08C | 16.7 | 16.8 | 33 | 0 | 0 |
| all five looks one after the other | 08A | 16.7 | 16.8 | 50 | 2 | 0 |
| all five looks one after the other | 08C | 16.7 | 16.8 | 50 | 0 | 0 |
| all three buildings converted at once | 08C | 16.7 | 16.8 | 33 | 0 | 0 |
| all three buildings converted at once | 08A | 16.7 | 16.8 | 50 | 0 | 0 |
| all three buildings converted at once | 08C | 16.7 | 16.8 | 33 | 0 | 0 |
| extended exploration | 08C | 16.7 | 16.8 | 50 | 0 | 0 |
| extended exploration | 08A | 16.7 | 16.8 | 50 | 0 | 0 |
| extended exploration | 08C | 16.7 | 16.8 | 33 | 0 | 0 |
| fast camera movement, lowland | 08C | 16.7 | 33.4 | 67 | 2 | 0 |
| repeated pinch zoom, lowland | 08C | 16.7 | 33.4 | 50 | 1 | 0 |
| day and night chosen in the settings, back after 0.5 s, lowland | 08C | 16.7 | 33.4 | 67 | 2 | 0 |
| dusk running by in 20 s, lowland | 08C | 33.4 | 50 | 67 | 19 | 0 |
| densest lowland, 100 % | 08C | 16.7 | 16.8 | 33 | 0 | 0 |
| densest lowland, 300 % | 08C | 16.7 | 33.3 | 50 | 0 | 0 |
| extended exploration, lowland | 08C | 16.7 | 33.3 | 50 | 0 | 0 |
| five changes of the landscape with real taps | 08C | 16.7 | 16.8 | 33 | 0 | 0 |
| 30 changes of the landscape in a row, full screen | 08C | 16.7 | 50 | 867 | 56 | 30 |
| extended exploration, lowland | 08C | 16.7 | 33.3 | 50 | 0 | 0 |

In the row with 30 changes the long pictures lie under the text "Landschaft wird gebaut". Seen from outside, see the table "Changing the landscape".

## Interruptions at a quarter of the processor speed

| What | Page | Median | Slowest 5 % from | Longest | Over 50 ms | Over 100 ms |
|---|---|---|---|---|---|---|
| normal factory view | 08C | 33.4 | 83.3 | 117 | 33 | 4 |
| normal factory view | 08A | 66.7 | 117 | 133 | 81 | 14 |
| full-screen exploration, wide view | 08C | 66.7 | 100 | 133 | 90 | 3 |
| full-screen exploration, wide view | 08A | 100 | 133 | 150 | 81 | 23 |
| fast camera movement | 08C | 117 | 167 | 200 | 107 | 64 |
| fast camera movement | 08A | 150 | 250 | 283 | 75 | 74 |
| day and night chosen in the settings, back after 0.5 s | 08C | 83.3 | 167 | 933 | 65 | 28 |
| day and night chosen in the settings, back after 0.5 s | 08A | 16.7 | 133 | 1017 | 59 | 33 |
| dusk running by in 20 s | 08C | 150 | 200 | 217 | 126 | 125 |
| dusk running by in 20 s | 08A | 167 | 217 | 267 | 113 | 113 |
| fast camera movement, lowland | 08C | 133 | 200 | 233 | 85 | 82 |
| day and night chosen in the settings, back after 0.5 s, lowland | 08C | 66.7 | 183 | 1067 | 61 | 30 |

## Changing the landscape

Real taps in the settings, full speed.

| Country | Text "Landschaft wird gebaut" (ms) | Building it | Until the picture is complete after it | Longest picture under the text | Longest picture that is seen |
|---|---|---|---|---|---|
| arid | 979 | 487 | 110 | 783 | 33 |
| lowland | 604 | 145 | 109 | 433 | 33 |
| alpine | 748 | 192 | 136 | 550 | 33 |
| original | 459 | 12 | 60 | 283 | 17 |
| lowland | 504 | 32 | 136 | 317 | 33 |

30 changes in a row, moving about and zooming in between:

| Changes | Heap MB | Canvases and bitmaps MiB | Ground tiles | Wind | Canvases | Bitmaps |
|---|---|---|---|---|---|---|
| 4 | 19.8 | 57.2 | 23.1 | 1 | 68 | 318 |
| 8 | 20.8 | 55.2 | 21.4 | 0.8 | 62 | 318 |
| 12 | 21.7 | 55 | 20.8 | 1.1 | 64 | 318 |
| 16 | 21.5 | 51.6 | 17.4 | 1.1 | 59 | 343 |
| 20 | 22.2 | 50.1 | 18 | 1.1 | 61 | 160 |
| 24 | 22.1 | 50.1 | 18 | 1.1 | 59 | 160 |
| 28 | 23.2 | 52.3 | 20.3 | 1.1 | 63 | 160 |
| 30 | 22 | 52 | 19.7 | 1.3 | 67 | 160 |

It levels off: closed landscapes give back their ground tiles, wind pictures and small copy. Only the last generated plan (about 0.5 MB) is kept on purpose, so that switching the regional art does not build the country again. `landscape.browser.cjs`, part `memory`, checks twelve changes at four screen sizes.

## Memory

MiB of picture memory by group (width x height x 4 of every canvas and bitmap that is kept; each one counted once, shared ones in the group that made them). Heap: script memory after a collection.

| After | Page | Heap MB | Visible canvas | Ground tiles | Small copy of the country | Pictures of the mine | Building bitmaps | Wind | Sum without heap |
|---|---|---|---|---|---|---|---|---|---|
| load, start of the factory | 08C | 11.9 | 1.6 | 32.6 | 5.9 | 27.4 | 1.8 | 0 | 69.2 |
| load, start of the factory | 08A | 11.8 | 1.6 | 32.6 | 5.9 | 27.4 | 1.8 | 0 | 69.2 |
| normal factory view | 08C | 13 | 1.6 | 32.6 | 5.9 | 18.7 | 1.8 | 0 | 60.5 |
| normal factory view | 08A | 13.6 | 1.6 | 32.6 | 5.9 | 18.7 | 0 | 0 | 58.7 |
| full-screen exploration, wide view | 08C | 13.1 | 3.2 | 48.9 | 5.9 | 18.7 | 2.7 | 0 | 79.4 |
| full-screen exploration, wide view | 08A | 12.7 | 3.2 | 48.9 | 5.9 | 18.7 | 2.7 | 0 | 79.4 |
| fast camera movement | 08C | 15.2 | 3.2 | 49.5 | 5.9 | 26.9 | 0 | 0 | 85.5 |
| fast camera movement | 08A | 14.5 | 3.2 | 49.5 | 5.9 | 26.9 | 0 | 0 | 85.5 |
| repeated pinch zoom | 08C | 14.4 | 3.2 | 48.9 | 5.9 | 26.9 | 2.2 | 0 | 87.1 |
| repeated pinch zoom | 08A | 14.1 | 3.2 | 48.4 | 5.9 | 26.9 | 2.7 | 0 | 87 |
| day and night chosen in the settings, back after 0.5 s | 08C | 13.1 | 1.6 | 48.4 | 5.9 | 19.3 | 1.8 | 0 | 76.9 |
| day and night chosen in the settings, back after 0.5 s | 08A | 12.9 | 1.6 | 53.4 | 5.9 | 19.3 | 1.8 | 0 | 82 |
| dusk running by in 20 s | 08C | 15.4 | 3.2 | 52.3 | 5.9 | 19.3 | 2.7 | 0 | 83.4 |
| dusk running by in 20 s | 08A | 14.4 | 3.2 | 52.9 | 5.9 | 19.3 | 2.7 | 0 | 84 |
| all five looks one after the other | 08C | 14.1 | 1.6 | 40.5 | 5.9 | 13.8 | 0.6 | 0 | 62.4 |
| all five looks one after the other | 08A | 14.1 | 1.6 | 47.3 | 5.9 | 13.8 | 0.6 | 0 | 69.1 |
| all three buildings converted at once | 08C | 12.6 | 1.6 | 37.1 | 5.9 | 13.8 | 1.2 | 0 | 59.6 |
| all three buildings converted at once | 08A | 12.5 | 1.6 | 38.3 | 5.9 | 13.8 | 1.2 | 0 | 60.7 |
| extended exploration | 08C | 17.5 | 3.2 | 48.9 | 5.9 | 18.7 | 0 | 0 | 76.7 |
| extended exploration | 08A | 17.1 | 3.2 | 48.9 | 5.9 | 18.7 | 0 | 0 | 76.7 |
| load, start of the factory, lowland | 08C | 15.3 | 1.6 | 34.3 | 5.9 | 27.4 | 1.8 | 0.3 | 71.3 |
| fast camera movement, lowland | 08C | 19.4 | 3.2 | 49.5 | 5.9 | 26.9 | 0 | 0.6 | 86.2 |
| repeated pinch zoom, lowland | 08C | 18.3 | 3.2 | 48.4 | 5.9 | 26.9 | 2.7 | 0.5 | 87.5 |
| day and night chosen in the settings, back after 0.5 s, lowland | 08C | 16.7 | 1.6 | 48.9 | 5.9 | 19.3 | 1.8 | 0.3 | 77.8 |
| dusk running by in 20 s, lowland | 08C | 20.8 | 3.2 | 52.3 | 5.9 | 19.3 | 2.7 | 0.5 | 83.9 |
| densest lowland, 100 % | 08C | 18.6 | 3.2 | 41.6 | 2.9 | 18.7 | 0 | 0.5 | 66.9 |
| densest lowland, 300 % | 08C | 18.3 | 3.2 | 48.4 | 2.9 | 26.9 | 0 | 3.5 | 84.9 |
| extended exploration, lowland | 08C | 22 | 3.2 | 48.9 | 5.9 | 18.7 | 0 | 0.3 | 77 |
| five changes of the landscape with real taps | 08C | 19.4 | 1.6 | 14.1 | 2.9 | 18.7 | 1.8 | 0.3 | 39.4 |
| 30 changes of the landscape in a row, full screen | 08C | 22 | 3.2 | 19.7 | 2.9 | 24.8 | 0 | 1.3 | 52 |

## The stalls of 155 to 212 ms

- **Change of light.** The ground, the mine and the buildings were painted anew in the same picture: 250 ms in 08A when day or night is chosen. Now all prepared pictures share one time allowance per frame (`K.work`, D-072) and the light is painted in small steps under the settings (D-073): 50 ms. Who is back at the factory within about half a second on a slow device still gets one long picture (about 0.9 s at a quarter of the speed, as in 08A); the alternative was a dark factory for 3 to 10 s.
- **A measuring fault.** The "155 ms" of `measure.cjs` (K-079) is the first `getImageData` of that script and is not seen by a player.
- **Dusk** running by: 67 pictures over 50 ms in 08A, 2 to 9 now.
- What is left: single pictures of 50 to 67 ms in the lowland while the camera moves fast (K-104).

The price: after a big zoom step the picture is sharp after about 530 instead of 450 ms (D-072).

**Correction (ALPHA 09A, 2026-12-31):** the rows "stages" and "all three buildings converted at once" did not measure a real conversion: the page sends the counts of the save four times a second and took them back. `alpha09/measure09a.cjs` measures this page again.
