# Measurements

Chromium without a graphics card on a shared machine, quality STANDARD, pixel density 2 (picture 1.5), one run at a time, two pages per version in turns. **No statement about any phone.** Single differences up to about 4 ms (four times slowed: about 20 ms) are noise: alpine at rest shows +3.9 although nothing different is painted there; the longest frames differ from run to run.

## In short

- **The gain is what one sees, not speed.** Pixels that jump from one frame to the next after a zoom fall by 66–100 % (table below).
- At rest, while zooming and while travelling: no difference beyond the noise in most places. Exceptions: arid is slower while zooming out (+2.8) and has longer single frames while travelling (p95 4.5 -> 14).
- **Worse:** in the half second after zooming out frames are longer (normal speed: median +2.1 to +8.5 ms, in all six cases; four times slowed it is lost in the noise), because two pictures are laid over each other. After a slow zoom in the final sharp picture is there after 21–25 instead of 5 frames; until then a slightly enlarged, finer one than before is shown. 1 to 4 MB more for the small copy of the country; at the peak 1 to 11 MB more in STANDARD and HIGH, 7 MB less in LOW.
- **No gain:** the grid asks 19 to 44 times fewer things, but painting a tile anew takes as long as before; asking was never what cost time.

## Jumps after zooming

Pixels that change strongly from one frame to the next while the camera already stands (largest value; each value from one run, repeated runs differ by some tens of pixels).

| | before | after |
|---|---|---|
| alpine, slow in | 555 | 8 |
| alpine, slow out | 191 | 64 |
| alpine, fast in | 1947 | 16 |
| alpine, fast out | 191 | 2 |
| arid, slow in | 680 | 1 |
| arid, slow out | 195 | 29 |
| arid, fast in | 1848 | 0 |
| arid, fast out | 195 | 31 |
| lowland, slow in | 361 | 5 |
| lowland, slow out | 59 | 8 |
| lowland, fast in | 1380 | 3 |
| lowland, fast out | 59 | 11 |

## Frame times in ms, normal speed (last column: change of the median)

