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
    const wp = new Map(), st0 = { z: S.mine.z, belt: S.belt.travel, el: S.elev.s, cs: S.cast_.s, cy: S.crane.y, tb: 0, F: null, R: null, motor: null, drum: null };
    function rim() {
      const H = D.hoist, B = D.belt, vz = (S.mine.z - st0.z) / DT, vb = (S.belt.travel - st0.belt) / DT, ve = (S.elev.s - st0.el) / DT, vc = (S.cast_.s - st0.cs) / DT, vy = (S.crane.y - st0.cy) / DT, Q = Math.PI / 2;
      const un = (a, b) => { const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]); return [d[0] / L, 0, d[1] / L]; }, mul = (v, k) => [v[0] * k, v[1] * k, v[2] * k], ang = (p, c) => Math.atan2(p[1] - c[2], p[0] - c[0]);
      const r1 = H.rope1, r2 = H.rope2, toDrum1 = un(r1[1], r1[0]), toSheave2 = un(r2[0], r2[1]), bphi = Math.atan2(B.n[1], B.n[0]), bt = [B.t[0], 0, B.t[1]];
      const P = S.truck.state !== 'away' ? S.truck.pose() : null; if (P && st0.F && Math.hypot(P.F[0] - st0.F[0], P.F[1] - st0.F[1]) > 1) st0.F = st0.R = null;       // a new carrier has entered at the far end of the road
      const vF = P && st0.F ? [(P.F[0] - st0.F[0]) / DT, (P.F[1] - st0.F[1]) / DT, 0] : null, vR = P && st0.R ? [(P.R[0] - st0.R[0]) / DT, (P.R[1] - st0.R[1]) / DT, 0] : null;
      const want = {       // per wheel: [contact angle, expected velocity of the rim relative to the hub]
        sheave1: [[0, [0, 0, vz]], [ang(r1[1], H.sheave1), mul(toDrum1, vz)]], sheave2: [[0, [0, 0, -vz]], [ang(r2[1], H.sheave2), mul(toSheave2, vz)]],
        drum: [[ang(r1[0], H.drum), mul(toDrum1, vz)], [ang(r2[0], H.drum), mul(toSheave2, vz)]],
        beltTail: [[bphi, mul(bt, vb)]], beltHead: [[bphi, mul(bt, vb)]], idler: [[bphi, mul(bt, vb)]],
        elevHead: [[Q, [ve, 0, 0]]], elevTail: [[-Q, [-ve, 0, 0]]], castTail: [[Q, [0, vc, 0]]], castHead: [[Q, [0, vc, 0]]], roller: [[Q, [S.table.v, 0, 0]]],
        craneWheel: [[-Q, [0, -vy, 0]]], truckFront: vF ? [[-Q, mul(vF, -1)]] : [], truckRear: vR ? [[-Q, mul(vR, -1)]] : [] };
      let dMotor = null, dDrum = null;
      for (const w of S.wheels()) { const a0 = wp.get(w.name); wp.set(w.name, w.a); if (a0 === undefined) continue; const om = (w.a - a0) / DT, u = [Math.cos(w.h), Math.sin(w.h)];
        if (w.name === 'motor') dMotor = om; if (w.name === 'drum') dDrum = om;
        for (const [phi, v] of want[w.name] || want[w.kind] || []) { const k = w.r * om, got = [-k * Math.sin(phi) * u[0], -k * Math.sin(phi) * u[1], k * Math.cos(phi)];
          lim('visible rotation', 'rim vs contact: ' + w.kind, Math.hypot(got[0] - v[0], got[1] - v[1], got[2] - v[2]), /^truck/.test(w.kind) ? TOL.vehicle : TOL.rim, w.name); } }
      if (dMotor !== null) lim('visible rotation', 'motor vs drum through ' + H.gearStages + ' gear stages', Math.abs(dMotor - (H.gearStages % 2 ? -1 : 1) * H.gear * dDrum) * H.drumR / H.gear, TOL.rim);
      if (vR) { const P_ = P; lim('vehicle path', 'rear axle side slip', Math.abs(-vR[0] * Math.sin(P_.h) + vR[1] * Math.cos(P_.h)), TOL.slip); rec('steering angle, degrees', Math.abs(S.truck.steer) * 180 / Math.PI); rec('heading at standstill in the bay, degrees', S.truck.state === 'stand' ? Math.abs(S.truck.h) * 180 / Math.PI : 0); }
      const n = S.truck.load[0].length + S.truck.load[1].length; if (n && Math.abs(S.truck.xV) > 1e-6 && S.truck.state === 'out' && S.truck.restraint < 1) fail('loading sequence', 'carrier moves with an unsecured load');
      st0.z = S.mine.z; st0.belt = S.belt.travel; st0.el = S.elev.s; st0.cs = S.cast_.s; st0.cy = S.crane.y; st0.F = P && P.F; st0.R = P && P.R;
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
      lim('rope continuity', 'hoist: drum rope vs cage travel', Math.abs((m.z - z0) - (m.drumA - drum0) * H.drumR), TOL.sync); lim('rope continuity', 'hoist: sheave rim vs rope', Math.abs((m.sheaveA) * H.sheaveR - (m.drumA) * H.drumR), TOL.sync);
      lim('rope continuity', 'hoist: counterweight sheave vs rope', Math.abs(m.sheaveA + m.sheave2A) * H.sheaveR, TOL.sync); lim('rope continuity', 'hoist: motor vs drum through the gearbox', Math.abs(m.motorA - m.drumA * H.gear) * H.drumR / H.gear, TOL.sync);
      lim('rope continuity', 'hoist: elastic stretch', Math.abs(m.xi), TOL.stretch); lim('rope continuity', 'crane: rope drum vs hook travel', Math.abs((S.crane.L - L0) - (S.crane.drumA - cd0) * 0.08), TOL.sync);
      if (m.brake > 0.5 && Math.abs(m.zV) > 1e-9) fail('rope continuity', 'hoist moves with the brake applied');
      lim('wheel and belt synchronisation', 'belt vs drive pulley', Math.abs(S.belt.travel - S.belt.pulleyA * D.belt.pulleyR), TOL.sync); lim('wheel and belt synchronisation', 'belt vs idlers', Math.abs(S.belt.travel - S.belt.idlerA * D.belt.idlerR), TOL.sync);
      tableTravel.s += S.table.v * DT; lim('wheel and belt synchronisation', 'table rollers vs surface speed', Math.abs(tableTravel.s - S.table.rollA * D.table.rollerR), TOL.sync);
      lim('wheel and belt synchronisation', 'elevator chain vs sprocket', Math.abs(S.elev.s - S.elev.sprocketA * D.elev.r), TOL.sync); lim('wheel and belt synchronisation', 'mould chain vs sprocket', Math.abs(S.cast_.s - S.cast_.sprocketA * D.cast.r), TOL.sync);
      rim();
      for (const it of S.items) if (it.owner === 'belt' && S.t - it.since > 1.2 && it.h === 0 && it.s < D.belt.len) lim('wheel and belt synchronisation', 'ore slipping on the belt', Math.abs(it.sv - S.belt.v), 0.02);
      // capacities and conservation
      if (S.hop.M.list.length > D.hopM.cap) fail('capacity', 'mine hopper over capacity'); if (S.hop.F.list.length > D.hopF.cap) fail('capacity', 'charging hopper over capacity');
      if (S.fur.solid > D.fur.capSolid + 1e-9 || S.fur.melt > D.fur.capMelt + 1e-9) fail('capacity', 'furnace over capacity'); if (S.stock() > 64) fail('capacity', 'stock over 64');
      const tl = S.items.filter(i => i.owner === 'table').sort((a, b) => a.p[0] - b.p[0]); for (let i = 1; i < tl.length; i++) if (tl[i].p[0] - tl[i - 1].p[0] < D.ING.lx - 1e-6) fail('clearance', 'ingots overlap on the roller table');
      lim('conservation', 'material balance', Math.abs(S.mass() - S.created), TOL.mass); rec('crane swing', Math.max(Math.abs(S.crane.L * S.crane.thx), Math.abs(S.crane.L * S.crane.thy))); rec('truck suspension', S.truck.sz);
      if (S.spilled) fail('receiving volume', 'material on the ground');
    }
    return { check, max, fails, count, TOL, CAP };
  }
  const api = { monitor, TOL, CAP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFMonitor = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
