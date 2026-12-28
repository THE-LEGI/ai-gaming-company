# Mechanical arrangement and animation specification (Visual Prototype 004)

This replaces the specification of Prototype 003. Every number here comes from `tools/mech/design.js`; the behaviour is
`tools/mech/sim.js`; the checks are `tools/mech/monitor.js` and `PHYSICS_VALIDATION.md`. Open `mechanism-preview.html` to see
all of it move. Units: tiles (1 tile = 2 m), seconds. x = screen lower right, y = screen lower left, z = up.

Words used below: **implemented** = runs in the simulation and is checked by a monitor. **Rule** = runs in the simulation but
follows a simplified rule instead of a force calculation (named each time). **Drawn only** = the preview shows it, nothing
checks it. **Planned** = not built.

## 0. Principles

1. One fixed simulation step of 1/120 s. The picture rate does not change the result (checked: 30, 60, 144 per second and
   irregular 4 to 70 ms give the identical state).
2. Every lump of ore and every ingot is one object from its first appearance to its last: identity, position, velocity,
   turn angle, temperature (ingots), owner. Owners: `tub → flight → hopM → flight → belt → flight → hopF → flight → boot →
   bucket → flight → furnace` and `mould → flight → table → tong → store → tong → truck → sold`.
3. A hand-over keeps position and velocity. Velocity changes only through contact (impact with restitution 0.18 above
   0.6 tiles/s, Coulomb friction). Nothing is counted as received by crossing a height: an item is received when it rests
   inside the receiving volume.
4. Two places are closed machinery where the material changes its form and identity ends or starts by design:
   **underground** (ore appears in the tub while the cage stands below ground, hidden by the shaft) and **inside the furnace**
   (lumps enter through the charging hatch; 6 lumps become the metal of 1 ingot, which appears as liquid in a mould under
   the spout). Conservation is still counted across both.
5. Higher game speed does not make machines faster than is believable. Machine tempo is 0.6 / 1 / 1.3 / 1.3 for slow /
   normal / fast / extreme; the game multiplies the *represented batch* instead: 1 / 1 / 2 / 10 units per visible object.
6. The visual simulation only reads the economy (production rate, storage, speed setting). It never writes to it.

## 1. Mine – balanced drum hoist

Arrangement (stage 3 values; world coordinates):

* **Winding engine** in an open shed beside the headframe, all on one shaft line along y at x 1.7, z 0.55:
  electric **motor** (y 3.95) → **gearbox**, ratio 12 : 1 (y 4.15) → **drum**, radius 0.30, two rope sections (y 4.18 to 4.92)
  → **brake disc** with two callipers (y 5.02). The brake is applied whenever the drum stands still.
* **Two ropes on the one drum, wound in opposite senses.** Rope 1 leaves the drum at the top, rope 2 at the bottom. When the
  drum turns, one rope winds on exactly as fast as the other pays out. No rope slips: this is a drum hoist, not a friction
  (Koepe) hoist.
* Rope 1 runs straight from its tangent point on the drum (1.406, z 0.610) to its tangent point on **sheave 1** (2.209,
  z 4.540), round the rim (radius 0.45, axle 2.65 / z 4.45) and vertically down to the **cage** (x 3.10, y 4.30).
  Rope 2 does the same over **sheave 2** (y 4.80) to the **counterweight** (x 3.10, y 4.80).
  The tangent points are calculated, not placed by eye; deviation from true tangency below 1e-15. Both sheaves run loose on
  a fixed axle and turn in opposite directions. The ropes rise in front of the shed roof and pass the deck through its open
  slot (x 2.12 to 3.22, y 4.2 to 4.9); the check "rope through the deck: no" is part of the report for all five stages.
* The **counterweight** (mass 1.85) balances cage (1.2) + tub (0.35) + half a load. It moves exactly opposite to the cage
  in its own shaft compartment.
* The cage runs between two **guide rails**. At the bank (z 2.0) it overshoots by 0.04, the **keps** (landing catches)
  swing in, the cage is lowered onto them and the brake holds. Before leaving, the cage is lifted off, the keps swing out.
* **Load-dependent motion** (implemented): drive force 9, brake force 11, top speed 2.0 tiles/s. Acceleration = (force −
  unbalanced weight) / (all moving masses + rotating masses 0.8). A loaded cage therefore starts more slowly going up and
  brakes later going down.
* **Rope stretch** (implemented as a damped spring between drum and cage): 2.2 Hz loaded, 2.8 Hz empty, damping 0.14. Largest
  stretch seen 0.0096 tiles (19 mm): a small visible bounce when the cage starts, stops and is loaded.
