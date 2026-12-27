# Endless Factory – Economy design and balancing study

Date: 2026-12-27. Baseline: published version 0.3. Analysis only: no gameplay, save or release was changed.

## 1. Executive summary

- **Recommendation: model D** (flatter upgrade prices plus a staged research tree with 10 entries). It is the only model that keeps giving new goals through the whole first hour.
- **Main problem of v0.3 is not only cheap research.** All research is done after 4–5 minutes, and after minute 30 the game nearly stops: income grows only ×2.3 to ×2.9 in 30 minutes, with waits of 15–18 minutes between noticeable steps.
- **Raising research prices alone (B)** fixes the first 25–40 minutes, not the time after.
- **Changing machine prices alone (C)** fixes neither. Research is still finished after 5 minutes.
- **Biggest open risk:** the 8-hour offline limit. One night away after 30 minutes of play pays for all remaining research in every model.
- Model D makes research practically mandatory. That is a design choice for the owner to confirm.
- These are calculations. They do not show that the game is fun or that players return.

## 2. Exact parameters

### Rules shared by all models (unchanged from v0.3)

- Start: 1 mine, 1 smelter, 1 depot, 0 money.
- Base output per machine and second: mine 1 ore, smelter 1 steel from 2 ore, depot sells 1 steel.
- Output of a type = count × 2^upgrades × research factors.
- Price of the next machine = ceil(base × growth^count). Price of the next upgrade = ceil(upgrade base × upgrade growth^upgrades).
- Money per steel = 4 + research bonus. Tapping: +1 ore. Offline limit: 8 hours.
- Settled income = min(ore ÷ 2, smelter, depot) × money per steel.

### Machine prices

| | A and B | C and D |
|---|---|---|
| Base price mine / smelter / depot | 10 / 40 / 60 | 10 / 40 / 60 |
| Price growth per machine | 1.15 | 1.20 |
| First upgrade | 150 / 400 / 600 | 300 / 800 / 1,200 |
| Upgrade price growth | 5 | 4 |

### Research

| Id | Requires | A and C (v0.3) | B | D |
|---|---|---|---|---|
| R00 laboratory | – | 500, no bonus | 4,000, no bonus | 1,500, no bonus |
| R01 mine | R00 | 250, ×1.25 | 12,000, ×1.5 | 2,500, ×1.5 |
| R02 smelter | R00 | 400, ×1.25 | 50,000, ×1.5 | 10,000, ×1.5 |
| R03 price per steel | R00 | 500, +1 | 120,000, +2 | 20,000, +2 |
| R04 all machines | R01+R02+R03 | 1,500, ×1.2 | 2,000,000, ×1.5 | 900,000, ×1.5 |
| R05 mine | R04 | – | – | 1,500,000, ×2 |
| R06 smelter | R04 | – | – | 3,000,000, ×2 |
| R07 depot | R04 | – | – | 5,000,000, ×2 |
| R08 price per steel | R05+R06+R07 | – | – | 30,000,000, +6 |
| R09 all machines | R08 | – | – | 100,000,000, ×2 |

## 3. Comparison

### Targets

Range over the three strategies that use research without tapping (S3, S4, S5).

| Target | A | B | C | D |
|---|---|---|---|---|
| First purchase, 5–15 s | 7–10 s ✔ | 7–10 s ✔ | 7–10 s ✔ | 7–10 s ✔ |
| Whole chain widened, 30–90 s | 43–45 s ✔ | 43–45 s ✔ | 45 s ✔ | 45 s ✔ |
| Laboratory, 3–7 min | 1:46–3:10 ✘ | 3:58–8:44, S5 late | 1:48–4:00 ✘ | 3:03–5:44 ✔ |
| First technology, 5–10 min | 2:15–3:17 ✘ | 6:34–8:55 ✔ | 2:15–4:09 ✘ | 5:25–6:05 ✔ |
| R00–R04 complete, 20–40 min | 3:59–5:23 ✘ | 21:10–38:05 ✔ | 4:55–5:30 ✘ | 19:31–26:20, S5 29 s early |
| New goals until 60 min | none after 5 min ✘ | none after 21–38 min ✘ | none after 6 min ✘ | last research 46:26–59:25 ✔ |

"Whole chain widened" is this study's measure for the first production-chain optimization: at least one purchase for each of the three machine types.

### Pace

| | A | B | C | D |
|---|---|---|---|---|
| Income at 60 min (S3 / S4 / S5) | 59k / 64k / 59k | 145k / 140k / 145k | 42k / 86k / 42k | 2.5M / 3.5M / 9.0M |
| Longest wait between noticeable steps, min 30–60 (S3 / S4 / S5) | 15:06 / 15:50 / 17:48 | 14:17 / 10:30 / 14:17 | 17:38 / 9:00 / 19:51 | 5:16 / 5:45 / 5:02 |
| Income at 60 min without any research, share of S5 | 28 % | 12 % | 62 % | 0.3 % |

A noticeable step is a research, or income at least 10 % above the last such step.

Full tables for every model, strategy and time are in section 10.

## 4. Advantages and disadvantages

**A – v0.3**
- Plus: quick start, known, tested on the owner's phone.
- Minus: research is over after 5 minutes; long standstill later; the depot is the narrowest part 56–80 % of the time in S3–S6.

**B – research prices and effects**
- Plus: smallest change. Research becomes a real goal for 20–40 minutes. Bottlenecks are spread better.
- Minus: the standstill after the last research stays. The laboratory comes late (8:44) for a player who invests by fastest return.

**C – machine prices**
- Plus: upgrades matter longer; research can be ignored without ruin.
- Minus: slower middle game (S5 at 10 min: 1.3k/s instead of 4.3k/s) and no new goals. Not useful alone.

**D – combined**
- Plus: meets nearly all targets, new goals for the whole hour, longest wait 6:21 (S5, minutes 10–30).
- Minus: research is mandatory. More text on the screen. Planning pays off strongly: S5 earns four to five times as much as S3 or S4, so casual players finish later.

## 5. Recommendation

Model D. Reasons:

