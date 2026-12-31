# Measurements

Chromium without a graphics card on a shared machine, 360 × 740, STANDARD. **No statement about any phone.** `tests/sharp.cjs`: the same scene, seed, light and camera path for three versions: original (Alpha 08D.1), 09B (`c1e7b80`), 09B.1. Every value is the median of three fresh pages, the versions in turns, one at a time; every move starts without kept pictures of its target size. Sharp = blocks of 30 pixels that differ from the finished picture by less than one step in 255. Single differences up to about 60 ms or 5 ms per frame are noise.

**Correction to 09B:** "5 frames in the original against 21 to 25" was a mistake of the test (README.md).

## When it is sharp after the fingers have left, ms (frames)

| | point of attention: original / 09B / 09B.1 | whole view: original / 09B / 09B.1 |
|---|---|---|
| alpine, slow in | 213 (12) / 268 (14) / 169 (8) | 354 (19) / 531 (29) / 369 (18) |
| alpine, slow out | 232 (11) / 361 (15) / 251 (10) | 436 (21) / 670 (28) / 475 (20) |
| alpine, fast in | 197 (11) / 402 (20) / 199 (9) | 371 (20) / 621 (32) / 353 (17) |
| alpine, fast out | 232 (12) / 437 (16) / 248 (10) | 485 (22) / 704 (27) / 475 (20) |
| alpine, reversal | 228 (12) / 364 (15) / 258 (12) | 369 (18) / 553 (25) / 358 (18) |
| alpine, pinches | 164 (9) / 311 (15) / 195 (9) | 405 (21) / 571 (30) / 421 (20) |
| alpine, off centre | 199 (11) / 358 (18) / 178 (8) | 303 (16) / 446 (24) / 307 (15) |
| lowland, slow in | 155 (9) / 272 (14) / 187 (9) | 379 (21) / 548 (30) / 385 (19) |
| lowland, slow out | 226 (10) / 325 (12) / 222 (9) | 441 (19) / 656 (25) / 469 (20) |
| lowland, fast in | 155 (9) / 272 (15) / 183 (9) | 354 (20) / 497 (28) / 349 (18) |
| lowland, fast out | 224 (10) / 317 (12) / 216 (8) | 442 (19) / 657 (24) / 466 (19) |
| lowland, reversal | 187 (10) / 288 (15) / 224 (10) | 301 (16) / 448 (23) / 327 (16) |
| lowland, pinches | 175 (10) / 386 (17) / 230 (11) | 266 (15) / 486 (23) / 297 (15) |
| lowland, off centre | 167 (10) / 259 (15) / 169 (8) | 254 (15) / 361 (21) / 287 (14) |
| arid, slow in | 156 (9) / 220 (13) / 181 (9) | 310 (18) / 476 (28) / 327 (17) |
| arid, slow out | 228 (12) / 284 (15) / 191 (9) | 352 (20) / 475 (25) / 294 (15) |
| arid, fast in | 150 (9) / 270 (16) / 178 (9) | 324 (19) / 470 (28) / 300 (16) |
| arid, fast out | 170 (10) / 276 (14) / 198 (9) | 310 (18) / 488 (25) / 341 (17) |
| arid, reversal | 136 (8) / 266 (15) / 188 (9) | 289 (17) / 411 (23) / 271 (14) |
| arid, pinches | 150 (9) / 285 (17) / 170 (9) | 267 (16) / 369 (22) / 234 (13) |
| arid, off centre | 168 (10) / 333 (20) / 145 (7) | 235 (14) / 400 (24) / 265 (14) |

Panning while it refines and travelling to a building: sharp at the end of the movement in the original and in 09B.1; 09B needed 262 ms more at the building (alpine).

## Where the time goes (alpine and lowland)