* **Tub transfer**: rails in the cage and on the bank line up. A **ram** (stroke 0.85) pushes the tub out of the cage onto the
  tippler cradle; a second ram pushes it back.
* **Tippler**: the cradle is hinged at the +x end of the tub on a shaft carried by two posts that stand outside the hopper
  (y ±0.62 from the track). A **hydraulic cylinder** (foot at x 3.9, z 1.45) lifts the other end to 50°. The tub has an
  **end door** hinged at the top; it swings open by gravity. The 8 lumps slide out by gravity and friction (each one
  simulated), down the **chute** into the hopper.
* **Hopper** (16 places) → **slide gate** (opens towards −y, one lump at a time, irregular rhythm) → **loading spoon** →
  belt. Rule: inside the hopper lumps settle onto fixed places; they do not push each other.

Hoisting cycle (states of the preview): `below` (loading underground, 2 s) → `up` → `kepsIn` → `seat` → `ramOut` → `tip` →
`tipBack` → `ramBack` → `unseat` → `kepsOut` → `down`. `wait` = the hopper has no room: the loaded cage stays on the keps.

Rotation rules (implemented, checked to 1e-6 every step): drum angle = rope travel / 0.30; motor angle = 12 × drum angle;
sheave angle = rope travel / sheave radius; sheave 2 = the opposite.

## 2. Conveyor

* Tail pulley under the hopper spoon (4.62, z 0.461), head pulley over the charging hopper (7.25, z 0.95); 10.5° incline;
  pulleys radius 0.09; idlers every 0.3 (radius 0.045); return strand underneath with its own sag.
* **Drive**: motor with gearbox beside the head pulley (7.25, y 4.72, z 0.86), shaft into the head pulley. Belt acceleration
  0.9, braking 1.6 tiles/s². Speeds 0.65 / 0.8 / 0.95 / 0.95 tiles/s (1.3 to 1.9 m/s).
* Belt surface, pulley rim and idler rim have the same speed (checked to 1e-6). Sag between idlers 0.016 × x(1−x) tiles:
  drawn, and the lumps ride on it.
* A lump dropped by the spoon lands with its fall speed, bounces slightly, slides until friction (0.5) has brought it to belt
  speed, and turns while it rolls. Spacing is irregular because the gate rhythm is.
* **Discharge – correction of review issue A.** Without a deflector a lump leaving the head pulley reaches the rim height of
  the hopper at x 7.452 / 7.508 / 7.566 (slow / normal / fast) while the opening ends at 7.45: it misses. The review was
  right. Fix: a **deflector hood**: impact plate at x 7.60 from z 0.98 to 1.45, return plate down to (7.43, z 0.80), side
  cheeks. Lumps hit the plate (real collision), lose speed and drop into the hopper. With the fault switch `noHood` the
  monitor "receiving volume" reports every lump that falls to the ground.
* Congestion: if the charging hopper is full the belt brakes to a stop with its load on it; the gate stays shut; the hoist
  waits. Restart: the belt accelerates with the load. Material on a stopped incline does not slide back (friction 0.5 is
  larger than the slope).
* Dust at impacts: drawn only (particles from impact events above an impulse threshold).

## 3. Furnace feed – bucket elevator

* **Charging hopper** (5 places, z 0.5 to 0.8) → **feed chute** sloping along −y → **boot** of the elevator.
* **Bucket elevator** at x 7.22, y 3.6: endless chain, 18 buckets, pitch 0.445, sprocket radius 0.11, tail axle z 0.14, head
  axle z 3.8 (stage 3). Up on the −x strand, over the head, **down empty on the +x strand: the return path is visible**.
  Drive: motor beside the head sprocket. Speed 0.7 tiles/s (1.4 m/s), acceleration 4, braking 6.
* Pick-up: a bucket takes the lump only when it passes within 0.06 of it (largest distance seen 0.037).
* Discharge (rule): the lump leaves the bucket 95° past the top when the chain runs at 80 % speed or more, with the bucket's
  velocity, and flies into the **discharge chute**; when the chain is slow it stays in until 135° and then drops. This
  imitates a centrifugal-gravity discharge; the release angle is a rule, not a force balance on the lump.
* **Charging hatch** with a door hinged at the top at (8.15, 3.6, z 3.2): the door opens before a lump arrives and closes
  after the last one.

## 4. Furnace and casting

* Furnace states: cold → heating (3.5 s to full heat) → melting (0.9 lumps/s) → tap → idle. **Residual heat**: after a stop
  the heat decays with a time constant of 45 s; glow, flame and smoke follow that value and do not switch off at once.
  Nothing glows permanently: glow strength = furnace heat.
