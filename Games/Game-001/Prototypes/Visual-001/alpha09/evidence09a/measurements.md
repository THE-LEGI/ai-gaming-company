# ALPHA 09A: measurements

Desktop computer, headless Chromium, software drawing, 412x915 at device factor 2. **This is not a phone.** One run per cell unless said otherwise. Raw lines: `measure09a.jsonl`. Script: `alpha09/measure09a.cjs`.

Columns: 08C baseline page, 09A with dynamic details off (default), 09A with dynamic details on.

## Intervals between pictures, ms (median / p95 / longest)

| Row | 08C | 09A | 09A, details on |
|---|---|---|---|
| normal | 16.7 / 16.7 / 17 | 16.7 / 16.8 / 17 | 16.7 / 16.8 / 33 |
| inspect | 16.7 / 16.8 / 33 | 16.7 / 16.8 / 33 | 16.7 / 16.8 / 33 |
| mixed | 16.7 / 16.7 / 17 | 16.7 / 16.7 / 17 | 16.7 / 16.7 / 17 |
| stages3 | 16.7 / 33.3 / 50 | 16.7 / 33.3 / 50 | 16.7 / 33.3 / 50 |
| convert | 16.7 / 33.3 / 33 | 16.7 / 33.3 / 50 | 16.7 / 33.3 / 33 |
| night | 16.7 / 33.4 / 50 | 16.7 / 33.4 / 50 | 16.7 / 33.4 / 50 |
| pan | 16.7 / 33.3 / 67 | 16.7 / 49.9 / 67 | 16.7 / 33.3 / 67 |
| pinch | 16.7 / 33.4 / 50 | 16.7 / 33.4 / 50 | 16.7 / 33.4 / 50 |
| explore | 16.7 / 16.8 / 17 | 16.7 / 16.8 / 33 | 16.7 / 16.8 / 17 |
| pan:lowland | 16.7 / 33.4 / 50 | 16.7 / 50 / 67 | 16.7 / 50 / 83 |
| night:lowland | 16.7 / 33.4 / 100 | 16.7 / 33.4 / 83 | 16.7 / 33.4 / 100 |

## First playable picture, ms

| Row | 08C | 09A | 09A, details on |
|---|---|---|---|
| load | 1741 | 1801 | 1936 |
| load:lowland | 2060 | 2002 | 2126 |

## Memory after the row, MiB (picture memory / JavaScript heap)

| Row | 08C | 09A | 09A, details on |
|---|---|---|---|
| load | 69.2 / 11.7 | 69.2 / 12.2 | 68.7 / 12.8 |
| normal | 60.5 / 13.4 | 60.5 / 13.8 | 66.7 / 14 |
| inspect | 87.1 / 13.2 | 84.7 / 16.4 | 80.4 / 16.5 |
| mixed | 56.5 / 13 | 56.5 / 13.6 | 57.7 / 14.6 |
| stages3 | 76.9 / 14 | 76.9 / 14.6 | 65.1 / 15.2 |
| convert | 69.4 / 12.8 | 69.4 / 13.3 | 62.1 / 13.7 |
| night | 76.9 / 14.1 | 76.9 / 14.7 | 66.8 / 14.7 |
| pan | 85.5 / 14.7 | 85 / 17.1 | 83.5 / 17.3 |
| pinch | 87.6 / 14.4 | 87.6 / 15 | 72.9 / 15.4 |
| explore | 79.4 / 12.8 | 79.4 / 14.3 | 65.9 / 14.5 |
| load:lowland | 71.3 / 16.1 | 71.3 / 16.2 | 70.7 / 16.7 |
| pan:lowland | 85.6 / 19.5 | 86 / 21.2 | 84.2 / 21.6 |
| night:lowland | 77.8 / 16.8 | 77.8 / 17.3 | 67.2 / 17.6 |

## Panning, repeated (raw lines: `measure09a-repeats.jsonl`)

Median / p95 / longest ms, pictures over 50 ms, pictures drawn in the same 12 s path. Three runs each.

| Row | Page | Run 1 | Run 2 | Run 3 |
|---|---|---|---|---|
| pan | 08C | 16.7/33.4/50, 1, 634 | 16.7/33.3/50, 0, 662 | 16.7/33.3/50, 0, 651 |
| pan | 09A | 16.7/33.4/50, 5, 578 | 16.7/33.4/67, 3, 608 | 16.7/33.3/50, 2, 656 |
| pan:lowland | 08C | 16.7/33.4/50, 0, 545 | 16.7/33.4/50, 1, 602 | 16.7/33.3/50, 0, 645 |
| pan:lowland | 09A | 16.7/50/100, 19, 478 | 16.7/33.4/83, 4, 577 | 16.7/33.4/67, 5, 597 |
| pan:lowland | 09A, furnace held closed (diagnosis) | 16.7/33.4/67, 3, 580 | 16.7/33.4/50, 1, 626 | 16.7/33.4/50, 2, 625 |
| pan:lowland | 09A, same session as the line above | 16.7/49.9/83, 6, 542 | 16.7/50/83, 14, 552 | 16.7/33.4/83, 4, 603 |

**Reading:** swiping at 200 % across the factory is slower in 09A. With the furnace held closed the values are close to 08C, so most of the difference comes from the furnace opening and closing under a moving view (during the fade it is painted twice, K-112). See K-118.

## What these numbers do not show
A phone, a slower processor, the graphics chip of a browser with hardware drawing, heat over long play.
