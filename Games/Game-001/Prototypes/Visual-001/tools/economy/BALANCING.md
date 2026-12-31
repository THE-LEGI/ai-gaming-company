# Balancing – experimental

Every number is a first proposal in `src/catalog.js`. From GameCore and not free to choose here: 2 ore for 1 steel, 1 ore and 1 steel per second for each machine, steel at 4, upgrades of mine (300, ×4) and smelter (800, ×4), 2 hours of absence at the start.

| Facility | Per minute at level 1 | Upgrade | | Sale | |
|---|---|---|---|---|---|
| Forestry | 12 logs | 20, ×2 | | log | 2 |
| Sawmill | 6 logs → 12 wood | 25, ×2 | | wood | 3 |
| Quarry | 8.6 stone | 30, ×2 | | stone | 4 |

| Improvement | Effect of a level | Levels | Price |
|---|---|---|---|
| Vehicle | 3 → 8 vehicles | 5 | 15, ×1.8 |
| Loading area | 5 → 17 units per journey | 4 | 12, ×1.8 |
| Ramp | 6 → 3 s for loading and for unloading | 3 | 13, ×2 |
| Yard | 120 → 360 units | 4 | 13, ×1.6 |

Yard 120 units, warehouse 240, at most 40 percent of one resource each. 3 vehicles with 5 units, 3 tiles per second, 6 seconds each for loading and unloading. One crew. Building work is 80 percent of 10B.

## Example projects
Measured from the order to the end, in a running works with an empty yard, everything automatic (`tests/reports/examples.json`).

| | Project | Material | Work | Minutes | Effect |
|---|---|---|---|---|---|
| A | Small wooden bridge | 50 wood | 72 s | 7.7 | journeys to the quarry faster |
| B | Stone road | 40 stone | 72 s | 6.4 | all journeys 50 % faster |
| C | Abandoned windmill | 40 wood, 20 stone | 96 s | 7.0 | sawmill gets a second line |
| D | Small warehouse | 50 wood, 30 stone | 80 s | 8.3 | 240 units of room |
| E | Railway section | 30 wood, 40 stone, 40 steel | 96 s | 10.5 | 25 instead of 5 units per journey to market |
| F | Railway bridge | 50 stone, 80 steel | 144 s | 21.7 | journeys to the region faster, 25 units |

These are figures without any purchase and without planning ahead: they are longer than in 10B.

Also defined, not measured one by one: sawmill, quarry, second forestry, house, iron mine, watermill (quarry gets a second line), tower, old station (one more vehicle).

Recovery: cancelling 80 %, moving 80 %, demolition 50 % of the built-in material, rounded down.

## The way to steel
Sawmill → wooden bridge → quarry → stone road → old iron mine. Simulated players (`tests/player.cjs`), minutes until the first steel. All follow the same rules; they differ only in how often they look, how long they hesitate and what they buy. "15 variations": the same player 20 percent faster to slower and starting later.

| Player | looks every | plans ahead, buys | 10B | **10B.1** | 15 variations | Target |
|---|---|---|---|---|---|---|
| skilled | 10 s | yes, what brings most | 20.9 | **16.8** | 15.9–17.7 | 14–17 |
| normal | 45 s | buys what brings most | 20.6 | **19.9** | 18.2–20.6 | 18–23 |
| relaxed | 120 s | buys what is cheapest | 21.8 | **26.5** | 25.2–27.8 | 23–28 |
| mostly passive | 240 s | nothing | 22.5 | **31.0** | 29.4–33.2 | 28–35 |

The column 10B is the old source played by the same players (`tests/evidence/reference-before.json`). A few skilled variations end just above 17 minutes.

**What made the difference:** goods are worth more and improvements are cheap, so money is there early; loading takes time, so vehicles are a real limit; a planned building makes the automatic mode put material aside.

| Way to play, always looking every 10 s | Steel | |
|---|---|---|
| production first, then the rest | 16.6 | good |
| buys what brings most | 16.8 | good |
| transport first, then the rest | 17.7 | good |
| buys everything at once | 21.5 | loses about 5 minutes, no dead end |
| production only | 22.4 | |
| plans ahead, buys nothing | 23.5 | |
| transport only | 23.8 | |
| storage only | 24.3 | |
| only reacts quickly | 24.6 | |

So transport or storage alone is hardly better than buying nothing. They pay only together with production.

## Which purchase is best depends on the situation
Value of goods and money gained within 10 minutes, purchase given for nothing (`tests/logistics.cjs`):

| Situation | Best | Useless |
|---|---|---|
| large facilities, few vehicles | loading area +311, vehicle +170 | facilities 0 |
| many vehicles, small facilities | sawmill +392, quarry +370 | yard −28 |
| long way to the region | loading area +283 | ramp 0 |
| short ways, full loads | vehicle +892, ramp +212 | loading area at its end |
| full yard, large plans | forestry +224, yard +165 | loading area −26 |

A negative figure is real: other timing, or goods still on the way at the end. The screen says "Bringt zurzeit nichts" then.

**After steel** the isolated money grows quickly. In the game this is decided by GameCore, not here, and there these prices are soon very small.

## Dead ends
60 chance players pressed everything for 25 minutes, also buying, demolishing and discarding. From every state they left, a normal player with automatic distribution reached steel again, at the latest after 17 minutes. No purchase is needed to get on: the passive player buys none. `progression.reachable(eco)` answers the question at any time. In manual mode a player can stop everything (for example 100 % for a destination without need and no overflow); the way out is always the button "Automatisch".

These are simulated players. Whether it *feels* good only real players can say.
