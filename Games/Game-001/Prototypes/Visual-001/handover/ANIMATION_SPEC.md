# Animation specification – one complete production chain

Positions are in tiles (1 tile = 2 m): `local` = from the plot corner of the building, `world` = on the site.
All numbers are in `GEOMETRY.json`. The chain below runs in `mechanism-preview.html` as a wireframe and is tested
(`tests/mechanism.check.js`): material is conserved to the lump in 12 runs (3 stages x 4 speeds, at least 18 simulated minutes each),
no store overflows, a blocked warehouse stops everything upstream, and it restarts when released.

**Implemented where:** the full chain exists today only in the wireframe preview. The painted prototype scene still shows the
simpler animation set of Prototype 002, because the current pictures contain no shaft, tippler, elevator, mould chain or
crane runway and no replacement artwork may be made. The chain moves into the scene with the first template-based assets.

## 1. The process: where every piece comes from and where it goes

### Mine (plot world 1.2, 2.2)
| Step | Movement | From → to |
|---|---|---|
| 1 Extraction | underground, not shown; the cage waits below ground 2.8 s | – |
| 2 Cage loading | a loaded tub stands in the cage when it rises above the collar | shaft, local (1.9, 2.1, below 0) |
| 3 Lifting | cage rises 3.2 tiles to the bank; both sheaves turn exactly with the rope (angle = travel / radius); the counterweight sinks by the same amount | to bank, local (1.9, 2.1, 2.0) |
| 4 Docking | rope stretch: one damped bounce of 6 cm, then 0.45 s rest | – |
| 5 Tub out | the tub rolls out of the cage onto the tippler, 0.9 s, eased | to tippler, local (2.75, 2.1, 2.05) |
| 6 Tipping | the tippler turns to 135°, slowly at first, then faster; four lumps leave one after another at 72°, 90°, 106°, 120° | chute, local (2.95, 2.1, 1.95) → (3.25, 2.1, 1.6) |
| 7 Hopper filling | each lump slides down the chute (gravity minus friction), flies free and lands in the hopper; the fill level rises | hopper, local (3.35, 2.1), top at 1.5, capacity 12 lumps |
| 8 Return | tippler back (0.8 s), tub back into the cage (0.9 s), cage down | – |
| 9 Controlled discharge | the sliding gate opens for one lump at irregular intervals (0.44 to 1.16 s at normal speed), only while the belt runs and the loading point is free | gate, local (3.35, 2.1, 0.8) → outlet (3.9, 2.1, 0.62) |
| 10 Conveyor | the lump slides down the feeder trough onto the belt and rides 2.19 tiles up at 10.5° | world (5.1, 4.3, 0.55) → (7.25, 4.3, 0.95) |

If the hopper has no room for four more lumps, the cage waits at the bank with the loaded tub: state "congested".

### Furnace (plot world 7.4, 1.3)
| Step | Movement | From → to |
|---|---|---|
| 11 Ore intake | lumps fly off the belt end with the belt's speed into the charging hopper (capacity 8) | hopper, local (-0.35, 3.0), top at 0.8 |
| 12 Charging | a bucket elevator scoops one lump per bucket at the bottom, lifts it, tips it at the head; the lump slides down a covered chute into the charging hatch on the roof | local (-0.35, 3.0) up to wall + 1.0, then to hatch (1.3, 2.6, wall + 0.6) |
| 13 Heating | the furnace heats up over about 3.5 s when charged and cools over 7 s when idle; fire and smoke follow the heat | fire, local (1.6, 3.2, 0.7); smoke from the stack top |
| 14 Melting | ore becomes melt at up to 0.75 lumps/s; 4 lumps = 1 ingot; the furnace holds at most 8 lumps of melt | – |
| 15 Tapping | when 4 lumps of melt are ready and an empty mould stands under the spout: the stream runs down the runner (1.1 tiles at 1.5 tiles/s) | tap hole (1.6, 3.15, 0.45) → spout (1.6, 4.25, 0.4) |
| 16 Casting | the mould fills in 1.2 s; the stream stops at the tap hole and its tail runs out of the runner | mould under the spout, world (9.0, 5.55, 0.36) |
| 17 Mould movement | the chain of 8 moulds moves one pitch (0.5 tile) in 0.85 s, eased; it waits if the roller table is occupied | along y, world (9.0, 5.55) → (9.0, 9.55) |
| 18 Progressive cooling | each ingot cools by its own age: yellow-white → orange → red → dark red → steel grey (time constant 7 s) and goes on cooling on the table and in stock | – |
| 19 Discharge | at the end sprocket the mould tips; the ingot drops about 20 cm onto the roller table; the empty mould returns underneath | roller table start, world (9.0, 9.65, 0.32) |

### Warehouse (plot world 12.1, 4.3)
| Step | Movement | From → to |
|---|---|---|
| 20 Transfer | ingots travel on driven rollers, keep 0.6 tile distance, queue at the end stop | world (9.0, 9.65) → (13.5, 9.65) |
| 21 Crane pickup | the bridge crane travels to the table end, waits until the hook hangs still, lowers, grips (0.35 s), lifts | table end, local (1.4, 5.35, 0.4) |
| 22 Organised stacking | the ingot is set on the next free place: stacks of 4, 4 stacks per row, 4 rows = 64 ingots, filled row by row from the front left | stack origin local (1.9, 4.3), step 0.7 along x, 0.6 along -y, 0.13 per layer |
| 23 Truck arrival | a truck is called when 8 ingots are in stock; it brakes to a stop under the crane runway | lane world y 10.5, stop at x 14.7 |
| 24 Loading | the crane lifts a whole stack of up to 4 ingots and sets it on the bed; the truck's springs dip and recover; two stacks = full | truck bed, local (2.6, 6.2, 0.55) |
| 25 Departure and sale | the truck waits until the hook is clear, accelerates away; the sale is counted when it leaves the site | towards +x |

