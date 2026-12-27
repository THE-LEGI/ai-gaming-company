# Endless Factory 0.5 – Final economy

Date: 2026-12-27. Based on model D of [the study](../Economy-Study/README.md). All figures are calculations; they do not show that the game is fun.

## Final parameters

- Machine prices are exactly those of model D: base 10 / 40 / 60 (mine / smelter / depot), growth 1.20, first upgrade 300 / 800 / 1,200, upgrade growth 4, speed ×2 per upgrade.
- 4 money per steel at the start, 2 ore per steel, tapping +1 ore.

| Id | Requires | Model D: cost, effect | 0.5: cost, effect |
|---|---|---|---|
| R00 | – | 1,500, no bonus | 1,500, offline 4 h |
| R01 | R00 | 2,500, mine ×1.5 | same |
| R02 | R00 | 10,000, smelter ×1.5 | same |
| R03 | R00 | 20,000, +2 per steel | 20,000, **+1** |
| R04 | R01+R02+R03 | 900,000, all ×1.5 | **600,000**, all **×1.2**, offline 6 h |
| R05 | R04 | 1,500,000, mine ×2 | **1,000,000**, **×1.2** |
| R06 | R04 | 3,000,000, smelter ×2 | **1,500,000**, **×1.2** |
| R07 | R04 | 5,000,000, depot ×2 | **1,500,000**, **×1.2** |
| R08 | R05+R06+R07 | 30,000,000, +6 per steel | **6,000,000**, **+1** |
| R09 | R08 | 100,000,000, all ×2 | **12,000,000**, all **×1.2**, offline 8 h |

## Targets

| Target | Result | |
|---|---|---|
| Machines only ≥ 10 % of S5 at 60 min | 20.8 %; mean of minutes 50–70 18.8 %, lowest moment 9.6 % | met |
| Balanced ≥ 40 % of S5 at 60 min | 98.8 %; lowest moment 83.3 % | met |
| Laboratory 3–7 min | 3:03–5:44 | met |
| First technology 5–10 min | 5:25–6:05 | met |
| R00–R04 in 20–40 min | 22:56–26:35 | met |
| All research in 45–75 min | 55:16–71:45 | met |

A first set of values reached 10.8 % at exactly minute 60 but only 4–6 % at minutes 55, 65 and 70. It was dropped; the final values were chosen on the whole span.

Costs of the change: S5 no longer earns clearly more than the casual S4, and in minutes 30–60 the longest wait between noticeable steps grows from 5–6 to 7:30–10:29 minutes.

## Offline progression: open conflict

The limits 2 / 4 / 6 / 8 h are built in as specified. **They still let players skip most remaining progression:** after 30 minutes of play, one hour away already pays for all or nearly all missing research (S4 and S5 10/10, S3 9/10).

The reason is not the limit itself. The whole tree must be payable within about an hour of play, so an hour of offline income is always worth a large part of it. Shorter limits (1 / 2 / 3 / 4 h) change almost nothing. Only about 10 minutes would hold it back, which is unfriendly to players who come back once a day.

Options: (1) keep the limits and accept it; (2) 15 min / 30 min / 1 h / 8 h, which protects only the first 10–20 minutes; (3) keep the limits and add later goals beyond the first hour. Recommendation: 3, as a later version.

## Old saves

- Money, stocks, machines, upgrades and research stay. R05–R09 start as not bought.
- No factory earns less than before; this is tested for every possible set of R00–R04. Further machines get dearer.
- The absence that ends with the update still counts up to 8 h. After that the new limits apply, so players without R09 have less offline time than before.
- The old save is not changed or deleted. A failed update falls back to the old version, which still finds it.

## Method

`node final.js` reads the numbers from the real game, plays 90 minutes in steps of 0.1 s and replays every purchase in the real rules. Strategies and limits of the method: see the study.

### Replay in the real rules

- S1: all 0 purchases accepted, same earnings.
- S2: all 186 purchases accepted, same earnings.
- S3: all 231 purchases accepted, same earnings.
- S4: all 219 purchases accepted, same earnings.
- S5: all 240 purchases accepted, same earnings.
- S6: all 240 purchases accepted, same earnings.

### Progress, 0.5 against original model D

