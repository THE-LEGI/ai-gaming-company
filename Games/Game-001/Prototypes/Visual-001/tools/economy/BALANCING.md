# Balancing – experimental

Every number is a first proposal in `src/catalog.js`. From GameCore and not free to choose here: 2 ore for 1 steel, 1 ore and 1 steel per second for each machine, steel at 4, upgrades of mine (300, ×4) and smelter (800, ×4), 2 hours of absence at the start.

| Facility | Per minute at level 1 | Upgrade | | Sale | |
|---|---|---|---|---|---|
| Forestry | 12 logs | 40, ×2 | | log | 1 |
| Sawmill | 7.5 logs → 15 wood | 60, ×2 | | wood | 1 |
| Quarry | 12 stone | 90, ×2 | | stone | 2 |

Yard 120 units, warehouse 240, at most 40 percent of one resource each. 3 vehicles with 5 units, 2.5 tiles per second. One crew.

## Example projects
Measured from the order to the end, in a running works with an empty yard, everything automatic (`tests/reports/examples.json`).

| | Project | Material | Work | Minutes | Effect |
|---|---|---|---|---|---|
| A | Small wooden bridge | 50 wood | 90 s | 5.1 | journeys to the quarry 25 % faster |
| B | Stone road | 40 stone | 90 s | 4.6 | all journeys 50 % faster |
| C | Abandoned windmill | 40 wood, 20 stone | 120 s | 5.0 | sawmill gets a second line |
| D | Small warehouse | 50 wood, 30 stone | 100 s | 5.3 | 240 units of room |
| E | Railway section | 30 wood, 40 stone, 40 steel | 120 s | 8.1 | 25 instead of 5 units per journey to market |
| F | Railway bridge | 50 stone, 80 steel | 180 s | 12.8 | journeys to the region twice as fast, 25 units |

Also defined, not measured one by one: sawmill, quarry, second forestry, house, iron mine, watermill (quarry gets a second line), tower, old station (one more vehicle).

Recovery: cancelling 80 %, moving 80 %, demolition 50 % of the built-in material, rounded down.

## The way to steel
Sawmill → wooden bridge → quarry → stone road → old iron mine. Five reference players (`tests/player.cjs`), minutes until the first steel:

| Player | looks every | first step | Steel |
|---|---|---|---|
| calm | 45 s | after 90 s | **20.9** |
| normal, buys upgrades | 20 s | 45 s | **21.3** |
| fast, buys upgrades | 5 s | 5 s | **20.7** |
| spends everything at once | 5 s | 5 s | **21.5** |
| onlooker | 90 s | 180 s | **21.6** |

Target 15 to 25 minutes. The normal player finishes a building after 2.0, 6.6, 12.0, 16.4 and 21.0 minutes. No purchase, advertisement or payment is needed anywhere.

**What this shows:** all players arrive within a minute of each other. That is safe, but skill and upgrades are hardly worth anything on the way: about half of the time is waiting for material, and three vehicles are the limit, not the forest. If acting well should be rewarded, an early fourth vehicle is the first thing to try. These are simulated players; whether 21 minutes *feel* good only real players can say.

**After steel** the isolated money grows quickly (over 1000 in half an hour). In the game this is decided by GameCore, not here.

## Dead ends
60 chance players pressed everything for 25 minutes, also demolishing and discarding. From every state they left, a normal player with automatic distribution reached steel again, at the latest after 20 minutes. `progression.reachable(eco)` answers the question at any time. In manual mode a player can stop everything (for example 100 % for a destination without need and no overflow); the way out is always the button "Automatisch".
