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
  function frustumSlots(c, z0, z1, h0, h1, r, cap) {     // resting places of lumps in a hopper, filled from the bottom
    const out = []; let z = z0 + r, n = 1;
    while (out.length < cap) {
      const half = Math.max(0, h0 + (h1 - h0) * (z - z0) / (z1 - z0) - r), m = Math.min(n, Math.max(1, Math.floor(half * 2 / (2 * r * 0.92)) + 1));
      for (let j = 0; j < m && out.length < cap; j++) for (let i = 0; i < m && out.length < cap; i++)
        out.push([c[0] + (m === 1 ? 0 : -half + 2 * half * i / (m - 1)), c[1] + (m === 1 ? 0 : -half + 2 * half * j / (m - 1)), z]);
      z += 2 * r * 0.82; n++;
    }
    return out;
  }
  function design(km, kf, kd) {
    km = km === undefined ? 2 : km; kf = kf === undefined ? km : kf; kd = kd === undefined ? kf : kd;
    const PM = [1.2, 2.2], PF = [7.4, 1.3], PD = [12.1, 4.3], YA = 4.3;       // plots; YA: the ore line (mine, belt and charging hopper share y = 4.3)
    const LUMP = 0.105, ING = { lx: 0.5, ly: 0.25, h: 0.12, taper: 0.86, notch: { x: 0.15, w: 0.08, d: 0.05, h: 0.032 } };                  // mean lump radius; ingot: long side along x
    // ---------------- mine: balanced drum hoist ----------------
    const deck = st(km, [2.9, 3.3, 3.8, 4.5, 5.2]), R = st(km, [0.40, 0.40, 0.45, 0.45, 0.50]), axle = deck + 0.2 + R, bank = 2.0;
    const cx = PM[0] + 1.9, cwy = PM[1] + 2.6, sx = cx - R, Rd = 0.30, drum = [PM[0] + 0.5, st(km, [0.5, 0.5, 0.55, 0.6, 0.65])];
    const t1 = tangent(drum, Rd, 1, [sx, axle], R, 1), t2 = tangent(drum, Rd, -1, [sx, axle], R, 1);
    const hoist = {
      cage: { x: cx, y: YA, zBottom: -1.25, zBank: bank, w: 0.6, h: 0.9, overshoot: 0.04 }, counter: { x: cx, y: cwy, h: 0.7 },
      sheaveR: R, sheave1: [sx, YA, axle], sheave2: [sx, cwy, axle], drumR: Rd, drum: [drum[0], (YA + cwy) / 2, drum[1]], drumY: [YA - 0.12, cwy + 0.12],
      rope1: t1, rope2: t2,                       // [touch point on the drum, touch point on the sheave] as [x, z]; rope 1 runs at y = YA, rope 2 at y = cwy
      gear: 12, gearStages: 2,      // two reductions (3 : 1 and 4 : 1): the drum turns in the same sense as the motor, the intermediate shaft against it
      motor: [PM[0] + 0.5, PM[1] + 1.75, drum[1]], gearbox: [PM[0] + 0.5, PM[1] + 1.95, drum[1]], brake: [PM[0] + 0.5, cwy + 0.22, drum[1]],
      house: { min: [PM[0] + 0.1, PM[1] + 1.5, 0], max: [PM[0] + 0.9, PM[1] + 3.2, st(km, [1.1, 1.2, 1.3, 1.5, 1.7])] },
      deckZ: deck, deckSlot: { x: [sx - R - 0.08, cx + 0.12], y: [YA - 0.1, cwy + 0.1] },
      guides: [[cx - 0.33, YA - 0.33], [cx - 0.33, YA + 0.33]], keps: { z: bank, y: [YA - 0.3, YA + 0.3] },
      vmax: 2.0, force: 9.0, brakeForce: 11.0, mass: { cage: 1.2, tub: 0.35, lump: 0.15, counter: 1.85, rotating: 0.8 },
      stretch: { hzLoaded: 2.2, hzEmpty: 2.8, damping: 0.14 }
    };
    // ---------------- tub, rams, tippler, chute ----------------
    const tubL = 0.45, tipX = cx + 0.85, pivot = [tipX + tubL / 2 + 0.005, bank];
    const tip = { tubL, tubH: 0.3, tubW: 0.3, floor: 0.05, xCage: cx, xTip: tipX, pivot, maxTilt: 50 * Math.PI / 180, ramOut: { x0: cx - 0.75, stroke: 0.85 }, ramBack: { stroke: 0.85 },
      cylinder: { base: [tipX - 0.05, bank - 0.55], rod: -0.3 }, lumps: 8, loadTime: 2.0 };
    const hopM = { c: [PM[0] + 3.35, YA], z0: 0.8, z1: 1.5, h0: 0.15, h1: 0.5, cap: 16 };
    hopM.slots = frustumSlots(hopM.c, hopM.z0, hopM.z1, hopM.h0, hopM.h1, LUMP, hopM.cap);
    hopM.open = { x: [hopM.c[0] - hopM.h1, hopM.c[0] + hopM.h1], y: [YA - hopM.h1, YA + hopM.h1], z: hopM.z1 };
    // ---------------- conveyor ----------------
    const bA = [5.1, 0.55], bB = [7.25, 0.95], al = Math.atan2(bB[1] - bA[1], bB[0] - bA[0]), bt = [Math.cos(al), Math.sin(al)], bn = [-bt[1], bt[0]];
    const tailX = hopM.c[0] + 0.07, T0 = [tailX, bA[1] - (bA[0] - tailX) * Math.tan(al)];
    const belt = { y: YA, T0, t: bt, n: bn, angle: al, len: (bB[0] - tailX) / bt[0], width: 0.5, pulleyR: 0.09, idlerR: 0.045, idlerPitch: 0.3, returnDrop: 0.2,
      speed: [0.65, 0.8, 0.95, 0.95], acc: 0.9, brake: 1.6, mu: 0.5, tension: 60, loadPoint: 0.25, motor: [bB[0], YA + 0.42, bB[1] - 0.09] };
    belt.legs = [0.6, 1.5, 2.4].map(s => [T0[0] + bt[0] * s, T0[1] + bt[1] * s]);
    // ---------------- furnace ----------------
    const wall = st(kf, [2.0, 2.2, 2.5, 2.8, 3.1]), ridge = wall + st(kf, [0.8, 0.9, 1.0, 1.1, 1.2]), stack = ridge + st(kf, [1.2, 1.5, 1.8, 2.1, 2.4]);
    const hopF = { c: [PF[0] - 0.35, YA], z0: 0.5, z1: 0.8, h0: 0.15, h1: 0.4, cap: 5 };
    hopF.slots = frustumSlots(hopF.c, hopF.z0, hopF.z1, hopF.h0, hopF.h1, LUMP, hopF.cap);
    hopF.open = { x: [hopF.c[0] - hopF.h1, hopF.c[0] + hopF.h1], y: [YA - hopF.h1, YA + hopF.h1], z: hopF.z1 };
    const ex = PF[0] - 0.35 + 0.11 + 0.06, ey = PF[1] + 2.3, er = 0.11, eb = 0.06, eTail = 0.14, eHead = wall + 1.3;
    const eLoop = 2 * (eHead - eTail) + 2 * Math.PI * er, eN = Math.round(eLoop / 0.45);
    const elev = { x: ex, y: ey, r: er, bucketOut: eb, zTail: eTail, zHead: eHead, loop: eLoop, n: eN, pitch: eLoop / eN, speed: 0.7, acc: 4.0, brake: 6.0, release: 95 * Math.PI / 180, releaseSlow: 135 * Math.PI / 180,
      pick: [ex - er - eb, ey + 0.04, eTail + 0.02], motor: [ex + 0.3, ey, eHead] };
    const hatch = { x: PF[0] + 0.75, y: ey, z: wall + 0.7, w: 0.3 };
    const AX = PF[0] + 1.6, FY = PF[1] + 3.4, casterZ = 1.05;
    const fur = { body: { min: [PF[0] + 0.5, PF[1], 0], max: [PF[0] + 4.4, FY, wall] }, wall, ridge, stack, stackTop: [PF[0] + 2.55, PF[1] + 1.55, stack],
      arch: { x: AX, y: FY, w: 1.4, h: 2.1 }, tapHole: [AX, FY - 0.25, casterZ + 0.25], spout: [AX, PF[1] + 4.25, casterZ + 0.19], fire: [AX, FY - 0.2, 1.55],
      capSolid: 8, capMelt: 12, perIngot: 6, meltRate: 0.9, pourRate: 5.0, flowSpeed: 1.5, heatUp: 3.5, heatDown: 45 };
    fur.runnerLen = Math.hypot(fur.spout[1] - fur.tapHole[1], fur.spout[2] - fur.tapHole[2]);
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
        [bB[0] + 0.35, 1.45, bB[0] + 0.35, 0.98, 0.3], [bB[0] + 0.35, 0.98, hopF.open.x[1] - 0.02, hopF.z1, 0.3]          // 3 impact plate, 4 return plate of the hood
      ] },
      B: { axis: 'y', x: hopF.c[0], segs: [[YA + 0.13, 0.475, ey + 0.16, 0.10, 0.30], [ey - 0.08, 0.10, ey + 0.16, 0.10, 0.5], [ey - 0.08, 0.10, ey - 0.08, 0.45, 0.3]] },   // feed chute into the elevator boot, boot floor, boot end plate
      C: { axis: 'x', y: ey, segs: [[ex + 0.245, eHead - 0.16, hatch.x, hatch.z, 0.30], [ex + 0.55, eHead + 0.42, hatch.x, hatch.z + 0.3, 0.3]] },                             // discharge chute to the hatch and its cover
      D: { axis: 'y', x: AX, segs: [[cast.y1 - 0.02, 0.44, cast.y1 + 0.50, tz, 0.30], [cast.y1 + 0.50, tz, ty + 0.19, tz, 0.45], [ty + 0.125 + 0.06, tz, ty + 0.125 + 0.06, tz + 0.2, 0.3]] }   // slide plate, table surface, side guard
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
    const sense = { sheave1: 1, sheave2: 1, drum: 1, motor: 1, brake: 1, pulley: -1, idler: -1, elevHead: -1, elevTail: -1, castHead: -1, castTail: -1, roller: -1, craneWheel: -1, craneDrum: 1, truckFront: -1, truckRear: -1, tub: -1 };
    return { GRAV, LUMP, ING, YA, plots: { mine: PM, furnace: PF, depot: PD }, stages: [km, kf, kd], hoist, tip, hopM, belt, hopF, elev, hatch, fur, cast, table, planes, depot, crane, truck,
      sense, site: { lat: 47.45, lon: 11.2, tz: 'Europe/Berlin', name: 'Alpental (Beispielstandort)' }, ambient: 20, pourTemp: 1450, cool: { mould: 0.004, spray: 0.0115, air: 0.006 }, tempo: [0.6, 1, 1.3, 1.3], batch: [1, 1, 2, 10], tangent };
  }
  // The one rule for drawing a wheel: h is the horizontal direction of its plane (0: plane x-z, PI/2: plane y-z), a the drawn angle.
  // A point of the rim: c + r (cos a * u + sin a * up) with u = (cos h, sin h, 0). Its velocity for a rate w of a is r w (-sin a * u + cos a * up).
  const wheelPoint = (c, r, a, h) => [c[0] + r * Math.cos(a) * Math.cos(h), c[1] + r * Math.cos(a) * Math.sin(h), c[2] + r * Math.sin(a)];
  const api = { design, tangent, GRAV, wheelPoint };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFDesign = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