1. It is the only one with goals through the first hour, and it achieves this by adding goals, not by slowing the start. The first five minutes stay close to v0.3.
2. It rewards planning, not tapping: 3 taps per second add 6 % money over the hour, and even 10 taps per second bring the last research only one minute earlier.
3. It tolerates pricing errors: with research prices 25 % lower or higher, R00–R04 complete after 18–32 minutes.

If the owner wants a smaller step first: model B, knowing that the second half hour stays empty.

### Strategies and exploits

| Finding | Models | Assessment |
|---|---|---|
| Fastest-return investing dominates money earned | A, B, D | Wanted: it rewards decisions. In C the simple balanced player earns 45 % more than S5, so S5 is a good rule of thumb, not the optimum. |
| Research order has one best answer (the planner always takes R03 before R02) | A, B, D | Weakness: all research is bought in the end, nothing excludes anything. |
| 8 hours offline after 30 min (S5) earns 741M (A), 912M (B), 553M (C), 1.24B (D) | all | Legitimate play, but skips the rest of the research. In D even one night after 10 minutes (12.4M) pays for everything up to R07. |
| Setting the phone clock forward grants up to 8 h each time | all | Existing. Cannot be prevented reliably without a server. |
| Editing the local save | all | Existing. Harms only the player's own game. |
| Buying twice or skipping a requirement | all | Blocked and tested in v0.3. |

## 6. Remaining gameplay weaknesses

- No exclusive choices: the order varies, the end result does not.
- One single product chain. Every bottleneck is solved the same way.
- After the last research (46–59 minutes in D) there is no new goal.
- Overnight offline time overtakes the plan. Options for a later decision: keep it, count offline time at a reduced rate, or let the laboratory be a requirement for longer offline time. All change v0.2 rules and need approval.
- Players who look only once a minute and buy one thing each time fall far behind: laboratory after 21 minutes in D. A "buy several" button would help and is not part of this study.

## 7. Proposed implementation specification

**Version number:** the label 0.4 is already used in the code by the unpublished self-update version of the app. This economy should therefore be 0.5, or both are published together as 0.4. Owner decision.

1. Machine prices as in section 2, column "C and D".
2. Research R00–R09 as in section 2, column D. Definitions stay in `RESEARCH` in `web/game-core.js`; price bonuses add up (4, 6, 12).
3. Display three groups: "Stufe 1" (R00–R04), "Stufe 2" (R05–R07), "Stufe 3" (R08–R09). Later stages stay collapsed with their requirement visible.
4. Progress from 0/10 to 10/10. Status labels unchanged.
5. Working titles: R05 Tiefbau, R06 Hochofen, R07 Logistik, R08 Edelstahl, R09 Automatik.
6. Unchanged: base outputs, 2 ore per steel, tapping, offline limit, no timers, no currency, no ads, no purchases, no online functions.

Acceptance: the real rules, played by `economy-study.js`, reproduce the times of model D exactly.

## 8. Tests and save migration

**Effect on existing players (model D applied to the factory of a v0.3 player, S4)**

| Played | Income before → after | Next mine | Next mine upgrade |
|---|---|---|---|
| 5 min | 30 → 45/s | 27 → 36 | 750 → 1,200 |
| 15 min | 4.1k → 7.3k/s | 2.7k → 14.7k | 469k → 307k |
| 60 min | 64k → 116k/s | 177k → 3.5M | 58.6M → 19.7M |

Income never drops, because every bonus is at least as large as before. Further machines get dearer; upgrades get dearer up to the fourth and cheaper from the fifth on.

**Migration**
- Raise the save format to 3. Read formats 1, 2 and 3.
- Keep money, stocks, machines, upgrades and bought R00–R04. No refund, no extra charge. R05–R09 start as not bought.
- A version that cannot read a save must set it aside instead of overwriting it. This is already in the unpublished self-update version.

**Tests to add**
1. Every price and effect of section 2.
2. Combined factors: mine 1.5 × 1.5 × 2 × 2 = 9, the same for the smelter; depot 1.5 × 2 × 2 = 6; 12 money per steel.
3. Requirements of R05–R09, no double purchase, no charge on failure.
4. Loading of real 0.2 and 0.3 saves; income after loading is not lower than before.
5. Save and reload with all ten research entries; reset clears them.
6. Offline equals active play for the same time.
7. Browser check of the three groups; Android emulator check.
8. Update of an installed 0.3 on the owner's phone (owner only).

## 9. Method

- `economy-study.js` runs one hour in steps of 0.1 s with the formulas of the game. No randomness, no clock: two runs gave identical output.
- Control: all 894 purchases of model A were replayed in the real v0.3 rules (`core-v0.3.js`, an unchanged copy). All were accepted and the earnings are equal.

| Strategy | Rule |
|---|---|
| S1 No interaction | Buys nothing. |
| S2 Machines only | Like S5, never buys research. |
| S3 Research first | Aims for the cheapest open research; buys machines only when that brings it closer. |
| S4 Balanced, casual | Looks every 5 s. Buys a research that costs at most 60 s of income, otherwise the cheaper way to widen the narrowest part. |
| S5 Fastest return | Picks the investment with the lowest waiting time + payback time. |
| S6 Tapping | Like S5 plus 3 taps per second, planned in. |

S2, S3, S5 and S6 buy at most one thing per second.

Commands: `node economy-study.js`, `node economy-study.js check`, `node extra.js`.

**Limits**
- The strategies are rules of thumb. None is proven optimal, and none is a real player.
- S3 and S5 consider at most two upgrades per type in one plan, so single times can jump by some minutes when a price changes.
- These figures replace the simulation in the v0.3 report. Its planner was weaker: it gave 5:07 for all research where S5 now needs 3:59, and it underrated tapping because it did not plan with it.

## 10. Full tables

### Milestones

