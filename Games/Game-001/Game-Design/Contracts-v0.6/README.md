# Endless Factory 0.6 – Production contracts

Date: 2026-12-27. All figures are calculations; they do not show that the feature is fun. The v0.5 economy and the 2/4/6/8 h offline limits are unchanged.

## How it works

- Opens with the laboratory (R00). Optional, no deadline, no penalty, one contract at a time.
- The player chooses ore or steel and one of three sizes. Accepting fixes quantity and reward.
- Deliveries take real goods, reserved ones first. Partial deliveries are possible.
- Reservation: nothing / half / all. It takes the stock first, then that share of new production, until the contract is covered. "Nothing" gives everything back.
- When everything is delivered, the player collects the reward with a separate button. Cancelling returns everything that was delivered or reserved.
- Nothing is delivered or paid automatically, also not offline.

## Formulas

- `flow` = min(mine ÷ 2, smelter, depot), in steel per second. `made` = min(mine ÷ 2, smelter) for steel, mine ÷ 2 for ore.
- `step` = 1.25 ^ floor(log1.25(made))
- `need` = seconds × step for steel, × 2 for ore, rounded to two leading digits.
- `usual` = need × money per steel, for ore ÷ 2.
- `reward` = round(usual × (flow ÷ made) × factor × (1 + rank bonus)), at least 1.

| Size | Seconds | Points | Factor ore | Factor steel |
|---|---|---|---|---|
| Small | 120 | 1 | 0.80 | 1.05 |
| Medium | 300 | 3 | 0.90 | 1.15 |
| Large | 600 | 6 | 1.00 | 1.30 |

- Rank n → n + 1 takes 10 × (n + 1) points. Ranks have no end. Bonus: 1 % per rank, at most 10 % (rank 10, 550 points).
- Example: 2 mines, 1 smelter, 1 depot, 4 money per steel: small steel contract = 120 steel for 504 money, normally sold 480.

**Why `flow ÷ made`:** In the first draft (reward only from the quantity) players could stop building depots after the laboratory and earn about three times as much as S5 after 4 hours. Now the reward follows the weakest part of the whole chain, and leaving out parts loses clearly (X1–X8).

## Money earned in total

Simulated in the real rules, steps of 0.2 s. S1–S6 are the strategies of the study without contracts, so they are also the comparison with v0.5.

