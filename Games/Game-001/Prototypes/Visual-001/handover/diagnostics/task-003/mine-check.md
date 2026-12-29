# Mine mechanics check

20 of 20 checks passed in 175 s.

| result | check | measured |
|---|---|---|
| ok | item trace identical to the approved build in all 20 runs | 20 of 20 runs: same hash, number of events and counters |
| ok | positions of all items outside the tub identical to the approved build (sampled once a second) | 20 of 20 runs |
| ok | all monitors clean in all 20 runs | 20 clean |
| ok | the monitors of the mine have measured the full motion | 17 recorded extremes show cylinder, door, ropes, ram, gates, hoses, wheels and the heaped load moving through their range |
| ok | ram and bank gate keep their speed and acceleration limits | ram: speed 1.1553 (limit 1.1700); ram: change of speed in one step 0.0250 (limit 0.0250); bankGate: speed 2.2000 (limit 2.2000); bankGate: change of speed in one step 0.0750 (limit 0.0750); ram: step against its speed 1.6e-4 (limit 8.0e-4); bankGate: step against its speed 1.0e-13 (limit 1.0e-9) |
| ok | cage, counterweight, cylinder and rope leaving point move without a jump | largest step: cage 0.0219, counterweight 0.0219, cylinder 0.0034, leaving point 2.3e-4 tiles (limits 0.0233, 0.0233, 0.0040, 2.3e-4) |
| ok | order of the cycle: ram, pawl, bank gate and keps always lead the cage and the tub | all margins positive at 4 speeds; the head is in the cage only between kepsIn and unseat; the cage floor moves no faster than the creep speed when it is handed to the keps |
| ok | emergency stop and restart at 12 instants (every phase of the cycle): monitors clean, brake applied, everything at rest | 11 instants with ore on the belt, 1 with the loaded cage moving in the shaft; the instant known from the approved build loses the same lump at the bucket elevator and nothing else fails |
| ok | the stop instants include a loaded belt and a loaded cage in mid-shaft | 11 / 1 |
| ok | full hopper: the loaded tub waits in the cage on the keps, ram at the tub, bank gate open, brake applied | after 1119 s without trucks: {"ramOn":true,"pawl":1,"gate":1,"keps":1,"brake":1,"onKeps":true,"hop":11}; no monitor failed |
| ok | full hopper: restart under load when trucks return | loads raised after the restart: 9; no monitor failed |
| ok | the stage of the mine changes neither the item trace nor the motion of the mine | stages [k, 2, 2], k = 0..4, 120 s at speed 1: trace ab07a300 ab07a300 ab07a300 ab07a300 ab07a300; mine state at every step 126cbb06 126cbb06 126cbb06 126cbb06 126cbb06 |
| ok | change of stage at 8 instants in 4 directions (32 runs): nothing is reset, monitors clean, trace unchanged | phase, timers, positions and angles of the mine are at every step those of a plant that never changed its stage; the design objects are patched in place and equal a fresh design of the new stage; one restage event per change; the sheaves turn on without a jump |
| ok | restage: the same stage changes nothing, a wrong stage is refused, the event names both stages | {"same":true,"seven":false,"text":false,"events":0,"event":{"from":2,"to":3}} |
| ok | 10 faults are each found by their monitor; the same run without a fault is clean |  |
| ok | ropes on the drum: one layer, each rope within its half, total length constant, rim speed = rope speed | pitch 0.02 >= rope 0.016; width of the wraps = turns x pitch to 4.4e-16; length change 7.1e-15; drum rim against cage travel 2.7e-16 per step over 2744 moving steps |
| ok | hoses: fixed length, ends on their fittings, slack, no kink | length error below 1.6e-14 (limit 1e-4); slack at least 30.7 %; bend radius at least 4.38 hose radii |
| ok | slide gate: the plate never closes into a lump (it did in the approved build) | now the plate stays 0.0050 tiles clear; with the approved closing rule (fault gateCut) it cuts 0.1154 tiles into the lump; the release steps are the same (trace check above) |
| ok | tub load at rest: a heap of two layers, no lump through the door or the rear wall | 7.6 overlapping pairs per load, deepest 0.079; the two lanes still overlap and stand 0.040 through the side walls (two lumps are wider than the tub) |
| ok | the new state of the mine is deterministic | b08c143da8369555 = b08c143da8369555 |