| Model | Strategy | First purchase | Whole chain widened | Laboratory | First technology | Initial tree 5/5 | All research | Income at 60 min |
|---|---|---|---|---|---|---|---|---|
| A | S1 No interaction at all | – | – | – | – | – | – | 2.0/s |
| A | S2 Machines only | 7 s | 43 s | – | – | – | – | 16.6k/s |
| A | S3 Research first | 7 s | 43 s | 1:46 | 2:17 | 5:23 | 5:23 | 59.1k/s |
| A | S4 Balanced (casual player) | 10 s | 45 s | 1:50 | 2:15 | 4:55 | 4:55 | 64.3k/s |
| A | S5 Fastest return | 7 s | 43 s | 3:10 | 3:17 | 3:59 | 3:59 | 59.1k/s |
| A | S6 Fastest return + 3 taps/s | 12 s | 31 s | 2:52 | 2:59 | 3:41 | 3:41 | 59.1k/s |
| B | S1 No interaction at all | – | – | – | – | – | – | 2.0/s |
| B | S2 Machines only | 7 s | 43 s | – | – | – | – | 16.6k/s |
| B | S3 Research first | 7 s | 43 s | 3:58 | 6:34 | 24:30 | 24:30 | 145.2k/s |
| B | S4 Balanced (casual player) | 10 s | 45 s | 4:25 | 7:10 | 38:05 | 38:05 | 140.0k/s |
| B | S5 Fastest return | 7 s | 43 s | 8:44 | 8:55 | 21:10 | 21:10 | 145.2k/s |
| B | S6 Fastest return + 3 taps/s | 12 s | 31 s | 8:24 | 8:35 | 20:50 | 20:50 | 145.2k/s |
| C | S1 No interaction at all | – | – | – | – | – | – | 2.0/s |
| C | S2 Machines only | 7 s | 45 s | – | – | – | – | 26.1k/s |
| C | S3 Research first | 7 s | 45 s | 1:48 | 2:19 | 5:30 | 5:30 | 42.2k/s |
| C | S4 Balanced (casual player) | 10 s | 45 s | 1:50 | 2:15 | 4:55 | 4:55 | 86.0k/s |
| C | S5 Fastest return | 7 s | 45 s | 4:00 | 4:09 | 4:57 | 4:57 | 42.2k/s |
| C | S6 Fastest return + 3 taps/s | 13 s | 33 s | 2:36 | 2:51 | 4:42 | 4:42 | 42.2k/s |
| D | S1 No interaction at all | – | – | – | – | – | – | 2.0/s |
| D | S2 Machines only | 7 s | 45 s | – | – | – | – | 26.1k/s |
| D | S3 Research first | 7 s | 45 s | 3:03 | 5:26 | 23:11 | 54:32 | 2.54M/s |
| D | S4 Balanced (casual player) | 10 s | 45 s | 3:25 | 5:25 | 26:20 | 59:25 | 3.48M/s |
| D | S5 Fastest return | 7 s | 45 s | 5:44 | 6:05 | 19:31 | 46:26 | 8.96M/s |
| D | S6 Fastest return + 3 taps/s | 13 s | 33 s | 5:20 | 5:41 | 19:06 | 46:01 | 9.07M/s |

### Model A: state over time

| Strategy | Minute | Income/s | Money | Ore | Steel | Machines (mine/smelter/depot) | Upgrades bought | Research | Payback of last investment | Limited by |
|---|---|---|---|---|---|---|---|---|---|---|
| S1 | 1 | 2.0 | 120 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 5 | 2.0 | 600 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 10 | 2.0 | 1200 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 15 | 2.0 | 1800 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 30 | 2.0 | 3600 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 60 | 2.0 | 7200 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S2 | 1 | 8.0 | 45.0 | 42.0 | 22.0 | 6/3/2 | 0/0/0 | 0/5 | 36 s | depot |
| S2 | 5 | 272 | 531 | 112 | 643 | 22/18/17 | 3/2/2 | 0/5 | 64 s | depot |
| S2 | 10 | 1088 | 51.4k | 0.0 | 440 | 34/34/34 | 4/4/3 | 0/5 | 5:46 | mine+depot |
| S2 | 15 | 2816 | 5555 | 0.0 | 1456 | 44/44/44 | 5/5/4 | 0/5 | 11:40 | mine+depot |
| S2 | 30 | 7040 | 1.62M | 0.0 | 7840 | 55/55/55 | 6/6/5 | 0/5 | 25:22 | mine+depot |
| S2 | 60 | 16.6k | 3.13M | 0.0 | 0.0 | 65/65/65 | 7/7/7 | 0/5 | 51:19 | mine |
| S3 | 1 | 8.0 | 137 | 26.0 | 17.0 | 4/2/2 | 0/0/0 | 0/5 | 36 s | mine+smelter+depot |
| S3 | 5 | 25.0 | 928 | 36.0 | 59.3 | 8/4/5 | 0/0/0 | 4/5 | 35 s | mine+smelter+depot |
| S3 | 10 | 1728 | 11.1k | 15.2k | 4584 | 44/29/36 | 4/3/3 | 5/5 | 3:28 | smelter+depot |
| S3 | 15 | 4416 | 274.4k | 42.2k | 74.0k | 56/37/46 | 5/5/4 | 5/5 | 6:40 | depot |
| S3 | 30 | 25.7k | 3.89M | 416.6k | 230.7k | 60/54/67 | 7/6/6 | 5/5 | 27:21 | smelter+depot |
| S3 | 60 | 59.1k | 15.25M | 0.0 | 200.3k | 62/62/77 | 8/8/7 | 5/5 | 55:02 | mine+depot |
| S4 | 1 | 8.0 | 52.0 | 5.0 | 12.5 | 5/3/2 | 0/0/0 | 0/5 | 8 s | depot |
| S4 | 5 | 30.0 | 134 | 458 | 5.0 | 7/5/5 | 1/0/0 | 5/5 | 5:00 | depot |
| S4 | 10 | 840 | 49.3k | 0.0 | 1566 | 28/19/19 | 3/3/3 | 5/5 | 15 s | mine |
| S4 | 15 | 4080 | 107.0k | 65.5k | 0.0 | 40/34/37 | 5/4/5 | 5/5 | 34 s | smelter |
| S4 | 30 | 21.9k | 5.34M | 711.4k | 108.7k | 60/47/57 | 7/6/6 | 5/5 | 6:31 | depot |
| S4 | 60 | 64.3k | 8.40M | 5.15M | 0.0 | 70/67/67 | 8/7/8 | 5/5 | 7:02 | smelter |
| S5 | 1 | 8.0 | 45.0 | 42.0 | 22.0 | 6/3/2 | 0/0/0 | 0/5 | 36 s | depot |
| S5 | 5 | 480 | 292 | 1042 | 935 | 32/16/20 | 3/2/2 | 5/5 | 87 s | smelter+depot |
| S5 | 10 | 4320 | 5202 | 28.7k | 18.3k | 53/37/45 | 5/4/4 | 5/5 | 4:52 | depot |
| S5 | 15 | 10.4k | 110.2k | 125.2k | 86.6k | 60/44/54 | 6/5/5 | 5/5 | 5:39 | smelter+depot |
| S5 | 30 | 25.7k | 1.81M | 0.0 | 538.7k | 60/54/67 | 7/7/6 | 5/5 | 27:21 | depot |
| S5 | 60 | 59.1k | 24.83M | 0.0 | 212.7k | 62/62/77 | 8/8/7 | 5/5 | 55:02 | mine+depot |
| S6 | 1 | 12.0 | 39.0 | 49.0 | 30.0 | 5/4/3 | 0/0/0 | 0/5 | 40 s | depot |
| S6 | 5 | 504 | 7383 | 3678 | 967 | 33/17/21 | 3/2/2 | 5/5 | 99 s | smelter+depot |
| S6 | 10 | 4416 | 2990 | 45.1k | 17.7k | 56/37/46 | 5/4/4 | 5/5 | 6:40 | smelter+depot |
| S6 | 15 | 10.8k | 11.5k | 151.9k | 88.3k | 60/47/56 | 6/5/5 | 5/5 | 9:52 | depot |
| S6 | 30 | 25.7k | 2.33M | 0.0 | 552.1k | 60/54/67 | 7/7/6 | 5/5 | 27:21 | depot |
| S6 | 60 | 59.1k | 26.03M | 0.0 | 215.3k | 62/62/77 | 8/8/7 | 5/5 | 55:02 | mine+depot |