| Economy | Strategy | Chain widened | Laboratory | First technology | R00–R04 | All research | Income at 60 min | Share of S5 |
|---|---|---|---|---|---|---|---|---|
| 0.5 | S1 No interaction at all | – | – | – | – | – | 2/s | 0.0 % |
| 0.5 | S2 Machines only | 0:45 | – | – | – | – | 26.1k/s | 20.8 % |
| 0.5 | S3 Research first | 0:45 | 3:03 | 5:26 | 22:56 | 59:12 | 23.9k/s | 19.0 % |
| 0.5 | S4 Balanced (casual player) | 0:45 | 3:25 | 5:25 | 26:35 | 71:45 | 123.9k/s | 98.8 % |
| 0.5 | S5 Fastest return | 0:45 | 5:44 | 6:05 | 25:34 | 55:16 | 125.4k/s | 100.0 % |
| 0.5 | S6 Fastest return + 3 taps/s | 0:33 | 5:20 | 5:41 | 25:09 | 54:51 | 125.4k/s | 100.0 % |
| D | S1 No interaction at all | – | – | – | – | – | 2/s | 0.0 % |
| D | S2 Machines only | 0:45 | – | – | – | – | 26.1k/s | 0.3 % |
| D | S3 Research first | 0:45 | 3:03 | 5:26 | 23:11 | 54:32 | 2.54M/s | 28.4 % |
| D | S4 Balanced (casual player) | 0:45 | 3:25 | 5:25 | 26:20 | 59:25 | 3.48M/s | 38.9 % |
| D | S5 Fastest return | 0:45 | 5:44 | 6:05 | 19:31 | 46:26 | 8.96M/s | 100.0 % |
| D | S6 Fastest return + 3 taps/s | 0:33 | 5:20 | 5:41 | 19:06 | 46:01 | 9.07M/s | 101.2 % |

### Income as share of S5 around minute 60

| Economy | Strategy | 50 min | 55 | 60 | 65 | 70 | Mean 50–70 | Lowest 50–70 |
|---|---|---|---|---|---|---|---|---|
| 0.5 | S2 | 21.8 % | 12.5 % | 20.8 % | 21.2 % | 21.2 % | 18.8 % | 9.6 % |
| 0.5 | S3 | 36.0 % | 20.7 % | 19.0 % | 39.0 % | 55.0 % | 28.6 % | 15.9 % |
| 0.5 | S4 | 122.5 % | 101.5 % | 98.8 % | 93.3 % | 140.0 % | 105.6 % | 83.3 % |
| 0.5 | S6 | 100.0 % | 120.0 % | 100.0 % | 100.0 % | 186.0 % | 102.0 % | 98.4 % |
| D | S2 | 0.5 % | 0.2 % | 0.3 % | 0.2 % | 0.2 % | 0.3 % | 0.2 % |
| D | S3 | 7.7 % | 14.8 % | 28.4 % | 45.7 % | 75.0 % | 44.6 % | 7.7 % |
| D | S4 | 15.4 % | 20.7 % | 38.9 % | 42.7 % | 93.9 % | 46.3 % | 10.8 % |
| D | S6 | 101.5 % | 98.7 % | 101.2 % | 101.2 % | 101.2 % | 103.4 % | 98.7 % |

### Sensitivity: all research prices changed (0.5)

| Prices | Strategy | Laboratory | First technology | R00–R04 | All research |
|---|---|---|---|---|---|
| ×0.75 | S3 | 2:40 | 4:33 | 21:13 | 56:23 |
| ×0.75 | S4 | 3:00 | 5:15 | 24:40 | 65:30 |
| ×0.75 | S5 | 5:41 | 5:57 | 19:35 | 44:27 |
| ×0.9 | S3 | 2:54 | 5:05 | 23:01 | 58:53 |
| ×0.9 | S4 | 3:15 | 5:20 | 26:15 | 67:35 |
| ×0.9 | S5 | 5:43 | 6:02 | 20:06 | 46:26 |
| ×1.1 | S3 | 3:11 | 5:25 | 23:38 | 62:30 |
| ×1.1 | S4 | 3:30 | 5:35 | 28:40 | 79:50 |
| ×1.1 | S5 | 8:20 | 8:29 | 25:48 | 56:16 |
| ×1.25 | S3 | 3:22 | 5:52 | 25:16 | 66:37 |
| ×1.25 | S4 | 4:15 | 5:45 | 29:10 | 80:30 |
| ×1.25 | S5 | 8:21 | 8:31 | 26:13 | 56:14 |

### Longest wait between noticeable steps