## Item trace against the approved build (600 s per run)

| stage | speed | events approved | events now | hash approved | hash now | created/charged/cast/sold approved | now | positions outside the tub | failed monitors |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 4605 | 4605 | 497e89e30cf55d740ef8461f | same | 240/215/35/16 | 240/215/35/16 | same | 0 |
| 0 | 1 | 5409 | 5409 | 4e9cd4f3484f2db6e3861137 | same | 280/254/42/16 | 280/254/42/16 | same | 0 |
| 0 | 2 | 6137 | 6137 | aece2a4c4ea4aca31ae64608 | same | 312/289/48/16 | 312/289/48/16 | same | 0 |
| 0 | 3 | 6137 | 6137 | aece2a4c4ea4aca31ae64608 | same | 312/289/48/16 | 312/289/48/16 | same | 0 |
| 1 | 0 | 4505 | 4505 | 475e2a7e0d241f2d4d389238 | same | 232/211/34/16 | 232/211/34/16 | same | 0 |
| 1 | 1 | 5112 | 5112 | bada69e08ad4592f57ca2dd8 | same | 264/240/39/16 | 264/240/39/16 | same | 0 |
| 1 | 2 | 5835 | 5835 | ea62c539d598e57ed9bb14e6 | same | 296/273/45/16 | 296/273/45/16 | same | 0 |
| 1 | 3 | 5835 | 5835 | ea62c539d598e57ed9bb14e6 | same | 296/273/45/16 | 296/273/45/16 | same | 0 |
| 2 | 0 | 4341 | 4341 | 789b1d7bf56393099fe0e40a | same | 224/200/33/16 | 224/200/33/16 | same | 0 |
| 2 | 1 | 5087 | 5087 | ca2a3ada1421e7d003e22ca9 | same | 264/238/39/16 | 264/238/39/16 | same | 0 |
| 2 | 2 | 5772 | 5772 | 787ad0c9feae5f97cbf968fe | same | 296/272/45/16 | 296/272/45/16 | same | 0 |
| 2 | 3 | 5772 | 5772 | 787ad0c9feae5f97cbf968fe | same | 296/272/45/16 | 296/272/45/16 | same | 0 |
| 3 | 0 | 4222 | 4222 | 9cf5e12171751146fb5f0096 | same | 224/198/32/8 | 224/198/32/8 | same | 0 |
| 3 | 1 | 4968 | 4968 | 8d2603da892804587930b988 | same | 256/233/38/8 | 256/233/38/8 | same | 0 |
| 3 | 2 | 5475 | 5475 | cb94f518b7d92403e65e5ad6 | same | 280/258/42/16 | 280/258/42/16 | same | 0 |
| 3 | 3 | 5475 | 5475 | cb94f518b7d92403e65e5ad6 | same | 280/258/42/16 | 280/258/42/16 | same | 0 |
| 4 | 0 | 4031 | 4031 | a0e362b4b2eb1a9bbe89ebb4 | same | 216/188/31/8 | 216/188/31/8 | same | 0 |
| 4 | 1 | 4711 | 4711 | ef4142f7270685fbd9be6284 | same | 248/222/36/8 | 248/222/36/8 | same | 0 |
| 4 | 2 | 5317 | 5317 | c457adc4fb2c106c3168740c | same | 272/250/41/16 | 272/250/41/16 | same | 0 |
| 4 | 3 | 5317 | 5317 | c457adc4fb2c106c3168740c | same | 272/250/41/16 | 272/250/41/16 | same | 0 |

## Continuity of the mine state over all 20 runs (largest values)