| | waiting before the first tile | painting work for the view | last tile exists | until it is opaque and sharp |
|---|---|---|---|---|
| alpine, slow in, original | 84 | 104 | 382 | 354 |
| alpine, slow in, 09B | 89 | 99 | 463 | 531 |
| alpine, slow in, 09B.1 | 20 | 97 | 305 | 369 |
| alpine, slow out, original | 86 | 115 | 424 | 436 |
| alpine, slow out, 09B | 81 | 117 | 506 | 670 |
| alpine, slow out, 09B.1 | 18 | 117 | 375 | 475 |
| alpine, fast in, original | 84 | 114 | 411 | 371 |
| alpine, fast in, 09B | 185 | 95 | 553 | 621 |
| alpine, fast in, 09B.1 | 34 | 85 | 279 | 353 |
| alpine, fast out, original | 88 | 121 | 473 | 485 |
| alpine, fast out, 09B | 125 | 109 | 561 | 704 |
| alpine, fast out, 09B.1 | 20 | 115 | 369 | 475 |
| lowland, slow in, original | 84 | 104 | 367 | 379 |
| lowland, slow in, 09B | 88 | 96 | 433 | 548 |
| lowland, slow in, 09B.1 | 34 | 97 | 287 | 385 |
| lowland, slow out, original | 85 | 115 | 426 | 441 |
| lowland, slow out, 09B | 82 | 111 | 500 | 656 |
| lowland, slow out, 09B.1 | 20 | 113 | 361 | 469 |
| lowland, fast in, original | 84 | 91 | 340 | 354 |
| lowland, fast in, 09B | 84 | 83 | 382 | 497 |
| lowland, fast in, 09B.1 | 34 | 75 | 266 | 349 |
| lowland, fast out, original | 82 | 113 | 429 | 442 |
| lowland, fast out, 09B | 80 | 112 | 501 | 657 |
| lowland, fast out, 09B.1 | 19 | 104 | 353 | 466 |

(The original shows a tile at once; "sharp" can come before "last tile exists" when that tile hardly differs from what was there.)

Causes in 09B, each measured: waiting 84 to 90 ms for calm, up to 154 when the small copy of the country was being renewed; 5 ms per frame for painting, 3 while something faded; every tile fading for 160 ms; two half-finished sizes pushing out the complete one.

## Jumps: pixels that change strongly from one frame to the next while the camera stands

| | original | 09B | 09B.1 |
|---|---|---|---|
| alpine, slow in | 4584 | 36 | 136 |
| alpine, slow out | 18592 | 6954 | 252 |
| alpine, fast in | 4586 | 78 | 172 |
| alpine, fast out | 18612 | 308 | 258 |
| alpine, reversal | 2364 | 68 | 64 |
| alpine, pinches | 3564 | 8 | 132 |
| alpine, off centre | 2564 | 4 | 26 |
| lowland, slow in | 3402 | 4 | 172 |
| lowland, slow out | 12632 | 298 | 264 |
| lowland, fast in | 3404 | 2 | 182 |
| lowland, fast out | 12628 | 254 | 260 |
| lowland, reversal | 1390 | 0 | 16 |
| lowland, pinches | 3308 | 6 | 228 |
| lowland, off centre | 2434 | 0 | 6 |
| arid, slow in | 4738 | 0 | 14 |
| arid, slow out | 13142 | 438 | 68 |
| arid, fast in | 4736 | 0 | 0 |
| arid, fast out | 13144 | 412 | 412 |
| arid, reversal | 1932 | 24 | 24 |
| arid, pinches | 3638 | 0 | 0 |
| arid, off centre | 1544 | 0 | 0 |

Of 399,600 pixels. 09B.1 jumps a little more than 09B in most places because its changes are shorter, and much less where 09B let the coarse copy through.

## Frame times, ms: median / p95 / longest