| Id | Strategy | 10 min | 30 min | 60 min | 120 min | 240 min | Income at 240 min | Research at 10/30/60/120/240 | R04 | R09 | Contracts done at 10/30/60/120/240 | Rank | Money from contracts |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S1 | No interaction at all | 1200 | 3600 | 7200 | 14.4k | 28.8k | 2/s | 0 / 0 / 0 / 0 / 0 | – | – | 0 / 0 / 0 / 0 / 0 | 0 | 0 % |
| S2 | Machines only | 77.1k | 3.24M | 24.00M | 175.73M | 991.03M | 137.2k/s | 0 / 0 / 0 / 0 / 0 | – | – | 0 / 0 / 0 / 0 / 0 | 0 | 0 % |
| S3 | Research first | 24.2k | 2.74M | 27.92M | 1.04B | 10.95B | 1.74M/s | 3 / 6 / 10 / 10 / 10 | 22:55 | 59:11 | 0 / 0 / 0 / 0 / 0 | 0 | 0 % |
| S4 | Balanced (casual player) | 46.8k | 7.20M | 119.07M | 1.79B | 14.77B | 2.74M/s | 3 / 5 / 9 / 10 / 10 | 26:35 | 71:45 | 0 / 0 / 0 / 0 / 0 | 0 | 0 % |
| S5 | Fastest return | 75.0k | 7.61M | 112.92M | 1.78B | 14.27B | 2.80M/s | 2 / 5 / 10 / 10 / 10 | 25:34 | 55:16 | 0 / 0 / 0 / 0 / 0 | 0 | 0 % |
| S6 | Fastest return + 3 taps/s | 90.8k | 8.04M | 116.24M | 1.81B | 14.41B | 2.80M/s | 2 / 5 / 10 / 10 / 10 | 25:09 | 54:51 | 0 / 0 / 0 / 0 / 0 | 0 | 0 % |
| C1 | Fastest return + surplus stock only | 75.0k | 9.02M | 163.90M | 2.20B | 17.20B | 2.80M/s | 2 / 5 / 10 / 10 / 10 | 23:50 | 50:25 | 0 / 1 / 4 / 8 / 17 | 1 | 11 % |
| C2 | Fastest return + large steel, half reserved, surplus | 41.4k | 6.79M | 135.93M | 2.04B | 16.61B | 2.80M/s | 2 / 5 / 10 / 10 / 10 | 27:05 | 56:08 | 0 / 3 / 6 / 10 / 16 | 3 | 48 % |
| C3 | Casual + medium steel, half reserved, looks every 15 s | 27.9k | 4.08M | 78.79M | 1.80B | 16.80B | 2.74M/s | 2 / 4 / 8 / 10 / 10 | 30:15 | 78:00 | 1 / 5 / 9 / 17 / 31 | 3 | 48 % |
| C4 | Contract-focused: large steel, all reserved | 14.1k | 4.62M | 66.54M | 1.36B | 16.31B | 2.80M/s | 1 / 5 / 9 / 10 / 10 | 29:08 | 65:28 | 0 / 5 / 9 / 16 / 29 | 5 | 100 % |
| C5 | Contract-focused: small steel, all reserved | 71.9k | 5.27M | 91.90M | 1.50B | 13.09B | 2.80M/s | 2 / 5 / 10 / 10 / 10 | 27:02 | 57:22 | 3 / 15 / 32 / 64 / 127 | 4 | 99 % |
| C6 | Contract-focused: medium steel, all reserved | 14.1k | 5.52M | 76.28M | 1.67B | 15.34B | 2.80M/s | 1 / 5 / 9 / 10 / 10 | 26:53 | 60:41 | 0 / 8 / 15 / 29 / 54 | 5 | 99 % |
| X1 | Exploit try: no depots after the laboratory, small steel | 43.2k | 452.7k | 1.04M | 2.32M | 5.16M | 360/s | 2 / 4 / 4 / 5 / 5 | 96:21 | – | 2 / 14 / 30 / 67 / 136 | 4 | 98 % |
| X2 | Exploit try: no depots after the laboratory, large steel | 14.1k | 402.0k | 1.32M | 2.87M | 6.43M | 360/s | 1 / 4 / 4 / 5 / 5 | 83:29 | – | 0 / 3 / 7 / 14 / 28 | 5 | 100 % |
| X3 | Exploit try: mines only after the laboratory, small ore | 37.2k | 324.9k | 779.7k | 1.66M | 3.69M | 360/s | 2 / 3 / 3 / 3 / 5 | 185:06 | – | 2 / 14 / 32 / 66 / 138 | 4 | 97 % |
| X4 | Exploit try: mines only after the laboratory, large ore | 16.1k | 311.8k | 946.9k | 2.10M | 4.58M | 360/s | 1 / 3 / 3 / 4 / 6 | 151:19 | – | 0 / 3 / 7 / 14 / 28 | 5 | 99 % |
| X5 | Exploit try: a quarter of the depots, small steel | 43.2k | 1.05M | 7.28M | 63.49M | 1.02B | 183.1k/s | 2 / 4 / 5 / 10 / 10 | 38:00 | 114:26 | 2 / 16 / 33 / 69 / 133 | 4 | 99 % |
| X6 | Exploit try: a quarter of the depots, large steel | 14.1k | 788.3k | 6.91M | 50.88M | 1.12B | 193.8k/s | 1 / 4 / 5 / 10 / 10 | 39:33 | 115:19 | 0 / 4 / 8 / 15 / 28 | 5 | 100 % |
| X7 | Exploit try: a quarter of the depots, all reserved, surplus | 14.1k | 763.9k | 5.91M | 51.52M | 1.05B | 185.8k/s | 1 / 4 / 5 / 10 / 10 | 44:43 | 115:59 | 0 / 7 / 14 / 29 / 56 | 5 | 99 % |
| X8 | Exploit try: a quarter of the smelters, small ore | 37.2k | 537.6k | 3.99M | 30.23M | 475.41M | 183.1k/s | 2 / 4 / 5 / 9 / 10 | 44:06 | 133:59 | 2 / 14 / 31 / 65 / 130 | 4 | 98 % |
| X9 | Overbuild: twice the mines and smelters, large steel, half reserved | 39.2k | 5.72M | 70.83M | 1.54B | 15.69B | 1.72M/s | 2 / 5 / 9 / 10 / 10 | 29:45 | 62:10 | 0 / 3 / 5 / 9 / 17 | 4 | 45 % |
| X10 | Overbuild: twice the mines, large ore, half reserved | 68.2k | 8.18M | 127.60M | 2.02B | 15.76B | 1.76M/s | 2 / 5 / 10 / 10 / 10 | 28:26 | 55:54 | 0 / 3 / 5 / 9 / 15 | 3 | 30 % |

## Findings

- Best use: C1, which only delivers what already piles up in stock. +45 % after 60 min, +21 % after 240 min against S5; all research at 50:25 instead of 55:16.
- Casual players (C3) are 34 % behind S4 after 60 minutes and 14 % ahead after 240. Reserving early costs growth.
- Contracts only (C4–C6): −8 % to +14 % against S5 after 240 min, clearly behind in the first two hours. Not the only viable way.
- No runaway growth: rewards are proportional to income and capped by the factors (at most 1.30 × 1.10). Income at 240 min is the same as in S5, because all of them have built the same factory by then.
- Leaving out depots or smelters (X1–X8) loses 92 % or more. Overbuilding (X9, X10) gives +10 % after 240 min.
- C1 is the strongest strategy tried from minute 30 on and never worse than S5. It is a mixed strategy: 11 % of its money comes from contracts. Playing without contracts (S4, S5) stays viable, 14–17 % behind it after 240 min.
- The strategies are rules of thumb. None is proven optimal.

