// Mechanical design of the production chain in WORLD tiles (x lower right, y lower left, z up; 1 tile = 2 m).
// Everything the simulation, the monitors, the preview and the 3D model need to agree on is defined here once.
// design(km, kf, kd): stage index 0..4 of mine, furnace and warehouse (stages are independent).
'use strict';
(function (root) {
  const GRAV = 4.905;                                    // 9.81 m/s2 in tiles/s2
  const st = (k, list) => list[k];
  // tangent of a rope between two wheels in a vertical plane. A, B: centres [u, z]; a, b: radii; sa, sb: +1 = rope touches the
  // upper side of that wheel, -1 = the lower side. Returns the two touch points.
  function tangent(A, a, sa, B, b, sb) {
    const dx = B[0] - A[0], dz = B[1] - A[1], D = Math.hypot(dx, dz), u = [dx / D, dz / D], p = [-u[1], u[0]], c = (a * sa - b * sb) / D, s = Math.sqrt(1 - c * c);
    const n = [c * u[0] + s * p[0], c * u[1] + s * p[1]];
    return [[A[0] + a * sa * n[0], A[1] + a * sa * n[1]], [B[0] + b * sb * n[0], B[1] + b * sb * n[1]]];
  }
  function frustumSlots(c, z0, z1, h0, h1, r, cap) {     // resting places of lumps in a hopper, filled from the bottom; each lump just touches the sloping walls
    const out = []; let z = z0 + r, n = 1;
    while (out.length < cap) {
      const half = Math.max(0, h0 + (h1 - h0) * (z - z0) / (z1 - z0) - r * Math.hypot(1, (h1 - h0) / (z1 - z0))), m = Math.min(n, Math.max(1, Math.floor(half * 2 / (2 * r * 0.92)) + 1));
      for (let j = 0; j < m && out.length < cap; j++) for (let i = 0; i < m && out.length < cap; i++)
        out.push([c[0] + (m === 1 ? 0 : -half + 2 * half * i / (m - 1)), c[1] + (m === 1 ? 0 : -half + 2 * half * j / (m - 1)), z]);
      z += 2 * r * 0.82; n++;
    }
    return out;
  }
  function design(km, kf, kd) {
    km = km === undefined ? 2 : km; kf = kf === undefined ? km : kf; kd = kd === undefined ? kf : kd;
    const PM = [1.2, 2.2], PF = [7.4, 1.3], PD = [12.1, 4.3], YA = 4.3;       // plots; YA: the ore line (mine, belt and charging hopper share y = 4.3)
    // TASK-003a. LUMP is the radius of the core sphere of a lump of ore: every lump is one rigid body with this one radius from the shaft to the furnace
    // (0.064 tiles: two lumps lie side by side between the side walls of the tub, 0.264 clear). The drawn rock is an irregular outline inside that sphere.
    const LUMP = 0.064, ING = { lx: 0.5, ly: 0.25, h: 0.12, taper: 0.86, notch: { x: 0.15, w: 0.08, d: 0.05, h: 0.032 } };                  // mean lump radius; ingot: long side along x
    // ---------------- mine: balanced drum hoist ----------------
    const deck = st(km, [2.9, 3.3, 3.8, 4.5, 5.2]), R = st(km, [0.40, 0.40, 0.45, 0.45, 0.50]), axle = deck + 0.2 + R, bank = 2.0;
    const cx = PM[0] + 1.9, cwy = PM[1] + 2.6, sx = cx - R, Rd = 0.30, drum = [PM[0] + 0.5, st(km, [0.5, 0.5, 0.55, 0.6, 0.65])];
    const t1 = tangent(drum, Rd, 1, [sx, axle], R, 1), t2 = tangent(drum, Rd, -1, [sx, axle], R, 1);
    const hoist = {
      cage: { x: cx, y: YA, zBottom: -1.25, zBank: bank, w: 0.6, h: 0.9, overshoot: 0.04 }, counter: { x: cx, y: cwy, h: 0.7, w: 0.24, drop: 0.4, guides: [[cx - 0.15, cwy], [cx + 0.15, cwy]] },   // base z = zBank - (cage z - zBottom) - drop: one rope length, see counterZ
      sheaveR: R, sheave1: [sx, YA, axle], sheave2: [sx, cwy, axle], drumR: Rd, drum: [drum[0], (YA + cwy) / 2, drum[1]], drumY: [YA - 0.12, cwy + 0.12],
      rope1: t1, rope2: t2,                       // [touch point on the drum, touch point on the sheave] as [x, z]; rope 1 runs at y = YA, rope 2 at y = cwy
      gear: 12, gearStages: 2, gearFirst: 3,      // two reductions (3 : 1 and 4 : 1): the drum turns in the same sense as the motor, the intermediate shaft against it
      // rope on the drum (TASK-003): drumR is the pitch radius (rope centre line); one layer at every stage. Rope 1 (cage) leaves over the top and
      // winds ON when the cage rises, rope 2 (counterweight) leaves under the drum and winds OFF. Both lie in one helical groove of the given pitch,
      // so both leaving points travel together along +y by pitch per turn; mid travel they stand in the planes of their sheaves (see drumRope).
      rope: { d: 0.016, pitch: 0.02, dead: 3, hanger: 0.12 },
      sight: { r: 0.16, teeth: 24, len: 0.2, wid: 0.07 },      // sight glass on the gear casing: the teeth of the intermediate wheel pass under it
      brakeDisc: { r: 0.24, gap: 0.03, shoeX: 0.25 },          // each shoe lifts by gap when the brake is released
      // stage 3 (the rebuilt mine): motor and gear casing stand 0.07 and 0.085 further from the drum, so the casing no longer reaches into the drum flange
      motor: [PM[0] + 0.5, PM[1] + st(km, [1.75, 1.75, 1.68, 1.75, 1.75]), drum[1]], gearbox: [PM[0] + 0.5, PM[1] + st(km, [1.95, 1.95, 1.865, 1.95, 1.95]), drum[1]], brake: [PM[0] + 0.5, cwy + 0.22, drum[1]],
      house: { min: [PM[0] + 0.1, PM[1] + 1.5, 0], max: [PM[0] + 0.9, PM[1] + 3.2, st(km, [1.1, 1.2, 1.3, 1.5, 1.7])] },
      deckZ: deck, deckSlot: { x: [sx - R - 0.08, cx + 0.12], y: [YA - 0.1, cwy + 0.1] },
      guides: [[cx - 0.33, YA - 0.33], [cx - 0.33, YA + 0.33]], keps: { z: bank, y: [YA - 0.3, YA + 0.3], x: 0.44, tip: 0.3, stroke: 0.12, bolt: [YA - 0.2, bank - 0.03] },
      vmax: 2.0, force: 9.0, brakeForce: 11.0, mass: { cage: 1.2, tub: 0.35, lump: 0.15, counter: 1.85, rotating: 0.8 },
      stretch: { hzLoaded: 2.2, hzEmpty: 2.8, damping: 0.14 }
    };
    // ---------------- tub, rams, tippler, chute ----------------
    const tubL = 0.45, tipX = cx + 0.85, pivot = [tipX + tubL / 2 + 0.005, bank];
    const tip = { tubL, tubH: 0.3, tubW: 0.3, floor: 0.05, xCage: cx, xTip: tipX, pivot, maxTilt: 50 * Math.PI / 180, ramOut: { x0: cx - 0.75, stroke: 0.85 }, ramBack: { stroke: 0.85 },
      cylinder: { base: [tipX - 0.05, bank - 0.55], rod: -0.3, eye: [-0.8 * tubL, -0.075], barrel: 0.42, rodLen: 0.46 }, lumps: 8, loadTime: 2.0,
      // TASK-003. cylinder.eye: the rod eye in the cradle frame (along the cradle from the pivot, below the rail level); barrel and rod have fixed lengths.
      // ram: two-stage telescopic pusher behind the shaft; its head stands clear of the cage (rest) and carries a pawl that hooks the tub's coupling pin.
      ram: { y: YA, z: bank + 0.2, barrel: [cx - 1.1, cx - 0.5], rest: cx - 0.42, gap: 0.02, tube: 0.55, vmax: 0.7, acc: 3.0 },
      // bankGate: one leaf on a post beside the track; closed it bars the shaft side of the bank (along +y), open it lies along the track (+x)
      bankGate: { hinge: [cx + 0.4, YA - 0.3], len: 0.62, z: [bank + 0.08, bank + 0.52], rate: 2.2, acc: 9 },
      door: { len: 0.23, rate: 3.0 },            // end door of the tub, hinged at the top edge; hangs plumb when the tub tips, the ore pushes it further
      // hoses of the tipping cylinder: fixed end on the manifold, moving end on the barrel (at 'port' from the trunnion); 'len' is the fixed hose length
      hoses: [{ from: [tipX - 0.08, YA - 0.23, bank - 0.61], port: 0.06, len: 0.25 }, { from: [tipX - 0.13, YA - 0.23, bank - 0.61], port: 0.30, len: 0.49 }], hosePort: [-0.055, 0.02] };   // hosePort: offset of the barrel ports in y and radially
    const hopM = { c: [PM[0] + 3.35, YA], z0: 0.8, z1: 1.5, h0: 0.15, h1: 0.5, cap: 16 };
    hopM.slots = frustumSlots(hopM.c, hopM.z0, hopM.z1, hopM.h0, hopM.h1, LUMP, hopM.cap);
    hopM.open = { x: [hopM.c[0] - hopM.h1, hopM.c[0] + hopM.h1], y: [YA - hopM.h1, YA + hopM.h1], z: hopM.z1 };
    // ---------------- TASK-003, mechanics of the mine: fields ADDED for the simulation, the monitors and the blueprint (no number above is changed) ----------------
    // Counterweight: end stops of its base (0.06 beyond the travel the rope gives it) and the natural frequency of its own rope.
    hoist.counter.stops = [bank - (bank + hoist.cage.overshoot - hoist.cage.zBottom) - hoist.counter.drop - 0.06, bank - hoist.counter.drop + 0.06]; hoist.stretch.hzCounter = 2.6;
    // Drum: thickness of the three flanges. Coupling between motor and gear casing (turns with the motor). Intermediate wheel of the gear casing: its teeth pass
    // under the sight glass (hoist.sight); it turns at -1 / gearFirst of the motor.
    hoist.rope.flange = 0.03; hoist.coupling = { y: (hoist.motor[1] + 0.08 + hoist.gearbox[1] - 0.06) / 2, r: 0.07 }; hoist.gearMid = [hoist.gearbox[0], hoist.gearbox[1] + 0.02, drum[1] + 0.01];
    // Shaft opening at ground level and the keps: housings (centres at cage.x +- keps.x) and the section of the bolts; the cage floor rests on the bolt tops (z = bank).
    hoist.collar = { x: [cx - 0.4, cx + 0.4], y: [YA - 0.4, cwy + 0.2] }; hoist.keps.house = [0.07, 0.06, 0.04]; hoist.keps.boltSize = [0.06, 0.06];
    // Tub ram: second stage (rod) and head; the approved tub travel (push: tiles/s at tempo 1, pushAcc) is what the ram does while it is coupled to the tub;
    // ram.vmax and ram.acc are the limits of the free head. Pawl: it hooks the coupling pin of the tub (pin in the tub frame: along the tub from its discharge
    // end, above the rails); 'clear' is how far the pin may be out of its seat when the pawl is fully lifted, so the pawl rides down on the pin as the cradle seats.
    Object.assign(tip.ram, { rod: 0.5, head: 0.08, push: 0.9, pushAcc: 1.6, pawl: { rate: 10, clear: 0.03, pin: [-0.005 - tubL - 0.01, 0.2] } });
    // Bank gate: thickness of the leaf and the distance the tub keeps from the leaf plane until the leaf is fully open (and again before it closes).
    tip.bankGate.thick = 0.03; tip.bankGate.clear = 0.04;
    // End door of the tub: hinge in the tub frame (discharge end, top edge).
    tip.door.hinge = [-0.005, tip.tubH];
    tip.door.thick = 0.005;       // TASK-003a: the plate lies on the inside of the hinge line with this thickness (as modelled); the ore pushes its inner face
    // Load in the tub: at rest the eight lumps stand as a heap of two layers (rows 0 and 2 on the floor, rows 1 and 3 on top of them); between the two tilt
    // angles the heap slumps into the single layer the discharge is computed in, before any lump can slide (smallest friction 0.52: 30 degrees).
    tip.load = { s0: 0.12, ds: 0.21, rise: 0.21, slump: [4 * Math.PI / 180, 24 * Math.PI / 180] };       // (the heap of TASK-003; no longer used, see tip.body)
    // TASK-003a. The tub as it is built (measures of the model of the rebuilt mine, tub frame: lx along the tub from the pivot side, ly from the track
    // centre, lz above the rails): side walls and rear wall inside the outline tubL x tubW, the end door in front of the body, the floor plate, and the
    // four wheel arches that stand 0.016 into the box. The load is carried as eight core spheres at rest in this box (S.seat, computed by the simulation).
    tip.body = { side: 0.018, rear: 0.02, door: 0.005, lip: 0.006, floorT: 0.014, arch: { lx: [-0.1, -0.36], y: 0.11, half: [0.036, 0.02], top: 0.066 } };
    // Friction of the ore (sliding rock, not rolling balls): against the steel of the tub it is the lump's own value (0.52 .. 0.72), lump on lump 'lump'.
    // slipAt: the load comes loose when the tilt passes atan(slipAt x smallest friction of the load).
    tip.ore = { lump: 0.35, slipAt: 1.12 };
    // Tippler chute as a trough in space: half width, height of the far (-y) and near (+y) cheek, where the cheeks begin, sheet thickness.
    tip.chute = { half: 0.2, cheek: [0.14, 0.06], x0: pivot[0] + 0.045, t: 0.03 };
    // Hoses: radius, number of straight pieces of the drawn curve, and the shape of each arch: 'dip' is the angle below the horizontal at which the
    // hose runs into its port, 'ratio' the stiffness of that end against the end at the manifold (chosen for the largest bend radius the lengths allow).
    // TASK-003a (K-036): the fittings on the manifold stand 0.07 further behind the cylinder stand and each in the plane of its port, so that a hose of
    // the same length runs in one open bend instead of an arch with a tight crest. Design target of this animation (no claim of industrial
    // compliance): centre-line bend radius of at least 4 outer hose diameters (hoseBendMin, in diameters) at every tilt.
    tip.hoseR = 0.012; tip.hoseN = 24; tip.hoseShape = [{ dip: 22.5 * Math.PI / 180, ratio: 1.0 }, { dip: 0, ratio: 3.0 }]; tip.hoseBendMin = 4;
    // Tub wheels (four, on the rails at y = YA +- y): radius, places along the tub from its discharge end, height of the axles above the rails
    tip.wheels = { r: 0.03, lx: [-0.1, -0.36], y: 0.11, z: 0.03 };
    // Bank floor and the fixed steel the tipping gear has to clear, as boxes [min, max] (measures of the model of the rebuilt mine, stage index 2; the
    // other stages use the same rule for the spread of the headframe legs):
    // ring beam of the +x face at z 0.9 (interrupted at the cylinder stand), portal beam at z 2.6, the two cheeks of the cylinder stand, the pivot shaft.
    { const tcy = YA + 0.25, hk = z => 0.95 - 0.35 * z / deck, cb = tip.cylinder.base;
      tip.bank = { min: [cx + 0.36, YA - 0.4, bank - 0.07], max: [pivot[0] - tubL - 0.07, YA + 0.4, bank - 0.01] };
      tip.solids = [{ name: 'bank floor', min: tip.bank.min, max: tip.bank.max },
        { name: 'ring beam (far part)', min: [cx + hk(0.9) - 0.03, tcy - hk(0.9), 0.87], max: [cx + hk(0.9) + 0.03, YA - 0.13, 0.93] }, { name: 'ring beam (near part)', min: [cx + hk(0.9) - 0.03, YA + 0.13, 0.87], max: [cx + hk(0.9) + 0.03, tcy + hk(0.9), 0.93] },
        { name: 'portal beam', min: [cx + hk(2.6) - 0.04, tcy - hk(2.6), 2.56], max: [cx + hk(2.6) + 0.04, tcy + hk(2.6), 2.64] },
        { name: 'cylinder stand (far cheek)', min: [cb[0] - 0.1, YA - 0.13, 0], max: [cb[0] + 0.1, YA - 0.08, cb[1] + 0.045] }, { name: 'cylinder stand (near cheek)', min: [cb[0] - 0.1, YA + 0.08, 0], max: [cb[0] + 0.1, YA + 0.13, cb[1] + 0.045] },
        { name: 'pivot shaft', min: [pivot[0] - 0.035, YA - 0.62, bank - 0.065], max: [pivot[0] + 0.035, YA + 0.62, bank + 0.005] }];
      // sections of the moving tipping gear: cylinder barrel, gland, rod, rod eye (radii; the eye and the trunnion pin lie along y), cradle side beams and end beam
      tip.cylinder.r = { barrel: 0.06, gland: 0.07, rod: 0.028, eye: 0.04, eyeY: 0.05 }; tip.cradle = { y: 0.17, beam: 0.06, z: -0.03, end: -tubL - 0.02 }; }
    // Slide gate under the hopper: stroke along -y, rate of the plate, and the plate itself relative to the hopper centre at z0
    hopM.gate = { stroke: 0.3, rate: 5, x: [-0.15, 0.15], y: [-0.17, 0.15], z: [-0.035, -0.005] };
    // TASK-003a. The hopper as it is built: its walls end 0.004 above z0 (the plate slides under them), the +x wall ends 'mouth' higher; wall friction.
    // Loading spoon as a trough: half width, cheeks (far, near; never above 'cap'), back plate [thickness, half width, depth below the spoon start].
    // Guide plate in the foot of the hopper, across its whole width in front of the -x wall: without it the lumps between that wall and the start of the
    // spoon could never be let out (dead stock). x, z: lower edge; top: height at which it meets the wall (45 degrees).
    hopM.liner = { x: hopM.c[0] - 0.09, z: hopM.z0 + 0.004, x1: hopM.c[0] - 0.206, top: hopM.z0 + 0.12, t: 0.008 };
    hopM.lip = 0.004; hopM.mouth = 0.105; hopM.mu = 0.08; hopM.muLump = 0.08; hopM.spoon = { half: 0.215, cheek: [0.1, 0.06], cap: hopM.z0 - 0.06, back: [0.03, 0.245, 0.05] };
    // The gate lets ore out until a lump has left the outlet and then closes; it never pushes a lump (it waits for it). 'jam': seconds the plate may stand
    // fully open over a loaded hopper without a lump leaving before the monitors report a blocked outlet.
    hopM.gate.jam = 1.5;
    // ---------------- conveyor ----------------
    // TASK-003a: the head stands clear above the charging hopper (before, head pulley, return strand and the last legs stood inside it): the belt rises
    // 16.2 degrees instead of 10.5 through the same point (5.1, 0.55), the hopper sits 0.06 lower. Return strand over the rim: 0.03 clear.
    const bA = [5.1, 0.55], bB = [7.25, 1.1735], al = Math.atan2(bB[1] - bA[1], bB[0] - bA[0]), bt = [Math.cos(al), Math.sin(al)], bn = [-bt[1], bt[0]];
    const tailX = hopM.c[0] + 0.07, T0 = [tailX, bA[1] - (bA[0] - tailX) * Math.tan(al)];
    const belt = { y: YA, T0, t: bt, n: bn, angle: al, len: (bB[0] - tailX) / bt[0], width: 0.5, pulleyR: 0.09, idlerR: 0.045, idlerPitch: 0.3, returnDrop: 0.2,
      speed: [0.65, 0.8, 0.95, 0.95], acc: 0.9, brake: 1.6, mu: 0.5, tension: 60, loadPoint: 0.25, motor: [bB[0], YA + 0.42, bB[1] - 0.09] };
    belt.legs = [0.6, 1.3, 1.98].map(s => [T0[0] + bt[0] * s, T0[1] + bt[1] * s]);
    // ---------------- furnace ----------------
    const wall = st(kf, [2.0, 2.2, 2.5, 2.8, 3.1]), ridge = wall + st(kf, [0.8, 0.9, 1.0, 1.1, 1.2]), stack = ridge + st(kf, [1.2, 1.5, 1.8, 2.1, 2.4]);
    const hopF = { c: [PF[0] - 0.35, YA], z0: 0.44, z1: 0.74, h0: 0.15, h1: 0.4, cap: 5 };
    hopF.slots = frustumSlots(hopF.c, hopF.z0, hopF.z1, hopF.h0, hopF.h1, LUMP, hopF.cap);
    hopF.open = { x: [hopF.c[0] - hopF.h1, hopF.c[0] + hopF.h1], y: [YA - hopF.h1, YA + hopF.h1], z: hopF.z1 };
    // ALPHA 09A (K-051): what the ore in the charging hopper really lies on. In the foot of the hopper stands a square tube for one lump, open below; four plates
    // slope from its mouth to the hopper walls. Two blades on one slide let one lump out per stroke: the lower one is the floor of the tube, the upper one enters
    // between the lump in the tube and the next one. 'tube': half width, centre (0.05 towards the elevator, as far as the foot of the hopper allows: a falling lump is out of the way of the blade sooner),
    // height of the mouth; 'top': height at which the plates meet the walls. Blades as [x0, x1, z0, z1] against the hopper centre with the slide at home (g = 0);
    // the slide moves by 'stroke' towards -x; the edges are set so that the upper blade is past the axis and holds the next lump before the lower one begins to open.
    // rate, acc: of the drive (strokes per second); nudge, soft, patience: when lumps bear on each other across the mouth for that many steps, the upper blade makes a part of a stroke at that rate
    hopF.tube = { half: 0.08, c: [hopF.c[0], YA - 0.05], mouth: 0.575, top: 0.7 }; hopF.mu = 0.08; hopF.muLump = 0.08;
    hopF.gate = { stroke: 0.25, rate: 5, acc: 40, nudge: 0.36, soft: 2, patience: 30, y: 0.085, lower: [-0.08, 0.175, hopF.z0 - 0.012, hopF.z0], upper: [0.08, 0.53, 0.571, 0.583],
      // side bars from the lower blade to the carriage, the carriage outside the hopper wall that joins both blades, its bracket, and the cylinder on the frame of the hopper that pushes and pulls it
      bar: 0.02, carriage: [0.53, 0.56], cyl: { min: [hopF.c[0] - 0.09, YA + 0.195, 0.365], max: [hopF.c[0] + 0.2, YA + 0.245, 0.415] } };
    const ex = PF[0] - 0.35 + 0.11 + 0.06, ey = PF[1] + 2.3, er = 0.11, eb = 0.06, eTail = 0.14, eHead = wall + 1.3;
    const eLoop = 2 * (eHead - eTail) + 2 * Math.PI * er, eN = Math.round(eLoop / 0.45);
    const elev = { x: ex, y: ey, r: er, bucketOut: eb, zTail: eTail, zHead: eHead, loop: eLoop, n: eN, pitch: eLoop / eN, speed: 0.7, acc: 4.0, brake: 6.0, release: 95 * Math.PI / 180, releaseSlow: 135 * Math.PI / 180,
      pick: [ex - er - eb, ey + 0.04, eTail + 0.02], motor: [ex + 0.3, ey, eHead] };
    // Elevator structure (TASK-003a): four posts at the corners of the casing outline carry the head shaft, the drive bracket and the chute; they stand on
    // base plates on the ground. half: half extent of the post rectangle in x and y; top: height of the head frame above the head shaft.
    elev.frame = { hx: er + eb + 0.1, hy: 0.14, top: er + eb + 0.12, post: 0.03, tiers: 0.9 };
    // Charging hatch (TASK-003a): it stands in a dormer ON the near roof slope. Its sill follows the roof surface under it at every stage (the roof is
    // steeper at the higher stages), so the discharge chute ends on the roof and not above or inside it. Written as the stage-3 value plus the change of
    // the roof height under the hatch: at stage index 2 the result is exactly the approved wall + 0.7.
    const roofAt = y => wall + (ridge - wall) * (1 - Math.abs(y - (PF[1] + 1.7)) / 1.7);
    const hatch = { x: PF[0] + 0.75, y: ey, z: wall + 0.7 + ((ridge - wall) - 1.0) * (1 - 0.6 / 1.7), w: 0.3, h: 0.35, sill: 0.05,
      dormer: { x: [PF[0] + 0.75, PF[0] + 1.15], y: [ey - 0.2, ey + 0.2], top: 0.43 } };   // dormer box behind the hatch plane (east of it), top above the sill
    const AX = PF[0] + 1.6, FY = PF[1] + 3.4, casterZ = 1.05;
    const fur = { body: { min: [PF[0] + 0.5, PF[1], 0], max: [PF[0] + 4.4, FY, wall] }, wall, ridge, stack, stackTop: [PF[0] + 2.55, PF[1] + 1.55, stack],
      arch: { x: AX, y: FY, w: 1.4, h: Math.min(2.1, wall - 0.25) },       /* TASK-003a: the arch stays 0.25 under the eaves (it stood 0.1 above the wall at stage 1) */ tapHole: [AX, FY - 0.25, casterZ + 0.25], spout: [AX, PF[1] + 4.25, casterZ + 0.19], fire: [AX, FY - 0.2, 1.55],
      capSolid: 8, capMelt: 12, perIngot: 6, meltRate: 0.9, pourRate: 5.0, flowSpeed: 1.5, heatUp: 3.5, heatDown: 45 };
    fur.roofAt = roofAt; fur.ridgeY = PF[1] + 1.7; fur.eave = 0.12; fur.plinth = 0.18; fur.chimney = { x: PF[0] + 2.55, y: PF[1] + 1.55, half: 0.35 };       // TASK-003a: one roof and chimney geometry for every renderer and check
    fur.runnerLen = Math.hypot(fur.spout[1] - fur.tapHole[1], fur.spout[2] - fur.tapHole[2]);
    // ---------------- ALPHA 09A: inside of the furnace house, one geometry for simulation, picture, registry and checks (see docs/SMELTER.md) ----------------
    // A shaft furnace with a grate bed over a hearth. The ore falls through the roof hatch down an inner chute into the charging funnel, through a double
    // flap into the shaft, lies on the bed, softens and drips through the grate into the hearth. The hearth is joined to a small forehearth in front of the
    // shaft, whose stopper lets the melt out into the runner. Everything is measured from the axis of the arch and the plane of the hatch.
    const FC = [AX, hatch.y], fTop = Math.max(hatch.z - 0.78, 1.95), perUnit = ING.lx * ING.ly * ING.h * (1 + ING.taper) / 2 / fur.perIngot;       // volume of one unit of melt (six units fill one ingot)
    const smelt = { c: FC, rOut: 0.5, rShaft: 0.3, rWell: 0.24, zFoot: fur.plinth, zHearth: 1.12, zFloor: 1.32, zGrate: 1.6, zBed: 1.7, zTop: fTop,       // outer radius; clear radius of the shaft and of the hearth; heights: foot, bottom plate, hearth floor, grate, top of the bed, top plate
      // charging: inner chute as [x0, z0, x1, z1, friction] in the plane y = hatch.y; funnel [radius below, radius at the rim]; double flap: two leaves hinged along x at y = c -+ r
      chute: { seg: [hatch.x, hatch.z, hatch.x + 0.49, Math.max(hatch.z - 0.30, fTop + 0.36), 0.30], half: 0.15, cheek: 0.12 }, funnel: { r0: 0.17, r1: 0.33, z0: fTop + 0.02, z1: fTop + 0.24 }, flap: { r: 0.17, z: fTop + 0.02, max: Math.min(80 * Math.PI / 180, Math.asin(Math.min(1, (fTop + 0.02 - 1.7 - 2 * LUMP - 0.004) / 0.17))), rate: 5, acc: 40 },       // the leaves open to 80 degrees; in the lowest shaft (stage 1) only so far that their edges stay above a lump on the bed
      // forehearth: box with a pool [x0, x1, y0, y1] at the level of the hearth; stopper rod in it, lifted by a lever on a post
      fore: { min: [AX - 0.18, FC[1] + 0.45, 1.12], max: [AX + 0.18, fur.tapHole[1], 1.58], pool: [AX - 0.09, AX + 0.09, FC[1] + 0.42, fur.tapHole[1] - 0.09] },
      stopper: { x: AX, y: fur.tapHole[1] - 0.15, seat: 1.32, lift: 0.1, r: 0.022, top: 1.9, pivot: [AX - 0.38, fur.tapHole[1] - 0.15, 1.94], drive: [AX - 0.6, fur.tapHole[1] - 0.15] },
      runner: { half: 0.075, depth: 0.09, wall: 0.03 },
      // blast: fan outside the east wall (as built), main on the floor, riser, butterfly damper, ring round the shaft, tuyeres below the grate (angles from +x towards +y)
      blast: { main: [[fur.body.max[0], PF[1] + 0.725, 0.42], [AX + 1.75, PF[1] + 0.725, 0.42], [AX + 1.75, FC[1] - 0.1, 0.42], [AX + 1.75, FC[1] - 0.1, 1.5], [AX + 0.62, FC[1] - 0.1, 1.5]], r: 0.07, ring: 0.62, zRing: 1.5, rRing: 0.055, tuyeres: [140, 185, 230, 275, 5, 50].map(a => a * Math.PI / 180), damper: [AX + 1.2, FC[1] - 0.1, 1.5] },
      flue: { from: [AX + 0.4, FC[1] - 0.3, fTop - 0.27], to: [fur.chimney.x - fur.chimney.half, fur.chimney.y + 0.2, fTop - 0.12], r: 0.1 },       // hot gas from the shaft into the foot of the chimney, which stands on the floor
      bay: { x: fur.body.min[0], y: [FC[1] + 0.26, FC[1] + 1.0], z: [0.45, 2.15] },       // opening in the west wall towards elevator and charging hopper
      // process: seconds in which a cold lump is heated to melting and in which it then melts away (at full heat), temperatures, mass of one falling drop (units)
      heatTime: 3.5, meltTime: 3.5, tMelt: 1390, tHold: 1000, drop: 0.1, perUnit,
      tOre: 25, tBath: 1490, tTap: 1150, tFlow: 1250, lining: 2,       // ore at the hatch; what the hearth is heated towards; below tTap the metal does not run, above tFlow it does again; heat kept in the lining of the hearth (as units of melt)
      // feed: most units in the furnace and on their way to it; units per second at each speed (what the plant melted before ALPHA 09A, by stage of the furnace: a longer elevator is a slower
      // plant), with a stock of 'burst' units for filling up; seconds the blast stays on when there is nothing to do
      charge: 11.9, pace: [[0.337, 0.417, 0.452, 0.452], [0.349, 0.407, 0.456, 0.456], [0.332, 0.405, 0.445, 0.445], [0.34, 0.386, 0.437, 0.437], [0.321, 0.376, 0.414, 0.414]][kf], burst: 8, linger: 20,
      mu: { bed: 0.25, wall: 0.3, flap: 0.25, lump: 0.12 }, fan: { c: [fur.body.max[0] + 0.2, PF[1] + 0.725, 0.42], r: 0.12, speed: 12, up: 1.8, down: 2.2, damper: 1.4 } };
    smelt.area = Math.PI * smelt.rWell * smelt.rWell + (smelt.fore.pool[1] - smelt.fore.pool[0]) * (smelt.fore.pool[3] - smelt.fore.pool[2] - 0.05);       // surface of hearth and forehearth together
    smelt.level = units => smelt.zFloor + units * perUnit / smelt.area;       // height of the melt: the volume that leaves the hearth is the volume that fills the mould
    // ---------------- pig casting machine: endless chain of moulds ----------------
    const cr = 1 / (2 * Math.PI), y0 = fur.spout[1], top = 3.5;
    const cast = { x: AX, y0, y1: y0 + top, z: casterZ, r: cr, pitch: 0.5, n: 16, loop: 2 * top + 1, top, ingotOut: 0.06, release: 104 * Math.PI / 180, indexTime: 0.85,
      mould: { lx: 0.6, ly: 0.34, h: 0.14 }, trench: -0.25, spray: [y0 + 1.0, y0 + 3.0], motor: [AX + 0.45, y0 + top, casterZ - cr] };
    // ---------------- roller table ----------------
    const tz = 0.18, ty = cast.y1 + 0.64;
    const table = { y: ty, z: tz, x0: AX, x1: PD[0] + 1.4, rollerR: 0.05, rollerPitch: 0.17, speed: 0.5, mu: 0.3, gap: 0.58, width: 0.34, motor: [AX - 0.3, ty, tz - 0.05] };
    // collision outlines per vertical plane, as segments [u0, z0, u1, z1, friction]
    const planes = {
      A: { axis: 'x', y: YA, segs: [                                                                    // ore: tippler -> chute -> hopper; gate -> spoon -> belt; belt -> hood -> hopper
        [pivot[0] + 0.02, bank - 0.05, hopM.c[0] - 0.1, 1.62, 0.35],                                    // 0 tippler chute
        [hopM.c[0] - 0.07, 0.75, hopM.c[0] + 0.22, 0.615, 0.30], [hopM.c[0] - 0.07, 0.75, hopM.c[0] - 0.07, 0.80, 0.3],   // 1 loading spoon, 2 its back plate
        [bB[0] + 0.35, bB[1] + 0.5, bB[0] + 0.35, bB[1] + 0.03, 0.3], [bB[0] + 0.35, bB[1] + 0.03, hopF.open.x[1] - 0.02, hopF.z1, 0.3]          // 3 impact plate, 4 return plate of the hood
      ] },
      B: { axis: 'y', x: hopF.c[0], segs: [[YA + 0.13, hopF.z0 - 0.025, ey + 0.16, 0.10, 0.30], [ey - 0.08, 0.10, ey + 0.16, 0.10, 0.5], [ey - 0.08, 0.10, ey - 0.08, 0.45, 0.3], [ey + 0.06, 0.10, ey + 0.26, 0.147, 0.12]] },   // feed chute into the elevator boot, boot floor, boot end plate; ALPHA 09A: smooth plate across the knee between chute and floor (a lump that had to wait there behind another one slides on to the buckets)
      C: { axis: 'x', y: ey, segs: [[ex + 0.245, eHead - 0.16, hatch.x, hatch.z, 0.30], [ex + 0.55, eHead + 0.42, hatch.x, hatch.z + 0.3, 0.3]] },                             // discharge chute to the hatch and its cover
      D: { axis: 'y', x: AX, segs: [[cast.y1 - 0.02, 0.44, cast.y1 + 0.50, tz, 0.36], [cast.y1 + 0.50, tz, ty + 0.19, tz, 0.65], [ty + 0.125 + 0.06, tz, ty + 0.125 + 0.06, tz + 0.2, 0.3]] }   // slide plate, table surface, side guard; ALPHA 09A: friction 0.36 and 0.65 (0.30 and 0.45 before): the turning ingot keeps more of its fall than the round proxy did; so it still stops at the near side of the table (its rear edge just past the knee) and the tongs that fetch it stay clear of the truck
    };
    // ---------------- warehouse, crane, truck ----------------
    const dWall = st(kd, [1.9, 2.0, 2.2, 2.5, 2.8]), rail = dWall - 0.2, truckY = PD[1] + 6.45;       // lay-by lane: 0.1 clear of the open tongs at the roller table
    const depot = { hall: { min: [PD[0] + 0.3, PD[1] + 0.3, 0], max: [PD[0] + 4.7, PD[1] + 5.0, dWall] }, wall: dWall, gableZ: dWall, ridge: dWall + st(kd, [0.9, 1.0, 1.2, 1.3, 1.4]), floor: 0.02,
      grid: { o: [PD[0] + 1.9, PD[1] + 4.3], nx: 4, ny: 4, dx: 0.63, dy: -0.6, layers: 4 }, runway: { x: [PD[0] + 0.75, PD[0] + 4.45], y: [PD[1] + 1.0, truckY + 0.8], z: rail,
        // columns stand clear of the stock, the roller table and the carrier; the bay over table and carrier is a portal without bracing
        cols: [PD[1] + 1.0, PD[1] + 2.45, PD[1] + 3.9, PD[1] + 5.08, truckY + 0.8], braced: [0, 2], col: 0.045, plate: 0.1 } };
    const crane = { wheelR: 0.07, wheelZ: rail + 0.07, drumR: 0.08, zT: rail + 0.02, tong: 0.56, clawW: 0.1, open: 0.09, travelClaw: depot.floor + 4 * ING.h + 0.2, pick: [table.x1, ty, tz],
      // double-girder bridge: the trolley runs between the girders, so the hook path is high enough to lift the tongs over a stack on the carrier at every stage
      girder: { y: [0.085, 0.165], h: 0.16 }, trolleyBox: { hx: 0.2, hy: 0.075, z: [0, 0.13] }, Lmin: 0.08, clearLift: 0.05, gate: 1.0, gateSway: { pos: 0.02, vel: 0.05 },
      // pack tongs: lifting frame, two jaws that swing about pivots on the frame, each with two arms and inward toes for the lifting notches
      tg: { beamX: 0.2, beamY: 0.035, frameH: 0.05, armX: 0.15, armW: 0.05, armT: 0.03, pivotY: 0.16, clevis: 0.006, pivotDrop: 0.03, toeTip: 0.085, toeH: 0.022, toeGap: 0.004, toeW: 0.06, ropeTop: [0.17, 0.05], ropeBot: [0.18, 0.025] },
      bridge: { v: 1.8, acc: 1.4 }, trolley: { v: 1.6, acc: 1.4 }, hoist: { v: 1.3, acc: 2.4, creep: 0.14 }, loadFactor: 0.12, damping: 0.30, reeving: 3.0, settle: { pos: 0.012, vel: 0.03 }, tol: { xy: 0.035, z: 0.008 },
      home: [table.x1, ty] };
    // Hot-ingot carrier on a lay-by: the through lane runs at y = mainY, the loading bay at y = 10.5 under the crane runway.
    // u is the x of the front axle; lane(u) is the path the front axle follows, the rear axle tracks behind it (see sim.js).
    const truck = { y: truckY, mainY: truckY + 1.6, bay: [PD[0] - 0.9, PD[0] + 5.1], lay: [PD[0] - 2.9, PD[0] + 7.1], blend: 6.5, stopX: PD[0] + 3.1, bedZ: 0.55, len: 3.0, w: 1.2, wheelR: 0.22, axles: [-1.0, 0.85], places: [-0.92, -0.08],       // TASK-002a: both places 0.5 towards the tail and the stop 0.5 forward, so the crane targets are where they were and the heat shield no longer stands in front of the second stack
      vmax: 2.2, acc: 1.1, accLoaded: 0.7, brake: 1.5, mass: 8, ingotMass: 0.5,
      spring: { hz: 1.6, damping: 0.35, perIngot: 0.006 }, pitchPerAcc: 0.012, xIn: -6, xOut: 28, call: 8,
      maxLoadT: 350,            // a stack is loaded only when its hottest ingot is below this; the warehouse is the cooling step
      prepTime: 1.4, secureTime: 1.6,
      // bed furniture in carrier coordinates (x forward, y to the road side, z above the bed): stanchions [x, side, height, y if not on the post line] leave two lanes
      // for the stacks from the hall side, 0.15 beside each stack end (0.21 at the tail).
      // Two keeper bars swing level about pins on tall road-side posts and seat in the latch of the tall hall-side post. They run above the height at which a stowed bar
      // would stand in front of the lowest ingot of a stack that is being set down; each carries a keeper shoe that reaches down to 0.025 above the stack top. The shoe is
      // placed on the part of the bar that lies over the stack when shut and stands beside the stacks, seen from the road, when stowed.
      post: 0.02, posts: [[-1.40, -1, 0.34], [-0.5, -1, 0.75], [0.34, -1, 0.34], [-1.40, 1, 0.69, 0.52], [-0.5, 1, 0.34], [0.34, 1, 0.34], [0.68, 1, 0.73]], postY: 0.57,
      bars: [{ hinge: [-1.40, 0.52], z: 0.655, stow: 0, shoe: [0.365, 0.425] }, { hinge: [0.68, 0.57], z: 0.695, stow: Math.PI, shoe: [0.44, 0.50] }], shoeZ: 0.505, latch: [-0.5, -0.57], barT: 0.03 };
    // development fixture for layout studies and tests only (never set by the page or the game): replaces values of the carrier before anything is derived from them
    if (typeof globalThis !== 'undefined' && globalThis.EF_TRUCK_FIX) Object.assign(truck, globalThis.EF_TRUCK_FIX);
    const smooth = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * q * (q * (6 * q - 15) + 10), dsmooth = q => q <= 0 || q >= 1 ? 0 : 30 * q * q * (q - 1) * (q - 1);
    truck.lane = u => { const a = truck.lay[0], b = truck.lay[1], L = truck.blend, off = truck.mainY - truck.y; return u < a ? truck.y + off * (1 - smooth((u - a + L) / L)) : u > b ? truck.y + off * smooth((u - b) / L) : truck.y; };
    truck.laneSlope = u => { const a = truck.lay[0], b = truck.lay[1], L = truck.blend, off = truck.mainY - truck.y; return u < a ? -off * dsmooth((u - a + L) / L) / L : u > b ? off * dsmooth((u - b) / L) / L : 0; };
    // Sense of every drawn wheel: drawn angle = sense x stored travel angle. One drawing rule for all renderers (wheelPoint below).
    const sense = { sheave1: 1, sheave2: 1, drum: 1, motor: 1, brake: 1, gearMid: 1, coupling: 1, pulley: -1, idler: -1, elevHead: -1, elevTail: -1, castHead: -1, castTail: -1, roller: -1, craneWheel: -1, craneDrum: 1, truckFront: -1, truckRear: -1, tub: -1, fan: 1, damper: 1 };
    return { GRAV, LUMP, ING, YA, plots: { mine: PM, furnace: PF, depot: PD }, stages: [km, kf, kd], hoist, tip, hopM, belt, hopF, elev, hatch, fur, smelt, cast, table, planes, depot, crane, truck,
      sense, site: { lat: 47.45, lon: 11.2, tz: 'Europe/Berlin', name: 'Alpental (Beispielstandort)' }, ambient: 20, pourTemp: 1450, cool: { mould: 0.004, spray: 0.0115, air: 0.006 }, tempo: [0.6, 1, 1.3, 1.3], batch: [1, 1, 2, 10], tangent };
  }
  // The one rule for drawing a wheel: h is the horizontal direction of its plane (0: plane x-z, PI/2: plane y-z), a the drawn angle.
  // A point of the rim: c + r (cos a * u + sin a * up) with u = (cos h, sin h, 0). Its velocity for a rate w of a is r w (-sin a * u + cos a * up).
  const wheelPoint = (c, r, a, h) => [c[0] + r * Math.cos(a) * Math.cos(h), c[1] + r * Math.cos(a) * Math.sin(h), c[2] + r * Math.sin(a)];
  const api = { design, tangent, GRAV, wheelPoint };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFDesign = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