| Economy | Strategy | 0–10 min | 10–30 min | 30–60 min |
|---|---|---|---|---|
| 0.5 | S2 | 2:00 | 6:38 | 19:55 |
| 0.5 | S3 | 1:54 | 5:18 | 10:29 |
| 0.5 | S4 | 1:25 | 3:45 | 7:30 |
| 0.5 | S5 | 2:19 | 6:28 | 9:07 |
| 0.5 | S6 | 2:01 | 6:28 | 9:07 |
| D | S2 | 2:00 | 6:38 | 19:55 |
| D | S3 | 1:54 | 5:13 | 5:16 |
| D | S4 | 1:25 | 3:30 | 5:45 |
| D | S5 | 1:22 | 6:21 | 5:02 |
| D | S6 | 1:29 | 6:21 | 4:37 |

### When each research is bought (0.5)

| Research | Cost | S3 | S4 | S5 | S6 |
|---|---|---|---|---|---|
| R00 | 1500 | 3:03 | 3:25 | 5:44 | 5:20 |
| R01 | 2500 | 5:26 | 5:25 | 6:05 | 5:41 |
| R02 | 10.0k | 9:22 | 8:45 | 11:40 | 11:15 |
| R03 | 20.0k | 12:37 | 11:25 | 10:36 | 10:11 |
| R04 | 600.0k | 22:56 | 26:35 | 25:34 | 25:09 |
| R05 | 1.00M | 29:19 | 34:20 | 34:58 | 34:33 |
| R06 | 1.50M | 33:51 | 36:55 | 41:48 | 41:23 |
| R07 | 1.50M | 37:53 | 37:40 | 31:31 | 31:06 |
| R08 | 6.00M | 48:43 | 56:15 | 43:59 | 43:34 |
| R09 | 12.00M | 59:12 | 71:45 | 55:16 | 54:51 |

### Offline returns, limits 2 / 4 / 6 / 8 h (as specified)

Cell: money earned offline, then research done before → after.

| Strategy | Active play | Limit | 1 h away | 2 h away | 8 h away |
|---|---|---|---|---|---|
| S2 | 10 min | 2 h | 1.21M | 2.42M | 2.42M |
| S2 | 30 min | 2 h | 18.43M | 36.86M | 36.86M |
| S2 | 60 min | 2 h | 94.00M | 188.01M | 188.01M |
| S3 | 10 min | 4 h | 432.0k, 3 → 4 | 864.0k, 3 → 5 | 1.73M, 3 → 6 |
| S3 | 30 min | 6 h | 19.91M, 6 → 9 | 39.61M, 6 → 10 | 118.41M, 6 → 10 |
| S3 | 60 min | 8 h | 86.00M, 10 → 10 | 171.99M, 10 → 10 | 687.97M, 10 → 10 |
| S4 | 10 min | 4 h | 979.2k, 3 → 5 | 1.96M, 3 → 6 | 3.92M, 3 → 7 |
| S4 | 30 min | 6 h | 58.06M, 5 → 10 | 116.12M, 5 → 10 | 348.36M, 5 → 10 |
| S4 | 60 min | 6 h | 445.91M, 9 → 10 | 891.81M, 9 → 10 | 2.68B, 9 → 10 |
| S5 | 10 min | 4 h | 2.19M, 2 → 6 | 4.38M, 2 → 7 | 8.76M, 2 → 8 |
| S5 | 30 min | 6 h | 50.92M, 5 → 10 | 100.69M, 5 → 10 | 299.75M, 5 → 10 |
| S5 | 60 min | 8 h | 476.63M, 10 → 10 | 928.11M, 10 → 10 | 3.64B, 10 → 10 |

### Alternative: 1 / 2 / 3 / 4 h

Cell: money earned offline, then research done before → after.

| Strategy | Active play | Limit | 1 h away | 2 h away | 8 h away |
|---|---|---|---|---|---|
| S2 | 10 min | 1 h | 1.21M | 1.21M | 1.21M |
| S2 | 30 min | 1 h | 18.43M | 18.43M | 18.43M |
| S2 | 60 min | 1 h | 94.00M | 94.00M | 94.00M |
| S3 | 10 min | 2 h | 432.0k, 3 → 4 | 864.0k, 3 → 5 | 864.0k, 3 → 5 |
| S3 | 30 min | 3 h | 19.91M, 6 → 9 | 39.61M, 6 → 10 | 59.31M, 6 → 10 |
| S3 | 60 min | 4 h | 86.00M, 10 → 10 | 171.99M, 10 → 10 | 343.99M, 10 → 10 |
| S4 | 10 min | 2 h | 979.2k, 3 → 5 | 1.96M, 3 → 6 | 1.96M, 3 → 6 |
| S4 | 30 min | 3 h | 58.06M, 5 → 10 | 116.12M, 5 → 10 | 174.18M, 5 → 10 |
| S4 | 60 min | 3 h | 445.91M, 9 → 10 | 891.81M, 9 → 10 | 1.34B, 9 → 10 |
| S5 | 10 min | 2 h | 2.19M, 2 → 6 | 4.38M, 2 → 7 | 4.38M, 2 → 7 |
| S5 | 30 min | 3 h | 50.92M, 5 → 10 | 100.69M, 5 → 10 | 150.45M, 5 → 10 |
| S5 | 60 min | 4 h | 476.63M, 10 → 10 | 928.11M, 10 → 10 | 1.83B, 10 → 10 |