| | while moving: original | 09B | 09B.1 | the 30 frames after: original | 09B | 09B.1 |
|---|---|---|---|---|---|---|
| alpine, slow in | 9.4 / 15.4 / 19 | 10.2 / 15.7 / 24.5 | 9.8 / 15.4 / 23.7 | 12.5 / 24.5 / 24.6 | 16.2 / 24.9 / 26.4 | 10.9 / 26.4 / 27.6 |
| alpine, slow out | 12.7 / 17.2 / 21.4 | 13.3 / 18.6 / 46.7 | 14.3 / 18 / 28.7 | 19 / 30.5 / 34.1 | 22.8 / 34.9 / 40.4 | 22.5 / 38.9 / 41.4 |
| alpine, fast in | 10.2 / 16.3 / 16.3 | 12.6 / 54.2 / 54.2 | 10.5 / 15.7 / 15.7 | 13.1 / 24.3 / 25.9 | 13.9 / 29.6 / 46.2 | 13.8 / 32.6 / 37 |
| alpine, fast out | 14.5 / 20 / 20 | 16.6 / 21.9 / 21.9 | 15.4 / 21.1 / 21.1 | 19.4 / 31.1 / 34 | 23 / 41.7 / 56.9 | 19.6 / 35.6 / 36.5 |
| alpine, reversal | 9.1 / 13.9 / 14.3 | 10.6 / 16 / 60.5 | 9.2 / 14.1 / 15.3 | 16 / 28.5 / 29.4 | 17.9 / 32.9 / 47.7 | 15.4 / 27.3 / 29.5 |
| alpine, pinches | 10.3 / 14.3 / 17.1 | 9.6 / 15.5 / 61.3 | 10 / 13.8 / 16 | 12.9 / 23.8 / 25 | 14 / 23.8 / 44.5 | 16.4 / 27.4 / 39.5 |
| alpine, off centre | 13 / 14.9 / 15.4 | 12.1 / 17.5 / 56.7 | 11.8 / 15.5 / 26.4 | 17.2 / 22.2 / 28.8 | 17.2 / 26.5 / 28.8 | 18 / 28.8 / 30.1 |
| alpine, pan after | 12.3 / 22 / 23.3 | 12.8 / 25.6 / 57.7 | 13.2 / 25.4 / 27.3 | 6.4 / 7.6 / 7.8 | 5.9 / 7 / 7.8 | 6.9 / 7.8 / 9 |
| alpine, building | 20.7 / 31.3 / 33.3 | 20.1 / 52 / 65.2 | 20.8 / 30 / 30.2 | 5 / 8 / 8.3 | 7.8 / 20.8 / 20.9 | 5 / 21.7 / 22.8 |
| lowland, slow in | 12.5 / 16.4 / 21.2 | 11.7 / 15.1 / 21.1 | 11.6 / 15 / 23.1 | 13.4 / 21.9 / 23.8 | 16.5 / 25.2 / 26.7 | 9.9 / 25.9 / 26.5 |
| lowland, slow out | 14.6 / 18.1 / 21.4 | 14.4 / 19.2 / 84.3 | 15.7 / 19.4 / 26.7 | 19.8 / 30.4 / 35.9 | 23.5 / 38.4 / 43 | 18.8 / 34.8 / 37.6 |
| lowland, fast in | 12.6 / 15.3 / 15.3 | 13.2 / 17.3 / 17.3 | 12.1 / 15.5 / 15.5 | 13.2 / 21.1 / 24.1 | 13.7 / 22.3 / 23 | 12.2 / 25.8 / 27.5 |
| lowland, fast out | 16.5 / 23.1 / 23.1 | 15.5 / 83.5 / 83.5 | 15.3 / 21.9 / 21.9 | 21 / 32.4 / 37.2 | 23.8 / 36.2 / 39.5 | 20 / 34.8 / 42.9 |
| lowland, reversal | 13 / 16.6 / 17.5 | 13.6 / 17.3 / 18.6 | 12.7 / 17.2 / 17.9 | 16.5 / 25.2 / 27.4 | 17.5 / 26.4 / 28.3 | 15.4 / 26.8 / 33.5 |
| lowland, pinches | 12.3 / 16.8 / 20.6 | 11.8 / 14.8 / 17.3 | 12.1 / 15.1 / 16.5 | 13.4 / 20.8 / 22.3 | 14.5 / 24.7 / 81 | 13.6 / 26.1 / 27.8 |
| lowland, off centre | 9.5 / 14.4 / 15.6 | 9.8 / 16.1 / 18.4 | 10.4 / 16.1 / 30.3 | 13 / 17.7 / 19.2 | 13.5 / 18.8 / 21.2 | 12.5 / 29.6 / 31.1 |
| lowland, pan after | 10.9 / 16.8 / 20.8 | 12.3 / 23.9 / 80.7 | 11.8 / 19.9 / 24.9 | 3.8 / 4.5 / 4.7 | 4.4 / 4.9 / 5.5 | 4.3 / 4.9 / 5.7 |
| lowland, building | 20 / 28.4 / 29.6 | 19.4 / 31.9 / 90 | 20.1 / 27.9 / 30 | 3.7 / 6.5 / 6.8 | 3.8 / 7.1 / 8.3 | 3.8 / 6.5 / 7.2 |
| arid, slow in | 7.6 / 11.5 / 16.7 | 7.2 / 9.9 / 14.4 | 6.9 / 10.6 / 13.8 | 11.4 / 17 / 20.2 | 13.6 / 17.8 / 18.7 | 8.1 / 24.2 / 26.7 |
| arid, slow out | 8 / 11.7 / 15.4 | 9.1 / 17.3 / 53.7 | 9.9 / 16.5 / 24.6 | 14.7 / 20.6 / 22.4 | 16.9 / 22.7 / 25.4 | 11.4 / 25.3 / 29.1 |
| arid, fast in | 7.3 / 9.2 / 9.2 | 7.2 / 11.4 / 11.4 | 6.6 / 8.3 / 8.3 | 12.3 / 17 / 20.4 | 12.5 / 17.1 / 18.8 | 6.4 / 23.6 / 25.3 |
| arid, fast out | 9.8 / 14.2 / 14.2 | 10.2 / 56.1 / 56.1 | 9.9 / 14.8 / 14.8 | 13.8 / 18.7 / 20.5 | 17.9 / 26.8 / 28.3 | 14.1 / 27.3 / 27.5 |
| arid, reversal | 8.2 / 11.6 / 14.3 | 7.7 / 11.7 / 44.9 | 6.8 / 10.1 / 11 | 11.9 / 18.1 / 19.2 | 13.2 / 19.7 / 21.9 | 8.6 / 24.6 / 27.6 |
| arid, pinches | 7.6 / 8.9 / 10.1 | 5.6 / 6.9 / 8.1 | 5.7 / 6.9 / 8.3 | 11.9 / 15.9 / 18.7 | 11.6 / 16.6 / 18.8 | 10.9 / 22.4 / 27 |
| arid, off centre | 5.9 / 9.5 / 10.2 | 6.1 / 10.1 / 10.2 | 5.9 / 8.9 / 9.5 | 10.8 / 14.7 / 17.9 | 11.5 / 15.9 / 17.1 | 10.5 / 22.5 / 26.5 |
| arid, pan after | 7.8 / 14.3 / 17.9 | 8.2 / 17.3 / 61.6 | 7.7 / 15.3 / 16.4 | 3.9 / 4.2 / 5.1 | 3.9 / 4.1 / 4.5 | 3.4 / 3.8 / 3.9 |
| arid, building | 15.7 / 19.7 / 23.5 | 15.1 / 24.2 / 62.2 | 13.6 / 19.4 / 23.2 | 3.1 / 4.5 / 5.3 | 3.1 / 5.8 / 9.2 | 2.9 / 4 / 4.8 |