## Offline absences

Cell: money without a contract → with one large steel contract, fully reserved when leaving and collected when back. Limits as before.

| Strategy | Active play | 1 h | 2 h | 8 h |
|---|---|---|---|---|
| S4 | 10 min | 979.2k → 1.03M (+5.5 %) | 1.96M → 2.01M (+2.8 %) | 3.92M → 3.97M (+1.4 %) |
| S4 | 30 min | 58.06M → 61.76M (+6.4 %) | 116.12M → 119.82M (+3.2 %) | 348.36M → 352.06M (+1.1 %) |
| S4 | 60 min | 445.91M → 483.78M (+8.5 %) | 891.81M → 929.68M (+4.2 %) | 2.68B → 2.71B (+1.4 %) |
| S4 | 120 min | 2.68B → 3.03B (+13.3 %) | 5.35B → 5.71B (+6.6 %) | 21.40B → 21.76B (+1.7 %) |
| S4 | 240 min | 11.77B → 12.62B (+7.2 %) | 22.03B → 22.48B (+2.0 %) | 81.19B → 81.64B (+0.6 %) |
| S5 | 10 min | 2.19M → 2.31M (+5.6 %) | 4.38M → 4.50M (+2.8 %) | 8.76M → 8.88M (+1.4 %) |
| S5 | 30 min | 50.92M → 53.17M (+4.4 %) | 100.69M → 102.94M (+2.2 %) | 299.75M → 302.00M (+0.8 %) |
| S5 | 60 min | 476.63M → 496.43M (+4.2 %) | 928.11M → 947.91M (+2.1 %) | 3.64B → 3.66B (+0.5 %) |
| S5 | 120 min | 2.87B → 3.16B (+10.2 %) | 5.73B → 6.03B (+5.1 %) | 22.93B → 23.23B (+1.3 %) |
| S5 | 240 min | 12.63B → 13.08B (+3.6 %) | 22.72B → 23.17B (+2.0 %) | 83.26B → 83.71B (+0.5 %) |
| C1 | 10 min | 2.19M → 2.31M (+5.6 %) | 4.38M → 4.50M (+2.8 %) | 8.76M → 8.88M (+1.4 %) |
| C1 | 30 min | 62.21M → 65.43M (+5.2 %) | 124.42M → 127.64M (+2.6 %) | 373.25M → 376.47M (+0.9 %) |
| C1 | 60 min | 477.76M → 501.00M (+4.9 %) | 955.51M → 978.76M (+2.4 %) | 3.82B → 3.85B (+0.6 %) |
| C1 | 120 min | 2.87B → 3.02B (+5.5 %) | 5.73B → 5.89B (+2.7 %) | 22.93B → 23.09B (+0.7 %) |
| C1 | 240 min | 10.09B → 10.56B (+4.7 %) | 20.18B → 20.65B (+2.3 %) | 80.72B → 81.19B (+0.6 %) |
| C2 | 10 min | 1.04M → 1.12M (+7.7 %) | 2.07M → 2.15M (+3.8 %) | 4.15M → 4.23M (+1.9 %) |
| C2 | 30 min | 48.84M → 51.19M (+4.8 %) | 96.54M → 98.88M (+2.4 %) | 287.31M → 289.65M (+0.8 %) |
| C2 | 60 min | 477.76M → 512.47M (+7.3 %) | 955.51M → 990.22M (+3.6 %) | 3.82B → 3.86B (+0.9 %) |
| C2 | 120 min | 2.87B → 3.09B (+7.6 %) | 5.73B → 5.95B (+3.8 %) | 22.93B → 23.15B (+1.0 %) |
| C2 | 240 min | 11.33B → 11.84B (+4.5 %) | 21.42B → 21.93B (+2.4 %) | 81.96B → 82.47B (+0.6 %) |

One contract per absence adds +0.5 % to +13 %. Offline production stays the main source; the skipping of research known from v0.5 is unchanged.

## Exploits checked

| Try | Result |
|---|---|
| Collect twice, double tap, restart after or before collecting | Paid once. |
| Cancel after delivering | Everything comes back, nothing is created. |
| Deliver more than needed or without stock | Only what is missing and there is taken. |
| Accept while small, deliver when large | Allowed. The reward stays the small one. |
| Editing the save, setting the clock forward | Possible as before, harms only the own game. |

## Saves

- Format 4 in its own place. Formats 1, 2 and 3 are read; nothing is lost; the old save stays untouched.
- A damaged contract is dropped, the rest of the save is kept and a copy of the original stays on the phone.

## Commands

`node contracts.js` (all) or `node contracts.js C1 X5`.
