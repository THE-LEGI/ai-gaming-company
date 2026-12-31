// Independent observers of the simulation. They read positions, velocities, temperatures and events after every fixed step and
// measure them against the design; they never change the simulation. Each check keeps its largest observed error.
'use strict';
(function (root) {
  const CAP = { tub: 3.4, flight: 7, hopM: 6, hopF: 6, belt: 2.2, boot: 0.1, bucket: 2.8, mould: 3.2, table: 1.2, tong: 3.8, store: 0.05, truck: 3.6, spill: 0.05 };   // highest plausible speed per owner, tiles/s
  const TOL = { jump: 0.03, dv: 0.15, sync: 1e-6, rim: 1e-6, vehicle: 0.02, slip: 0.01, support: 0.002, stackXY: 0.04, stackZ: 0.002, overlap: 0.004, mass: 1e-6, bucket: 0.06, stretch: 0.03 };
  function monitor(S) {
    const D = S.D, DT = S.DT, IH = D.ING.h, prev = new Map(), max = {}, fails = [], count = {}, contactOk = new Map(), tableTravel = { s: 0 }, truckTravel = { s: 0, x: S.truck.x };
    const z0 = S.mine.z, drum0 = S.mine.drumA, L0 = S.crane.L, cd0 = S.crane.drumA; let lastT = new Map(), pendingDv = [];
    const rec = (k, v) => { if (!(v <= max[k])) max[k] = v; };
    const fail = (check, detail) => { count[check] = (count[check] || 0) + 1; if (fails.length < 400 && count[check] <= 5) fails.push({ check, t: +S.t.toFixed(3), detail }); };
    const lim = (check, key, v, tol, detail) => { rec(key, v); if (!(v <= tol)) fail(check, key + ' ' + (+v).toPrecision(4) + ' > ' + tol + (detail ? ' ' + detail : '')); };
    const boxOverlap = (a, b) => Math.min(D.ING.lx - Math.abs(a.p[0] - b.p[0]), D.ING.ly - Math.abs(a.p[1] - b.p[1]), IH - Math.abs(a.p[2] - b.p[2]));
    function supportOf(it) {       // top of whatever is directly under a stored or loaded ingot
      if (it.owner === 'store') { const i = it.stack.list.indexOf(it); return i > 0 ? it.stack.list[i - 1].p[2] + IH / 2 : D.depot.floor; }
      if (it.owner === 'truck') { const l = S.truck.load.find(a => a.includes(it)), i = l.indexOf(it); return i > 0 ? l[i - 1].p[2] + IH / 2 : S.truck.bedZ() + S.truck.pitch * it.off[0]; }
      return null;
    }
    // Visible rotation: the rim of every drawn wheel must move exactly with what touches it. The velocity of the drawn rim follows from the
    // one drawing rule (wheelPoint): r * da/dt * (-sin phi * u + cos phi * up). What it must equal is measured here from positions only.
    const wp = new Map(), st0 = { z: S.mine.z, belt: S.belt.travel, el: S.elev.s, cs: S.cast_.s, cy: S.crane.y, tb: 0, F: null, R: null, motor: null, drum: null, tx: S.mine.tubX };
    function rim() {
      const H = D.hoist, B = D.belt, vz = (S.mine.z - st0.z) / DT, vb = (S.belt.travel - st0.belt) / DT, ve = (S.elev.s - st0.el) / DT, vc = (S.cast_.s - st0.cs) / DT, vy = (S.crane.y - st0.cy) / DT, vt = (S.mine.tubX - st0.tx) / DT, Q = Math.PI / 2;
      const un = (a, b) => { const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]); return [d[0] / L, 0, d[1] / L]; }, mul = (v, k) => [v[0] * k, v[1] * k, v[2] * k], ang = (p, c) => Math.atan2(p[1] - c[2], p[0] - c[0]);
      const r1 = H.rope1, r2 = H.rope2, toDrum1 = un(r1[1], r1[0]), toSheave2 = un(r2[0], r2[1]), bphi = Math.atan2(B.n[1], B.n[0]), bt = [B.t[0], 0, B.t[1]];
      const P = S.truck.state !== 'away' ? S.truck.pose() : null; if (P && st0.F && Math.hypot(P.F[0] - st0.F[0], P.F[1] - st0.F[1]) > 1) st0.F = st0.R = null;       // a new carrier has entered at the far end of the road
      const vF = P && st0.F ? [(P.F[0] - st0.F[0]) / DT, (P.F[1] - st0.F[1]) / DT, 0] : null, vR = P && st0.R ? [(P.R[0] - st0.R[0]) / DT, (P.R[1] - st0.R[1]) / DT, 0] : null;
      const want = {       // per wheel: [contact angle, expected velocity of the rim relative to the hub]
        sheave1: [[0, [0, 0, vz]], [ang(r1[1], H.sheave1), mul(toDrum1, vz)]], sheave2: [[0, [0, 0, -vz]], [ang(r2[1], H.sheave2), mul(toSheave2, vz)]],
        drum: [[ang(r1[0], H.drum), mul(toDrum1, vz)], [ang(r2[0], H.drum), mul(toSheave2, vz)]],
        beltTail: [[bphi, mul(bt, vb)]], beltHead: [[bphi, mul(bt, vb)]], idler: [[bphi, mul(bt, vb)]],
        elevHead: [[Q, [ve, 0, 0]]], elevTail: [[-Q, [-ve, 0, 0]]], castTail: [[Q, [0, vc, 0]]], castHead: [[Q, [0, vc, 0]]], roller: [[Q, [S.table.v, 0, 0]]],
        craneWheel: [[-Q, [0, -vy, 0]]], tub: [[-Q, [-vt, 0, 0]]], truckFront: vF ? [[-Q, mul(vF, -1)]] : [], truckRear: vR ? [[-Q, mul(vR, -1)]] : [] };
      let dMotor = null, dDrum = null, dBrake = null, dCoupling = null, dMid = null;
      for (const w of S.wheels()) { const a0 = wp.get(w.name); wp.set(w.name, w.a); if (a0 === undefined) continue; const om = (w.a - a0) / DT, u = [Math.cos(w.h), Math.sin(w.h)];
        if (w.name === 'motor') dMotor = om; if (w.name === 'drum') dDrum = om; if (w.name === 'brake') dBrake = om; if (w.name === 'coupling') dCoupling = om; if (w.name === 'gearMid') dMid = om;
        for (const [phi, v] of want[w.name] || want[w.kind] || []) { const k = w.r * om, got = [-k * Math.sin(phi) * u[0], -k * Math.sin(phi) * u[1], k * Math.cos(phi)];
          lim('visible rotation', 'rim vs contact: ' + w.kind, Math.hypot(got[0] - v[0], got[1] - v[1], got[2] - v[2]), /^truck/.test(w.kind) ? TOL.vehicle : TOL.rim, w.name); } }
      if (dMotor !== null) lim('visible rotation', 'motor vs drum through ' + H.gearStages + ' gear stages', Math.abs(dMotor - (H.gearStages % 2 ? -1 : 1) * H.gear * dDrum) * H.drumR / H.gear, TOL.rim);
      // brake disc on the drum shaft, coupling on the motor shaft, intermediate wheel of the gear casing (one stage after the motor: opposite sense, 1 / gearFirst of its speed)
      if (dBrake !== null && dDrum !== null) lim('visible rotation', 'brake disc vs drum', Math.abs(dBrake - dDrum) * H.brakeDisc.r, TOL.rim);
      if (dCoupling !== null && dMotor !== null) lim('visible rotation', 'coupling vs motor', Math.abs(dCoupling - dMotor) * H.coupling.r, TOL.rim);
      if (dMid !== null && dMotor !== null) { lim('visible rotation', 'intermediate wheel vs motor (first gear stage)', Math.abs(dMid + dMotor / H.gearFirst) * H.sight.r, TOL.rim); lim('visible rotation', 'intermediate wheel vs drum (second gear stage)', Math.abs(dDrum + dMid / (H.gear / H.gearFirst)) * H.drumR, TOL.rim); }
      if (vR) { const P_ = P; lim('vehicle path', 'rear axle side slip', Math.abs(-vR[0] * Math.sin(P_.h) + vR[1] * Math.cos(P_.h)), TOL.slip); rec('steering angle, degrees', Math.abs(S.truck.steer) * 180 / Math.PI); rec('heading at standstill in the bay, degrees', S.truck.state === 'stand' ? Math.abs(S.truck.h) * 180 / Math.PI : 0); }
      const n = S.truck.load[0].length + S.truck.load[1].length; if (n && Math.abs(S.truck.xV) > 1e-6 && S.truck.state === 'out' && S.truck.restraint < 1) fail('loading sequence', 'carrier moves with an unsecured load');
      st0.z = S.mine.z; st0.belt = S.belt.travel; st0.el = S.elev.s; st0.cs = S.cast_.s; st0.cy = S.crane.y; st0.F = P && P.F; st0.R = P && P.R; st0.tx = S.mine.tubX;
    }
    // ------------------------------------------------------------------ mine mechanics (TASK-003)
    // Every moving part of the mine is checked from the poses the renderers use (S.counterPose, S.drumRope, S.ramPose, S.bankGatePose, S.cylinderPose,
    // S.hoses, S.doorPose, S.kepsPose, S.brakePose) against the design; the limits are in MINE below, each with where it comes from.
    const MINE = {
      rope: 1e-6,            // change of the total length of a rope (wound + span + arc on the sheave + hanging part): numerical noise only
      attach: 1e-6,          // rope end to its hanger on the cage / the top of the counterweight
      fleet: 1e-4,           // length the side offset of the leaving point adds to the span drum - sheave (design: 0.0175 beside the sheave plane over 3.9 = 4e-5)
      cwGap: 0.05,           // counterweight to cage, keps and collar edge (design: 0.08 to the cage)
      cwDeck: 0.3,           // counterweight top below the sheave deck
      standing: 0.5,         // s the drum may stand with the brake released (the brake needs 1/6 s)
      ramGap: 0.005,         // head to tub beyond ram.gap while the tub is moved
      holdStill: 1.0,        // s after which every drive of the mine stands under an emergency stop (slowest: tilt 1.3 rad/s at 1.6 rad/s2 = 0.81 s)
      stopStep: 0,           // no drive of the mine ends its move by a stop from a speed above what its braking takes off in one step (it was 0.03 up to TASK-003)
      leaf: 0.01,            // free space between the leaf of the bank gate (half its thickness) and tub or ram
      cyl: 0.01,             // free space between the tipping gear and the fixed steel
      cradleFloor: 0.01,     // cradle to the edge of the bank floor
      hoseLen: 1e-4, hoseSlack: 0.03, hoseBend: 4,   // hose: length error, least slack, smallest bend radius in hose radii (two diameters: what the given fittings and lengths allow)
      overrun: 1e-9,         // no drive of the mine passes its target (the hoist overran by 0.0011 up to TASK-003)
      deadTurn: 0.002,       // turns the dead wraps may be short of rope.dead at the ends of the travel (the overrun above is 0.0006 turns)
      land: 0.006,           // height from which the cage still comes down on the keps when the rope has been lowered (stretch of the rope at that moment; measured 0.0003)
      snap: 1e-9,            // every step of a drive is its speed times the time step: no last step onto the target (it was up to 0.0008 up to TASK-003)
      hoseMove: 6,           // a point of a hose moves at most this many times as far as its port in one step
      door: 1e-6,            // depth a lump may reach into the door plate
      plate: 0.003,          // depth a lump may reach into the slide plate (the lump the plate carries rests 0.005 above it)
      ore: 1e-6,             // depth a lump may reach into steel or into another lump; touching is allowed
      oreSweep: 6.4e-4,      // two lumps on the straight ways between two steps: lumps that touch and turn round each other by the angle a in one step cut the
                             // corner by 2 r (1 - cos(a / 2)); this allows a = 0.2 rad per step (24 rad/s). A lump that went through another would show about r.
      oreGap: 1e-3,          // a lump at rest touches what carries it within this distance
      starve: 6              // s the slide gate may stand ready over ore in the hopper without a lump it can let out
    };
    const mm0 = { stand: 0, heldFor: 0, onKeps: 0, leaf: [], rope: null, anchor: null, sheave: 0, sheaveErr: 0, prev: null, hose: null, tiltGeo: null, geo: null };
    const lowKey = {}, low = (check, key, v, min) => { rec(lowKey[key] || (lowKey[key] = key + ' (smallest, as -x)'), -v); if (!(v >= min)) fail(check, key + ' ' + (+v).toPrecision(4) + ' < ' + min); };
    const segPt = (a, b, p) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
    function polyGap(A, B) {       // gap between two convex outlines in a plane (a line of two points counts as an outline); -1 when they meet
      const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])), nA = A.length, nB = B.length;
      const inside = (P, q) => { if (P.length < 3) return false; let s = 0; for (let i = 0; i < P.length; i++) { const c = o(P[i], P[(i + 1) % P.length], q); if (c) { if (!s) s = c; else if (c !== s) return false; } } return true; };
      for (let i = 0; i < nA; i++) for (let j = 0; j < nB; j++) { const a = A[i], b = A[(i + 1) % nA], c = B[j], d = B[(j + 1) % nB]; if (o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b)) return -1; }
      if (inside(A, B[0]) || inside(B, A[0])) return -1;
      let g = Infinity; for (let i = 0; i < nA; i++) for (let j = 0; j < nB; j++) { g = Math.min(g, segPt(B[j], B[(j + 1) % nB], A[i]), segPt(A[i], A[(i + 1) % nA], B[j])); } return g;
    }
    const CONTKEY = {};
    const ROPEKEY = [1, 2].map(k => ['change of its total length', 'fixed end moves on the drum', 'wraps outside its half of the drum', 'fewer than the dead wraps', 'more than one layer', 'length added by the fleet angle', '', 'rope end against the rope paid out by the drum'].map((t, i) => i === 6 ? 'wraps on the drum, rope ' + k : 'rope ' + k + ': ' + t));
    const STATEKEY = ['ram', 'bankGate', 'door', 'gate', 'pawl', 'keps', 'brake', 'cylinder', 'counter', 'cage', 'tilt', 'tubX', 'yLeave', 'z'].map(k => [k, 'change per step: ' + k, 'change of speed per step: ' + k]);
    const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const boxGap = (a0, a1, b0, b1) => Math.max(a0[0] - b1[0], b0[0] - a1[0], a0[1] - b1[1], b0[1] - a1[1], a0[2] - b1[2], b0[2] - a1[2]);       // boxes [min], [max]: largest separation along an axis (negative: they intersect)
    function mine() {
      const m = S.mine, H = D.hoist, T = D.tip, C = H.cage, K = H.counter, RM = T.ram, BG = T.bankGate, floor = S.cageFloor(), restaged = S.ev.some(e => e.type === 'restage'), tempo = D.tempo[S.opt.speed];
      const atBank = m.z >= C.zBank - MINE.overrun && m.z <= C.zBank + C.overshoot + MINE.overrun, creeping = Math.abs(m.zV) <= 0.15 + 1e-9, P = mm0.prev;
      // ---- counterweight
      const cp = S.counterPose(), cw0 = [cp.x - K.w / 2, cp.y - K.w / 2, cp.z], cw1 = [cp.x + K.w / 2, cp.y + K.w / 2, cp.top];
      lim('counterweight', 'counterweight beside its guides', Math.max.apply(null, K.guides.map((g, i) => Math.abs(Math.hypot(cp.x - g[0], cp.y - g[1]) - Math.hypot(K.x - g[0], K.y - g[1])))) + Math.abs(cp.y - K.y), 1e-6);
      lim('counterweight', 'counterweight beyond its end stops', Math.max(K.stops[0] - cp.z, cp.z - K.stops[1]), 0); low('counterweight', 'counterweight below the sheave deck', H.deckZ - cp.top, MINE.cwDeck);
      low('counterweight', 'counterweight to cage', boxGap(cw0, cw1, [C.x - C.w / 2, C.y - C.w / 2, floor], [C.x + C.w / 2, C.y + C.w / 2, floor + C.h + H.rope.hanger]), MINE.cwGap);
      for (const k of S.kepsPose()) { const hs = H.keps.house, b = H.keps.boltSize, x0 = Math.min(k.tip[0], k.house[0]), x1 = Math.max(k.tip[0], k.house[0]);
        low('counterweight', 'counterweight to keps', Math.min(boxGap(cw0, cw1, [k.house[0] - hs[0], k.house[1] - hs[1], k.house[2] - hs[2]], [k.house[0] + hs[0], k.house[1] + hs[1], k.house[2] + hs[2]]), boxGap(cw0, cw1, [x0, k.tip[1] - b[0] / 2, k.tip[2] - b[1] / 2], [x1, k.tip[1] + b[0] / 2, k.tip[2] + b[1] / 2])), MINE.cwGap); }
      if (cp.z < 0.1 && cp.top > -0.1) low('counterweight', 'counterweight to the collar edge', Math.min(cw0[0] - H.collar.x[0], H.collar.x[1] - cw1[0], cw0[1] - H.collar.y[0], H.collar.y[1] - cw1[1]), MINE.cwGap);
      lim('rope continuity', 'counterweight: elastic stretch', Math.abs(cp.z - cp.zRope), TOL.stretch);
      // ---- ropes and drum
      const DR = S.drumRope(), R = H.rope, mid = H.drum[1], edge = R.flange / 2 + R.d / 2;
      if (!mm0.rope || restaged) { mm0.rope = DR.ropes.map(r => r.total); mm0.anchor = DR.ropes.map(r => [r.yAnchor, r.a + r.dir * r.wraps * 2 * Math.PI - m.drumA]); }
      DR.ropes.forEach((r, k) => { const RK = ROPEKEY[k];
        lim('rope length', RK[0], Math.abs(r.total - mm0.rope[k]), MINE.rope);
        lim('drum wraps', RK[1], Math.abs(r.yAnchor - mm0.anchor[k][0]) + Math.abs(r.a + r.dir * r.wraps * 2 * Math.PI - m.drumA - mm0.anchor[k][1]) * H.drumR, 1e-6);
        lim('drum wraps', RK[2], k === 0 ? Math.max(H.drumY[0] + edge - r.yAnchor, r.yLeave - (mid - edge)) : Math.max(mid + edge - r.yLeave, r.yAnchor - (H.drumY[1] - edge)), 0);
        lim('drum wraps', RK[3], R.dead - r.wraps, MINE.deadTurn); lim('drum wraps', RK[4], Math.abs(Math.abs(r.yLeave - r.yAnchor) - r.wraps * R.pitch) + Math.max(0, R.d - R.pitch), 1e-9);
        lim('rope length', RK[5], r.fleet, MINE.fleet); rec('fleet angle, degrees', Math.atan2(Math.abs(DR.off), r.span) * 180 / Math.PI); rec(RK[6], r.wraps);
        lim('rope continuity', RK[7], Math.abs(r.end[2] - r.endDrum), TOL.stretch + 1e-9);
      });
      lim('rope attachment', 'cage rope end off its hanger', Math.hypot(DR.ropes[0].end[0] - C.x, DR.ropes[0].end[1] - C.y, DR.ropes[0].end[2] - (floor + C.h + R.hanger)), MINE.attach);
      lim('rope attachment', 'counterweight rope end off the counterweight', Math.hypot(DR.ropes[1].end[0] - cp.x, DR.ropes[1].end[1] - cp.y, DR.ropes[1].end[2] - cp.top), MINE.attach);
      // ---- brake
      mm0.stand = Math.abs(m.zV) < 1e-12 && m.brake < 0.999 ? mm0.stand + 1 : 0; if (mm0.stand > MINE.standing / DT) fail('brake', 'the drum stands with the brake released');
      if (Math.abs(m.zV) > 1e-9) lim('brake', 'brake shoes on the disc while the drum turns', m.brake, 0.02 + 1e-9);
      { const bp = S.brakePose(); lim('brake', 'shoe lift against the brake state', Math.max.apply(null, bp.shoes.map(s => Math.abs(Math.abs(s.x - H.brake[0]) - H.brakeDisc.shoeX - H.brakeDisc.gap * (1 - m.brake)))), 1e-9); }
      // ---- keps
      const kp = S.kepsPose(), reach = Math.min.apply(null, kp.map(k => Math.abs(k.tip[0] - C.x))), top = kp[0].top;
      lim('keps', 'bolt tips against the keps state', Math.max.apply(null, kp.map(k => Math.abs(Math.abs(k.tip[0] - C.x) - (H.keps.tip - H.keps.stroke * m.keps)))), 1e-9);
      if (m.onKeps) { if (m.keps < 1) fail('keps', 'the cage rests on bolts that are not fully in'); lim('keps', 'cage floor below the bolts it rests on', top - floor, 1e-9); lim('keps', 'cage floor above the bolts it rests on', floor - top, MINE.land); mm0.onKeps++; if (mm0.onKeps > 0.5 / DT) lim('keps', 'cage not landed 0.5 s after the rope was lowered', Math.abs(floor - top), 1e-9); } else mm0.onKeps = 0;
      if (reach < C.w / 2 - 1e-9 && floor < top - 1e-9 && floor + C.h > top - H.keps.boltSize[1]) fail('keps', 'a bolt stands inside the cage (floor ' + floor.toFixed(4) + ', bolts in by ' + (C.w / 2 - reach).toFixed(3) + ')');
      if (m.ph === 'seat' && m.zV < 0 && m.keps < 1) fail('keps', 'the cage is lowered before the bolts are in'); if (!atBank && m.keps > 0) fail('keps', 'bolts not out while the cage is away from the bank');
      if (!atBank) rec('keps: bolt tip to the passing cage (smallest, as -x)', -(reach - C.w / 2));
      // ---- tub ram
      const rp = S.ramPose(), rear = m.tubX - T.tubL / 2, gap = rear - rp.x, inCage = rp.x > C.x - C.w / 2 + 1e-9;
      lim('tub ram', 'extension outside its two stages', Math.max(-rp.ext, -rp.tube, rp.tube - RM.tube, -rp.rod, rp.rod - RM.rod, Math.abs(rp.tube + rp.rod - Math.max(0, rp.ext))), 1e-9);
      lim('tub ram', 'head closer to the tub than its gap', RM.gap - gap, 1e-9); rec('tub ram: smallest gap between head and tub (as -x)', -gap);
      if (inCage && !(atBank && creeping && m.keps >= 1)) fail('tub ram', 'head inside the cage while the cage is not held at the bank (' + m.ph + ')');
      // TASK-003a: the ram is in the way of the cage only while the cage stands on the keps, level with the bank; it does not start towards the cage
      // before the bank gate is open, and the cage does not move before the ram is home, the pawl up and the gate shut. 'in the way' is measured:
      // the head (and the pawl under it) against the outline of the cage and what the cage sweeps on its creep.
      { const landed = m.onKeps && m.keps >= 1 && m.zV === 0 && Math.abs(floor - C.zBank) <= 1e-9, headIn = rp.x - (C.x - C.w / 2);
        rec('tub ram: head into the travel of the cage while the cage is not landed (tiles, 0 = never)', landed ? 0 : Math.max(0, headIn));
        if (headIn > 1e-9 && !landed) fail('interlock order', 'ram head ' + headIn.toFixed(4) + ' inside the travel of the cage while the cage is not landed on the keps (' + m.ph + ', floor ' + (floor - C.zBank).toFixed(4) + ' above the bank, speed ' + m.zV.toFixed(3) + ')');
        if (P && m.ram > P.ram + 1e-12 && m.ram <= RM.rest + (m.ram - P.ram) + 1e-9 && !(landed && m.bankGate >= 1)) fail('interlock order', 'the ram starts before the cage is landed and the bank gate open (' + m.ph + ', gate ' + m.bankGate.toFixed(2) + ')');
        if (m.bankGate > 1e-9 && !landed) fail('interlock order', 'bank gate open while the cage is not landed on the keps (' + m.ph + ')');
        if (Math.abs(m.tubXV) > 1e-9) { lim('interlock order', 'rails of cage and bank out of line while the tub is moved', Math.abs(floor - C.zBank), 1e-9); if (m.bankGate < 1 && m.tubX + T.tubL / 2 > BG.hinge[0] - BG.clear - 1e-9) fail('interlock order', 'the tub passes the bank gate while it is not fully open'); }
        if (m.tilt > 1e-12 && m.pawl > 1e-12) fail('interlock order', 'pawl in the coupling while the cradle is lifted (tilt ' + m.tilt.toFixed(4) + ', pawl ' + m.pawl.toFixed(2) + ')');
        if (m.tilt > 1e-12 && Math.abs(m.tubXV) > 1e-12) fail('interlock order', 'the cradle is lifted while the tub still moves');
        lim('drive rule', 'hoist beyond the ends of its travel', Math.max(m.z - (C.zBank + C.overshoot), C.zBottom - m.z), MINE.overrun); lim('drive rule', 'tippler beyond its stops', Math.max(-m.tilt, m.tilt - T.maxTilt), MINE.overrun); lim('drive rule', 'tub beyond the ends of its track', Math.max(T.xCage - m.tubX, m.tubX - T.xTip), MINE.overrun);
        if (m.onKeps && m.zV === 0) lim('drive rule', 'cage on the keps off the level of the bank', Math.abs(m.z - C.zBank), MINE.overrun); }
      if (Math.abs(m.tubXV) > 1e-9) { lim('tub ram', 'gap between head and tub while the tub is moved', gap - RM.gap, MINE.ramGap); if ((m.tubXV < 0 || (m.tubXA || 0) < -1e-9) && m.pawl < 1) fail('tub ram', 'the tub is pulled or braked without the pawl'); }
      lim('tub ram', 'pawl in the way of the coupling pin', m.pawl - Math.max(0, Math.min(1, 1 - 2 * Math.hypot(RM.pawl.pin[0], RM.pawl.pin[1]) * Math.sin(m.tilt / 2) / RM.pawl.clear)), 1e-9);
      if (m.pawl > 0 && !(rp.on && Math.abs(gap - RM.gap) < 1e-9 + (m.tilt > 0 ? 1 : 0))) fail('tub ram', 'pawl down away from the tub');
      // ---- bank gate
      const gp = S.bankGatePose();
      if (m.bankGate > 1e-9 && !(atBank && creeping)) fail('bank gate', 'gate open while the cage is not at the bank (' + m.ph + ')'); if (P && m.bankGate > P.bankGate + 1e-12 && m.keps < 1) fail('bank gate', 'gate opens before the keps are in');
      lim('bank gate', 'leaf beyond its stops', Math.max(-m.bankGate, m.bankGate - 1), 0);
      if (m.bankGate !== mm0.leaf[0] || m.tubX !== mm0.leaf[1] || m.ram !== mm0.leaf[2] || m.tilt !== mm0.leaf[3] || m.door !== mm0.leaf[4]) { mm0.leaf = [m.bankGate, m.tubX, m.ram, m.tilt, m.door];       // only when one of them has moved
        const cs = [[-0.005 - T.tubL, 0], [-0.005, 0], [-0.005, T.tubH], [-0.005 - T.tubL, T.tubH]].map(q => S.tubPoint(S.tubPose(), q[0], q[1])[0]), dp = S.doorPose(), x0 = Math.min.apply(null, cs), x1 = Math.max(Math.max.apply(null, cs), dp.tip[0]), leaf = [gp.hinge, gp.tip];
        const g = Math.min(polyGap(leaf, rect(x0, D.YA - T.tubW / 2, x1, D.YA + T.tubW / 2)), polyGap(leaf, rect(RM.barrel[0], RM.y - 0.06, rp.x, RM.y + 0.06))) - BG.thick / 2;
        low('bank gate', 'leaf to tub and ram', g, MINE.leaf); }
      // ---- tipping cylinder, cradle, hoses (geometry changes only with the tilt)
      const cy = S.cylinderPose(), c = Math.cos(m.tilt), s = Math.sin(m.tilt), cd = T.cylinder;
      lim('tipping cylinder', 'rod eye off its place on the cradle', Math.hypot(cy.eye[0] - (T.pivot[0] + cd.eye[0] * c + cd.eye[1] * s), cy.eye[2] - (T.pivot[1] - cd.eye[0] * s + cd.eye[1] * c)) + Math.abs(cy.len - Math.hypot(cy.eye[0] - cd.base[0], cy.eye[2] - cd.base[1])) + Math.abs(m.cylinder - cy.len), 1e-9);
      lim('tipping cylinder', 'length outside barrel and rod', Math.max(cd.rodLen + 0.01 - cy.len, cy.len - (cd.barrel + cd.rodLen - 0.05)), 0); rec('tipping cylinder: longest', cy.len); rec('tipping cylinder: shortest (as -x)', -cy.len);
      if (mm0.tiltGeo !== m.tilt || restaged) { mm0.tiltGeo = m.tilt; const g = mm0.geo = { cyl: Infinity, cradle: Infinity, floor: Infinity, hose: [] };
        const W = (lx, lz) => [T.pivot[0] + lx * c + lz * s, T.pivot[1] - lx * s + lz * c], b2 = [cy.base[0], cy.base[2]], e2 = [cy.eye[0], cy.eye[2]], be = [cy.barrelEnd[0], cy.barrelEnd[2]], cr = T.cradle, h = cr.beam / 2;
        const sideBeam = [W(cr.end - h, cr.z - h), W(0, cr.z - h), W(0, cr.z + h), W(cr.end - h, cr.z + h)], endBeam = [W(cr.end - h, cr.z - h), W(cr.end + h, cr.z - h), W(cr.end + h, cr.z + h), W(cr.end - h, cr.z + h)], tub = [W(-0.005 - T.tubL, T.floor), W(-0.005, T.floor), W(-0.005, T.tubH), W(-0.005 - T.tubL, T.tubH)];
        for (const so of T.solids) { const q = rect(so.min[0], so.min[2], so.max[0], so.max[2]), yIn = r => so.min[1] < D.YA + r && so.max[1] > D.YA - r;
          if (so.name !== 'pivot shaft') { if (yIn(cd.r.gland)) g.cyl = Math.min(g.cyl, polyGap([b2, be], q) - cd.r.gland); if (yIn(cd.r.rod)) g.cyl = Math.min(g.cyl, polyGap([be, e2], q) - cd.r.rod); if (yIn(cd.r.eyeY)) g.cyl = Math.min(g.cyl, polyGap([e2, e2], q) - cd.r.eye); }
          if (so.name === 'bank floor') g.floor = Math.min(polyGap(sideBeam, q), polyGap(endBeam, q)); else if (so.name !== 'pivot shaft' && !/cylinder stand/.test(so.name)) { g.cradle = Math.min(g.cradle, polyGap(sideBeam, q), polyGap(endBeam, q)); if (m.tubX === T.xTip) g.cradle = Math.min(g.cradle, polyGap(tub, q)); } }
        // hoses against the cheek of the cylinder stand they pass over, and against the barrel away from their port
        const hs = S.hoses(), chk = T.solids.filter(so => /cylinder stand/.test(so.name));
        hs.forEach((hh, k) => { let L = 0, turn = 0, clear = Infinity; const N = hh.pts.length - 1;
          for (let i = 1; i <= N; i++) { const a = hh.pts[i - 1], b = hh.pts[i]; L += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
            if (i < N) { const n = hh.pts[i + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [n[0] - b[0], n[1] - b[1], n[2] - b[2]]; turn = Math.max(turn, Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(u[0], u[1], u[2]) / Math.hypot(v[0], v[1], v[2]))))); }
            for (const so of chk) clear = Math.min(clear, Math.hypot(Math.max(so.min[0] - b[0], 0, b[0] - so.max[0]), Math.max(so.min[1] - b[1], 0, b[1] - so.max[1]), Math.max(so.min[2] - b[2], 0, b[2] - so.max[2])) - T.hoseR); }
          const port = [cy.base[0] + cy.axis[0] * T.hoses[k].port - cy.axis[1] * T.hosePort[1], D.YA + T.hosePort[0], cy.base[2] + cy.axis[1] * T.hoses[k].port + cy.axis[0] * T.hosePort[1]], e = hh.pts[N], f = T.hoses[k].from;
          g.hose.push({ L, turn, clear, ends: Math.hypot(hh.pts[0][0] - f[0], hh.pts[0][1] - f[1], hh.pts[0][2] - f[2]) + Math.hypot(e[0] - port[0], e[1] - port[1], e[2] - port[2]), slack: T.hoses[k].len / Math.hypot(port[0] - f[0], port[1] - f[1], port[2] - f[2]) - 1, pts: hh.pts, port }); });
        if (mm0.hose && !restaged) g.hose.forEach((hh, k) => { const o = mm0.hose[k], dp = Math.hypot(hh.port[0] - o.port[0], hh.port[1] - o.port[1], hh.port[2] - o.port[2]); let d = 0; for (let i = 0; i < hh.pts.length; i++) d = Math.max(d, Math.hypot(hh.pts[i][0] - o.pts[i][0], hh.pts[i][1] - o.pts[i][1], hh.pts[i][2] - o.pts[i][2])); hh.move = d; hh.portMove = dp; });
        mm0.hose = g.hose;
        low('tipping cylinder', 'barrel, rod and eye to the fixed steel', g.cyl, MINE.cyl); low('tipping cylinder', 'cradle to the edge of the bank floor', g.floor, MINE.cradleFloor); low('tipping cylinder', 'cradle and tub to the ring and portal beams', g.cradle, MINE.cyl);
        g.hose.forEach((hh, k) => { const n = 'hose ' + (k + 1) + ': ', N_ = hh.pts.length - 1;
          lim('hoses', n + 'length error', Math.abs(hh.L - T.hoses[k].len), MINE.hoseLen); lim('hoses', n + 'ends off the fitting or the port', hh.ends, 1e-9); low('hoses', n + 'slack', hh.slack, MINE.hoseSlack); low('hoses', n + 'bend radius, in hose radii', T.hoses[k].len / N_ / hh.turn / T.hoseR, MINE.hoseBend);
          low('hoses', n + 'free of the cylinder stand', hh.clear, 0); if (hh.move !== undefined) { rec(n + 'largest move of a point in one step', hh.move); if (hh.move > MINE.hoseMove * hh.portMove + 1e-6) fail('hoses', n + 'jumps: a point moved ' + hh.move.toExponential(2) + ' while its port moved ' + hh.portMove.toExponential(2)); } }); }
      // ---- end door of the tub
      if (m.tilt > 0 || m.door > 0) { const dp = S.doorPose(), dA = [dp.hinge[0], dp.hinge[2]], dB = [dp.tip[0], dp.tip[2]];       // on a level tub the door hangs shut in front of the load
        for (const it of S.items) if (it.kind === 'ore' && (it.owner === 'tub' || (it.owner === 'flight' && it.dest === 'M')) && Math.abs(it.p[0] - dA[0]) < 0.6 && Math.abs(it.p[2] - dA[1]) < 0.6) lim('tub door', 'lump through the door plate', it.r - segPt(dA, dB, [it.p[0], it.p[2]]), MINE.door, 'ore ' + it.id); }
      lim('tub door', 'door swung into the tub', m.tilt - m.door, 1e-9); if (m.tilt < 0.01 && m.door > 0.02 + m.tilt) fail('tub door', 'door open on a level tub'); rec('tub door: widest, against the tub (rad)', m.door);
      // ---- the heaped load passes under the portal beam and beside the ring beams (bank floor and pivot shaft are under the rails)
      if (m.tub.length && m.tubX > T.xCage) for (const so of T.solids) if (/beam/.test(so.name)) for (const it of m.tub)
        low('tub load', 'lump to the beams of the headframe', Math.hypot(Math.max(so.min[0] - it.p[0], 0, it.p[0] - so.max[0]), Math.max(so.min[1] - it.p[1], 0, it.p[1] - so.max[1]), Math.max(so.min[2] - it.p[2], 0, it.p[2] - so.max[2])) - it.r, MINE.cyl);
      // ---- slide gate under the hopper: the plate must not close into a lump
      if (m.gate > 0 || (P && P.gate > 0) || m.gateLump) { const GT = D.hopM.gate, hc = D.hopM.c, y0 = hc[1] + GT.y[0] - GT.stroke * m.gate, y1 = hc[1] + GT.y[1] - GT.stroke * m.gate, x0 = hc[0] + GT.x[0], x1 = hc[0] + GT.x[1], z0 = D.hopM.z0 + GT.z[0], z1 = D.hopM.z0 + GT.z[1];
        for (const it of S.items) if (it.kind === 'ore' && (it.owner === 'flight' || it.owner === 'belt' || it.owner === 'hopM') && Math.abs(it.p[0] - hc[0]) < 0.5 && it.p[2] < D.hopM.z0 + 0.3)
          lim('slide gate', 'plate inside a lump', it.r - Math.hypot(Math.max(x0 - it.p[0], 0, it.p[0] - x1), Math.max(y0 - it.p[1], 0, it.p[1] - y1), Math.max(z0 - it.p[2], 0, it.p[2] - z1)), MINE.plate, 'ore ' + it.id + ' as ' + it.owner); }       // while the plate is open or moving, or the lump it has released is still beside it
      lim('slide gate', 'plate outside its stroke', Math.max(-m.gate, m.gate - 1), 0);
      // ---- one owner: no lump is held or drawn twice
      { const ids = new Set(); let nTub = 0, nM = 0, nF = 0; for (const it of S.items) { if (ids.has(it.id)) fail('single owner', 'item ' + it.id + ' is in the plant twice'); ids.add(it.id); if (it.owner === 'tub') nTub++; else if (it.owner === 'hopM') nM++; else if (it.owner === 'hopF') nF++; }
        for (const it of m.tub) if (it.owner !== 'tub') fail('single owner', 'the tub holds lump ' + it.id + ' which is owned by ' + it.owner); if (nTub !== m.tub.length) fail('single owner', 'tub list and owners disagree');
        for (const k of ['M', 'F']) { for (const it of S.hop[k].list) if (it.owner !== 'hop' + k) fail('single owner', 'hopper ' + k + ' holds lump ' + it.id + ' owned by ' + it.owner); if ((k === 'M' ? nM : nF) !== S.hop[k].list.length) fail('single owner', 'hopper ' + k + ' list and owners disagree'); } }
      // ---- continuity of every state of the mine: largest change per step, largest change of speed per step (limits from the rates of the design)
      const now = { ram: m.ram, bankGate: m.bankGate, door: m.door, gate: m.gate, pawl: m.pawl, keps: m.keps, brake: m.brake, cylinder: cy.len, counter: cp.z, cage: floor, tilt: m.tilt, tubX: m.tubX, yLeave: DR.ropes[0].yLeave, z: m.z };
      if (P) { const v = {}, vmaxRam = Math.max(RM.vmax, RM.push * tempo), lever = Math.hypot(cd.eye[0], cd.eye[1]);
        for (const [k, k1, k2] of STATEKEY) { v[k] = (now[k] - P[k]) / DT; rec(k1, Math.abs(now[k] - P[k])); if (P.v) rec(k2, Math.abs(v[k] - P.v[k])); }
        // a driven value: its step is its speed (but for the last step of a move), its speed stays within the limit, and its speed changes by no more than
        // the acceleration allows (but for the stop from below MINE.stopStep at the end of a move)
        const cont = (k, V, V0, vmax, amax) => { const K = CONTKEY[k] || (CONTKEY[k] = [k + ': step against its speed', k + ': speed', k + ': change of speed in one step']); lim('continuity', K[0], Math.abs(now[k] - P[k] - V * DT), MINE.snap + 1e-12); lim('continuity', K[1], Math.abs(V), vmax * (1 + 1e-9) + 1e-9);
          if (!(V === 0 && Math.abs(V0) - amax * DT < MINE.stopStep)) lim('continuity', K[2], Math.abs(V - V0), amax * DT * (1 + 1e-6) + 1e-9); };
        cont('ram', m.ramV, P.ramV, vmaxRam, Math.max(RM.acc, RM.pushAcc)); cont('bankGate', m.bankGateV, P.bankGateV, BG.rate, BG.acc); cont('tubX', m.tubXV, P.tubXV, RM.push * tempo, RM.pushAcc); cont('tilt', m.tiltV, P.tiltV, 1.0 * tempo, 1.6);
        lim('continuity', 'cylinder: moves further than its eye', Math.abs(now.cylinder - P.cylinder) - lever * Math.abs(now.tilt - P.tilt), 1e-12);
        lim('continuity', 'pawl: change per step', Math.abs(now.pawl - P.pawl), Math.max(RM.pawl.rate * DT, 2 * Math.hypot(RM.pawl.pin[0], RM.pawl.pin[1]) / RM.pawl.clear * 1.0 * tempo * DT) + 1e-9); lim('continuity', 'keps: change per step', Math.abs(now.keps - P.keps), 3.5 * DT + 1e-9); lim('continuity', 'brake: change per step', Math.abs(now.brake - P.brake), 6 * DT + 1e-9);
        lim('continuity', 'slide gate: change per step', Math.abs(now.gate - P.gate), D.hopM.gate.rate * DT + 1e-9); lim('continuity', 'door: falls faster than its rate', P.door - now.door, T.door.rate * DT + 1e-9); lim('continuity', 'door: pushed open in one step', now.door - P.door, CAP.tub * DT / 0.08);
        lim('continuity', 'counterweight: not opposite to the cage', Math.abs((cp.zRope - P.cwRope) + (m.z - P.z)), 1e-9); lim('continuity', 'counterweight: change per step', Math.abs(now.counter - P.counter), (H.vmax * tempo + 0.2) * DT); lim('continuity', 'cage: change per step', Math.abs(now.cage - P.cage), (H.vmax * tempo + 0.2) * DT);
        lim('continuity', 'rope leaving point on the drum: change per step', Math.abs(now.yLeave - P.yLeave), R.pitch / (2 * Math.PI) * H.vmax * tempo / H.drumR * DT * 1.001 + 1e-12);
        // emergency stop: after MINE.holdStill every drive of the mine stands
        mm0.heldFor = S.hold ? mm0.heldFor + 1 : 0; if (mm0.heldFor > MINE.holdStill / DT) for (const k of ['ram', 'bankGate', 'tubX', 'tilt', 'keps', 'pawl', 'z', 'cylinder']) if (now[k] !== P[k]) fail('emergency stop', k + ' still moves ' + (mm0.heldFor * DT).toFixed(2) + ' s after the stop');
        if (restaged) { lim('restage', 'cage moved by the change of stage', Math.abs(now.cage - P.cage), (H.vmax * tempo + 0.2) * DT); lim('restage', 'counterweight moved by the change of stage', Math.abs(now.counter - P.counter), (H.vmax * tempo + 0.2) * DT); if (S.items.length !== P.items) fail('restage', 'items lost or added by the change of stage'); }
        now.v = v; }
      now.cwRope = cp.zRope; now.items = S.items.length; now.ramV = m.ramV; now.bankGateV = m.bankGateV; now.tubXV = m.tubXV; now.tiltV = m.tiltV; mm0.prev = now;
    }
    // ---- ore against steel and ore against ore, from the tub to the belt. The solids are those of the simulation (S.oreSolids: chute, cheeks, hopper
    // walls, spoon, slide plate, and the tub with floor, walls and wheel arches in its own turning frame); the distances are measured here with this
    // file's own geometry. Besides the depth at the end of every step, the way between two steps is checked: a centre that goes through a plate, the
    // closest approach of two lumps on their straight ways, and a step so long that a lump could pass a wall unseen.
    const oreWorst = { depth: -Infinity }, orePrev = new Map(); let orePose0 = null;
    const ptPoly = (V, p) => {       // distance from p to a flat convex plate, and the height of p over its plane
      const a = V[0], u = [V[1][0] - a[0], V[1][1] - a[1], V[1][2] - a[2]], w = [V[2][0] - a[0], V[2][1] - a[1], V[2][2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], nl = Math.hypot(n[0], n[1], n[2]);
      const h = ((p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1] + (p[2] - a[2]) * n[2]) / nl, f = [p[0] - h * n[0] / nl, p[1] - h * n[1] / nl, p[2] - h * n[2] / nl]; let inside = true, edge = Infinity;
      for (let i = 0; i < V.length; i++) { const A = V[i], B = V[(i + 1) % V.length], e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], q = [f[0] - A[0], f[1] - A[1], f[2] - A[2]], cr = [e[1] * q[2] - e[2] * q[1], e[2] * q[0] - e[0] * q[2], e[0] * q[1] - e[1] * q[0]];
        if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) inside = false; const t = Math.max(0, Math.min(1, ((p[0] - A[0]) * e[0] + (p[1] - A[1]) * e[1] + (p[2] - A[2]) * e[2]) / (e[0] * e[0] + e[1] * e[1] + e[2] * e[2])));
        edge = Math.min(edge, Math.hypot(p[0] - A[0] - e[0] * t, p[1] - A[1] - e[1] * t, p[2] - A[2] - e[2] * t)); }
      return { d: inside ? Math.abs(h) : edge, h, inside, up: n[2] / nl * Math.sign(h || 1) }; };
    const ptBox = (lo, hi, p) => { const ex = [Math.max(lo[0] - p[0], 0, p[0] - hi[0]), Math.max(lo[1] - p[1], 0, p[1] - hi[1]), Math.max(lo[2] - p[2], 0, p[2] - hi[2])], d = Math.hypot(ex[0], ex[1], ex[2]);
      return d > 0 ? { d, up: ex[2] > 0 && p[2] > hi[2] ? ex[2] / d : 0 } : { d: -Math.min(p[0] - lo[0], hi[0] - p[0], p[1] - lo[1], hi[1] - p[1], p[2] - lo[2], hi[2] - p[2]), up: 0 }; };
    const inTub = (P, p) => { const c = Math.cos(P.th), s = Math.sin(P.th), x = p[0] - P.px, z = p[2] - P.pz; return [x * c - z * s, p[1] - D.YA, x * s + z * c]; };
    function ore() {
      const m = S.mine, so = S.oreSolids(), P = S.tubPose(), P0 = orePose0 || P, L = [], B = D.belt, out = m.gateOut || [];
      for (const it of S.items) if (it.kind === 'ore' && (it.owner === 'tub' || it.owner === 'hopM' || (it.owner === 'flight' && (it.dest === 'M' || it.dyn)))) L.push(it);
      const note = (depth, a, b) => { rec('ore: deepest overlap of a lump with steel or with another lump', depth); if (depth > oreWorst.depth) Object.assign(oreWorst, { depth, t: +S.t.toFixed(4), a, b, phase: m.ph, stage: S.opt.stages[0], speed: S.opt.speed }); if (depth > MINE.ore) fail('ore contact', a + ' is ' + depth.toExponential(2) + ' inside ' + b + ' (' + m.ph + ')'); };
      for (let i = 0; i < L.length; i++) { const it = L[i], p = it.p, q0 = orePrev.get(it.id), who = 'ore ' + it.id + ' (' + it.owner + ')', lp = inTub(P, p), ring = []; let touch = 0, carried = 0;
        const see = (r, name) => { note(it.r - r.d, who, name); if (r.d - it.r < MINE.oreGap) { touch++; if (r.up > 0.15) carried++; } };
        for (const Q of so.fixed) { const r = ptPoly(Q.V, p); see(r, Q.name);
          if (q0) { const r0 = ptPoly(Q.V, q0); if (r0.h * r.h < 0) { const t = r0.h / (r0.h - r.h), x = [q0[0] + (p[0] - q0[0]) * t, q0[1] + (p[1] - q0[1]) * t, q0[2] + (p[2] - q0[2]) * t]; if (ptPoly(Q.V, x).inside) fail('ore contact', who + ' went through ' + Q.name + ' between two steps'); } } }
        for (const b of so.fixedBoxes) see(ptBox(b.lo, b.hi, p), b.name);
        { const r = ptBox(so.plate.lo, so.plate.hi, p); see(r, so.plate.name); if (it.owner === 'hopM' && out.indexOf(it) < 0 && !(r.d - it.r < MINE.oreGap && r.up > 0.15) && Math.abs(p[2] - it.r - so.plate.hi[2]) < MINE.oreGap) { carried++; touch++; oreWorst.held = (oreWorst.held || 0) + 1; } }       // carried at the level of the plate while the plate is away (DESIGN_DECISIONS, 'slide gate')
        for (const b of so.tubBoxes) { const r = ptBox(b.lo, b.hi, lp); r.up = r.up * Math.cos(P.th); see(r, b.name); if (q0) { const l0 = inTub(P0, q0); if (ptBox(b.lo, b.hi, [(l0[0] + lp[0]) / 2, (l0[1] + lp[1]) / 2, (l0[2] + lp[2]) / 2]).d < 0) fail('ore contact', who + ' went through ' + b.name + ' between two steps'); } }
        for (let j = 0; j < L.length; j++) if (j !== i) { const o = L[j], dx = p[0] - o.p[0], dy = p[1] - o.p[1], dz = p[2] - o.p[2], d = Math.hypot(dx, dy, dz); if (d - it.r - o.r < MINE.oreGap) { touch++; if (dz / d > 0.15) carried++; if (dz > 0) ring.push(Math.atan2(dy, dx)); }
          if (j > i) { note(it.r + o.r - d, who, 'ore ' + o.id + ' (' + o.owner + ')'); const o0 = orePrev.get(o.id);
            if (q0 && o0) { const a = [q0[0] - o0[0], q0[1] - o0[1], q0[2] - o0[2]], e = [dx - a[0], dy - a[1], dz - a[2]], ee = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], t = ee ? Math.max(0, Math.min(1, -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]) / ee)) : 0;
              lim('ore contact', 'ore: two lumps closer between two steps than at both ends (overlap on straight ways)', it.r + o.r - Math.hypot(a[0] + e[0] * t, a[1] + e[1] * t, a[2] + e[2] * t), MINE.oreSweep, who + ' and ore ' + o.id); } } }
        for (const o of S.items) if (o.owner === 'belt' && o.s < 0.7) note(it.r + o.r - Math.hypot(p[0] - o.p[0], p[1] - o.p[1], p[2] - o.p[2]), who, 'ore ' + o.id + ' (belt)');
        if (q0) lim('ore contact', 'ore: way in one step, against half a lump (a longer step could pass a wall unseen)', Math.hypot(p[0] - q0[0], p[1] - q0[1], p[2] - q0[2]) - it.r / 2, it.r / 2, who);
        // a lump in the pocket between flat-lying neighbours: every contact pushes up only a little, but when the contacts that push up stand all round it
        // (no half of the circle free) their sides cancel and their sum carries it, without friction. One contact of little slope alone does not count.
        if (!carried && ring.length > 2) { ring.sort((a, b) => a - b); let gap = ring[0] + 2 * Math.PI - ring[ring.length - 1]; for (let k = 1; k < ring.length; k++) gap = Math.max(gap, ring[k] - ring[k - 1]); if (gap < Math.PI) { carried++; oreWorst.pocket = (oreWorst.pocket || 0) + 1; } }
        if (it.rest) { oreWorst.rested = (oreWorst.rested || 0) + 1; if (!carried) fail('ore support', who + ' rests on nothing (' + touch + ' contacts)'); }
        if (it.owner === 'tub' && !it.dyn) { const sl = it.loc, e = Math.hypot(lp[0] - sl[0], lp[1] - sl[1], lp[2] - sl[2]); lim('ore support', 'ore: lump of the seated load away from its seat', e, 1e-9, who); }
      }
      orePrev.clear(); for (const it of L) orePrev.set(it.id, it.p.slice()); orePose0 = P;
      // the slide gate: it is not left open on a lump that does not fall, and it does not stand over ore it cannot let out
      rec('slide gate: longest time fully open for one lump (s)', m.gateOpen || 0); if (m.gateOpen > D.hopM.gate.jam) fail('slide gate', 'outlet blocked: the plate has been open for ' + m.gateOpen.toFixed(2) + ' s and the lump has not left');
      rec('slide gate: longest time ready with no lump to let out (s)', m.gateStarve || 0); if (m.gateStarve > MINE.starve) fail('slide gate', 'ore in the hopper, way free, but no lump that can be let out for ' + m.gateStarve.toFixed(1) + ' s');
      rec('slide gate: most lumps let out in one opening', out.length); rec('slide gate: lumps lying behind the spoon (dead stock)', S.hop.M.list.filter(i => i.rest && i.p[0] < D.planes.A.segs[1][0] + 0.01).length);
    }
    // ------------------------------------------------------------------ inside the furnace and the feed gate of the charging hopper (ALPHA 09A)
    // Everything is measured from S.smelt, S.fur and the poses the renderers use, against D.smelt and D.hopF.
    const FURN = {
      ore: 1e-3,             // depth a lump may reach into wall, bed, funnel, a leaf of the flap, a blade of the feed gate or another lump
      gap: 0.006,            // a lump at rest touches the bed or a lump under it within this distance
      restFor: 0.3,          // s after which a lump that does not move counts as resting
      lump: 4.6, drop: 3,    // speed limits, tiles/s: free fall from the hatch to the bed (highest shaft), from the bed to the hearth
      lumpT: 6, bathT: 12, metalT: 6,    // largest temperature step in one time step, K: lump and drop, bath (a drop falls in and mixes), metal at the spout and ingot while it fills
      still: 3               // s after which flap, feed gate, fan, damper and stopper stand under a stop
    };
    const fp = { lumps: new Map(), drops: new Map(), g: 0, flap: 0, blast: 0, blastA: 0, damper: 0, stopper: 0, bathT: null, ing: new Map(), held: 0, strokes: 0, out: 0 };
    const plateDist = (V, p) => { const u = [V[1][0] - V[0][0], V[1][1] - V[0][1], V[1][2] - V[0][2]], w = [V[3][0] - V[0][0], V[3][1] - V[0][1], V[3][2] - V[0][2]], d = [p[0] - V[0][0], p[1] - V[0][1], p[2] - V[0][2]], t = (a, b) => Math.max(0, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (b[0] * b[0] + b[1] * b[1] + b[2] * b[2]))), a = t(d, u), b = t(d, w); return Math.hypot(d[0] - a * u[0] - b * w[0], d[1] - a * u[1] - b * w[1], d[2] - a * u[2] - b * w[2]); };       // distance to a rectangular plate
    function furnace() {
      const sm = S.smelt, fu = S.fur, M = D.smelt, L = sm.lumps, leaves = S.flapPose().leaves, FN = M.funnel, GT = D.hopF.gate, TU = D.hopF.tube, seen = new Set(), DP = [], held = fp.held = S.hold ? fp.held + DT : 0; let sum = 0, drip = 0;
      for (let i = 0; i < L.length; i++) { const l = L[i], p = l.p, r = l.r, o = fp.lumps.get(l.id), q = Math.hypot(p[0] - M.c[0], p[1] - M.c[1]), sp = Math.hypot(l.v[0], l.v[1], l.v[2]); sum += l.m; seen.add(l.id);
        if (!o) { const it = prev.get(l.id); if (!it || it.owner !== 'flight') fail('origin', 'lump ' + l.id + ' appeared in the furnace'); else { lim('position continuity', 'jump at the hatch', Math.hypot(p[0] - it.p[0] - it.v[0] * DT, p[1] - it.p[1] - it.v[1] * DT, p[2] - it.p[2] - it.v[2] * DT), TOL.jump); lim('temperature continuity', 'lump at the hatch', Math.abs(l.T - M.tOre), 1e-9); if (l.m !== 1) fail('conservation', 'lump ' + l.id + ' enters with mass ' + l.m); } }
        else { const d = Math.hypot(p[0] - o.p[0], p[1] - o.p[1], p[2] - o.p[2]); lim('position continuity', 'speed of a lump in the furnace', d / DT, FURN.lump); lim('temperature continuity', 'step of a lump in the furnace, K', Math.abs(l.T - o.T), FURN.lumpT); if (l.m > o.m + 1e-12) fail('conservation', 'lump ' + l.id + ' gained mass'); if (l.m < o.m - 1e-12 && l.T < M.tMelt - 1) fail('temperature continuity', 'lump ' + l.id + ' melts at ' + l.T.toFixed(0) + ' C'); if (l.m < o.m - 1e-12 && l.at !== 'bed') fail('support', 'lump ' + l.id + ' melts in flight'); }
        if (p[2] < M.zTop) lim('clearance', 'lump into the wall of the shaft', q + r - M.rShaft, FURN.ore); lim('clearance', 'lump into the bed', M.zBed - p[2] + r, FURN.ore);
        if (p[2] > FN.z0 && p[2] < FN.z1 && q > FN.r0 - r) { const a = FN.r1 - FN.r0, b = FN.z1 - FN.z0, x = q - FN.r0, y = p[2] - FN.z0, t = Math.max(0, Math.min(1, (x * a + y * b) / (a * a + b * b))), d = Math.hypot(x - t * a, y - t * b); lim('clearance', 'lump into the funnel', x * b - y * a > 0 && t < 1 ? r + d : r - d, FURN.ore); }
        if (Math.abs(p[2] - M.flap.z) < M.flap.r + r) for (const V of leaves) lim('clearance', 'lump into a leaf of the flap', r - plateDist(V, p), FURN.ore);
        let on = p[2] - r - M.zBed; for (let j = 0; j < L.length; j++) { if (j === i) continue; const k = L[j], d = Math.hypot(p[0] - k.p[0], p[1] - k.p[1], p[2] - k.p[2]) - r - k.r; if (j > i) lim('clearance', 'lump into lump in the furnace', -d, FURN.ore); if (k.p[2] < p[2]) on = Math.min(on, d); }
        const still = sp < 0.005 && p[2] < M.flap.z - M.flap.r ? (o ? o.still : 0) + DT : 0; if (still > FURN.restFor) lim('support', 'lump at rest in the shaft above what carries it', on, FURN.gap);
        fp.lumps.set(l.id, { p: p.slice(), T: l.T, m: l.m, still }); }
      for (const id of fp.lumps.keys()) if (!seen.has(id)) { if (fp.lumps.get(id).m > M.drop + 0.004 + 1e-9) fail('origin', 'lump ' + id + ' vanished in the furnace with mass ' + fp.lumps.get(id).m); fp.lumps.delete(id); }
      for (const d of sm.drops) { drip += d.m; const o = fp.drops.get(d); if (o) { if (!d.on) lim('position continuity', 'speed of a drop', Math.hypot(d.p[0] - o.p[0], d.p[1] - o.p[1], d.p[2] - o.p[2]) / DT, FURN.drop); lim('temperature continuity', 'step of a drop, K', Math.abs(d.T - o.T), FURN.lumpT); } lim('capacity', 'mass of a drop', d.m, M.drop + 0.004 + 1e-9); if (d.p[2] < M.zGrate) lim('clearance', 'drop outside the hearth', Math.hypot(d.p[0] - M.c[0], d.p[1] - M.c[1]) - M.rWell, 0); DP.push([d, { p: d.p.slice(), T: d.T }]); }
      fp.drops = new Map(DP);
      lim('conservation', 'ore in the furnace against its lumps', Math.abs(sum - fu.solid), 1e-9); lim('conservation', 'melt on its way against its drops', Math.abs(drip - fu.drip), 1e-9);
      if (fp.bathT !== null) lim('temperature continuity', 'step of the bath, K', Math.abs(sm.bathT - fp.bathT), FURN.bathT); fp.bathT = sm.bathT; if (fu.stopper > 0.02 && sm.bathT < M.tTap) fail('temperature continuity', 'frozen metal is tapped (' + sm.bathT.toFixed(0) + ' C)');
      for (const it of S.items) if (it.kind === 'ingot' && it.owner === 'mould') { const T0 = fp.ing.get(it.id); if (T0 === undefined ? it.f < 0.05 : it.f < 1) lim('temperature continuity', T0 === undefined ? 'ingot starts with the temperature of the metal, K' : 'step of an ingot while it fills, K', Math.abs(it.T - (T0 === undefined ? fu.qT : T0)), FURN.metalT); if (it.f < 1) fp.ing.set(it.id, it.T); else fp.ing.delete(it.id); }
      // drives: flap, slide of the feed gate, fan, damper; none jumps, the fan turns only with its blast, and all stand under a stop
      const fg = S.feedGate, V = { flap: [sm.flap, M.flap.rate], g: [fg.g, GT.rate], blast: [sm.blast, 1 / Math.min(M.fan.up, M.fan.down)], damper: [sm.damper, M.fan.damper], stopper: [fu.stopper, 7] };
      for (const k in V) { const dv = Math.abs(V[k][0] - fp[k]) / DT; lim('drive rule', 'speed of ' + k, dv, V[k][1] + 1e-6); lim('drive rule', k + ' beyond its stops', Math.max(-V[k][0], V[k][0] - 1), 1e-9); if (held > FURN.still && dv > 1e-9) fail('drive rule', k + ' moves ' + held.toFixed(1) + ' s after the stop'); fp[k] = V[k][0]; }
      lim('visible rotation', 'fan against the blast', Math.abs((sm.blastA - fp.blastA) / DT - sm.blast * M.fan.speed), 1e-6); fp.blastA = sm.blastA;
      // feed gate: no blade in a lump, one lump per stroke, never both ways open at once
      const P = S.feedGatePose(), cx = D.hopF.c[0]; if (P.lower.max[0] < TU.c[0] + TU.half - 1e-9 && P.upper.min[0] > cx + 1e-9) fail('interlock order', 'the lower blade opens while the upper one does not hold back the next lump');
      for (const it of S.items) { if (it.kind !== 'ore' || !(it.owner === 'hopF' || (it.owner === 'flight' && it.plane === 'B'))) continue; for (const k of ['lower', 'upper']) { const b = P[k], d = Math.hypot(...[0, 1, 2].map(a => Math.max(b.min[a] - it.p[a], 0, it.p[a] - b.max[a]))); lim('clearance', 'lump into the ' + k + ' blade of the feed gate', it.r - d, FURN.ore); } }
      for (const e of S.ev) if (e.type === 'own' && e.from === 'hopF') fp.out++; if (fp.out > fg.strokes) { fail('interlock order', 'the feed gate let out ' + fp.out + ' lumps in ' + fg.strokes + ' strokes'); fp.out = fg.strokes; }
    }
    function check() {
      const evs = S.ev, impacts = new Set(evs.filter(e => e.type === 'impact').map(e => e.id)), owned = new Map();
      for (const e of evs) if (e.type === 'own') owned.set(e.id, e);
      // velocity continuity one step after a hand-over that must keep the velocity
      for (const q of pendingDv) { const it = S.items.find(i => i.id === q.id); if (it && it.owner === 'flight' && !impacts.has(it.id)) lim('velocity continuity', 'dv ' + q.k, Math.hypot(it.v[0] - q.v[0], it.v[1] - q.v[1], it.v[2] - q.v[2] + D.GRAV * DT), TOL.dv); }
      pendingDv = [];
      for (const it of S.items) {
        const p = prev.get(it.id), e = owned.get(it.id);
        if (p) {
          const d = Math.hypot(it.p[0] - p.p[0], it.p[1] - p.p[1], it.p[2] - p.p[2]), cap = Math.max(CAP[it.owner] || 1, CAP[p.owner] || 1);
          rec('step ' + it.owner, d); if (d > cap * DT + 1e-9) fail('position continuity', it.kind + ' ' + it.id + ' moved ' + d.toFixed(4) + ' in one step as ' + p.owner + '>' + it.owner);
          if (e) { const k = e.from + '>' + e.to, j = Math.hypot(it.p[0] - p.p[0] - p.v[0] * DT, it.p[1] - p.p[1] - p.v[1] * DT, it.p[2] - p.p[2] - p.v[2] * DT); lim('position continuity', 'jump ' + k, j, TOL.jump);
            if (e.to === 'flight' && (e.from === 'tub' || e.from === 'belt' || e.from === 'bucket' || e.from === 'mould')) pendingDv.push({ id: it.id, k, v: it.v.slice() }); }
        } else if (it.kind === 'ore') { if (!(it.owner === 'tub' && it.p[2] < 0)) fail('origin', 'ore ' + it.id + ' appeared at ' + it.p.map(v => v.toFixed(2))); }
        else if (Math.hypot(it.p[1] - D.cast.y0, it.p[0] - D.cast.x) > 0.02 || it.f > 0.05) fail('origin', 'ingot ' + it.id + ' appeared away from the spout or already filled');
        // temperature: an ingot only cools, by a bounded amount per step, whoever holds it
        if (it.kind === 'ingot' && it.f >= 1) { const T0 = lastT.get(it.id); if (T0 !== undefined) { const dT = it.T - T0; rec('temperature step K', Math.abs(dT)); if (dT > 1e-9) fail('temperature continuity', 'ingot ' + it.id + ' warmed by ' + dT.toFixed(3)); if (dT < -0.06 * (T0 - D.ambient) * DT - 1e-9) fail('temperature continuity', 'ingot ' + it.id + ' jumped by ' + dT.toFixed(2));
          if (T0 > D.ambient + 5 && dT > -1e-7) fail('temperature continuity', 'ingot ' + it.id + ' stopped cooling as ' + it.owner); } lastT.set(it.id, it.T); }
        // receiving volumes: checked where the item actually is at the moment it is counted as received
        if (e) {
          const x = it.p[0], y = it.p[1], z = it.p[2];
          if (e.to === 'hopM' || e.to === 'hopF') { const o = D[e.to].open; if (!(x >= o.x[0] && x <= o.x[1] && y >= o.y[0] && y <= o.y[1] && z <= o.z + 1e-9 && z > o.z - 0.06)) fail('receiving volume', e.to + ' took ore ' + it.id + ' at ' + [x, y, z].map(v => v.toFixed(3))); rec('margin to rim ' + e.to, -Math.min(x - o.x[0], o.x[1] - x)); }
          if (e.to === 'belt') { const B = D.belt, s = (x - B.T0[0]) * B.t[0] + (z - B.T0[1]) * B.t[1], h = (x - B.T0[0]) * B.n[0] + (z - B.T0[1]) * B.n[1] - it.r; if (!(s >= -0.03 && s <= B.len && Math.abs(h) < 0.03 && Math.abs(y - D.YA) < B.width / 2)) fail('receiving volume', 'belt took ore ' + it.id + ' at s ' + s.toFixed(3) + ' h ' + h.toFixed(3)); }
          if (e.to === 'boot' && !(Math.abs(x - D.planes.B.x) < 0.02 && y > D.elev.y - 0.08 && y < D.elev.y + 0.16 && z < 0.10 + it.r + 0.01)) fail('receiving volume', 'boot took ore at ' + [x, y, z].map(v => v.toFixed(3)));
          if (e.to === 'table' && !(Math.abs(y - D.table.y) < D.table.width / 2 && Math.abs(z - D.table.z - IH / 2) < 0.01 && Math.abs(x - D.table.x0) < 0.02)) fail('receiving volume', 'table took ingot at ' + [x, y, z].map(v => v.toFixed(3)));
          if (e.to === 'store' && Math.hypot(x - it.stack.x, y - it.stack.y) > 0.09) fail('receiving volume', 'ingot ' + it.id + ' stored ' + Math.hypot(x - it.stack.x, y - it.stack.y).toFixed(3) + ' beside its place');
          if (e.to === 'truck') { const l = S.truck.toLocal(x, y); if (!(l[0] > -1.5 + D.ING.lx / 2 && l[0] < 0.75 - D.ING.lx / 2 && Math.abs(l[1]) < D.truck.w / 2 - 0.1)) fail('receiving volume', 'truck took ingot outside its bed'); if (!(S.truck.prep >= 1)) fail('loading sequence', 'load set down before the carrier was braked and ready'); if (it.T > D.truck.maxLoadT + 1e-6) fail('loading sequence', 'ingot ' + it.id + ' loaded at ' + it.T.toFixed(0) + ' C, limit ' + D.truck.maxLoadT); rec('temperature at loading, C', it.T); }
          if (e.to === 'spill') fail('receiving volume', it.kind + ' ' + it.id + ' fell to the ground at ' + [x, y, z].map(v => v.toFixed(2)));
        }
        // support: nothing rests or hangs without something holding it
        if (it.owner === 'store' || it.owner === 'truck') lim('support', 'gap under resting ingot', Math.abs(it.p[2] - IH / 2 - supportOf(it)), TOL.support, 'ingot ' + it.id + ' as ' + it.owner);
        if (it.owner === 'tong' && !(S.crane.grip >= 0.999 && S.crane.tension >= 0.999) && !(S.crane.ph === 'transfer')) fail('support', 'ingot ' + it.id + ' hangs without closed tongs and rope tension');
        if (it.owner === 'table' && Math.abs(it.p[2] - D.table.z - IH / 2) > 1e-9) fail('support', 'ingot ' + it.id + ' is not on the rollers');
        if (it.kind === 'ore' && it.owner !== 'tub' && it.owner !== 'spill' && it.p[2] < it.r - 0.002) fail('clearance', 'ore ' + it.id + ' below the ground as ' + it.owner);
        prev.set(it.id, { p: it.p.slice(), v: it.v.slice(), owner: it.owner });
      }
      furnace();
      for (const [id, p] of prev) if (!S.items.some(i => i.id === id)) { const e = owned.get(id); if (!e || !(e.to === 'furnace' || e.to === 'sold')) fail('origin', 'item ' + id + ' vanished as ' + p.owner); prev.delete(id); lastT.delete(id); }
      for (const e of evs) {
        if (e.type === 'hatch') { rec('hatch door open (min, as 1-x)', 1 - e.door); if (e.door < 0.8) fail('receiving volume', 'ore entered the furnace through a closed hatch'); if (Math.abs(e.p[2] - D.hatch.z) > 0.2) fail('receiving volume', 'ore entered the furnace beside the hatch'); }
        if (e.type === 'bucketPick') lim('contact before pickup', 'bucket to lump distance', e.d, TOL.bucket);
        if (e.type === 'contact') { const c = S.crane.claw(), it = S.items.find(i => i.id === e.ids[0]), dxy = Math.hypot(c[0] - it.p[0], c[1] - it.p[1]), dz = Math.abs(c[2] - (it.p[2] - IH / 2)); rec('claw to notch, horizontal', dxy); rec('claw to notch, vertical', dz); contactOk.set(e.ids[0], dxy <= D.crane.tol.xy && dz <= D.crane.tol.z); }
        if (e.type === 'gripMiss') fail('contact before pickup', 'the claws did not reach the lifting notches: ' + e.dxy.toFixed(4) + ' / ' + e.dz.toFixed(4));
        if (e.type === 'attach') { if (!contactOk.get(e.ids[0])) fail('contact before pickup', 'load ' + e.ids + ' attached without verified contact'); contactOk.delete(e.ids[0]); if (S.crane.grip < 0.999) fail('contact before pickup', 'attached with open tongs'); }
        if (e.type === 'release') for (const id of e.ids) { const it = S.items.find(i => i.id === id); if (it) lim('support before release', 'gap at release', Math.abs(it.p[2] - IH / 2 - supportOf(it)), TOL.support); }
        if (e.type === 'sale' && S.truck.x < D.truck.xOut - 30) { /* the truck is reset after the sale */ }
      }
      // collisions and clearance of ingots: carried against resting, resting against resting
      const ing = S.items.filter(i => i.kind === 'ingot' && (i.owner === 'store' || i.owner === 'truck' || i.owner === 'tong' || i.owner === 'table'));
      for (let a = 0; a < ing.length; a++) for (let b = a + 1; b < ing.length; b++) { const A = ing[a], B = ing[b]; if (Math.abs(A.p[0] - B.p[0]) > 0.6 || Math.abs(A.p[1] - B.p[1]) > 0.3) continue; const o = boxOverlap(A, B); rec('ingot overlap', o); if (o > TOL.overlap) fail('clearance', 'ingots ' + A.id + ' (' + A.owner + ') and ' + B.id + ' (' + B.owner + ') overlap by ' + o.toFixed(4)); }
      const c = S.crane.claw(); rec('lowest claw height (as -z)', -c[2]); if (c[2] < -0.001) fail('clearance', 'claws below the floor');
      if (S.crane.load.length) { const b = Math.min.apply(null, S.crane.load.map(i => i.p[2] - IH / 2)), tr = S.truck; if (tr.state !== 'away' && Math.abs(c[0] - tr.x) < D.truck.len / 2 && Math.abs(c[1] - D.truck.y) < D.truck.w / 2 && b < tr.bedZ() - 0.004) fail('clearance', 'load pushed into the truck bed'); }
      // stacks
      for (const s of S.store.stacks) s.list.forEach((it, i) => { if (i) { lim('stack stability', 'offset on the ingot below', Math.hypot(it.p[0] - s.list[i - 1].p[0], it.p[1] - s.list[i - 1].p[1]), TOL.stackXY); } lim('stack stability', 'height error in stack', Math.abs(it.p[2] - (D.depot.floor + (i + 0.5) * IH)), TOL.stackZ); });
      // ropes, wheels, belts: every rotating part must turn exactly with what runs over it
      const m = S.mine, H = D.hoist;
      lim('rope continuity', 'hoist: drum rope vs cage travel', Math.abs((m.z - z0) - (m.drumA - drum0) * H.drumR), TOL.sync); { const e = m.sheaveA * H.sheaveR - m.drumA * H.drumR; if (evs.some(q => q.type === 'restage')) mm0.sheave = e - mm0.sheaveErr; mm0.sheaveErr = e - mm0.sheave; lim('rope continuity', 'hoist: sheave rim vs rope', Math.abs(mm0.sheaveErr), TOL.sync); }       // the rim travel is kept across a change of stage (another sheave radius)
      lim('rope continuity', 'hoist: counterweight sheave vs rope', Math.abs(m.sheaveA + m.sheave2A) * H.sheaveR, TOL.sync); lim('rope continuity', 'hoist: motor vs drum through the gearbox', Math.abs(m.motorA - m.drumA * H.gear) * H.drumR / H.gear, TOL.sync);
      lim('rope continuity', 'hoist: elastic stretch', Math.abs(m.xi), TOL.stretch); lim('rope continuity', 'crane: rope drum vs hook travel', Math.abs((S.crane.L - L0) - (S.crane.drumA - cd0) * 0.08), TOL.sync);
      if (m.brake > 0.5 && Math.abs(m.zV) > 1e-9) fail('rope continuity', 'hoist moves with the brake applied');
      lim('wheel and belt synchronisation', 'belt vs drive pulley', Math.abs(S.belt.travel - S.belt.pulleyA * D.belt.pulleyR), TOL.sync); lim('wheel and belt synchronisation', 'belt vs idlers', Math.abs(S.belt.travel - S.belt.idlerA * D.belt.idlerR), TOL.sync);
      tableTravel.s += S.table.v * DT; lim('wheel and belt synchronisation', 'table rollers vs surface speed', Math.abs(tableTravel.s - S.table.rollA * D.table.rollerR), TOL.sync);
      lim('wheel and belt synchronisation', 'elevator chain vs sprocket', Math.abs(S.elev.s - S.elev.sprocketA * D.elev.r), TOL.sync); lim('wheel and belt synchronisation', 'mould chain vs sprocket', Math.abs(S.cast_.s - S.cast_.sprocketA * D.cast.r), TOL.sync);
      rim(); mine(); ore();
      for (const it of S.items) if (it.owner === 'belt' && S.t - it.since > 1.2 && it.h === 0 && it.s < D.belt.len) lim('wheel and belt synchronisation', 'ore slipping on the belt', Math.abs(it.sv - S.belt.v), 0.02);
      // capacities and conservation
      if (S.hop.M.list.length > D.hopM.cap) fail('capacity', 'mine hopper over capacity'); if (S.hop.F.list.length > D.hopF.cap) fail('capacity', 'charging hopper over capacity');
      if (S.fur.solid > D.fur.capSolid + 1e-9 || S.fur.melt > D.fur.capMelt + 1e-9) fail('capacity', 'furnace over capacity'); if (S.stock() > 64) fail('capacity', 'stock over 64');
      const tl = S.items.filter(i => i.owner === 'table').sort((a, b) => a.p[0] - b.p[0]); for (let i = 1; i < tl.length; i++) if (tl[i].p[0] - tl[i - 1].p[0] < D.ING.lx - 1e-6) fail('clearance', 'ingots overlap on the roller table');
      lim('conservation', 'material balance', Math.abs(S.mass() - S.created), TOL.mass); rec('crane swing', Math.max(Math.abs(S.crane.L * S.crane.thx), Math.abs(S.crane.L * S.crane.thy))); rec('truck suspension', S.truck.sz);
      if (S.spilled) fail('receiving volume', 'material on the ground');
    }
    return { check, max, fails, count, TOL, CAP, MINE, FURN, oreWorst };
  }
  const api = { monitor, TOL, CAP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFMonitor = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