| | before: median / p95 / p99 / longest | after | |
|---|---|---|---|
| **lowland 320x568** | | | |
| at rest | 9.6 / 15.8 / 17.3 / 17.3 | 9.5 / 12.8 / 15.9 / 15.9 | -0.1 |
| zooming in | 12.9 / 21.5 / 24.2 / 29.5 | 12 / 17.3 / 23.7 / 23.7 | -0.9 |
| just after it | 14.7 / 23.4 / 26.1 / 26.1 | 12.5 / 21.8 / 26.5 / 26.5 | -2.2 |
| zooming out | 14.9 / 29.5 / 30.6 / 33.7 | 12.8 / 22.3 / 25.3 / 26.2 | -2.1 |
| just after it | 9.1 / 19.4 / 23.6 / 23.6 | 13.6 / 20.1 / 36.1 / 36.1 | +4.5 |
| travelling | 7.2 / 17.1 / 30.4 / 31.2 | 6.8 / 19 / 28.9 / 31.9 | -0.4 |
| **lowland 360x640** | | | |
| at rest | 10 / 15.1 / 17.3 / 17.3 | 10.3 / 14.1 / 22.1 / 22.1 | +0.3 |
| zooming in | 13.4 / 23.5 / 25.5 / 28.6 | 12.2 / 18 / 28.5 / 30.5 | -1.2 |
| just after it | 14.3 / 21.9 / 22.7 / 22.7 | 13.8 / 21.5 / 23.1 / 23.1 | -0.5 |
| zooming out | 15 / 21.9 / 33.4 / 35.7 | 15 / 22.3 / 34.9 / 35.1 | +0.0 |
| just after it | 8.4 / 16.9 / 20.3 / 20.3 | 16.9 / 35 / 51.9 / 51.9 | +8.5 |
| travelling | 7.9 / 15.3 / 29.8 / 50.9 | 6.9 / 18.9 / 29.7 / 32.5 | -1.0 |
| **lowland 360x740** | | | |
| at rest | 10.2 / 12.8 / 17.1 / 17.1 | 10.2 / 14.3 / 19.4 / 19.4 | +0.0 |
| zooming in | 12.7 / 18.9 / 26.7 / 32.2 | 12.8 / 20.3 / 24.7 / 28.7 | +0.1 |
| just after it | 13 / 21.7 / 26.2 / 26.2 | 14.5 / 24.4 / 30.8 / 30.8 | +1.5 |
| zooming out | 16.2 / 22.2 / 24 / 24.6 | 15 / 20 / 22.8 / 23.2 | -1.2 |
| just after it | 8.1 / 18.9 / 20.1 / 20.1 | 10.2 / 21.4 / 24.1 / 24.1 | +2.1 |
| travelling | 6.7 / 15.8 / 31.3 / 31.9 | 7.2 / 18.6 / 32.9 / 37.3 | +0.5 |
| **lowland 412x915** | | | |
| at rest | 10.7 / 14.5 / 19.4 / 19.4 | 10.6 / 13.7 / 14.1 / 14.1 | -0.1 |
| zooming in | 16 / 27.3 / 29.7 / 33.7 | 18.1 / 25.1 / 26.8 / 31.9 | +2.1 |
| just after it | 14.7 / 22.5 / 28.8 / 28.8 | 17.1 / 27.2 / 30.1 / 30.1 | +2.4 |
| zooming out | 18.2 / 22.2 / 34 / 39.1 | 17.5 / 23.1 / 26.5 / 32.2 | -0.7 |
| just after it | 9.1 / 22.4 / 27 / 27 | 13.6 / 29.6 / 33.3 / 33.3 | +4.5 |
| travelling | 8.9 / 21.5 / 77.7 / 83.1 | 9.3 / 21.8 / 75.2 / 100.7 | +0.4 |
| **alpine 412x915** | | | |
| at rest | 8.9 / 13.2 / 21.4 / 21.4 | 12.8 / 24.8 / 26.6 / 26.6 | +3.9 |
| zooming in | 11.1 / 18.1 / 19.3 / 20.2 | 13.3 / 19.5 / 23 / 24.8 | +2.2 |
| just after it | 15.2 / 24.8 / 31.2 / 31.2 | 18.1 / 30.4 / 36 / 36 | +2.9 |
| zooming out | 17.1 / 25.5 / 41.9 / 52.7 | 17.8 / 25.3 / 36.3 / 37.7 | +0.7 |
| just after it | 10.1 / 20.9 / 23.2 / 23.2 | 15.2 / 29.3 / 41.5 / 41.5 | +5.1 |
| travelling | 9.7 / 19.2 / 77.8 / 85.4 | 10.8 / 19.8 / 79 / 99.2 | +1.1 |
| **arid 412x915** | | | |
| at rest | 6.3 / 8.7 / 10 / 10 | 6 / 8.1 / 9.7 / 9.7 | -0.3 |
| zooming in | 10.2 / 16.7 / 19.1 / 19.1 | 9.6 / 12.3 / 13.8 / 16.1 | -0.6 |
| just after it | 12.9 / 23.3 / 27.5 / 27.5 | 16.1 / 24.9 / 28 / 28 | +3.2 |
| zooming out | 9.9 / 13.7 / 17.9 / 21.3 | 12.7 / 18.7 / 23.4 / 26.8 | +2.8 |
| just after it | 5 / 13.5 / 17.2 / 17.2 | 7.7 / 22.9 / 23.6 / 23.6 | +2.7 |
| travelling | 3.5 / 4.5 / 6 / 6.6 | 4.9 / 14 / 17.6 / 18.1 | +1.4 |

## Four times slowed

| | before: median / p95 / p99 / longest | after | |
|---|---|---|---|
| **alpine 360x740** | | | |
| at rest | 46 / 53.6 / 97.4 / 97.4 | 50.1 / 82.6 / 110.8 / 110.8 | +4.1 |
| zooming in | 52.6 / 76.9 / 89.1 / 95.9 | 47.5 / 97.8 / 114.2 / 134.5 | -5.1 |
| just after it | 42.1 / 87.4 / 102.7 / 102.7 | 46.8 / 100.3 / 161.8 / 161.8 | +4.7 |
| zooming out | 58.8 / 82.9 / 122.1 / 128.8 | 59.7 / 78.8 / 100.2 / 104.3 | +0.9 |
| just after it | 51.5 / 73.9 / 83 / 83 | 47.6 / 73.1 / 83.3 / 83.3 | -3.9 |
| travelling | 52.1 / 105.9 / 152.7 / 186.4 | 60.1 / 106.6 / 153.6 / 160.6 | +8.0 |
| **lowland 360x740** | | | |
| at rest | 47.4 / 66.2 / 83.3 / 83.3 | 48.7 / 69.6 / 116.4 / 116.4 | +1.3 |
| zooming in | 73.3 / 134.5 / 147.9 / 151.4 | 57 / 80.5 / 102 / 112.7 | -16.3 |
| just after it | 62.3 / 114.9 / 129.7 / 129.7 | 51.4 / 78.1 / 83.9 / 83.9 | -10.9 |
| zooming out | 71.1 / 109.9 / 114.2 / 116.6 | 65.3 / 131.4 / 139.1 / 146.2 | -5.8 |
| just after it | 67.7 / 79.3 / 99.6 / 99.6 | 49.5 / 96.4 / 112.4 / 112.4 | -18.2 |
| travelling | 43.2 / 66.6 / 87.9 / 107.7 | 49.9 / 93.4 / 134.2 / 139.2 | +6.7 |