### Model B: state over time

| Strategy | Minute | Income/s | Money | Ore | Steel | Machines (mine/smelter/depot) | Upgrades bought | Research | Payback of last investment | Limited by |
|---|---|---|---|---|---|---|---|---|---|---|
| S1 | 1 | 2.0 | 120 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 5 | 2.0 | 600 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 10 | 2.0 | 1200 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 15 | 2.0 | 1800 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 30 | 2.0 | 3600 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 60 | 2.0 | 7200 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S2 | 1 | 8.0 | 45.0 | 42.0 | 22.0 | 6/3/2 | 0/0/0 | 0/5 | 36 s | depot |
| S2 | 5 | 272 | 531 | 112 | 643 | 22/18/17 | 3/2/2 | 0/5 | 64 s | depot |
| S2 | 10 | 1088 | 51.4k | 0.0 | 440 | 34/34/34 | 4/4/3 | 0/5 | 5:46 | mine+depot |
| S2 | 15 | 2816 | 5555 | 0.0 | 1456 | 44/44/44 | 5/5/4 | 0/5 | 11:40 | mine+depot |
| S2 | 30 | 7040 | 1.62M | 0.0 | 7840 | 55/55/55 | 6/6/5 | 0/5 | 25:22 | mine+depot |
| S2 | 60 | 16.6k | 3.13M | 0.0 | 0.0 | 65/65/65 | 7/7/7 | 0/5 | 51:19 | mine |
| S3 | 1 | 8.0 | 45.0 | 42.0 | 22.0 | 6/3/2 | 0/0/0 | 0/5 | 36 s | depot |
| S3 | 5 | 120 | 744 | 421 | 297 | 22/15/15 | 2/1/1 | 1/5 | 89 s | smelter+depot |
| S3 | 10 | 336 | 44.5k | 4735 | 1107 | 28/21/21 | 2/2/2 | 2/5 | 2:09 | mine+smelter+depot |
| S3 | 15 | 1488 | 12.8k | 3840 | 9902 | 41/21/31 | 4/3/3 | 4/5 | 3:04 | smelter+depot |
| S3 | 30 | 27.6k | 9229 | 280.2k | 253.3k | 68/64/53 | 6/5/6 | 5/5 | 9:37 | smelter |
| S3 | 60 | 145.2k | 561.8k | 4.58M | 7.20M | 84/84/75 | 8/7/8 | 5/5 | 42:06 | mine+smelter |
| S4 | 1 | 8.0 | 52.0 | 5.0 | 12.5 | 5/3/2 | 0/0/0 | 0/5 | 8 s | depot |
| S4 | 5 | 88.0 | 297 | 1320 | 165 | 13/11/11 | 2/2/1 | 1/5 | 30 s | depot |
| S4 | 10 | 672 | 32.3k | 8120 | 4175 | 29/21/21 | 3/3/3 | 2/5 | 18 s | smelter+depot |
| S4 | 15 | 2048 | 90.9k | 25.9k | 30.1k | 40/28/32 | 5/4/4 | 3/5 | 71 s | depot |
| S4 | 30 | 21.9k | 3.32M | 486.7k | 402.1k | 60/47/57 | 7/6/6 | 4/5 | 6:31 | depot |
| S4 | 60 | 140.0k | 34.19M | 0.0 | 3.68M | 81/67/67 | 8/8/8 | 5/5 | 6:55 | mine |
| S5 | 1 | 8.0 | 45.0 | 42.0 | 22.0 | 6/3/2 | 0/0/0 | 0/5 | 36 s | depot |
| S5 | 5 | 272 | 531 | 112 | 643 | 22/18/17 | 3/2/2 | 0/5 | 64 s | depot |
| S5 | 10 | 1056 | 19.0k | 30.1k | 4976 | 44/33/33 | 4/4/3 | 2/5 | 5:01 | depot |
| S5 | 15 | 3744 | 295.2k | 22.5k | 72.2k | 52/46/39 | 5/4/4 | 4/5 | 5:26 | depot |
| S5 | 30 | 31.7k | 3.97M | 324.0k | 884.1k | 73/64/55 | 7/6/6 | 5/5 | 10:45 | depot |
| S5 | 60 | 145.2k | 140.0k | 4.58M | 5.27M | 84/84/86 | 8/7/8 | 5/5 | 42:06 | mine+smelter |
| S6 | 1 | 12.0 | 39.0 | 49.0 | 30.0 | 5/4/3 | 0/0/0 | 0/5 | 40 s | depot |
| S6 | 5 | 254 | 1172 | 666 | 1206 | 31/20/20 | 2/2/2 | 0/5 | 2:08 | mine |
| S6 | 10 | 1056 | 39.8k | 31.9k | 12.1k | 44/33/33 | 4/4/3 | 2/5 | 5:01 | depot |
| S6 | 15 | 3744 | 369.9k | 29.8k | 84.1k | 52/46/39 | 5/4/4 | 4/5 | 5:41 | depot |
| S6 | 30 | 31.1k | 4.82M | 355.3k | 1.02M | 72/64/54 | 7/6/6 | 5/5 | 8:02 | depot |
| S6 | 60 | 145.2k | 959.0k | 0.0 | 123.7k | 84/84/86 | 8/8/8 | 5/5 | 49:11 | mine |