## Work thrown away and kept pictures

| | cancelled 09B / 09B.1 | work for sizes not shown, ms, 09B / 09B.1 | peak MB: original / 09B / 09B.1 |
|---|---|---|---|
| alpine, slow in | 1 / 1 | 18 / 14 | 38.4 / 43.6 / 48.2 |
| alpine, slow out | 3 / 2 | 23 / 41 | 34 / 54.9 / 55 |
| alpine, fast in | 0 / 0 | 0 / 0 | 34 / 53.7 / 48.8 |
| alpine, fast out | 0 / 0 | 0 / 0 | 34 / 54.9 / 52.7 |
| alpine, reversal | 1 / 0 | 1 / 0 | 31.2 / 50.9 / 48.2 |
| alpine, pinches | 0 / 0 | 0 / 0 | 34 / 53.7 / 48.2 |
| alpine, off centre | 0 / 0 | 0 / 0 | 39.1 / 54.9 / 48.8 |
| lowland, slow in | 1 / 1 | 12 / 10 | 37.8 / 43 / 48.2 |
| lowland, slow out | 2 / 2 | 12 / 33 | 33.4 / 55.4 / 55.5 |
| lowland, fast in | 0 / 0 | 0 / 0 | 33.4 / 52.6 / 49.3 |
| lowland, fast out | 1 / 0 | 1 / 0 | 33.4 / 54.9 / 55 |
| lowland, reversal | 0 / 0 | 0 / 0 | 30.1 / 49.2 / 48.2 |
| lowland, pinches | 1 / 0 | 2 / 0 | 39.1 / 55.4 / 48.8 |
| lowland, off centre | 1 / 0 | 1 / 0 | 37.9 / 55.4 / 48.8 |
| arid, slow in | 1 / 1 | 43 / 40 | 31.6 / 39.7 / 46.5 |
| arid, slow out | 2 / 2 | 62 / 120 | 28.4 / 48.7 / 55 |
| arid, fast in | 1 / 0 | 3 / 0 | 28.4 / 43 / 47.7 |
| arid, fast out | 1 / 1 | 2 / 4 | 28.4 / 43 / 47.7 |
| arid, reversal | 1 / 1 | 12 / 3 | 25.6 / 41.4 / 47.1 |
| arid, pinches | 1 / 1 | 8 / 1 | 32.3 / 47 / 47 |
| arid, off centre | 0 / 0 | 0 / 0 | 30.6 / 45.3 / 46 |