## Repainting the ground, memory, things asked

| | whole view anew, ms | kept pictures, MB | things asked per tile |
|---|---|---|---|
| lowland 320x568 | 102.7 -> 84.7 | 9.7 -> 13.8 | 2104 -> 92 |
| lowland 360x640 | 113.6 -> 153.8 | 11.9 -> 16 | 2104 -> 78 |
| lowland 360x740 | 107.2 -> 106.7 | 11.9 -> 16 | 2104 -> 71 |
| lowland 412x915 | 162.5 -> 178.2 | 19.8 -> 23.9 | 2104 -> 54 |
| alpine 412x915 | 154.4 -> 167.9 | 16.4 -> 20.5 | 2343 -> 104 |
| arid 412x915 | 112.4 -> 114.1 | 15.9 -> 20 | 1468 -> 33 |
| alpine 360x740 slowed | 867.4 -> 867.2 | 16.4 -> 20.5 | 2340 -> 125 |
| lowland 360x740 slowed | 486.4 -> 399.9 | 11.9 -> 16 | 2104 -> 72 |

## Memory over six rounds of zooming, travelling and changing the quality

Estimate = counted by the ground itself; counted = all canvases of the page, width × height × 4; heap = JavaScript after a collection. What a phone really holds was not measured.

| | peak estimate / counted, MB | estimate after each round | heap first -> last |
|---|---|---|---|
| alpine STANDARD before | 46.3 / 81.7 | 41.2, 43.4, 44.6, 41.2, 41.2, 41.2 | 15.7 -> 16.7 |
| alpine STANDARD after | 54.9 / 81.3 | 44.2, 45.3, 45.3, 51.5, 54.9, 54.9 | 16.2 -> 17.3 |
| lowland HIGH before | 52.4 / 88.2 | 41.2, 52.4, 52.4, 41.2, 51.3, 52.4 | 16 -> 17.3 |
| lowland HIGH after | 63.3 / 91.7 | 44.2, 55.4, 60.5, 58.8, 60.5, 60.5 | 16.3 -> 17.6 |
| lowland LOW before | 35.6 / 44.9 | 22.1, 33.3, 35.6, 35.6, 35.6, 35.6 | 15.4 -> 16.8 |
| lowland LOW after | 28.4 / 41.3 | 26.2, 28.4, 28.4, 28.4, 28.4, 28.4 | 15.9 -> 17 |
| lowland STANDARD before | 49.6 / 80.1 | 40.6, 48.5, 49.6, 40.6, 47.4, 48.5 | 15.9 -> 17.4 |
| lowland STANDARD after | 50.4 / 81.9 | 44.2, 49.8, 49.8, 44.2, 50.4, 50.4 | 16.2 -> 17.6 |

The kept pictures stop growing at their limit (56 or 84) and are all given back by `dispose()` (0 MB). The heap rises by about 1 to 2 MB over the six rounds in **both** versions, so it does not come from EFLOD; why was not looked into.

## AUTO, step by step (alpine, 170 %)

| Step | frame, ms (two runs) | whole view anew, ms | plants in the wind | MB |
|---|---|---|---|---|
| 0 | 7 / 6.3 | 271 / 185 | 30 | 34 |
| 1 | 5.3 / 6.2 | 178 / 181 | 30 | 34 |
| 2 | 5.8 / 5.8 | 187 / 178 | 20 | 34 |
| 3 | 5.7 / 5.3 | 185 / 181 | 13 | 34 |
| 4 | 5.9 / 5.6 | 172 / 172 | 13 | 34 |
| 5 | 10.3 / 10.3 | 148 / 176 | 0 | 23.9 |

Here the steps 1 to 4 bring next to nothing, and step 5 is **slower** in this renderer without a graphics card, because enlarging costs more than copying; it saves 10 MB. The mechanism works (tests), its use has to be shown on a phone. Until then AUTO should not be offered.

## Leaving out hidden things

| | things | wholly hidden |
|---|---|---|
| lowland | 4151 | 5 (0.12 %) |
| alpine | 4622 | 3 (0.06 %) |
| arid | 2879 | 1 (0.03 %) |

Counted generously, without windows and gaps. Not worth building.