### Model C: state over time

| Strategy | Minute | Income/s | Money | Ore | Steel | Machines (mine/smelter/depot) | Upgrades bought | Research | Payback of last investment | Limited by |
|---|---|---|---|---|---|---|---|---|---|---|
| S1 | 1 | 2.0 | 120 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 5 | 2.0 | 600 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 10 | 2.0 | 1200 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 15 | 2.0 | 1800 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 30 | 2.0 | 3600 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S1 | 60 | 2.0 | 7200 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/5 | – | mine |
| S2 | 1 | 8.0 | 17.0 | 45.0 | 20.0 | 6/3/2 | 0/0/0 | 0/5 | 38 s | depot |
| S2 | 5 | 96.0 | 7.0 | 293 | 453 | 20/12/12 | 2/1/1 | 0/5 | 2:40 | smelter+depot |
| S2 | 10 | 336 | 4127 | 0.0 | 4840 | 21/21/21 | 4/3/2 | 0/5 | 4:23 | depot |
| S2 | 15 | 864 | 35.5k | 0.0 | 17.9k | 27/27/27 | 5/4/3 | 0/5 | 6:33 | depot |
| S2 | 30 | 5120 | 520.2k | 0.0 | 109.8k | 40/40/40 | 6/6/5 | 0/5 | 17:32 | mine+depot |
| S2 | 60 | 26.1k | 274.0k | 18.2k | 1.67M | 53/51/51 | 8/7/7 | 0/5 | 32:35 | smelter+depot |
| S3 | 1 | 8.0 | 121 | 28.0 | 18.0 | 4/2/2 | 0/0/0 | 0/5 | 38 s | mine+smelter+depot |
| S3 | 5 | 25.0 | 756 | 41.7 | 61.8 | 8/4/5 | 0/0/0 | 4/5 | 42 s | mine+smelter+depot |
| S3 | 10 | 528 | 10.1k | 5532 | 1991 | 31/18/22 | 3/2/2 | 5/5 | 2:32 | depot |
| S3 | 15 | 3360 | 5349 | 23.1k | 20.7k | 41/28/35 | 5/4/4 | 5/5 | 5:10 | smelter+depot |
| S3 | 30 | 19.2k | 1.00M | 241.7k | 575.0k | 41/40/50 | 7/6/6 | 5/5 | 19:44 | smelter+depot |
| S3 | 60 | 42.2k | 11.95M | 0.0 | 4.17M | 44/44/55 | 9/8/7 | 5/5 | 24:34 | depot |
| S4 | 1 | 8.0 | 36.0 | 5.0 | 12.5 | 5/3/2 | 0/0/0 | 0/5 | 9 s | depot |
| S4 | 5 | 30.0 | 194 | 0.0 | 5.6 | 8/4/5 | 0/0/0 | 5/5 | 5:00 | mine+smelter+depot |
| S4 | 10 | 660 | 16.4k | 1065 | 816 | 22/17/17 | 3/3/3 | 5/5 | 15 s | mine |
| S4 | 15 | 2784 | 289.1k | 42.0k | 7596 | 31/24/29 | 5/4/4 | 5/5 | 1:50 | depot |
| S4 | 30 | 20.2k | 832.1k | 627.8k | 0.0 | 44/42/42 | 7/6/7 | 5/5 | 2:26 | smelter |
| S4 | 60 | 86.0k | 27.96M | 2.73M | 710.8k | 58/49/56 | 9/8/8 | 5/5 | 14:44 | depot |
| S5 | 1 | 8.0 | 17.0 | 45.0 | 20.0 | 6/3/2 | 0/0/0 | 0/5 | 38 s | depot |
| S5 | 5 | 132 | 187 | 456 | 428 | 19/10/11 | 1/1/1 | 5/5 | 84 s | depot |
| S5 | 10 | 1344 | 35.4k | 16.3k | 6750 | 35/23/28 | 4/3/3 | 5/5 | 3:37 | depot |
| S5 | 15 | 3456 | 217.0k | 13.5k | 64.8k | 41/29/36 | 5/5/4 | 5/5 | 7:17 | depot |
| S5 | 30 | 19.2k | 281.3k | 159.7k | 628.9k | 41/40/50 | 7/7/6 | 5/5 | 19:44 | depot |
| S5 | 60 | 42.2k | 17.57M | 0.0 | 5.29M | 44/44/55 | 9/8/7 | 5/5 | 24:34 | depot |
| S6 | 1 | 12.0 | 53.0 | 53.0 | 29.0 | 5/3/3 | 0/0/0 | 0/5 | 43 s | smelter+depot |
| S6 | 5 | 165 | 696 | 363 | 467 | 21/11/14 | 1/1/1 | 5/5 | 95 s | mine+smelter+depot |
| S6 | 10 | 1344 | 15.1k | 10.6k | 10.4k | 35/23/28 | 4/4/3 | 5/5 | 3:37 | depot |
| S6 | 15 | 3456 | 296.4k | 0.0 | 76.0k | 41/29/36 | 5/5/4 | 5/5 | 7:17 | depot |
| S6 | 30 | 19.2k | 707.5k | 0.0 | 711.2k | 41/40/50 | 7/7/6 | 5/5 | 19:44 | depot |
| S6 | 60 | 42.2k | 18.50M | 1311 | 5.48M | 44/44/55 | 9/8/7 | 5/5 | 24:34 | depot |

