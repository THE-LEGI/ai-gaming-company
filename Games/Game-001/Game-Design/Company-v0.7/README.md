# Endless Factory 0.7 – Company stages and achievements

Date: 2026-12-27. Times are calculated with fixed ways of playing in the real rules (steps of 0.2 s, six hours). They do not show that the feature is fun. Economy, research, contracts and offline limits are unchanged.

## Stages

A stage is reached when all its requirements are met, one stage after the other. It is permanent, costs nothing and resets nothing. It gives no bonus and unlocks nothing yet; the game does not claim otherwise.

| Stage | Money earned in total | Machines of every type | Steel per second the whole chain can carry | Research |
|---|---|---|---|---|
| C01 Kleinbetrieb | – | – | – | – |
| C02 Fabrik | 50,000 | 10 | 50 | – |
| C03 Industrieunternehmen | 150 million | 45 | 25,000 | 5 |
| C04 Industrieimperium | 15 billion | 75 | 400,000 | 10 |

Throughput = min(mine ÷ 2, smelter, depot). It is capacity, so a reservation for a contract does not lower it.

**Why these values:** They are read from the simulated factories: the state of S4 and S5 at about 10, 65 and 240 minutes, rounded. Total money is what takes time, machines of every type and throughput ask for a balanced factory, research ties in the laboratory. C02 needs no research, so nobody has to find the laboratory first.

## Time to each stage (minutes:seconds of active play)

| Strategy | C02 | C03 | C04 |
|---|---|---|---|
| S1 No interaction at all | – | – | – |
| S2 Machines only | 8:40 | – | – |
| S3 Research first | 12:25 | 81:24 | 260:08 |
| S4 Balanced (casual player) | 10:12 | 67:00 | 241:10 |
| S5 Fastest return | 8:44 | 70:43 | 243:27 |
| S6 Fastest return + 3 taps/s | 8:17 | 69:54 | 242:49 |
| C1 Fastest return + surplus stock only | 8:44 | 63:02 | 227:03 |
| C2 Fastest return + large steel, half reserved, surplus | 10:59 | 66:01 | 225:29 |
| C3 Casual + medium steel, half reserved, looks every 15 s | 13:02 | 70:30 | 231:26 |
| C4 Contract-focused: large steel, all reserved | 14:58 | 73:24 | 231:52 |
| C5 Contract-focused: small steel, all reserved | 9:49 | 72:25 | 249:45 |
| C6 Contract-focused: medium steel, all reserved | 10:14 | 68:57 | 237:59 |

Targets were 5–15, 45–90 and 180–360 minutes. Every strategy with research meets all three. S1 never buys anything and stays at C01; S2 never researches and stays at C02.

## Time to each single requirement

| Strategy | C02 money | C02 machines | C02 throughput | C03 money | C03 machines | C03 throughput | C03 research | C04 money | C04 machines | C04 throughput | C04 research |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S1 | – | – | – | – | – | – | – | – | – | – | – |
| S2 | 8:40 | 4:31 | 7:24 | 113:09 | 38:10 | 157:39 | – | – | 289:57 | – | – |
| S3 | 12:25 | 7:18 | 11:13 | 81:24 | 64:53 | 79:45 | 22:55 | 260:08 | 121:07 | 241:31 | 59:11 |
| S4 | 10:12 | 6:05 | 9:10 | 64:10 | 48:10 | 67:00 | 26:35 | 241:10 | 216:35 | 216:45 | 71:45 |
| S5 | 8:44 | 4:31 | 7:12 | 64:40 | 28:06 | 70:43 | 25:34 | 243:27 | 142:43 | 226:33 | 55:16 |
| S6 | 8:17 | 4:01 | 6:48 | 64:15 | 27:41 | 69:54 | 25:09 | 242:49 | 142:05 | 225:55 | 54:51 |
| C1 | 8:44 | 4:31 | 7:12 | 59:24 | 26:22 | 63:02 | 23:50 | 227:03 | 130:10 | 205:55 | 50:25 |
| C2 | 10:59 | 4:31 | 7:58 | 61:55 | 32:41 | 66:01 | 27:05 | 225:29 | 133:37 | 207:16 | 56:08 |
| C3 | 13:02 | 7:55 | 10:40 | 70:30 | 52:00 | 70:30 | 30:15 | 231:26 | 205:10 | 205:15 | 78:00 |
| C4 | 14:56 | 4:31 | 14:58 | 73:23 | 36:49 | 73:24 | 29:08 | 231:52 | 148:15 | 213:39 | 65:28 |
| C5 | 9:49 | 4:31 | 7:24 | 65:30 | 34:19 | 72:25 | 27:02 | 249:45 | 146:14 | 229:27 | 57:22 |
| C6 | 10:12 | 4:31 | 10:14 | 68:57 | 33:14 | 64:29 | 26:53 | 237:59 | 141:05 | 218:53 | 60:41 |