* Tap: a **stopper rod** opens the tap hole (9.0, 4.45, z 1.30). Metal runs down the **runner** to the spout (9.0, 5.55,
  z 1.24) at 1.5 tiles/s. The runner is a delay line: metal that left the tap hole arrives 0.73 s later, and the runner
  empties visibly after the stopper closes. Pour rate 5 units/s; one ingot = 6 units.
* **Pig casting machine** (researched: an endless chain of moulds round two sprocket pairs, filled at one end, sprayed with
  water on the way, emptied by turning over the head sprocket, moulds return underneath): 16 moulds, pitch 0.5, top strand
  from y 5.55 to 9.05 at z 1.05, sprocket radius 0.159, return strand underneath. The chain **indexes**: it moves one pitch
  in 0.85 s, then stands while the mould under the spout fills (fill level rises with the metal that actually arrives).
* **Cooling** (implemented, Newton's law, every step, for every ingot whoever holds it): pour 1450 °C, surroundings 20 °C;
  coefficient 0.004 /s in the mould, 0.0115 /s under the water spray (y 6.55 to 8.55), 0.006 /s in air (table, tongs, stack,
  truck). Measured in the simulation: an ingot leaves its mould at 610 / 700 / 765 °C (slow / normal / fast), is picked up
  by the crane at 510 to 700 °C, and is loaded onto the truck at 70 to 590 °C depending on how long it lay in the stack.
  (The first values of this prototype cooled seven times faster: ingots were at 41 °C when they left the mould, so no
  cooling was ever visible at the crane. Found by measuring, corrected. The coefficients are chosen for what the player can
  watch within minutes; real pigs of this size cool over hours.) Colour, glow radius and local light follow the temperature. Spray and steam appear only while the chain carries
  hot ingots (drawn only).
* **Discharge**: the mould turns with the chain round the head sprocket; at 104° the ingot leaves it with the mould's
  velocity, tumbles onto the **slide plate** (collision) and slides onto the roller table. The empty moulds come back
  upside down underneath.
* Not included (reported as a limitation, the review may ask for them): lime-wash spraying of the returning moulds, a
  knock-out hammer at the head, slag.

## 5. Roller table

Driven rollers (radius 0.05, pitch 0.17), surface speed 0.5 tiles/s, top of the rollers z 0.18, from x 9.0 to 13.5 at y 9.69.
Ingots are carried by friction (0.3), close up behind each other with a gap of 0.58 and stop at the end stop. The pick-up
place is x 13.5: **the bottom face of the ingot lies on z 0.18 and the crane takes it from exactly there** (review issue B:
the two different heights of Prototype 003 are gone; table, tongs and stack use one shared contact surface each).

## 6. Crane and warehouse

### Lifting magnet or tongs?

| | Lifting magnet | Mechanical pack tongs |
|---|---|---|
| Hot steel | Steel loses its magnetism at about 720 to 770 °C; holding force already falls strongly from 600 °C. Commercial hot-billet magnets are rated to about 600 to 700 °C. Ingots are picked up at 510 to 700 °C here: at or above that limit. | Works at any temperature. |
| A stack of 4 loose ingots | Only the top ingot is held directly; those below hang on magnetic flux through the gaps. Not a safe way to carry a loose stack. | Claws reach under the lowest ingot; side arms keep the stack from sliding. The whole stack is carried from below. |
| Power failure | Electromagnet drops the load unless backed by a battery. | Self-closing: the weight of the load closes the tongs harder. |
| Speed | Faster: no gripping movement. | Slower: needs positioning within a few centimetres and a closing stroke. |

**Decision: mechanical pack tongs.** The ingot has a lifting notch in the middle of both long lower edges (ingot 0.5 × 0.25 ×
0.12, long side along x). Two tong arms close in y; each ends in a claw (width 0.10) that enters the notch and reaches under
the ingot. For a stack the claws hold the lowest ingot and the flat side arms touch all four layers. A stack is therefore
secured by form (claws underneath, arms at the sides), not by friction or magnetism.

### Sequence (the 18 required steps → states of the simulation)

| # | Required step | State | What happens |
|---|---|---|---|
| 1, 2 | travel to pick-up, position trolley | `toSrc` | bridge (1.8 tiles/s, acc 1.4) and trolley (1.6, acc 1.4) move together; tongs raised to travel height |
| 3 | stabilise residual swing | `settleSrc` | waits until the hook is within 0.012 of rest and slower than 0.03 |
| 4 | lower lifting device | `lowerSrc` | rope pays out at up to 1.3 tiles/s, last part at creep speed 0.14 |
| 5 | establish physical contact | `contact` | checks the real distance claw – notch: at most 0.035 horizontally, 0.008 vertically. If not met: `abort`, raise, try again. No attachment without contact. |
| 6 | secure the load | `grip` | tongs close (stroke 0.16) |
| 7 | establish rope tension | `tension` | rope shortens until it carries the weight; the ingot has not moved yet |
| 8 | lift vertically | `lift` | straight up to travel height; the place on the table stays reserved until the ingot is clear |
| 9, 10, 11 | accelerate, load inertia, decelerate | `toDst` | acceleration limits fall with the load (divided by 1 + 0.12 × number of ingots carried: 68 % with a stack of 4); the load swings back on starting and forward on braking (two-axis pendulum, rope length = current length) |
| 12 | stabilise remaining swing | `settleDst` | as step 3 |
| 13 | lower onto receiving surface | `lowerDst` | creep speed before contact |
| 14 | establish support contact | `transfer` begins | bottom of the load touches floor, stack or truck bed (gap at most 0.002; largest seen 0.00096) |
| 15 | transfer weight | `transfer` | rope tension falls to zero; on the truck the tongs follow the bed while the springs compress |
| 16 | release load | `open` | tongs open only when the rope is slack and the support carries |
| 17 | retract lifting device | `retract` | up to travel height |
| 18 | return or next task | `idle` / `toSrc` | next job: store one ingot, or carry a full stack of 4 to the truck |

* **Pendulum** (implemented): hook position follows the trolley through a pendulum equation in x and y with the actual rope
  length. Anti-sway is modelled by two parameters (stiffness × 3 from the spread four-rope reeving, damping 0.30). These are
  chosen values, not derived from the rope geometry. Largest swing seen 0.20 tiles (0.4 m) at the hook.
* **Storage**: 4 × 4 stack places, 4 layers, 64 ingots. Stacking order fills one stack before the next. A new ingot is set
  onto the one below within 0.04 (largest offset seen 0.0045). No ingot is ever without support: either the tongs hold it
  (rope tension) or it rests on a surface (checked every step).
* **Removal**: when 8 ingots lie in full stacks a truck is called. The crane carries two complete stacks, one after the
  other, out of the open front onto the truck bed.
* **Full storage**: the crane stops with empty tongs, the table fills to its end stop (8 ingots), the mould chain stops, the
  furnace stops tapping, hoppers fill, belt and hoist stop. Nothing is lost; everything restarts when trucks come back.
* Clearance (implemented as checks): claws never below the support surface; a carried load never overlaps a stored ingot
  (largest overlap seen 0.00017); travel height clears the highest stack.

## 7. Truck (see also `VEHICLES_WORKERS.md`)

Drives in on the road (y 10.5) from x −3, stops at 14.7 under the crane runway, is loaded with two stacks of 4, leaves to
x 23 where the sale is counted. Wheel angle = distance / 0.22 (checked to 1e-6). Acceleration 1.1 empty, 0.7 loaded; braking
1.5. Body on springs (1.6 Hz, damping 0.35): it sinks 0.006 tiles per ingot and stays down while loaded, dips at the front
when braking and at the back when starting. Brake lights while braking and while standing for loading.

## 8. Operating states the scene must show

| State | Hoist | Belt | Elevator | Furnace | Casting | Crane | Truck |
|---|---|---|---|---|---|---|---|
| normal | cycles | runs | runs | hot, taps | indexes | stores / loads | comes when 8 are ready |
| warehouse full | waits loaded on the keps | stopped, loaded | stopped | hot, no tap | stopped, moulds full | idle | none |
| no ore | cycles empty-handed underground | runs empty | runs empty | cools slowly | empties, then stops | finishes, then idle | takes the rest |
| emergency stop | brakes, brake on | brakes | brakes | residual heat fades over minutes | stops | finishes nothing new, holds its load | brakes |
| restart | each machine accelerates from where it stopped; checked from 45 different moments |

## 9. Diagnostics in the preview

Bottom row: **Prüflinien** switches the overlays on (off by default): collision segments (magenta), receiving openings and
places (green), belt path, cage path, rope tangent points, claw point, velocity vector of every item, collision circle of
items in flight, crosses at the last contact events, and the monitor line ("Prüfer: keine Fehler" or the first failure).
Second row: **Pause**, **1 Schritt** (one step of 1/120 s per press), **1/10**, **1/4**, **Echtzeit**. First row: close-up views.