The original paints nothing while zooming and so throws nothing away.

## Other qualities and a slow device (alpine)

LOW and the slowed run: one run each. HIGH: median of three.

| | point of attention, ms: original / 09B / 09B.1 | whole view, ms | jumps | after: p95 | peak MB |
|---|---|---|---|---|---|
| LOW, slow in | 255 / 342 / 170 | 393 / 493 / 236 | 5402 / 52 / 612 | 20.7 / 19.6 / 24.1 | 35 / 34.6 / 37.7 |
| LOW, slow out | 280 / 691 / 222 | 486 / 935 / 345 | 12218 / 138 / 536 | 21.7 / 47.1 / 35.7 | 30.6 / 27.3 / 27.5 |
| LOW, fast in | 221 / 338 / 177 | 392 / 488 / 278 | 5414 / 34 / 614 | 20.3 / 18.1 / 25.8 | 30.6 / 26.2 / 30.3 |
| LOW, fast out | 295 / 729 / 274 | 502 / 1014 / 341 | 12224 / 104 / 530 | 22 / 52.4 / 32.2 | 30.6 / 27.3 / 27.5 |
| HIGH, slow in | 213 / 298 / 245 | 574 / 721 / 552 | 5118 / 40 / 84 | 37.4 / 31.3 / 35.4 | 52.4 / 55.4 / 54.1 |
| HIGH, slow out | 403 / 588 / 505 | 911 / 1222 / 954 | 32266 / 972 / 192 | 40.9 / 52.7 / 48.1 | 43 / 58.8 / 65.9 |
| HIGH, fast in | 195 / 329 / 269 | 474 / 750 / 599 | 5092 / 86 / 76 | 27.4 / 36.3 / 35.9 | 43 / 55.4 / 62.6 |
| HIGH, fast out | 326 / 692 / 508 | 867 / 1285 / 1059 | 32270 / 972 / 204 | 39.9 / 57.3 / 47.2 | 43 / 58.8 / 65.9 |
| STANDARD, four times slowed, slow in | 683 / 753 / 461 | 1574 / 1700 / 1556 | 4584 / 4520 / 128 | 80.4 / 72.4 / 66.4 | 38.4 / 42.5 / 47.1 |
| STANDARD, four times slowed, slow out | 678 / 2821 / 1044 | 1734 / 4229 / 2122 | 18592 / 3012 / 254 | 104 / 225.6 / 125.2 | 34 / 54.9 / 52.7 |
| STANDARD, four times slowed, fast in | 685 / 2341 / 605 | 1585 / 3366 / 1548 | 4586 / 4730 / 128 | 76.4 / 48 / 79.2 | 34 / 32.9 / 39.8 |
| STANDARD, four times slowed, fast out | 920 / 3640 / 1147 | 2129 / 5506 / 2228 | 18612 / 3276 / 252 | 124 / 230.4 / 126 | 34 / 35.2 / 39.8 |

## What each part brings (single runs, alpine, before the last corrections)

| Switched off | Effect |
|---|---|
| `quiet` 90 instead of 34 | whole view 20 to 70 ms later, point of attention 35 to 70 ms later |
| `ahead` (painting ahead) | jumps 2 to 3 times as large (48 -> 170, 214 -> 538, 146 -> 474); times the same; 20 to 60 ms of work saved |
| `focus` | off the middle: point of attention 266 to 295 instead of 196 to 209 ms; elsewhere within the noise |
| `hold` | up to about 80 ms later after a quick zoom out, 5 MB less; elsewhere within the noise |
| `really` | one frame of 54 to 77 ms in the middle of a quick zoom out (lowland, arid) instead of 12 to 20 |