| state | unit | change per step | as speed (/s) | change of speed per step (/s) | as acceleration (/s2) |
|---|---|---|---|---|---|
| ram | tiles | 0.00963 | 1.155 | 0.0504 | 6.04 |
| bankGate | 0..1 | 0.01833 | 2.200 | 0.0750 | 9.00 |
| door | rad | 0.09795 | 11.754 | 12.1282 | 1455.38 |
| gate | 0..1 | 0.04167 | 5.000 | 5.0000 | 600.00 |
| pawl | 0..1 | 0.08333 | 10.000 | 10.0000 | 1200.00 |
| keps | 0..1 | 0.02917 | 3.500 | 3.5000 | 420.00 |
| brake | 0..1 | 0.05000 | 6.000 | 6.0000 | 720.00 |
| cylinder | tiles | 0.00337 | 0.404 | 0.0186 | 2.23 |
| counter | tiles | 0.02193 | 2.632 | 0.1091 | 13.10 |
| cage | tiles | 0.02191 | 2.629 | 0.1089 | 13.07 |
| tilt | rad | 0.00977 | 1.173 | 0.0505 | 6.06 |
| tubX | tiles | 0.00963 | 1.155 | 0.0504 | 6.04 |
| yLeave | tiles | 2.3e-4 | 0.028 | 0.0012 | 0.15 |
| z | tiles | 0.02167 | 2.600 | 0.1145 | 13.74 |

## Order of the cycle, stage index 2: smallest margins in steps of 1/120 s over all cycles of 300 s

| speed | cycles | head enters the cage after kepsIn began | head at the tub before the tub moves | pawl hooked before the tub moves | gate open before the tub nose is at the leaf | pawl lifted before the cage lifts off | head out of the cage before the cage leaves | head home before the cage leaves | gate shut before the cage leaves | pawl ahead of the rising pin (0..1) | step of the cage floor when it is handed to the keps | floor below bolt tops while bolts move | slide gate shut before it opens again |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 14 | 45 | 28 | 17 | 38 | 9 | 59 | 25 | 60 | 0.000 | 0.000000 | 0.00000 | yes, >= 26 steps |
| 1 | 16 | 45 | 28 | 17 | 35 | 9 | 59 | 25 | 59 | 0.000 | 0.000000 | 0.00000 | yes, >= 24 steps |
| 2 | 18 | 45 | 28 | 17 | 35 | 9 | 59 | 25 | 59 | 0.000 | 0.000000 | 0.00000 | yes, >= 24 steps |
| 3 | 18 | 45 | 28 | 17 | 35 | 9 | 59 | 25 | 59 | 0.000 | 0.000000 | 0.00000 | yes, >= 24 steps |

## Emergency stop for 3 s and restart, stage index 2 (run 150 s)

| speed | stopped in | at step | lumps in the tub | lumps on the belt | cage z | cage speed | brake after 3 s | mine after 3 s | material lost | lost in the approved build | monitors |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | below | 1966 | 0 | 2 | -1.25 | 0.00 | 1 | at rest | 0 | 0 | clean |
| 1 | up | 2290 | 8 | 2 | -0.25 | 1.30 | 1 | at rest | 0 | 0 | clean |
| 1 | kepsIn | 2510 | 8 | 2 | 2.04 | 0.00 | 1 | at rest | 0 | 0 | clean |
| 1 | seat | 2558 | 8 | 2 | 2.03 | -0.15 | 1 | at rest | 0 | 0 | clean |
| 0 | wait | 3223 | 8 | 1 | 2.00 | 0.00 | 1 | at rest | 0 | 0 | clean |
| 1 | ramOut | 2679 | 8 | 1 | 2.00 | 0.00 | 1 | at rest | 0 | 0 | clean |
| 1 | tip | 2929 | 7 | 0 | 2.00 | 0.00 | 1 | at rest | 0 | 0 | clean |
| 2 | tipBack | 2988 | 0 | 0 | 2.00 | 0.00 | 1 | at rest | 0 | 0 | clean |
| 1 | ramBack | 3306 | 0 | 1 | 2.00 | 0.00 | 1 | at rest | 0 | 0 | clean |
| 0 | unseat | 4250 | 0 | 2 | 2.01 | 0.15 | 1 | at rest | 0 | 0 | clean |
| 1 | kepsOut | 3471 | 0 | 2 | 2.04 | 0.00 | 1 | at rest | 0 | 0 | clean |
| 2 | down | 3498 | 0 | 2 | 0.88 | -2.03 | 1 | at rest | 0 | 0 | clean |
| 0 | down (known loss at the elevator) | 4600 | 0 | 3 | -0.23 | -1.20 | 1 | at rest | 1 | 1 | clean |