### Alternative: 15 min / 30 min / 1 h / 8 h

Cell: money earned offline, then research done before → after.

| Strategy | Active play | Limit | 1 h away | 2 h away | 8 h away |
|---|---|---|---|---|---|
| S2 | 10 min | 0.25 h | 302.4k | 302.4k | 302.4k |
| S2 | 30 min | 0.25 h | 4.61M | 4.61M | 4.61M |
| S2 | 60 min | 0.25 h | 23.50M | 23.50M | 23.50M |
| S3 | 10 min | 0.5 h | 216.0k, 3 → 4 | 216.0k, 3 → 4 | 216.0k, 3 → 4 |
| S3 | 30 min | 1 h | 19.91M, 6 → 9 | 19.91M, 6 → 9 | 19.91M, 6 → 9 |
| S3 | 60 min | 8 h | 86.00M, 10 → 10 | 171.99M, 10 → 10 | 687.97M, 10 → 10 |
| S4 | 10 min | 0.5 h | 489.6k, 3 → 4 | 489.6k, 3 → 4 | 489.6k, 3 → 4 |
| S4 | 30 min | 1 h | 58.06M, 5 → 10 | 58.06M, 5 → 10 | 58.06M, 5 → 10 |
| S4 | 60 min | 1 h | 445.91M, 9 → 10 | 445.91M, 9 → 10 | 445.91M, 9 → 10 |
| S5 | 10 min | 0.5 h | 1.09M, 2 → 5 | 1.09M, 2 → 5 | 1.09M, 2 → 5 |
| S5 | 30 min | 1 h | 50.92M, 5 → 10 | 50.92M, 5 → 10 | 50.92M, 5 → 10 |
| S5 | 60 min | 8 h | 476.63M, 10 → 10 | 928.11M, 10 → 10 | 3.64B, 10 → 10 |

### Alternative: 10 min / 10 min / 10 min / 8 h

Cell: money earned offline, then research done before → after.

| Strategy | Active play | Limit | 1 h away | 2 h away | 8 h away |
|---|---|---|---|---|---|
| S2 | 10 min | 0.17 h | 201.6k | 201.6k | 201.6k |
| S2 | 30 min | 0.17 h | 3.07M | 3.07M | 3.07M |
| S2 | 60 min | 0.17 h | 15.67M | 15.67M | 15.67M |
| S3 | 10 min | 0.17 h | 72.0k, 3 → 4 | 72.0k, 3 → 4 | 72.0k, 3 → 4 |
| S3 | 30 min | 0.17 h | 3.46M, 6 → 8 | 3.46M, 6 → 8 | 3.46M, 6 → 8 |
| S3 | 60 min | 8 h | 86.00M, 10 → 10 | 171.99M, 10 → 10 | 687.97M, 10 → 10 |
| S4 | 10 min | 0.17 h | 163.2k, 3 → 4 | 163.2k, 3 → 4 | 163.2k, 3 → 4 |
| S4 | 30 min | 0.17 h | 9.68M, 5 → 9 | 9.68M, 5 → 9 | 9.68M, 5 → 9 |
| S4 | 60 min | 0.17 h | 74.32M, 9 → 10 | 74.32M, 9 → 10 | 74.32M, 9 → 10 |
| S5 | 10 min | 0.17 h | 364.8k, 2 → 4 | 364.8k, 2 → 4 | 364.8k, 2 → 4 |
| S5 | 30 min | 0.17 h | 9.45M, 5 → 9 | 9.45M, 5 → 9 | 9.45M, 5 → 9 |
| S5 | 60 min | 8 h | 476.63M, 10 → 10 | 928.11M, 10 → 10 | 3.64B, 10 → 10 |