If stock is full and no truck comes, the crane stops storing, the table fills, the mould chain waits, the furnace holds its
melt, the elevator stops, the charging hopper fills, the belt stops with its load on it, the mine hopper fills and the cage waits at the
bank. Nothing is lost; when a truck comes, everything starts again in the reverse order.

## 2. Motion rules (decided after reviewing common practice)

Sources consulted: Glenn Fiedler, "Fix Your Timestep!" (fixed simulation step with an accumulator); the twelve principles of
animation as applied to games (Game Developer: "The 12 principles of animation in video games" – anticipation, follow-through,
overlapping and secondary action, slow in and slow out, timing); notes on rendering isometric sprites from 3D with an orthographic
camera (Kenney, OpenGameArt). Decisions:

1. **Fixed simulation step.** Movement is computed in steps of 1/120 s with an accumulator and a clamp of 0.1 s per frame, so it
   looks the same at 30, 60 and 120 pictures per second and does not jump after a pause.
2. **No linear starts or stops.** Every drive (hoist, belt, elevator, crane, truck) has a top speed and a maximum acceleration and
   follows a speed ramp; short indexed moves (tub, mould chain, tippler return) use a smooth ease.
3. **Gravity is real.** Free pieces fall with 9.81 m/s² (4.905 tiles/s²); pieces on chutes accelerate with the slope minus friction
   (coefficient 0.35). The tippler turns slowly first and faster as the load shifts.
4. **Mechanical coupling is exact.** Wheel angle = rope travel / wheel radius; the counterweight mirrors the cage; rope contact
   points on the wheels never move; belt marks move with belt speed; a mould moves only with the chain.
5. **Secondary movement comes from physics, not from decoration.** The crane load is a pendulum driven by the crane's
   acceleration; the crane waits until it hangs still before lowering. The truck is a spring-damper that dips when loaded.
   The cage bounces once on its rope when it stops. (Stylisation: the crane's swing is shown at a quarter of its physical size,
   because the game crane accelerates several times harder than a real one.)
6. **Irregular where reality is irregular.** Gate openings vary by ±45 %; lumps differ in size, colour and shape (6 variants,
   chosen per lump); ingots carry their own temperature.
7. **Regular where reality is regular.** Mould pitch, roller spacing, stack positions and crane stops are exact.
8. **States are visible:** idle, starting (ramping up, heating), running, stopping (ramping down, cooling), congested (waiting
   with load). Each machine changes state through its ramp, never by snapping.
9. **Representative batches.** Above the speed at which single pieces stay readable (2.5x), the machines do not get faster;
   one shown piece stands for N real ones (10 in the preview). The economy counts real units; only the picture is grouped.
10. **Nothing moves without a reason.** Fire, smoke and belts stop when production stops; idle machines stand still.
11. **Reduced motion:** the preview starts paused and plays on request; the game scene keeps its "Weniger Bewegung" setting.

## 3. Pivots, paths and what the game needs from each picture

| Part | Picture | Anchor in the picture | Moved by the game |
|---|---|---|---|
| Sheaves | `wheel_face.png` 256 px, face-on, hub in the centre | centre | rotated, then laid into the tower plane: `transform(60·R/124, 30·R/124, 0, 73.485·R/124)`, R = wheel radius in tiles |
| Cage | `cage.png` 192 x 256 | floor centre (96, 200) | along the shaft; hidden below ground by clipping at the collar |
| Tub | `tub.png`, `tub_loaded.png` 128 x 128 | wheel contact centre (64, 96) | rolls 0.85 tile; rotated up to 135° about the tippler pivot |
| Bucket | `bucket.png` 64 x 64 | (32, 40) | along the elevator loop |
| Mould | `mould.png` 128 x 96, empty | (64, 48) | along the chain; the metal is drawn inside it |
| Ingot | `ingot.png` 96 x 64, cold | (48, 40) | everywhere; the game adds the glow by temperature |
| Crane bridge | `crane_bridge.png` 512 x 256 | girder centre (256, 128) | along y on the runway |
| Trolley, hook | `crane_trolley.png`, `crane_hook.png` | (64, 64), rope point (32, 8) | along the bridge; rope drawn by the game |
| Truck | `truck.png` 384 x 288, bed empty | ground centre (192, 200) | along the lane; load drawn by the game |
| Belt, rollers | `belt_segment.png`, `belt_leg.png`, `roller_segment.png` | see manifest | tiled along the lines; surface marks animated |

## 4. Not designed yet (planned, not implemented)

Maintenance and construction animations (scaffolding during a stage upgrade, a worker at a stopped machine); wind direction
bending smoke, snow and flags consistently; worker walk paths between machines; sound cues. They need no change to the
geometry and can be added on the same state machines.