### Model D: state over time

| Strategy | Minute | Income/s | Money | Ore | Steel | Machines (mine/smelter/depot) | Upgrades bought | Research | Payback of last investment | Limited by |
|---|---|---|---|---|---|---|---|---|---|---|
| S1 | 1 | 2.0 | 120 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/10 | – | mine |
| S1 | 5 | 2.0 | 600 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/10 | – | mine |
| S1 | 10 | 2.0 | 1200 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/10 | – | mine |
| S1 | 15 | 2.0 | 1800 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/10 | – | mine |
| S1 | 30 | 2.0 | 3600 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/10 | – | mine |
| S1 | 60 | 2.0 | 7200 | 0.0 | 0.0 | 1/1/1 | 0/0/0 | 0/10 | – | mine |
| S2 | 1 | 8.0 | 17.0 | 45.0 | 20.0 | 6/3/2 | 0/0/0 | 0/10 | 38 s | depot |
| S2 | 5 | 96.0 | 7.0 | 293 | 453 | 20/12/12 | 2/1/1 | 0/10 | 2:40 | smelter+depot |
| S2 | 10 | 336 | 4127 | 0.0 | 4840 | 21/21/21 | 4/3/2 | 0/10 | 4:23 | depot |
| S2 | 15 | 864 | 35.5k | 0.0 | 17.9k | 27/27/27 | 5/4/3 | 0/10 | 6:33 | depot |
| S2 | 30 | 5120 | 520.2k | 0.0 | 109.8k | 40/40/40 | 6/6/5 | 0/10 | 17:32 | mine+depot |
| S2 | 60 | 26.1k | 274.0k | 18.2k | 1.67M | 53/51/51 | 8/7/7 | 0/10 | 32:35 | smelter+depot |
| S3 | 1 | 8.0 | 17.0 | 45.0 | 20.0 | 6/3/2 | 0/0/0 | 0/10 | 38 s | depot |
| S3 | 5 | 24.0 | 1892 | 87.0 | 53.0 | 12/6/6 | 0/0/0 | 1/10 | 97 s | mine+smelter+depot |
| S3 | 10 | 120 | 409 | 305 | 674 | 20/11/15 | 1/1/1 | 3/10 | 2:16 | mine+depot |
| S3 | 15 | 1152 | 2026 | 2124 | 7446 | 32/24/24 | 3/3/3 | 4/10 | 2:22 | mine+depot |
| S3 | 30 | 11.5k | 830.8k | 194.4k | 116.9k | 40/39/40 | 5/5/5 | 6/10 | 4:15 | depot |
| S3 | 60 | 2.54M | 254.28M | 0.0 | 10.85M | 68/68/69 | 10/9/9 | 10/10 | 4:58 | depot |
| S4 | 1 | 8.0 | 36.0 | 5.0 | 12.5 | 5/3/2 | 0/0/0 | 0/10 | 9 s | depot |
| S4 | 5 | 44.0 | 1309 | 0.0 | 160 | 11/7/7 | 1/1/1 | 1/10 | 16 s | mine |
| S4 | 10 | 272 | 7353 | 2760 | 1750 | 18/12/17 | 3/2/2 | 3/10 | 37 s | depot |
| S4 | 15 | 2232 | 82.8k | 3180 | 6860 | 31/23/24 | 4/4/4 | 4/10 | 2:45 | mine |
| S4 | 30 | 30.2k | 494.3k | 708.5k | 369.8k | 44/35/42 | 7/6/7 | 5/10 | 13:32 | smelter |
| S4 | 60 | 3.48M | 158.41M | 16.68M | 10.91M | 65/63/63 | 10/9/10 | 10/10 | 59 s | smelter |
| S5 | 1 | 8.0 | 17.0 | 45.0 | 20.0 | 6/3/2 | 0/0/0 | 0/10 | 38 s | depot |
| S5 | 5 | 96.0 | 7.0 | 293 | 453 | 20/12/12 | 2/1/1 | 0/10 | 2:40 | smelter+depot |
| S5 | 10 | 432 | 12.2k | 7637 | 3759 | 24/18/18 | 3/3/2 | 3/10 | 2:18 | depot |
| S5 | 15 | 2880 | 85.2k | 9845 | 32.3k | 40/33/30 | 5/4/4 | 4/10 | 4:51 | depot |
| S5 | 30 | 43.2k | 27.5k | 3456 | 1.09M | 51/50/39 | 7/6/7 | 5/10 | 8:17 | mine+smelter |
| S5 | 60 | 8.96M | 515.87M | 903.2k | 33.62M | 81/81/76 | 11/10/11 | 10/10 | 14:55 | mine+smelter |
| S6 | 1 | 12.0 | 53.0 | 53.0 | 29.0 | 5/3/3 | 0/0/0 | 0/10 | 43 s | smelter+depot |
| S6 | 5 | 112 | 451 | 740 | 455 | 20/14/14 | 2/1/1 | 0/10 | 2:13 | smelter+depot |
| S6 | 10 | 912 | 426 | 8100 | 4925 | 27/20/19 | 3/3/3 | 3/10 | 81 s | depot |
| S6 | 15 | 2880 | 155.4k | 19.3k | 39.8k | 40/33/30 | 5/4/4 | 4/10 | 4:51 | depot |
| S6 | 30 | 44.1k | 784.3k | 6900 | 1.09M | 51/51/39 | 7/6/7 | 5/10 | 9:57 | mine+smelter+depot |
| S6 | 60 | 9.07M | 677.75M | 1.24M | 43.96M | 82/82/75 | 11/10/11 | 10/10 | 17:54 | mine+smelter |

### Waiting times

"Any" = every purchase. "Big" = a research, or income at least 10 % above the last big step. Each cell: number, median gap, longest gap.