## Memory over six rounds: six gestures broken off and turned round, zooming, travelling, changing the quality

Estimate = counted by the ground itself; counted = all canvases of the page, width × height × 4; heap = JavaScript after a collection.

| | peak estimate / counted, MB | estimate after each round | heap first -> last |
|---|---|---|---|
| alpine STANDARD original | 44.6 / 79.4 | 41.2, 43.4, 44.6, 41.2, 41.2, 41.2 | 15.7 -> 16.8 |
| alpine STANDARD 09B | 57.1 / 81.3 | 44.2, 57.1, 57.1, 51.5, 54.9, 54.9 | 16.1 -> 17.4 |
| alpine STANDARD 09B.1 | 52.8 / 86 | 51.6, 51.6, 51.6, 43.8, 52.8, 52.8 | 16.4 -> 17.4 |
| lowland HIGH original | 52.4 / 88.2 | 41.2, 52.4, 52.4, 41.2, 52.4, 52.4 | 16.1 -> 17.3 |
| lowland HIGH 09B | 63.3 / 91.7 | 44.2, 55.4, 59.9, 44.2, 55.4, 60.5 | 16.4 -> 17.7 |
| lowland HIGH 09B.1 | 69.3 / 89.3 | 53.6, 53.6, 53.6, 53.6, 53.6, 53.6 | 16.5 -> 17.8 |
| lowland LOW original | 35.6 / 44.9 | 22.1, 32.2, 35.6, 35.6, 35.6, 35.6 | 15.5 -> 16.9 |
| lowland LOW 09B | 28.4 / 42.5 | 27.3, 28.4, 28.4, 28.4, 28.4, 28.4 | 15.9 -> 17.1 |
| lowland LOW 09B.1 | 36.1 / 46.8 | 33.9, 33.9, 33.9, 36.1, 36.1, 36.7 | 16 -> 17.3 |
| lowland STANDARD original | 48.5 / 79 | 40.6, 47.4, 48.5, 40.6, 47.4, 48.5 | 16 -> 17.5 |
| lowland STANDARD 09B | 61 / 83.1 | 44.2, 61, 59.9, 44.2, 59.9, 59.9 | 16.3 -> 17.6 |
| lowland STANDARD 09B.1 | 53.9 / 86 | 52.8, 53.9, 53.9, 53.9, 53.9, 53.9 | 16.6 -> 17.8 |

Nothing grows from round to round beyond the limit; `dispose()` gives everything back (0 MB). The heap rises by 1 to 2 MB in all three versions, so not because of EFLOD. The extra of STANDARD and HIGH: more sizes kept side by side for blending, the larger small copy of the country (1 to 4 MB) and the sheet held while something arrives (`buffers`, given back at the end). The limit is now 72 instead of 84 kept pictures in both.

## AUTO, step by step (09B, alpine, 170 %)

| Step | frame, ms (two runs) | whole view anew, ms | plants in the wind | MB |
|---|---|---|---|---|
| 0 | 7 / 6.3 | 271 / 185 | 30 | 34 |
| 1 | 5.3 / 6.2 | 178 / 181 | 30 | 34 |
| 2 | 5.8 / 5.8 | 187 / 178 | 20 | 34 |
| 3 | 5.7 / 5.3 | 185 / 181 | 13 | 34 |
| 4 | 5.9 / 5.6 | 172 / 172 | 13 | 34 |
| 5 | 10.3 / 10.3 | 148 / 176 | 0 | 23.9 |

Here the steps 1 to 4 bring next to nothing, and step 5 is **slower** in this renderer without a graphics card, because enlarging costs more than copying; it saves 10 MB. The mechanism works (tests), its use has to be shown on a phone. Until then AUTO should not be offered.

## Leaving out hidden things (09B)

| | things | wholly hidden |
|---|---|---|
| lowland | 4151 | 5 (0.12 %) |
| alpine | 4622 | 3 (0.06 %) |
| arid | 2879 | 1 (0.03 %) |

Counted generously, without windows and gaps. Not worth building.

Frame times of 09B in four screen sizes and four times slowed: `tests/reports/speed-*.json`, tables in the PERFORMANCE.md of `c1e7b80`.
