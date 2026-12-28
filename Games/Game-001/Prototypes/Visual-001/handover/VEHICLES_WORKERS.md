# Vehicles and workers – technical design and interfaces (Visual Prototype 004)

Status words: **implemented** (runs in `tools/mech/sim.js`, checked), **interface only** (the data field exists and is
documented, nothing uses it yet), **planned** (specified here, not built).

## 1. Vehicles

### State of one vehicle (interface)

```
vehicle = {
  kind,                    // 'truck' (later: 'train', 'forklift')
  x, y, heading,           // position of the reference point (centre of the bed) on the ground, heading in radians
  v, a,                    // speed and acceleration along the heading (tiles/s, tiles/s^2)
  steer,                   // steering angle of the front wheels, radians              [interface only]
  wheelA,                  // wheel turn angle = distance driven / wheel radius          [implemented]
  load: [items],           // the ingots standing on the bed, each a tracked object      [implemented]
  susp: { z, zV },         // body height on the springs and its speed                   [implemented]
  pitch, roll,             // body tilt from acceleration / cornering                    [pitch implemented, roll planned]
  lights: { head, brake, reverse, indicator },   // head and brake implemented, others interface only
  gear,                    // 'forward' | 'reverse'                                       [interface only]
  path, pathS              // list of way-points and distance along it                    [interface only; today a straight lane]
}
```

### Rules

| Feature | Rule | Status |
|---|---|---|
| Wheel rotation | angle = distance / radius (0.22 tiles); checked to 1e-6 per step | implemented |
| Acceleration | 1.1 tiles/s² empty, 0.7 loaded (8 ingots); braking 1.5; top speed 2.2 | implemented |
| Suspension | spring-damper, 1.6 Hz, damping ratio 0.35; static deflection 0.006 tiles per ingot, stays while loaded | implemented |
| Weight transfer | body pitch = 0.012 rad per tile/s² of acceleration: nose down when braking, tail down when starting | implemented |
| Brake lights | on while decelerating by more than 0.15 tiles/s² and while standing for loading | implemented |
| Headlights | on when the shared environment says dark > 0.5 | drawn in the preview, but the environment is always "day" today; light cone planned |
| Visible cargo | the load is the real tracked ingots, set down by the crane one stack at a time, moving with the bed | implemented |
| Loading clearance | bed top 0.55; crane travel height clears cab and load; tongs follow the bed while the springs compress | implemented |
| Steering | bicycle model: turn radius = wheelbase / tan(steer); front wheels drawn turned by `steer`; path following by pure pursuit on way-points | planned |
| Reversing | gear 'reverse': white lamp, v negative, same wheel rule | planned |
| Tyre effects | spray behind the wheels when ground wetness > 0.3 and v > 0.5; darker track on wet ground; dust on dry ground above v 1.0; tracks in snow depth > 0.02 | planned (reads `env`, see `ENVIRONMENT.md`) |
| Engine vibration / exhaust | 12 Hz body shake of 0.002 tiles while standing with the engine on; exhaust puffs drift with the wind | planned |

Needed art (see `ASSET_MANIFEST.json`): `truck.png` body **without wheels**, `truck_wheel.png` face-on. Lamp positions come
with the ports file of the truck.

## 2. Workers

Not implemented in Prototype 004. Decided now so that later work does not contradict it:

* **No sprite-sheet walking.** A sheet has fixed stride length, so feet slide whenever speed changes. Workers will be drawn
  from a small skeleton (pelvis, spine, head, two arms and two legs with two segments each = 11 bones) with flat painted
  limb pieces, posed by code.
* **Foot placement first.** The walk is planned as a list of footsteps on the ground (stride 0.36 tiles at walking speed
  0.7 tiles/s, shorter when carrying). A planted foot is a fixed world point until it lifts; leg angles are solved from
  pelvis and foot (two-bone inverse kinematics). Foot sliding is therefore zero by construction, and it will be measured:
  monitor "planted foot moves at most 0.002 tiles".
* **Navigation** on a walk graph: nodes at doors, stairs, work places and waiting places; edges are checked against the
  swept volumes of machines (`3d/*/mine_s3_sweep.png` and the collision planes of the simulation). A worker reserves a node
  before stepping onto it. Edges that cross a machine path (crane, truck lane, tippler) are open only while that machine's
  state says so. No worker walks through a solid, by graph construction; monitor "worker position inside no solid volume".
* **Work places** carry a hand target and a look target (for example the lever of the kep gear, the hand wheel of the gate).
  Hands are placed by inverse kinematics on the target; the head turns to the look target within ±70°; eyes are not drawn at
  this size (a worker is 64 px tall in the source pictures, about 21 px on the phone).
* **Carrying**: posture leans back by 4° per 10 kg, stride shortens by 15 % per 10 kg, arms fixed to the object.
* **Idle variety**: at a waiting place a worker picks one of several idle poses at random intervals (shift weight, look
  around, wipe forehead near the furnace when the local temperature is high, hood up when `env.rain` > 0.2).

```
worker = { id, role, pos:[x,y,z], heading, pelvisH, feet:[{p, planted}], hands:[{target|null}], look:[x,y,z]|null,
           carrying: item|null, path:[nodeIds], state:'walk'|'work'|'idle'|'wait', pose: {11 joint angles} }      // interface only
```

`parts/worker.png` (the walk sheet of Prototype 003) is on hold in the manifest for this reason.
