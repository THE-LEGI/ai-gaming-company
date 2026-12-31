# The inside of the furnace (ALPHA 09A)

What the furnace does, where every part stands, which file owns what. Measures: `D.smelt` in `tools/handover/mech/design.js` (one place). One tile = 2 m, x to the lower right, y to the lower left, z up. The works of the game always use machine stage index 2 (`D.smelt` for the other indices exists for the test pages); the five looks differ in construction, not in the position of ports.

## The process

A **shaft furnace with a grate bed over a hearth** (Rostschachtofen). The hot blast enters under the grate, the ore lies on a glowing bed on the grate, melts and drips through it into the hearth; the hearth is joined to a small forehearth, whose stopper lets the metal out into the runner.

| Step | What happens | Owner (simulation) |
|---|---|---|
| 1 | Ore arrives from the conveyor | `belt`, `flight` A |
| 2 | It falls into the charging hopper and lies on its real walls and on the other lumps | `hopF` |
| 3 | The feed gate lets out one lump at a time: two blades on one slide, the lower one opens only while the upper one holds the next lump | `S.feedGate` |
| 4, 5 | Feed chute, elevator boot, bucket elevator | `flight` B, `boot`, `bucket` |
| 6 | Discharge chute, roof hatch, inner chute, funnel; the double flap opens for the lump and shuts behind it | `flight` C, then `S.smelt.lumps` |
| 7 | The lump falls through the shaft onto the bed | `S.smelt.lumps` |
| 8 | It is heated: dark, red, orange, yellow | `lump.T` |
| 9 | At 1390 degrees it melts away from outside; the melt gathers into drops, which fall through bed and grate into the hearth | `lump.m`, `S.smelt.drops` |
| 10 | The stopper rises only over a waiting, incomplete mould | `S.fur.stopper` |
| 11 | The metal runs down the runner (0.06 tiles fall on 1.1) through the arch | `S.fur.pipe` |
| 12 | The mould below the spout is filled | ingot `f` |
| 13, 14 | The mould chain carries it through the spray; colour follows its temperature | ingot `T` |
| 15 | At the head wheel the ingot slides over the plate onto the roller table | `flight` D, `table` |
| 16 | Crane and warehouse as before | `tong`, `store` |

**Represented realistically:** gravity feed, ore resting on what really carries it, a lock against the hot gas (double flap), blast from below, countercurrent heating, melting from outside inwards, hearth and forehearth as joined vessels at one level, a stopper rod, a runner with a fall, one mould at a time, cooling by water spray and air, conserved mass at every step, the volume that leaves the hearth equals the volume that fills the mould.

**Compressed for the game:** one step of smelting instead of iron making and steel making (the ingot is called steel in the game); fuel, slag and gas analysis are not simulated (charcoal, coke or gas are shown as the bed and the burners, their supply is not counted); a lump needs about eight seconds instead of hours; six lumps give one ingot although an ingot has more volume than six drawn lumps. **Visual batches are not resources of the game:** the drawn lumps and ingots show the pace of the works; amounts, rates and prices come only from GameCore (2 ore : 1 steel) and are never read from or written by the picture.

## State of the simulation (contract)

`S.smelt`, advanced once per fixed step (1/120 s). The picture reads it and never changes it.

```
lumps   [{ id, variant, r0, r, m, p:[x,y,z], v, rot, w, T, at }]   ore inside the furnace, from the hatch to the last drop.
        m: units left, 1 -> 0;  r = r0 * cbrt(m);  T in degrees;  at: 'chute' | 'funnel' | 'shaft' | 'bed'
drops   [{ m, p, v, T }]                                            melt on its way from the bed into the hearth
flap    0 shut .. 1 open (both leaves, angle flap * D.smelt.flap.max), flapV
blast   0 .. 1 speed of the blast, blastA angle of the damper shaft / fan
damper  0 shut .. 1 open
bathT   temperature of the melt in hearth and forehearth;  bathZ its height;  crust 0 liquid .. 1 frozen skin
bedT    temperature of bed and grate
runnerT temperature of the lining of the runner
S.feedGate { g: 0..1, gV }  g = 0: lower blade shut, upper blade out;  g = 1: lower blade open, upper blade in
S.feedGatePose() -> { lower, upper, bars: [box, box], carriage, bracket, drive (cylinder): boxes { min, max }; rod: [p, p] }   world tiles
S.flapPose()     -> { angle, leaves: two plates with 4 corners each }
also             S.smelt.flowing (liquid enough to be tapped), idle (s), fanOn; S.fur.qT (temperature at the spout), pipeT;
                 S.wheels() 'blastFan' and 'blastDamper' (a angle, w rad/s; the damper angle is a quarter turn when shut, 0 when open)
```

`S.fur` keeps its fields (`solid`, `melt`, `heat`, `door`, `stopper`, `tapped`, `pipe`, `inPipe`, `qOut`): `solid` = sum of `lump.m`, `melt` = units in the hearth, new `drip` = sum of `drop.m`. `S.mass()` counts all of them.

Stop (`S.hold`): every drive brakes to a stop, blades, flap and stopper stand still or shut, nothing vanishes; what is falling lands on what is below it. The heat falls slowly. After the restart everything goes on from the state it is in.

## The picture (contract)

`tools/handover/world/smelter/vessel.js` and `hall.js`, loaded before `world/shell/furnace.js`. Everything is painted in world coordinates with the projection of the scene; what stands still is painted by the `still` steps of `world/shell.js` (kept as a bitmap), what moves by `live` steps. A painter may export `by()`, a string that names what its still steps depend on besides look, light and heat in ten steps (neither does today).

Inspection takes away the roof and the two walls towards the viewer (sill stays). The shaft is shown as a **section**: above the hearth the sector from -25 to 115 degrees (measured from +x towards +y, the viewer looks from 45 degrees) is cut out, in the hearth zone the sector from -25 to 90 degrees; the cut goes on as the plane x = 9 through the forehearth, so that hearth, passage, pool, seat and tap hole lie open in one line. The cut faces show the layers of the wall. Nothing is drawn transparent.

Painting order inside: floor and far walls (with the opening to the elevator) - chimney foot and flue - far part of blast main and ring - far half of the shaft with its inner face - bed, lumps, drops, melt - cut faces and near hearth wall - funnel and flap - inner chute with its ore - forehearth, stopper - near part of ring and main - control equipment in front - sill. Then, outside the house, the runner (through the arch) and the casting machine.