| Model | Strategy | Any 0–10 min | Any 10–30 | Any 30–60 | Big 0–10 min | Big 10–30 | Big 30–60 |
|---|---|---|---|---|---|---|---|
| A | S2 | 110 / 3 s / 47 s | 69 / 4 s / 3:50 | 34 / 11 s / 9:24 | 22 / 15 s / 2:01 | 6 / 1:47 / 7:04 | 2 / 6:05 / 21:33 |
| A | S3 | 121 / 1 s / 63 s | 81 / 4 s / 2:49 | 24 / 17 s / 8:49 | 29 / 10 s / 63 s | 11 / 73 s / 4:57 | 3 / 7:36 / 15:06 |
| A | S4 | 77 / 5 s / 55 s | 108 / 5 s / 3:55 | 44 / 5 s / 15:10 | 37 / 15 s / 55 s | 26 / 25 s / 4:20 | 8 / 80 s / 15:50 |
| A | S5 | 150 / 2 s / 43 s | 53 / 6 s / 4:03 | 23 / 17 s / 8:49 | 29 / 11 s / 90 s | 7 / 1:45 / 6:22 | 3 / 4:54 / 17:48 |
| A | S6 | 154 / 2 s / 43 s | 49 / 7 s / 4:03 | 23 / 18 s / 8:48 | 29 / 13 s / 84 s | 7 / 1:45 / 6:42 | 3 / 4:42 / 18:11 |
| B | S2 | 110 / 3 s / 47 s | 69 / 4 s / 3:50 | 34 / 11 s / 9:24 | 22 / 15 s / 2:01 | 6 / 1:47 / 7:04 | 2 / 6:05 / 21:33 |
| B | S3 | 75 / 2 s / 2:12 | 129 / 2 s / 4:27 | 64 / 7 s / 10:46 | 19 / 15 s / 2:12 | 15 / 42 s / 4:44 | 6 / 2:34 / 14:17 |
| B | S4 | 79 / 5 s / 45 s | 105 / 5 s / 3:10 | 57 / 5 s / 10:10 | 32 / 15 s / 50 s | 25 / 30 s / 3:10 | 11 / 2:10 / 10:30 |
| B | S5 | 120 / 3 s / 47 s | 93 / 3 s / 3:37 | 66 / 9 s / 10:46 | 24 / 15 s / 1:48 | 12 / 61 s / 3:49 | 5 / 3:06 / 14:17 |
| B | S6 | 120 / 2 s / 48 s | 91 / 3 s / 3:37 | 69 / 10 s / 9:03 | 24 / 15 s / 85 s | 12 / 61 s / 4:00 | 5 / 7:12 / 9:03 |
| C | S2 | 69 / 5 s / 57 s | 65 / 5 s / 2:40 | 40 / 10 s / 6:49 | 17 / 20 s / 2:00 | 8 / 48 s / 6:38 | 3 / 6:19 / 19:55 |
| C | S3 | 80 / 3 s / 63 s | 72 / 5 s / 2:29 | 17 / 19 s / 7:46 | 23 / 15 s / 63 s | 12 / 42 s / 7:24 | 2 / 10:31 / 17:38 |
| C | S4 | 67 / 5 s / 50 s | 83 / 5 s / 5:05 | 40 / 5 s / 8:45 | 35 / 15 s / 50 s | 26 / 15 s / 5:20 | 10 / 2:05 / 9:00 |
| C | S5 | 98 / 3 s / 43 s | 55 / 6 s / 2:51 | 16 / 17 s / 7:46 | 24 / 19 s / 82 s | 8 / 69 s / 7:24 | 2 / 8:18 / 19:51 |
| C | S6 | 99 / 3 s / 38 s | 54 / 6 s / 2:51 | 16 / 17 s / 7:46 | 24 / 17 s / 82 s | 8 / 51 s / 7:24 | 2 / 7:56 / 20:13 |
| D | S2 | 69 / 5 s / 57 s | 65 / 5 s / 2:40 | 40 / 10 s / 6:49 | 17 / 20 s / 2:00 | 8 / 48 s / 6:38 | 3 / 6:19 / 19:55 |
| D | S3 | 49 / 5 s / 1:54 | 88 / 3 s / 5:13 | 103 / 2 s / 5:10 | 17 / 20 s / 1:54 | 15 / 72 s / 5:13 | 14 / 99 s / 5:16 |
| D | S4 | 54 / 5 s / 55 s | 89 / 5 s / 3:20 | 84 / 5 s / 5:45 | 26 / 15 s / 85 s | 31 / 20 s / 3:30 | 22 / 35 s / 5:45 |
| D | S5 | 68 / 4 s / 69 s | 94 / 3 s / 3:57 | 115 / 3 s / 4:01 | 18 / 21 s / 82 s | 13 / 39 s / 6:21 | 14 / 85 s / 5:02 |
| D | S6 | 75 / 4 s / 69 s | 88 / 3 s / 3:57 | 115 / 3 s / 4:01 | 19 / 18 s / 89 s | 12 / 47 s / 6:21 | 14 / 85 s / 4:37 |

### Bottleneck: share of the hour in which a machine type was the narrowest

| Model | Strategy | Mine | Smelter | Depot |
|---|---|---|---|---|
| A | S1 | 100 % | 0 % | 0 % |
| A | S2 | 75 % | 8 % | 16 % |
| A | S3 | 21 % | 4 % | 75 % |
| A | S4 | 22 % | 22 % | 56 % |
| A | S5 | 18 % | 4 % | 79 % |
| A | S6 | 17 % | 3 % | 80 % |
| B | S1 | 100 % | 0 % | 0 % |
| B | S2 | 75 % | 8 % | 16 % |
| B | S3 | 27 % | 30 % | 43 % |
| B | S4 | 25 % | 22 % | 53 % |
| B | S5 | 36 % | 23 % | 41 % |
| B | S6 | 7 % | 43 % | 50 % |
| C | S1 | 100 % | 0 % | 0 % |
| C | S2 | 47 % | 11 % | 42 % |
| C | S3 | 31 % | 8 % | 61 % |
| C | S4 | 25 % | 22 % | 53 % |
| C | S5 | 28 % | 8 % | 64 % |
| C | S6 | 6 % | 17 % | 77 % |
| D | S1 | 100 % | 0 % | 0 % |
| D | S2 | 47 % | 11 % | 42 % |
| D | S3 | 33 % | 26 % | 41 % |
| D | S4 | 21 % | 21 % | 58 % |
| D | S5 | 31 % | 22 % | 47 % |
| D | S6 | 9 % | 39 % | 52 % |