- Mostly total money or throughput comes last, at C04 always total money. All other requirements of C04 are met 17–26 minutes earlier.
- No requirement is a bottleneck that only waiting solves: every purchase raises income and shortens the wait.

## Achievements

Permanent, no bonus, no currency.

| Id | Name | Condition |
|---|---|---|
| F1 | Erstes Geld | 10,000 money earned in total |
| F2 | Großverdiener | 100 million money earned in total |
| F3 | Milliardär | 10 billion money earned in total |
| P1 | Maschinenpark | 100 machines together |
| P2 | Volle Kraft | 1,000 steel per second through the whole chain |
| P3 | Stahlgigant | 1 billion steel made, counted since v0.7 |
| R1 | Forschergeist | Laboratory researched (1 research) |
| R2 | Erste Stufe geschafft | 5 researches |
| R3 | Alles erforscht | 10 researches |
| K1 | Erster Kunde | 1 contract completed |
| K2 | Stammlieferant | 25 contracts completed |
| K3 | Gefragter Partner | Contract rank 5 (150 points) |

| Strategy | F1 | F2 | F3 | P1 | P2 | P3 | R1 | R2 | R3 | K1 | K2 | K3 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S1 | 83:21 | – | – | – | – | – | – | – | – | – | – | – |
| S2 | 5:08 | 99:45 | – | 17:09 | 23:45 | – | – | – | – | – | – | – |
| S3 | 7:26 | 76:20 | 230:53 | 23:32 | 26:21 | 190:05 | 3:03 | 22:55 | 59:11 | – | – | – |
| S4 | 5:56 | 57:27 | 215:21 | 20:35 | 20:25 | 167:37 | 3:25 | 26:35 | 71:45 | – | – | – |
| S5 | 5:08 | 58:23 | 213:03 | 14:22 | 24:24 | 171:42 | 5:44 | 25:34 | 55:16 | – | – | – |
| S6 | 4:45 | 57:58 | 212:25 | 13:57 | 23:59 | 171:04 | 5:21 | 25:09 | 54:51 | – | – | – |
| C1 | 5:08 | 53:47 | 196:28 | 14:22 | 22:40 | 165:42 | 5:44 | 23:50 | 50:25 | 21:52 | 305:59 | – |
| C2 | 5:08 | 57:04 | 200:49 | 16:37 | 26:10 | 170:37 | 5:44 | 27:05 | 56:08 | 12:42 | – | – |
| C3 | 8:09 | 61:45 | 204:45 | 24:45 | 24:35 | 168:40 | 3:25 | 30:15 | 78:00 | 8:30 | 186:30 | – |
| C4 | 5:08 | 65:28 | 204:04 | 25:30 | 25:47 | 173:51 | 5:44 | 29:08 | 65:28 | 14:56 | 194:29 | 194:29 |
| C5 | 5:08 | 61:03 | 217:51 | 16:19 | 25:22 | 177:15 | 5:44 | 27:02 | 57:22 | 7:22 | 46:07 | 280:31 |
| C6 | 5:08 | 60:41 | 208:53 | 20:07 | 23:42 | 174:57 | 5:44 | 26:53 | 60:41 | 10:12 | 101:37 | 218:53 |

"–" means not within six hours.

## Offline absences

S4, one absence, then active play goes on. Minutes of active play; the time away is not counted.

| Strategy | Leaves at | Away | C02 | C03 | C04 |
|---|---|---|---|---|---|
| S4 | 30 min | 1 h | 10:12 | 46:45 | 220:55 |
| S4 | 30 min | 8 h | 10:12 | 34:25 | 197:05 |
| S4 | 60 min | 1 h | 10:12 | 60:05 | 213:09 |
| S4 | 60 min | 8 h | 10:12 | 60:05 | 164:18 |

Offline production counts for total money, so an absence shortens active play. Machines and research still have to be bought, so no stage is reached by waiting alone unless only the money was missing.

## Ways to cheat the stages

| Try | Result |
|---|---|
| Hoard money instead of building | Cash does not count, only money earned. |
| Many machines of one kind | Every type and the weakest part of the chain count. |
| Accept, deliver and cancel contracts | Creates no steel and no earned money; made steel is counted once, in the smelter. |
| Contracts for faster stages | C1 reaches C04 about 16 minutes before S5. They help but are not needed. |
| Tapping | S6 is less than a minute ahead of S5 from C03 on. |
| Editing the save, setting the clock forward | Possible as before, harms only the own game. |

## Saves

- Format 5 in its own place. Formats 1 to 4 are read, nothing is lost, the old save stays untouched.
- Total money, machines, research, completed contracts and rank were always or already stored. Stages and achievements they prove are granted at once, with one message for the highest stage.
- **Steel made was never stored.** It starts at 0 in v0.7 and is not estimated. This affects only P3; the game says "gezählt seit Version 7".
- Damaged company data is rebuilt from the other numbers; the rest is kept and a copy of the original stays on the phone.

## Commands

`node company.js`, `node company.js S4 C1`, `node company.js offline S4`.