## Change of the mine stage in the running plant (speed 1, 120 s per run)

| change | stage index | changed in the middle of | monitors clean, same trace, same mine state at every step, design patched in place | largest turn of a sheave in the step of the change (rad) |
|---|---|---|---|---|
| level 39 > 40 | 1 > 2 | up down seat ramOut tip ramBack kepsOut below | 8 of 8 | 0.0370 |
| level 59 > 60 | 2 > 3 | up down seat ramOut tip ramBack kepsOut below | 8 of 8 | 0.0370 |
| level 60 > 59 | 3 > 2 | up down seat ramOut tip ramBack kepsOut below | 8 of 8 | 0.0370 |
| level 40 > 39 | 2 > 1 | up down seat ramOut tip ramBack kepsOut below | 8 of 8 | 0.0417 |

## Faults switched on one at a time (speed 1, 60 s, stage index 2)

| fault | monitor meant to find it | result | failures | first failure | other monitors that also failed |
|---|---|---|---|---|---|
| drawSign | visible rotation | found | 5488 | 1.175 s: rim vs contact: sheave1 0.01415 > 0.000001 sheave1 | - |
| ropeSlip | rope continuity | found | 12554 | 1.175 s: hoist: sheave rim vs rope 0.000001769 > 0.000001 | visible rotation |
| detachedRope | rope attachment | found | 2322 | 0.008 s: cage rope end off its hanger 1.730 > 0.000001 | rope continuity |
| duplicateLoad | single owner | found | 63 | 8.142 s: the tub holds lump 2 which is owned by flight | velocity continuity |
| ramThroughCage | tub ram | found | 1140 | 12.4 s: head inside the cage while the cage is not held at the bank (kepsOut) | - |
| gateEarly | bank gate | found | 365 | 10.567 s: leaf to tub and ram 0.008080 < 0.01 | - |
| cwOffGuide | counterweight | found | 7200 | 0.008 s: counterweight beside its guides 0.06000 > 0.000001 | - |
| brakeOpen | brake | found | 163 | 4.483 s: the drum stands with the brake released | - |
| gateCut | slide gate | found | 1770 | 9.642 s: plate inside a lump 0.005567 > 0.003 ore 2 as flight | - |
| doorStuck | tub door | found | 970 | 8.208 s: lump through the door plate 0.0008282 > 0.000001 ore 2 | - |

## Ropes on the drum over the whole travel (stage index 2)

| rope | wraps, least | wraps, most | band on the drum, y from | to | its half of the drum, from | to |
|---|---|---|---|---|---|---|
| 1 cage | 3.000 | 4.746 | 4.2225 | 4.3175 | 4.2030 | 4.5270 |
| 2 counterweight | 2.999 | 4.746 | 4.7825 | 4.8775 | 4.5730 | 4.8970 |

## Hoses over the whole tilt (377 different angles)

| hose | length | largest length error | least slack | smallest bend radius | in hose radii | ends off their fittings |
|---|---|---|---|---|---|---|
| 1 | 0.25 | 4.0e-15 | 45.5 % | 0.0526 | 4.38 | 0.0e+0 |
| 2 | 0.49 | 1.6e-14 | 30.7 % | 0.0772 | 6.43 | 0.0e+0 |

## Load in the level tub (17 loads, stage index 2, speed 1)

| overlapping pairs per load (approved build: 18.0) | deepest overlap (approved: 0.125) | beyond the door plane (approved: 0.065) | beyond the rear wall (approved: 0.030) | beyond a side wall (approved: 0.040) | above the rim (approved: none) |
|---|---|---|---|---|---|
| 7.6 | 0.079 | 0.000 | 0.000 | 0.040 | 0.191 |