### Money earned in the hour, relative to S5

| Model | S1 | S2 | S3 | S4 | S5 | S6 |
|---|---|---|---|---|---|---|
| A | 0.0 % | 28.9 % | 91.4 % | 88.6 % | 100.0 % | 101.1 % |
| B | 0.0 % | 16.7 % | 73.0 % | 84.5 % | 100.0 % | 116.7 % |
| C | 0.0 % | 31.8 % | 92.5 % | 145.3 % | 100.0 % | 101.2 % |
| D | 0.0 % | 0.6 % | 20.6 % | 23.8 % | 100.0 % | 106.0 % |

### When each research is bought

| Model | Research | S3 | S4 | S5 |
|---|---|---|---|---|
| A | R00 | 1:46 | 1:50 | 3:10 |
| A | R01 | 2:17 | 2:15 | 3:28 |
| A | R02 | 3:07 | 2:50 | 3:44 |
| A | R03 | 4:05 | 3:30 | 3:17 |
| A | R04 | 5:23 | 4:55 | 3:59 |
| B | R00 | 3:58 | 4:25 | 8:44 |
| B | R01 | 6:34 | 7:10 | 8:55 |
| B | R02 | 10:17 | 11:15 | 13:17 |
| B | R03 | 14:22 | 15:15 | 11:51 |
| B | R04 | 24:30 | 38:05 | 21:10 |
| C | R00 | 1:48 | 1:50 | 4:00 |
| C | R01 | 2:19 | 2:15 | 4:17 |
| C | R02 | 3:09 | 2:50 | 4:43 |
| C | R03 | 4:08 | 3:30 | 4:09 |
| C | R04 | 5:30 | 4:55 | 4:57 |
| D | R00 | 3:03 | 3:25 | 5:44 |
| D | R01 | 5:26 | 5:25 | 6:05 |
| D | R02 | 9:22 | 8:45 | 11:20 |
| D | R03 | 12:37 | 11:25 | 8:51 |
| D | R04 | 23:11 | 26:20 | 19:31 |
| D | R05 | 27:48 | 30:25 | 37:00 |
| D | R06 | 33:09 | 32:40 | 36:27 |
| D | R07 | 38:57 | 39:45 | 35:02 |
| D | R08 | 47:37 | 53:45 | 41:16 |
| D | R09 | 54:32 | 59:25 | 46:26 |

### Side calculations

```
Offline: one absence of 8 h after x minutes of play (S5), earnings against the price of all research still missing
 A after 10 min: 124.4M earned offline, missing research costs 0, active play earned 653.1k so far
 A after 30 min: 741.0M earned offline, missing research costs 0, active play earned 20.4M so far
 B after 10 min: 30.4M earned offline, missing research costs 2.2M, active play earned 237.0k so far
 B after 30 min: 912.4M earned offline, missing research costs 0, active play earned 17.7M so far
 C after 10 min: 38.7M earned offline, missing research costs 0, active play earned 197.7k so far
 C after 30 min: 553.0M earned offline, missing research costs 0, active play earned 11.0M so far
 D after 10 min: 12.4M earned offline, missing research costs 140.4M, active play earned 82.0k so far
 D after 30 min: 1.24B earned offline, missing research costs 139.5M, active play earned 13.0M so far
Old saves: income of a v0.3 player (S4) at each mark, same factory under model D
 1 min: 8/s -> 8/s; next mine 21 -> 25; next mine upgrade 150 -> 300; research kept 0
 5 min: 30/s -> 45/s; next mine 27 -> 36; next mine upgrade 750 -> 1.2k; research kept 5
 10 min: 840/s -> 1.4k/s; next mine 501 -> 1.6k; next mine upgrade 18.8k -> 19.2k; research kept 5
 15 min: 4.1k/s -> 7.3k/s; next mine 2.7k -> 14.7k; next mine upgrade 468.8k -> 307.2k; research kept 5
 30 min: 21.9k/s -> 32.8k/s; next mine 43.8k -> 563.5k; next mine upgrade 11.7M -> 4.9M; research kept 5
 60 min: 64.3k/s -> 115.8k/s; next mine 177.4k -> 3.5M; next mine upgrade 58.6M -> 19.7M; research kept 5
Sensitivity of model D (minutes: lab / first technology / initial tree / all research)
 research prices -25 %, S3: 2.7 / 4.5 / 21.1 / 48.3, income at 60 min 5.5M/s
 research prices -25 %, S4: 3.0 / 5.3 / 23.8 / 55.1, income at 60 min 5.2M/s
 research prices -25 %, S5: 5.7 / 6.0 / 18.4 / 40.9, income at 60 min 12.2M/s
 as proposed, S3: 3.0 / 5.4 / 23.2 / 54.5, income at 60 min 2.5M/s
 as proposed, S4: 3.4 / 5.4 / 26.3 / 59.4, income at 60 min 3.5M/s
 as proposed, S5: 5.7 / 6.1 / 19.5 / 46.4, income at 60 min 9.0M/s
 research prices +25 %, S3: 3.4 / 5.9 / 24.8 / 57.5, income at 60 min 1.9M/s
 research prices +25 %, S4: 4.3 / 5.8 / 31.5 / –, income at 60 min 580.6k/s
 research prices +25 %, S5: 8.1 / 9.4 / 20.6 / 52.1, income at 60 min 5.5M/s
 S4 looking every 15 s: 5.3 / 7.0 / 35.5 / –, income at 60 min 387.1k/s
 S4 looking every 60 s: 21.0 / 27.0 / – / –, income at 60 min 576/s
 S6 with 10 taps/s: 6.6 / 6.8 / 18.8 / 45.5, income at 60 min 9.1M/s
Tapping only at the start: minutes until 100 income/s
 A: S5 3.5, S6 3.1
 B: S5 3.8, S6 4.2
 C: S5 4.5, S6 4.2
 D: S5 5.2, S6 4.8
Research skipped: income at 60 min without research as share of S5
 A: 28.1 %
 B: 11.5 %
 C: 61.8 %
 D: 0.3 %
```
