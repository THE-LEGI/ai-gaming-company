// Fixed-step simulation of the complete production chain. Pure JavaScript, no drawing: it runs in the browser preview and
// in Node for the automated physics checks. Every visible piece of material is an item with identity, position, velocity,
// orientation, temperature (ingots) and exactly one physical owner at any time.
// Owners of ore:   tub -> flight(A) -> hopM -> flight(A) -> belt -> flight(A) -> hopF -> flight(B) -> boot -> bucket -> flight(C) -> furnace (closed)
// Owners of ingot: mould -> flight(D) -> table -> tong -> store -> tong -> truck -> sold when the truck has left the site
'use strict';
(function (root) {
  const DS = typeof module !== 'undefined' && module.exports ? require('./design.js') : root.EFDesign;
  const DT = 1 / 120, G = DS.GRAV, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  function create(opt) {
    opt = Object.assign({ stages: [2, 2, 2], speed: 1, seed: 12345, trucks: true, ore: true, stop: false, faults: {} }, opt || {});
    const D = DS.design(opt.stages[0], opt.stages[1], opt.stages[2]), F = opt.faults;
    if (F.noHood) D.planes.A.segs.length = 3;
    let seed = opt.seed >>> 0; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const S = { D, opt, t: 0, n: 0, items: [], ev: [], nextId: 1, created: 0, sold: 0, spilled: 0, charged: 0, cast: 0, hold: false };
    const tau = () => D.tempo[opt.speed], batch = () => D.batch[opt.speed];
    const ev = (type, o) => { o = o || {}; o.type = type; o.t = S.t; S.ev.push(o); };
    function own(it, to) { ev('own', { id: it.id, kind: it.kind, from: it.owner, to, p: it.p.slice(), v: it.v.slice() }); it.owner = to; it.since = S.t; }
    // accel-limited drive of o[k] towards target; keeps o[k+'V'] and o[k+'A']. While the plant is held, every drive brakes to a stop.
    function drive(o, k, target, vmax, acc, dec) {
      const d = target - o[k], v0 = o[k + 'V'] || 0; dec = dec || acc;
      let want = S.hold ? 0 : Math.sign(d) * Math.min(vmax, Math.sqrt(2 * dec * Math.abs(d)) * 0.98);
      let v = v0 + clamp(want - v0, -(Math.abs(want) < Math.abs(v0) ? dec : acc) * DT, (Math.abs(want) < Math.abs(v0) ? dec : acc) * DT);
      if (!S.hold && Math.abs(d) < 0.0008 && Math.abs(v) < 0.03) { o[k + 'A'] = (0 - v0) / DT; o[k + 'V'] = 0; o[k] = target; return true; }
      o[k + 'A'] = (v - v0) / DT; o[k + 'V'] = v; o[k] += v * DT; return false;
    }
    // Drive of the parts added to the mine (tub ram, bank gate): limited in speed and acceleration like drive(), but it never passes its target. Each
    // step takes the highest speed from which the part can still stop within the remaining way, so it lands on the target exactly and stands there.
    function glide(o, k, target, vmax, acc) {
      const d = target - o[k], v0 = o[k + 'V'] || 0, a = acc * DT; let v;
      if (S.hold) v = Math.abs(v0) <= a ? 0 : v0 - Math.sign(v0) * a;
      else if (d === 0 && Math.abs(v0) <= a) v = 0;
      else { const sg = d ? Math.sign(d) : Math.sign(v0), u0 = v0 * sg, D = Math.abs(d), lo = Math.max(0, u0 - a), hi = Math.max(lo, Math.min(vmax, u0 + a));
        const safe = u => { const n = Math.floor(u / a + 1e-12); return D - u * DT - DT * (n * u - a * n * (n + 1) / 2) >= -1e-13; };
        let u = hi; if (!safe(hi)) { let x0 = lo, x1 = hi; if (!safe(lo)) u = lo; else { for (let i = 0; i < 40; i++) { const x = (x0 + x1) / 2; if (safe(x)) x0 = x; else x1 = x; } u = x0; } }
        v = sg * u; }
      o[k + 'A'] = (v - v0) / DT; o[k + 'V'] = v; o[k] += v * DT; if (Math.abs(target - o[k]) < 1e-10) o[k] = target;
      return v === 0 && o[k] === target;
    }
    const by = owner => S.items.filter(i => i.owner === owner);
    // ------------------------------------------------------------------ mine
    // Mine mechanical state (TASK-003). Every moving part of the mine is a field of S.mine or a pure function of it, advanced at the fixed step.
    // Units: tiles, seconds, radians. The item trace (who owns which lump at which step) is the one of the approved build: the parts added here ride
    // on the existing phases and never delay them in a normal cycle (their interlocks are satisfied before they are asked).
    //   z, zV, zA      cage floor as wound by the drum.  xi: stretch of the cage rope (S.cageFloor() = z + xi, never below the keps once they are in).
    //   onKeps         the rope has been lowered onto the keps (the cage lands with the last of its stretch and then stands at cage.zBank).
    //   xi2            stretch of the counterweight rope.  S.counterPose(): { x, y, z (base), zRope (base without stretch), top, h, w }; S.counterZ() = its z.
    //   drumA          drum angle since the cage stood at the bottom, positive when the cage rises.  S.wheels() gives every drawn wheel with its angle,
    //                  among them 'drum', 'brake' (disc on the drum shaft), 'motor', 'coupling' (motor shaft), 'gearMid' (intermediate wheel of the gear
    //                  casing, angle -motorA / gearFirst, with its number of teeth), 'sheave1', 'sheave2', 'tubWheel0' .. 'tubWheel3'.
    //   brake          1 applied .. 0 released.  S.brakePose(): disc and the two shoes (each lifted by brakeDisc.gap * (1 - brake)).
    //   keps           0 out .. 1 in.  S.kepsPose(): the two bolts (tip at cage.x -+ (keps.tip - keps.stroke * keps)).
    //   tubX, tilt     tub centre along the track; tilt of cradle and tub.  S.tubPose(), S.tubPoint().
    //   ram, ramV, ramA  x of the head face of the tub ram.  ramOn: the head stands at the tub (gap ram.gap).  pawl: 0 lifted .. 1 hooked on the coupling pin.
    //                  S.ramPose(): { x, y, z, v, ext, tube, rod, tubeEnd, headBack, pawl, on }  (first stage out first, at most ram.tube; then the rod).
    //   bankGate       0 closed (leaf along +y) .. 1 open (leaf along +x), with bankGateV, bankGateA.  S.bankGatePose(): { hinge, tip, angle, open }.
    //   cylinder       length of the tipping cylinder, trunnion to rod eye.  S.cylinderPose(): { base, eye, len, angle, axis, ext, piston, barrelEnd, rodStart }.
    //   S.hoses()      two polylines of fixed length from the fittings on the manifold to the ports on the barrel: [{ pts, from, port, len, chord, slack }].
    //   door           angle of the end door of the tub against the tub's end (0 shut).  S.doorPose(): { hinge, tip, angle, world } (world: angle from plumb).
    //   gate           slide plate under the hopper, 0 shut .. 1 open (stroke hopM.gate.stroke along -y).  gateQ: the opening command that times the release.
    //   S.drumRope()   both ropes: wraps on the drum, leaving point, anchor, touch points, spans, rope ends (see there).  S.ropeWrap(k, u): a point of the wraps.
    //   S.restage(k)   changes the stage of the mine in the running simulation (applied at the start of the next step, event 'restage' { from, to }):
    //                  D.hoist and D.tip are patched in place, so every holder of D sees the new stage; items, phase, timers and angles are kept.
    // Faults for the tests (opt.faults, all off): drawSign, ropeSlip, detachedRope, duplicateLoad, ramThroughCage, gateEarly, cwOffGuide, brakeOpen (the
    // brake stays released when the hoist is stopped), gateCut (the slide plate closes at once, through the lump), doorStuck (the door ignores the ore).
    const H = D.hoist, TP = D.tip;
    const m = S.mine = { ph: 'below', timer: 1.0, z: H.cage.zBottom, zV: 0, zA: 0, xi: 0, xiV: 0, xi2: 0, xi2V: 0, drumA: 0, sheaveA: 0, sheave2A: 0, motorA: 0, brake: 1, keps: 0, onKeps: false, tubX: TP.xCage, tubXV: 0, tilt: 0, tiltV: 0, tub: [],
      gate: 0, gateQ: 0, gateT: 1, gateBusy: false, gateLump: null, cylinder: 0, ram: TP.ram.rest, ramV: 0, ramA: 0, ramOn: false, pawl: 0, bankGate: 0, bankGateV: 0, bankGateA: 0, door: 0 };
    // the cage hangs on its rope (z + xi); once the keps are in under it, it cannot be lower than they are
    const cageFloor = () => m.keps >= 1 && m.z > H.cage.zBank - 0.01 ? Math.max(H.cage.zBank, m.z + m.xi) : m.z + m.xi;
    function tubPose() { return { px: m.tubX + TP.tubL / 2 + 0.005, pz: cageFloor(), th: m.tilt }; }
    function tubPoint(P, lx, lz) { const c = Math.cos(P.th), s = Math.sin(P.th); return [P.px + lx * c + lz * s, D.YA, P.pz - lx * s + lz * c]; }
    // Place of a lump in the tub. The discharge is computed with all lumps in one layer on the floor (s along the tub, lz above the rails); a tub that is
    // not tilted carries them as a heap of two layers, which slumps into that layer between the two angles of tip.load.slump, before any lump can slide.
    function lumpInTub(P, it) {
      const L = TP.load, q = (m.tilt - L.slump[0]) / (L.slump[1] - L.slump[0]); let p;
      if (q >= 1 || it.row === undefined) p = tubPoint(P, -0.005 - it.s, it.lz);
      else { const w = q <= 0 ? 1 : 1 - q * q * (3 - 2 * q); p = tubPoint(P, -0.005 - it.s - w * (L.s0 + (it.row >> 1) * L.ds - 0.05 - it.row * 0.105), it.lz + w * (it.row & 1 ? L.rise : 0)); }
      p[1] += it.ly; return p;
    }
    function loadTub() {
      for (let i = 0; i < TP.lumps; i++) {
        const r = D.LUMP * (0.9 + 0.2 * rnd()), it = { id: S.nextId++, kind: 'ore', r, variant: Math.floor(rnd() * 6), tint: rnd(), rot: rnd() * 6.28, w: 0, p: [0, 0, 0], v: [0, 0, 0], owner: 'tub', since: S.t, units: batch(),
          s: 0.05 + (i >> 1) * 0.105, ly: (i % 2 ? 0.075 : -0.075), sv: 0, mu: 0.52 + 0.2 * rnd(), lz: TP.floor + r, row: i >> 1 };
        S.items.push(it); m.tub.push(it); S.created += 1;
      }
      const P = tubPose(); m.tub.forEach(it => { it.p = lumpInTub(P, it); }); ev('load', { ids: m.tub.map(i => i.id) });
    }
    function hoistAcc(up) {       // load-dependent: unbalanced weight helps or opposes the motor
      const M = H.mass, cage = M.cage + M.tub + m.tub.length * M.lump, tot = cage + M.counter + M.rotating, unb = (cage - M.counter) * G;
      return { acc: Math.max(0.3, (H.force - (up ? unb : -unb)) / tot), dec: Math.max(0.3, (H.brakeForce + (up ? unb : -unb)) / tot) };
    }
    function stepMine() {
      const T = tau(), C = H.cage, RM = TP.ram, BG = TP.bankGate;
      // Winding: the brake is released before the drum moves. Emergency stop: the drive brakes the drum to rest, then the brake is applied and holds
      // it; it is released again before the next move. ready === false: an interlock is still open (the brake may release, the drum does not move).
      const hoistTo = (z, v, ready) => { const up = z > m.z, q = hoistAcc(up);
        if (S.hold && !F.brakeOpen) { if (m.zV !== 0) drive(m, 'z', z, v, q.acc, q.dec); else { m.zA = 0; m.brake = Math.min(1, m.brake + 6 * DT); } return false; }
        m.brake = Math.max(0, m.brake - 6 * DT); return m.brake > 0.02 || ready === false ? false : drive(m, 'z', z, v, q.acc, q.dec); };
      const hold = () => { m.zV = 0; m.zA = 0; m.brake = Math.min(1, m.brake + 6 * DT); };
      const wasZ = m.z;
      switch (m.ph) {
        case 'below': hold(); if (!S.hold && opt.ore && !m.tub.length) { m.timer -= DT * T; if (m.timer <= 0) { loadTub(); m.ph = 'up'; } } else if (m.tub.length) m.ph = 'up'; break;
        case 'up': if (hoistTo(C.zBank + C.overshoot, H.vmax * T)) m.ph = 'kepsIn'; break;
        case 'kepsIn': hold(); if (!S.hold) m.keps = Math.min(1, m.keps + DT * 3.5); if (m.keps >= 1) m.ph = 'seat'; break;
        case 'seat': if (hoistTo(C.zBank, 0.15)) { m.onKeps = true; m.ph = 'wait'; } break;
        // the tub leaves the cage only when the hopper has room for its load and the ram stands at the tub with the pawl on the coupling pin
        case 'wait': hold(); if (!S.hold) { const inM = S.items.filter(i => i.owner === 'hopM' || i.dest === 'M').length; if (m.tub.length === 0) m.ph = 'unseat'; else if (D.hopM.cap - inM >= m.tub.length && m.ramOn && m.pawl >= 1) m.ph = 'ramOut'; } break;
        // the ram pushes the tub onto the tippler; as long as the bank gate is not fully open the tub stops short of the leaf
        case 'ramOut': hold(); { const lim = m.bankGate >= 1 ? TP.xTip : Math.min(TP.xTip, BG.hinge[0] - BG.clear - TP.tubL / 2); if (drive(m, 'tubX', lim, RM.push * T, RM.pushAcc) && lim === TP.xTip) { m.ph = 'tip'; m.timer = 0.3; } } break;
        case 'tip': hold(); drive(m, 'tilt', TP.maxTilt, 0.8 * T, 1.4); if (!m.tub.length && !S.hold) { m.timer -= DT; if (m.timer <= 0) m.ph = 'tipBack'; } break;
        case 'tipBack': hold(); if (drive(m, 'tilt', 0, 1.0 * T, 1.6)) m.ph = 'ramBack'; break;
        case 'ramBack': hold(); if (m.pawl >= 1 && drive(m, 'tubX', TP.xCage, RM.push * T, RM.pushAcc)) m.ph = 'unseat'; break;       // the ram pulls the tub back into the cage by the pawl, once the pawl has dropped
        case 'unseat': m.onKeps = false; if (hoistTo(C.zBank + C.overshoot, 0.15, m.pawl <= 0 || !!F.ramThroughCage)) m.ph = 'kepsOut'; break;       // the cage lifts off only with the pawl out of the coupling
        // the cage leaves only when the ram is home and the bank gate is shut
        case 'kepsOut': hold(); if (!S.hold) m.keps = Math.max(0, m.keps - DT * 3.5); if (m.keps <= 0 && ((!m.ramOn && m.ram === RM.rest) || F.ramThroughCage) && m.bankGate <= 0) m.ph = 'down'; break;
        case 'down': if (hoistTo(C.zBottom, H.vmax * T)) { m.ph = 'below'; m.timer = TP.loadTime; } break;
      }
      // rope, drum, sheaves, motor: all driven by the same rope speed (drum angle is positive when the cage rises)
      const dz = m.z - wasZ; m.drumA += dz / H.drumR; m.sheaveA += dz / H.sheaveR * (F.ropeSlip ? 0.97 : 1); m.sheave2A -= dz / H.sheaveR; m.motorA += dz / H.drumR * H.gear;
      // rope stretch: a damped spring excited by the drive acceleration. On the keps the rope carries nothing: a cage that is still on its way down
      // when the rope has been lowered (xi > 0) comes down with the spring and lands (xi = 0).
      if (!m.onKeps || m.xi > 0) { const hz = m.tub.length ? H.stretch.hzLoaded : H.stretch.hzEmpty, w0 = 2 * Math.PI * hz; m.xiV += (-w0 * w0 * m.xi - 2 * H.stretch.damping * w0 * m.xiV - (m.zA - 0) * 0.35) * DT; m.xi += m.xiV * DT; if (m.onKeps && m.xi <= 0) { m.xi = 0; m.xiV = 0; } }
      else if (m.xi !== 0) { m.xi = 0; m.xiV = 0; }
      // the counterweight hangs on its own rope and is accelerated the other way
      { const w0 = 2 * Math.PI * H.stretch.hzCounter; m.xi2V += (-w0 * w0 * m.xi2 - 2 * H.stretch.damping * w0 * m.xi2V + m.zA * 0.35) * DT; m.xi2 += m.xi2V * DT; }
      // Tub ram. The head enters the cage only while the cage is held at the bank; it reaches the tub before the tub is moved, pushes it out, stays
      // coupled while the tub tips, pulls it back and goes home before the cage leaves. While it is coupled its drive is the tub travel (tubX).
      const ph = m.ph, late = F.ramThroughCage && (ph === 'unseat' || ph === 'kepsOut' || ph === 'down');
      const atBank = ph === 'seat' || ph === 'wait' || ph === 'ramOut' || ph === 'tip' || ph === 'tipBack' || ph === 'ramBack' || (ph === 'kepsIn' && m.brake > 0.5) || late;
      const touch = m.tubX - TP.tubL / 2 - RM.gap;
      if (m.ramOn) { if (atBank || m.pawl > 0) { const v0 = m.ramV; m.ram = touch; m.ramV = ph === 'ramOut' || ph === 'ramBack' ? m.tubXV : 0; m.ramA = (m.ramV - v0) / DT; } else m.ramOn = false; }
      if (!m.ramOn && glide(m, 'ram', atBank ? touch : RM.rest, RM.vmax, RM.acc) && atBank) m.ramOn = true;
      // Pawl: dropped on the coupling pin while the ram is coupled, lifted for tipping; while the cradle comes down it rides on the pin, which is
      // out of its seat by the chord of its arc about the pivot.
      { const PW = RM.pawl, want = m.ramOn && atBank && ph !== 'tip' && !late ? 1 : 0, d = want - m.pawl, st = PW.rate * DT;
        if (!S.hold) m.pawl = Math.abs(d) <= st ? want : m.pawl + Math.sign(d) * st;
        const allowed = clamp(1 - 2 * Math.hypot(PW.pin[0], PW.pin[1]) * Math.sin(m.tilt / 2) / PW.clear, 0, 1); if (m.pawl > allowed) m.pawl = allowed; }
      // Bank gate: opens when the keps are in under the cage, closes behind the tub on its way back into the cage.
      { const nose = m.tubX + TP.tubL / 2, open = m.keps >= 1 && (ph === 'seat' || ph === 'wait' || ph === 'ramOut' || ph === 'tip' || ph === 'tipBack' || (ph === 'ramBack' && !F.gateEarly && nose > BG.hinge[0] - BG.clear));
        glide(m, 'bankGate', open ? 1 : 0, BG.rate, BG.acc); }
      // lumps in the tub: rigid with the tub until the tilt overcomes their friction, then they slide towards the open end
      const P = tubPose(); m.tub.sort((a, b) => a.s - b.s);
      for (let i = 0; i < m.tub.length; i++) {
        const it = m.tub[i], prev = it.p;
        if (m.tilt > 0.01) {
          const a = G * (Math.sin(m.tilt) - it.mu * Math.cos(m.tilt));
          if (it.sv > 0 || Math.tan(m.tilt) > it.mu * 1.12) { it.sv = Math.max(0, it.sv + a * DT); it.s -= it.sv * DT; it.rot += it.sv / it.r * DT; }
          let ah = null; for (let j = i - 1; j >= 0 && !ah; j--) if (m.tub[j].ly === it.ly) ah = m.tub[j]; if (ah && it.s < ah.s + 0.1) { it.s = Math.min(it.s + it.sv * DT, ah.s + 0.1); it.sv = Math.min(it.sv, ah.sv); }
        }
        it.p = lumpInTub(P, it); it.v = [(it.p[0] - prev[0]) / DT, 0, (it.p[2] - prev[2]) / DT];
      }
      for (const it of m.tub.slice()) if (it.s <= 0) { m.tub.splice(m.tub.indexOf(it), 1); it.plane = 'A'; it.dest = 'M'; if (it.owner === 'tub') own(it, 'flight'); if (F.duplicateLoad && !it.twice) { it.twice = true; m.tub.push(it); } }
      // Discharge gate under the hopper: a slide plate; one lump per opening, at irregular intervals, only when the way is free. gateQ is the opening
      // command: the lump is released when it has run for the opening time (the plate itself is moved in stepMineLate).
      const bottom = hop.M.list[0], bl = S.belt;
      if (!m.gateBusy) {
        m.gateQ = Math.max(0, m.gateQ - DT * 5); if (!S.hold) m.gateT -= DT * T;
        const transit = S.items.filter(i => i.dest === 'F').length + hop.F.list.length;
        const clear = !S.items.some(i => (i.owner === 'belt' && i.s < 0.45) || (i.owner === 'flight' && i.dest === 'F' && i.p[0] < D.belt.T0[0] + 0.5));
        if (!S.hold && m.gateT <= 0 && bottom && bottom.rest && bl.v > 0.9 * D.belt.speed[opt.speed] && clear && transit < D.hopF.cap) m.gateBusy = true;
      } else {
        m.gateQ = Math.min(1, m.gateQ + DT * 5);
        if (m.gateQ >= 1) { if (bottom && bottom.rest) { hop.M.list.shift(); bottom.plane = 'A'; bottom.dest = 'F'; bottom.v = [0, 0, 0]; own(bottom, 'flight'); m.gateLump = bottom; } m.gateBusy = false; m.gateT = 0.8 * (0.55 + 0.9 * rnd()); }
      }
    }
    // Parts of the mine that are moved by the ore: they are set after the ore has moved in this step.
    function stepMineLate() {
      // Slide plate: it opens with the command, stays open as long as the lump it has released is in its path, then closes at the same rate.
      const GT = D.hopM.gate, gl = m.gateLump, rate = GT.rate * DT;
      if (gl && (gl.p[0] - gl.r >= D.hopM.c[0] + GT.x[1] + 0.005 || gl.p[2] + gl.r <= D.hopM.z0 + GT.z[0] - 0.005 || gl.owner === 'spill')) m.gateLump = null;
      if (F.gateCut) m.gate = m.gateQ; else if (m.gateBusy) m.gate = Math.min(1, m.gate + rate); else if (!m.gateLump) m.gate = Math.max(0, m.gate - rate);
      // End door of the tub: it hangs plumb from its hinge when the tub tips (angle against the tub = tilt); ore that leaves pushes it further
      // (the plate lies on the lump, or its lower edge rides on it); when nothing holds it, it falls back at the rate of tip.door.
      const P = tubPose(), c = Math.cos(P.th), s = Math.sin(P.th), DO = TP.door, len = DO.len; let need = m.tilt;
      const push = it => { const dx = it.p[0] - P.px, dzw = it.p[2] - P.pz, lx = dx * c - dzw * s - DO.hinge[0], lz = DO.hinge[1] - (dx * s + dzw * c), rho = Math.hypot(lx, lz), r = it.r;
        if (rho >= len + r || rho <= r) return; const a = Math.atan2(lx, lz) + (rho * rho - r * r <= len * len ? Math.asin(r / rho) : Math.acos((len * len + rho * rho - r * r) / (2 * len * rho))); if (a > need) need = a; };
      if (!F.doorStuck) { for (const it of m.tub) push(it); for (const it of S.items) if (it.owner === 'flight' && it.dest === 'M') push(it); }
      m.door = Math.max(need, m.door - DO.rate * DT);
      m.cylinder = cylinderPose().len;
    }
    // ---------- poses of the mine parts: pure functions of the state above (renderers and monitors use the same numbers)
    function cylinderPose() { const cy = TP.cylinder, c = Math.cos(m.tilt), s = Math.sin(m.tilt), ex = TP.pivot[0] + cy.eye[0] * c + cy.eye[1] * s, ez = TP.pivot[1] - cy.eye[0] * s + cy.eye[1] * c, dx = ex - cy.base[0], dz = ez - cy.base[1], len = Math.hypot(dx, dz), ax = dx / len, az = dz / len;
      return { base: [cy.base[0], D.YA, cy.base[1]], eye: [ex, D.YA, ez], len, angle: Math.atan2(dz, dx), axis: [ax, az], ext: len - cy.barrel, piston: len - cy.rodLen, barrelEnd: [cy.base[0] + ax * cy.barrel, D.YA, cy.base[1] + az * cy.barrel], rodStart: [ex - ax * cy.rodLen, D.YA, ez - az * cy.rodLen] }; }
    S.cylinderPose = cylinderPose; m.cylinder = cylinderPose().len;
    // Hoses: each leaves its fitting on the manifold straight up, arches over and enters its port on the barrel from the far side, falling at the angle
    // 'dip' of tip.hoseShape, in the vertical plane through both ends. The curve is a chain of tip.hoseN straight pieces whose summed length is exactly
    // the hose length (the size of the arch is solved for it), so it neither stretches nor kinks when the barrel swings. Port k: trunnion + port * axis + hosePort[1] * n + hosePort[0] * y, n = axis turned by +90 degrees in x-z.
    let hoseKey = null, hoseVal = null; const HW = []; for (let i = 0; i <= TP.hoseN; i++) { const t = i / TP.hoseN, u = 1 - t; HW.push([u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]); }       // weights of the four control points
    S.hoses = () => { const key = m.tilt + '|' + D.stages[0]; if (key === hoseKey) return hoseVal; const cp = cylinderPose(), N = TP.hoseN, out = [];
      for (const h of TP.hoses) { const A = h.from, B = [cp.base[0] + cp.axis[0] * h.port - cp.axis[1] * TP.hosePort[1], D.YA + TP.hosePort[0], cp.base[2] + cp.axis[1] * h.port + cp.axis[0] * TP.hosePort[1]];
        const hx = B[0] - A[0], hy = B[1] - A[1], hh = Math.hypot(hx, hy) || 1, chord = Math.hypot(hx, hy, B[2] - A[2]), sh = TP.hoseShape[out.length], cb = Math.cos(sh.dip) * sh.ratio, sb = Math.sin(sh.dip) * sh.ratio;
        // the curve for an arch of size k: its length, and its points when they are asked for
        const curve = (k, pts) => { const x2 = B[0] - hx / hh * k * cb, y2 = B[1] - hy / hh * k * cb, z1 = A[2] + k, z2 = B[2] + k * sb; let L = 0, px = A[0], py = A[1], pz = A[2];
          for (let i = 1; i <= N; i++) { const w = HW[i], x = (w[0] + w[1]) * A[0] + w[2] * x2 + w[3] * B[0], y = (w[0] + w[1]) * A[1] + w[2] * y2 + w[3] * B[1], z = w[0] * A[2] + w[1] * z1 + w[2] * z2 + w[3] * B[2]; L += Math.hypot(x - px, y - py, z - pz); px = x; py = y; pz = z; if (pts) pts.push([x, y, z]); }
          return L; };
        // size of the arch: bracketed by halving, then by the secant through the bracket ends, until the length is right to 1e-13
        let lo = 0, hi = 3 * h.len, Llo = chord, Lhi = curve(hi), k = 0; for (let i = 0; i < 60; i++) { k = i < 4 || i % 3 === 2 ? (lo + hi) / 2 : lo + (h.len - Llo) * (hi - lo) / (Lhi - Llo); const L = curve(k); if (Math.abs(L - h.len) < 1e-13) break; if (L < h.len) { lo = k; Llo = L; } else { hi = k; Lhi = L; } }
        const c = { pts: [A.slice()] }; curve(k, c.pts);
        c.pts[N] = B; out.push({ pts: c.pts, from: A, port: B, len: h.len, chord, slack: h.len / chord - 1 }); }
      hoseKey = key; hoseVal = out; return out; };
    S.counterPose = () => { const C = H.cage, K = H.counter, zr = C.zBank - (m.z - C.zBottom) - K.drop; return { x: K.x + (F.cwOffGuide ? 0.06 : 0), y: K.y, z: zr + m.xi2, zRope: zr, top: zr + m.xi2 + K.h, h: K.h, w: K.w }; };
    S.counterZ = () => S.counterPose().z;
    S.brakePose = () => { const B = H.brakeDisc, lift = B.gap * (1 - m.brake); return { c: H.brake, r: B.r, a: D.sense.brake * m.drumA, lift, shoes: [-1, 1].map(sg => ({ side: sg, x: H.brake[0] + sg * (B.shoeX + lift), y: H.brake[1], z: H.brake[2] })) }; };
    S.kepsPose = () => { const K = H.keps, C = H.cage, reach = K.tip - K.stroke * m.keps; return [-1, 1].map(sg => ({ side: sg, tip: [C.x + sg * reach, K.bolt[0], K.bolt[1]], house: [C.x + sg * K.x, K.bolt[0], K.bolt[1]], top: K.bolt[1] + K.boltSize[1] / 2, in: m.keps })); };
    S.ramPose = () => { const R = TP.ram, ext = m.ram - R.rest, tube = Math.min(Math.max(ext, 0), R.tube); return { x: m.ram, y: R.y, z: R.z, v: m.ramV, ext, tube, rod: Math.max(0, ext - tube), tubeEnd: R.barrel[1] + tube, headBack: m.ram - R.head, pawl: m.pawl, on: m.ramOn }; };
    S.bankGatePose = () => { const B = TP.bankGate, a = m.bankGate * Math.PI / 2; return { hinge: B.hinge, tip: [B.hinge[0] + B.len * Math.sin(a), B.hinge[1] + B.len * Math.cos(a)], angle: a, open: m.bankGate, z: B.z }; };
    S.doorPose = () => { const P = tubPose(), DO = TP.door, hg = tubPoint(P, DO.hinge[0], DO.hinge[1]), w = m.door - P.th; return { hinge: hg, tip: [hg[0] + DO.len * Math.sin(w), hg[1], hg[2] - DO.len * Math.cos(w)], angle: m.door, world: w, len: DO.len }; };
    // Ropes on the drum. th: drum angle since the cage stood at the bottom. Rope k (0: cage, plane y = YA, leaves over the top; 1: counterweight, plane
    // y = counter.y, leaves under the drum): wraps (turns on the drum), yLeave (where it leaves the drum; both travel +y by pitch per turn), yAnchor (its
    // fixed end on the drum), side (its wraps lie on that side of yLeave), a (angle of the leaving point on the drum), dir (the wraps continue at
    // a + dir * u), drum / sheave (the two touch points), top (where it leaves the sheave), end (the rope end as drawn: hanger of the cage, top of the
    // counterweight), endDrum (z of the rope end as the drum has paid it out, without stretch), span (drum to sheave, in the plane of the sheave),
    // fleet (length added by the side offset of the leaving point), arc (on the sheave), hang (sheave to rope end), wound, total = wound + span + arc + hang.
    // The wraps are counted at 2 pi drumR per turn; the lead of the groove (1.1e-4 per turn) is not counted.
    S.drumRope = () => { const C = H.cage, R = H.rope, K = H.counter, TAU = 2 * Math.PI, th = m.drumA, thMax = (C.zBank + C.overshoot - C.zBottom) / H.drumR, off = R.pitch * (th - thMax / 2) / TAU, ax = H.sheave1[2], cp = S.counterPose();
      const one = (k, t, sh, wraps, side, dir, end, endDrum) => { const span = Math.hypot(t[1][0] - t[0][0], t[1][1] - t[0][1]), arc = H.sheaveR * Math.atan2(t[1][1] - ax, t[1][0] - sh[0]), hang = ax - endDrum, wound = wraps * TAU * H.drumR;
        return { k, wraps, yLeave: sh[1] + off, yAnchor: sh[1] + off + side * R.pitch * wraps, side, dir, a: Math.atan2(t[0][1] - H.drum[2], t[0][0] - H.drum[0]), drum: [t[0][0], sh[1] + off, t[0][1]], sheave: [t[1][0], sh[1], t[1][1]], top: [sh[0] + H.sheaveR, sh[1], ax],
          end, endDrum, span, fleet: Math.hypot(span, off) - span, arc, hang, wound, total: wound + span + arc + hang }; };
      const e1 = [C.x, C.y, cageFloor() + C.h + R.hanger]; if (F.detachedRope && e1[2] < 1.5) e1[2] = 1.5;
      const ropes = [one(0, H.rope1, H.sheave1, R.dead + th / TAU, -1, 1, e1, C.zBottom + th * H.drumR + C.h + R.hanger), one(1, H.rope2, H.sheave2, R.dead + (thMax - th) / TAU, 1, -1, [cp.x, cp.y, cp.top], C.zBank - th * H.drumR - K.drop + K.h)];
      return { th, thMax, off, ropes }; };
    S.ropeWrap = (k, u) => { const r = S.drumRope().ropes[k], a = r.a + r.dir * u; return [H.drum[0] + H.drumR * Math.cos(a), r.yLeave + r.side * H.rope.pitch * u / (2 * Math.PI), H.drum[2] + H.drumR * Math.sin(a)]; };
    // Stage of the mine, changed in the running plant: the design of the hoist is patched in place (same objects), nothing is reset.
    let restageTo = null;
    S.restage = k => { k = Math.round(+k); if (!(k >= 0 && k <= 4)) return false; restageTo = k; return true; };
    function patch(dst, src) { for (const key of Object.keys(src)) { const v = src[key]; if (v && typeof v === 'object' && dst[key] && typeof dst[key] === 'object') { if (Array.isArray(v)) dst[key].length = v.length; patch(dst[key], v); } else if (typeof v !== 'function') dst[key] = v; } }
    function applyRestage() { const k = restageTo, from = D.stages[0]; restageTo = null; if (k === from) return; const N = DS.design(k, D.stages[1], D.stages[2]); patch(D.hoist, N.hoist); patch(D.tip, N.tip); D.stages[0] = k; opt.stages[0] = k; hoseKey = null; ev('restage', { from, to: k }); }
    // ------------------------------------------------------------------ flight with collisions in a vertical plane
    function collide(it, segs, ui) {
      let hit = false;
      for (const s of segs) {
        const dx = s[2] - s[0], dz = s[3] - s[1]; let t = ((it.p[ui] - s[0]) * dx + (it.p[2] - s[1]) * dz) / (dx * dx + dz * dz); t = clamp(t, 0, 1);
        const qx = s[0] + dx * t, qz = s[1] + dz * t; let nx = it.p[ui] - qx, nz = it.p[2] - qz; const d = Math.hypot(nx, nz), r = it.cr || it.r;
        if (d < r && d > 1e-9) {
          nx /= d; nz /= d; it.p[ui] = qx + nx * r; it.p[2] = qz + nz * r; const vn = it.v[ui] * nx + it.v[2] * nz;
          if (vn < 0) { const e = vn < -0.6 ? 0.18 : 0, j = -(1 + e) * vn; it.v[ui] += j * nx; it.v[2] += j * nz; const tx = -nz, tz = nx, vt = it.v[ui] * tx + it.v[2] * tz, f = Math.min(Math.abs(vt), s[4] * j);
            it.v[ui] -= Math.sign(vt) * f * tx; it.v[2] -= Math.sign(vt) * f * tz; if (j > 0.5) ev('impact', { id: it.id, p: it.p.slice(), j }); it.w = (it.v[ui] * tx + it.v[2] * tz) / r; }
          hit = true;
        }
      }
      return hit;
    }
    function stepFlight(it) {
      const P = D.planes[it.plane], ui = P.axis === 'x' ? 0 : 1, z0 = it.p[2];
      it.v[2] -= G * DT; it.p[ui] += it.v[ui] * DT; it.p[2] += it.v[2] * DT; it.rot += it.w * DT;
      const hit = collide(it, P.segs, ui);
      if (it.kind === 'ore') {
        if (it.plane === 'A') {
          const B = D.belt, rx = it.p[0] - B.T0[0], rz = it.p[2] - B.T0[1], s = rx * B.t[0] + rz * B.t[1], h = rx * B.n[0] + rz * B.n[1] - it.r, vn = it.v[0] * B.n[0] + it.v[2] * B.n[1];
          if (it.dest === 'F' && s >= -0.03 && s <= B.len && h - sag(Math.max(0, s)) <= 0 && h - vn * DT > -0.012 && vn < 0) {       // it must arrive from above; a lump already below the belt line beside the head pulley is not picked up again       // contact with the belt where it really is, sag included
            it.s = s; it.sv = it.v[0] * B.t[0] + it.v[2] * B.t[1]; it.h = 0; it.hv = vn < -0.35 ? -0.25 * vn : 0; own(it, 'belt'); return; }
          for (const k of ['M', 'F']) { const o = D['hop' + k].open; if (z0 > o.z && it.p[2] <= o.z && it.p[0] >= o.x[0] && it.p[0] <= o.x[1]) { it.dest = null; it.rest = false; hop[k].list.push(it); own(it, 'hop' + k); return; } }
        } else if (it.plane === 'B') {
          it.still = hit && Math.hypot(it.v[1], it.v[2]) < 0.04 && it.p[1] < D.elev.y + 0.12 ? (it.still || 0) + DT : 0;
          if (it.still > 0.12) { it.v = [0, 0, 0]; it.w = 0; own(it, 'boot'); return; }
        } else if (it.plane === 'C') {
          if (it.p[0] >= D.hatch.x - 0.02) { ev('hatch', { id: it.id, door: fu.door, p: it.p.slice() }); own(it, 'furnace'); S.items.splice(S.items.indexOf(it), 1); fu.solid += 1; S.charged += 1; return; }
        }
      } else {
        it.ang += it.angV * DT; if (hit) { const flat = Math.round(it.ang / Math.PI) * Math.PI; it.angV = 0; it.ang += (flat - it.ang) * Math.min(1, 14 * DT); }
        it.still = hit && Math.hypot(it.v[1], it.v[2]) < 0.04 && it.p[2] < D.table.z + 0.075 ? (it.still || 0) + DT : 0;
        if (it.still > 0.1) { it.v = [0, 0, 0]; it.ang = Math.round(it.ang / Math.PI) * Math.PI; it.p[2] = D.table.z + D.ING.h / 2; it.vx = 0; own(it, 'table'); return; }
      }
      if (it.p[2] < (it.cr || it.r) - 0.6 || (it.p[2] < (it.cr || it.r) + 0.001 && it.kind === 'ore')) { S.spilled++; ev('spill', { id: it.id, p: it.p.slice() }); it.v = [0, 0, 0]; own(it, 'spill'); }
    }
    // ------------------------------------------------------------------ hoppers: lumps settle onto ordered resting places
    const hop = S.hop = { M: { list: [], d: D.hopM }, F: { list: [], d: D.hopF } };
    function stepHopper(h) {
      h.list.forEach((it, i) => {
        const tg = h.d.slots[Math.min(i, h.d.slots.length - 1)], tz = tg[2] - D.LUMP + it.r;
        for (let a = 0; a < 2; a++) { it.v[a] += (-90 * (it.p[a] - tg[a]) - 19 * it.v[a]) * DT; it.p[a] += it.v[a] * DT; }
        if (it.p[2] > tz) { it.v[2] -= G * DT; it.p[2] += it.v[2] * DT; }
        if (it.p[2] <= tz) { it.p[2] = tz; it.v[2] = 0; }
        it.rot += it.v[0] / it.r * DT; it.rest = it.p[2] === tz && Math.hypot(it.p[0] - tg[0], it.p[1] - tg[1]) < 0.006 && Math.hypot(it.v[0], it.v[1]) < 0.02;
      });
    }
    // ------------------------------------------------------------------ conveyor
    const bl = S.belt = { v: 0, vA: 0, travel: 0, pulleyA: 0, idlerA: 0 };
    function beltPoint(s, up) { const B = D.belt; return [B.T0[0] + B.t[0] * s + B.n[0] * up, D.YA, B.T0[1] + B.t[1] * s + B.n[1] * up]; }
    function sag(s) { const B = D.belt, x = (s / B.idlerPitch) % 1; return s <= 0 || s >= B.len ? 0 : -0.016 * x * (1 - x); }
    function stepBelt() {
      const B = D.belt, target = S.hold ? 0 : B.speed[opt.speed], v0 = bl.v, eH = beltPoint(B.len, 0), headC = [eH[0] - B.n[0] * B.pulleyR, eH[2] - B.n[1] * B.pulleyR]; bl.v += clamp(target - bl.v, -B.brake * DT, B.acc * DT); bl.vA = (bl.v - v0) / DT;
      bl.travel += bl.v * DT; bl.pulleyA += bl.v * DT / B.pulleyR; bl.idlerA += bl.v * DT / B.idlerR;
      for (const it of by('belt')) {
        const prev = it.p;
        if (it.h > 0 || it.hv !== 0) { it.hv -= G * B.t[0] * DT; it.h += it.hv * DT; if (it.h <= 0) { it.h = 0; it.hv = it.hv < -0.35 ? -0.25 * it.hv : 0; } }
        if (it.s >= B.len && it.h === 0) {
          // On the head pulley the lump rides round with the belt until its weight no longer presses it on (discharge of a slow belt):
          // normal force N = g sin(phi) - v^2 / R, friction up to mu N, gravity along the arc g cos(phi); phi is the angle of the contact normal.
          const R = B.pulleyR + it.r, phiN = Math.atan2(B.n[1], B.n[0]), phi = phiN - (it.s - B.len) / R, N = G * Math.sin(phi) - it.sv * it.sv / R, c = [headC[0], headC[1]];
          if (N <= 0 || phi < 0.2) { it.v = [it.sv * Math.sin(phi), 0, -it.sv * Math.cos(phi)]; it.w = 0; own(it, 'flight'); continue; }
          const ga = G * Math.cos(phi) * DT, f = clamp(bl.v - it.sv - ga, -B.mu * N * DT, B.mu * N * DT); it.rot += (it.sv - bl.v) / it.r * DT; it.sv += ga + f; it.s += it.sv * DT;
          const ph2 = phiN - (it.s - B.len) / R; it.p = [c[0] + R * Math.cos(ph2), B.y, c[1] + R * Math.sin(ph2)]; it.v = [(it.p[0] - prev[0]) / DT, 0, (it.p[2] - prev[2]) / DT]; continue;
        }
        if (it.h === 0) { const dv = clamp(bl.v - it.sv, -B.mu * G * B.t[0] * DT, B.mu * G * B.t[0] * DT); it.rot += (it.sv - bl.v) / it.r * DT; it.sv += dv; } else it.sv -= G * B.t[1] * DT;
        it.s += it.sv * DT; it.p = beltPoint(it.s, it.r + it.h + sag(it.s)); it.v = [(it.p[0] - prev[0]) / DT, 0, (it.p[2] - prev[2]) / DT];
        if (it.s >= B.len && it.h > 0) { it.v = [it.sv * B.t[0] + it.hv * B.n[0], 0, it.sv * B.t[1] + it.hv * B.n[1]]; it.w = 0; own(it, 'flight'); }
      }
    }
    // ------------------------------------------------------------------ bucket elevator
    const E = D.elev, el = S.elev = { s: 0, v: 0, sprocketA: 0, feed: 0, load: new Array(E.n).fill(null) };
    function bucketPose(q) {
      const Lv = E.zHead - E.zTail, w = Math.PI * E.r, rb = E.r + E.bucketOut; q = ((q % E.loop) + E.loop) % E.loop;
      if (q < Lv) return { p: [E.x - rb, E.y, E.zTail + q], a: 0, part: 'up' };
      if (q < Lv + w) { const a = (q - Lv) / E.r; return { p: [E.x - rb * Math.cos(a), E.y, E.zHead + rb * Math.sin(a)], a, part: 'head' }; }
      if (q < 2 * Lv + w) return { p: [E.x + rb, E.y, E.zHead - (q - Lv - w)], a: Math.PI, part: 'down' };
      const a = (q - 2 * Lv - w) / E.r; return { p: [E.x + rb * Math.cos(a), E.y, E.zTail - rb * Math.sin(a)], a: Math.PI + a, part: 'tail' };
    }
    S.bucketPose = i => bucketPose(el.s + i * E.pitch);
    function stepElevator() {
      const T = tau(), v0 = el.v; const vNom = E.speed * Math.sqrt(T); el.v += clamp((S.hold ? 0 : vNom) - el.v, -E.brake * DT, E.acc * DT); el.s += el.v * DT; el.sprocketA += el.v * DT / E.r;
      // feed gate of the charging hopper: one lump into the boot when it is empty and the furnace has room
      const lower = S.items.filter(i => i.owner === 'boot' || (i.owner === 'flight' && i.plane === 'B')).length, toFur = lower + S.items.filter(i => i.owner === 'bucket' || (i.owner === 'flight' && i.plane === 'C')).length;
      const b0 = hop.F.list[0]; el.feed = Math.max(0, el.feed - DT * 4);
      if (!S.hold && lower === 0 && b0 && b0.rest && el.v > 0.5 * E.speed && fu.solid + fu.melt + toFur < fu.d.capSolid) { hop.F.list.shift(); b0.plane = 'B'; b0.v = [0, 0, 0]; b0.still = 0; el.feed = 1; own(b0, 'flight'); }
      for (let i = 0; i < E.n; i++) {
        const P = bucketPose(el.s + i * E.pitch), it = el.load[i];
        if (!it && P.part === 'up') { const w = by('boot')[0]; if (w && Math.abs(P.p[2] - w.p[2]) <= el.v * DT + 0.004 && el.v > 0.05) { w.off = [w.p[0] - P.p[0], w.p[1] - P.p[1], w.p[2] - P.p[2]]; el.load[i] = w; ev('bucketPick', { id: w.id, d: Math.hypot(w.off[0], w.off[1], w.off[2]), bucket: P.p.slice() }); own(w, 'bucket'); } }
        // a loaded bucket throws its lump out at speed; a slow bucket keeps it until it is tipped further
        if (it) {
          const prev = it.p, k = Math.exp(-DT / 0.09); it.off = it.off.map(o => o * k); it.p = [P.p[0] + it.off[0], P.p[1] + it.off[1], P.p[2] + it.off[2]]; it.v = [(it.p[0] - prev[0]) / DT, (it.p[1] - prev[1]) / DT, (it.p[2] - prev[2]) / DT];
          if (P.part === 'head' && ((P.a >= E.release && el.v >= 0.8 * vNom) || P.a >= E.releaseSlow)) { el.load[i] = null; it.plane = 'C'; it.w = 2; it.p[1] = E.y; it.v[1] = 0; own(it, 'flight'); }
        }
      }
    }
    // ------------------------------------------------------------------ furnace, tapping, runner
    const fu = S.fur = { d: D.fur, solid: 0, melt: 0, heat: 0, door: 0, stopper: 0, tapped: 0, pipe: new Array(Math.max(2, Math.round(D.fur.runnerLen / D.fur.flowSpeed / DT))).fill(0), pi: 0, inPipe: 0, qOut: 0, spark: 0 };
    function stepFurnace() {
      const d = fu.d, T = tau(), coming = S.items.some(i => i.owner === 'flight' && i.plane === 'C');
      fu.door = clamp(fu.door + (coming ? 5 : -2.5) * DT, 0, 1);
      const active = !S.hold && (fu.solid > 0 || fu.melt > 0 || fu.tapped > 0 || S.items.some(i => i.owner === 'bucket' || i.owner === 'boot'));
      fu.heat = clamp(fu.heat + (active ? DT / d.heatUp : -DT / d.heatDown), 0, 1);
      if (fu.solid > 0 && fu.heat > 0.6) { const q = Math.min(fu.solid, d.meltRate * T * fu.heat * DT, d.capMelt - fu.melt); if (q > 0) { fu.solid -= q; fu.melt += q; } }
      // stopper: opens only over a waiting, incomplete mould; the pour ends exactly when one ingot's worth has left the tap hole
      const spoutMould = cs.at0(), ing = spoutMould === null ? null : cs.ing[spoutMould], want = !S.hold && cs.idle && spoutMould !== null && fu.heat > 0.5 && fu.tapped < d.perIngot - 1e-9 && (!ing || ing.f < 1) && fu.melt + fu.tapped >= d.perIngot - 1e-9 && fu.melt > 1e-9;
      fu.stopper = clamp(fu.stopper + (want ? 7 : -7) * DT, 0, 1);
      const q = Math.max(0, Math.min(d.pourRate * fu.stopper, (d.perIngot - fu.tapped) / DT, fu.melt / DT));
      fu.melt -= q * DT; fu.tapped += q * DT; fu.qOut = fu.pipe[fu.pi]; fu.pipe[fu.pi] = q; fu.pi = (fu.pi + 1) % fu.pipe.length; fu.inPipe += (q - fu.qOut) * DT; if (fu.inPipe < 1e-12) fu.inPipe = 0;
      fu.spark = fu.qOut > 0 ? 1 : Math.max(0, fu.spark - DT * 3);
      if (fu.qOut > 0 && spoutMould !== null) {
        let it = cs.ing[spoutMould];
        if (!it) { it = { id: S.nextId++, kind: 'ingot', f: 0, T: D.pourTemp, p: [0, 0, 0], v: [0, 0, 0], ang: 0, angV: 0, cr: 0.06, r: 0.06, owner: 'mould', since: S.t, mi: spoutMould, units: d.perIngot * batch(), w: 0, rot: 0 }; S.items.push(it); cs.ing[spoutMould] = it; ev('pourStart', { id: it.id }); }
        it.f = Math.min(1, it.f + fu.qOut * DT / d.perIngot);
      }
      if (fu.tapped >= d.perIngot - 1e-9 && fu.inPipe === 0 && fu.stopper === 0 && ing && ing.f < 1) ing.f = 1;
      if (ing && ing.f >= 1 && fu.tapped > 0 && fu.inPipe === 0) { fu.tapped = 0; S.cast++; ev('cast', { id: ing.id }); }
    }
    // ------------------------------------------------------------------ pig casting machine (endless mould chain)
    const C = D.cast, cs = S.cast_ = { s: 0, sV: 0, sT: 0, idle: true, sprocketA: 0, ing: new Array(C.n).fill(null), spray: 0 };
    function mouldPose(q) {
      q = ((q % C.loop) + C.loop) % C.loop; const zc = C.z - C.r;
      if (q < C.top) return { y: C.y0 + q, z: C.z, a: 0 };
      if (q < C.top + 0.5) { const a = (q - C.top) / C.r; return { y: C.y1 + C.r * Math.sin(a), z: zc + C.r * Math.cos(a), a }; }
      if (q < 2 * C.top + 0.5) return { y: C.y1 - (q - C.top - 0.5), z: zc - C.r, a: Math.PI };
      const a = Math.PI + (q - 2 * C.top - 0.5) / C.r; return { y: C.y0 + C.r * Math.sin(a), z: zc + C.r * Math.cos(a), a };
    }
    const mq = j => (((cs.s + j * C.pitch) % C.loop) + C.loop) % C.loop;
    S.mouldPose = j => mouldPose(cs.s + j * C.pitch);
    cs.at0 = () => { if (!cs.idle) return null; for (let j = 0; j < C.n; j++) { const q = mq(j); if (q < 1e-6 || q > C.loop - 1e-6) return j; } return null; };
    function stepCaster() {
      const T = tau(), tI = C.indexTime / T, acc = 4 * C.pitch / (tI * tI), s0 = cs.s;
      if (cs.idle && !S.hold) {
        const j0 = cs.at0(), i0 = j0 === null ? null : cs.ing[j0], last = cs.ing.find((it, j) => it && Math.abs(mq(j) - C.top) < 1e-6);
        const entryBusy = S.items.some(i => (i.owner === 'flight' && i.plane === 'D') || (i.owner === 'table' && i.p[0] < D.table.x0 + D.table.gap));
        const any = cs.ing.some(Boolean), dry = fu.melt + fu.solid < fu.d.perIngot && fu.tapped === 0 && fu.stopper === 0 && !S.items.some(i => i.kind === 'ore' && i.owner !== 'spill');
        const ready = i0 ? i0.f >= 1 && fu.tapped === 0 && fu.inPipe === 0 && fu.stopper === 0 : any && dry;
        if (ready && !(last && entryBusy)) { cs.sT += C.pitch; cs.idle = false; }
      }
      if (!cs.idle) { if (drive(cs, 's', cs.sT, acc * tI / 2 * 1.02, acc)) cs.idle = true; }
      cs.sprocketA += (cs.s - s0) / C.r;
      let hot = 0;
      for (let j = 0; j < C.n; j++) {
        const it = cs.ing[j]; if (!it) continue; const q = mq(j), P = mouldPose(q), prev = it.p;
        it.p = [C.x, P.y + C.ingotOut * Math.sin(P.a), P.z + C.ingotOut * Math.cos(P.a)]; if (it.f <= 0 || it.since === S.t) it.v = [0, 0, 0]; else it.v = [0, (it.p[1] - prev[1]) / DT, (it.p[2] - prev[2]) / DT]; it.ang = P.a;
        if (P.y > C.spray[0] && P.y < C.spray[1] && P.a === 0 && it.T > 150) hot++;
        if (q >= C.top + C.release * C.r && q < C.top + 0.5) { cs.ing[j] = null; it.plane = 'D'; it.angV = cs.sV / C.r; it.still = 0; own(it, 'flight'); }
      }
      cs.spray = clamp(cs.spray + (hot && !S.hold ? 2 : -2) * DT, 0, 1);
    }
    // ------------------------------------------------------------------ roller table
    const tb = S.table = { v: 0, rollA: 0 };
    function stepTable() {
      const Tb = D.table; tb.v += clamp((S.hold ? 0 : Tb.speed) - tb.v, -1.2 * DT, 0.8 * DT); tb.rollA += tb.v * DT / Tb.rollerR * (F.rollerSlip ? 0.9 : 1);
      const list = by('table').sort((a, b) => b.p[0] - a.p[0]);
      // the end place stays reserved until a lifted ingot has cleared the height of the next one
      const lifting = S.crane.load.some(it => Math.abs(it.p[0] - Tb.x1) < 0.6 && Math.abs(it.p[1] - Tb.y) < 0.3 && it.p[2] - D.ING.h / 2 < Tb.z + D.ING.h + 0.03);
      list.forEach((it, i) => {
        if (it.gripped) { it.vx = 0; it.v = [0, 0, 0]; return; }
        const lim = i === 0 ? (lifting ? Tb.x1 - Tb.gap : Tb.x1) : list[i - 1].p[0] - Tb.gap; it.vx += clamp(tb.v - it.vx, -Tb.mu * G * DT, Tb.mu * G * DT);
        let x = it.p[0] + it.vx * DT; if (x >= lim) { x = Math.max(it.p[0], lim); it.vx = Math.min(it.vx, i === 0 ? 0 : list[i - 1].vx); }
        it.p[0] = x; it.v = [it.vx, 0, 0]; it.atEnd = i === 0 && x >= Tb.x1 - 1e-6 && it.vx === 0;
      });
    }
    // ------------------------------------------------------------------ warehouse stock and bridge crane with pack tongs
    const GR = D.depot.grid, CR = D.crane, IH = D.ING.h;
    const st = S.store = { stacks: [] }; for (let gy = 0; gy < GR.ny; gy++) for (let gx = 0; gx < GR.nx; gx++) st.stacks.push({ gx, gy, x: GR.o[0] + gx * GR.dx, y: GR.o[1] + gy * GR.dy, list: [], busy: false });
    const cr = S.crane = { ph: 'idle', job: null, x: CR.home[0], xV: 0, xA: 0, y: CR.home[1] - 0.6, yV: 0, yA: 0, L: 0, LV: 0, thx: 0, thxV: 0, thy: 0, thyV: 0, grip: 0, tension: 0, load: [], timer: 0, drumA: 0, wheelA: 0, tries: 0 };
    const Ltravel = CR.zT - CR.tong - CR.travelClaw; cr.L = Ltravel;
    const hookP = () => [cr.x + cr.L * Math.sin(cr.thx), cr.y + cr.L * Math.sin(cr.thy), CR.zT - cr.L * Math.cos(cr.thx) * Math.cos(cr.thy)];
    const clawP = () => { const h = hookP(); return [h[0], h[1], h[2] - CR.tong]; };
    S.crane.hook = hookP; S.crane.claw = clawP;
    const bottomOf = it => it.p[2] - IH / 2, steady = () => Math.abs(cr.L * cr.thx) < CR.settle.pos && Math.abs(cr.L * cr.thy) < CR.settle.pos && Math.abs(cr.L * cr.thxV) < CR.settle.vel && Math.abs(cr.L * cr.thyV) < CR.settle.vel;
    // full stacks that have cooled below the loading limit of the carrier, coolest first (the warehouse is the cooling step before transport)
    const hottest = s => s.list.reduce((a, i) => Math.max(a, i.T), 0);
    const coolStacks = () => st.stacks.filter(s => s.list.length === GR.layers && !s.busy && (F.hotLoad || hottest(s) <= D.truck.maxLoadT)).sort((a, b) => hottest(a) - hottest(b));
    S.coolStacks = coolStacks;
    function pickJob() {
      const tr = S.truck;
      if (tr.state === 'stand' && tr.prep >= 1) { const place = tr.load.findIndex(l => !l.length), full = coolStacks()[0];
        if (place >= 0 && full) { full.busy = true; return { kind: 'load', stack: full, place, ids: full.list.slice() }; } }
      const it = by('table').find(i => i.atEnd), free = st.stacks.find(s => s.list.length < GR.layers && !s.busy);
      if (it && free && !(tr.state === 'stand' && coolStacks().length && tr.load.some(l => !l.length))) return { kind: 'store', stack: free, ids: [it] };
      return null;
    }
    function stepCrane() {
      const nL = cr.load.length, lf = 1 / (1 + CR.loadFactor * nL), tr = S.truck, x0 = cr.x, L0 = cr.L, y0 = cr.y;
      const goXY = (x, y) => { const a = drive(cr, 'x', x, CR.trolley.v, CR.trolley.acc * lf), b = drive(cr, 'y', y, CR.bridge.v, CR.bridge.acc * lf); return a && b; };
      const stay = () => { drive(cr, 'x', cr.x, 1, CR.trolley.acc * 2); drive(cr, 'y', cr.y, 1, CR.bridge.acc * 2); };
      const hoist = (clawZ, creepZone) => { const L = Math.max(CR.Lmin, CR.zT - CR.tong - clawZ), near = Math.abs(L - cr.L) < (creepZone || 0); return drive(cr, 'L', L, near ? CR.hoist.creep : CR.hoist.v, CR.hoist.acc * lf); };
      const holdL = () => drive(cr, 'L', cr.L, 1, CR.hoist.acc * 2);
      // while the load stands on the truck with the rope slack, the tongs follow the bed as the springs give way (contact, not drive)
      const follow = z => { const L = (CR.zT - CR.tong - z) / (Math.cos(cr.thx) * Math.cos(cr.thy)); cr.LV = (L - cr.L) / DT; cr.LA = 0; cr.L = L; };
      const J = cr.job;
      const srcXY = () => J.kind === 'store' ? [J.ids[0].p[0], J.ids[0].p[1]] : [J.ids[0].p[0], J.ids[0].p[1]];
      const dstXY = () => J.kind === 'store' ? [J.stack.x + (F.stackOffset && J.stack.list.length ? 0.09 : 0), J.stack.y] : tr.toWorld(D.truck.places[J.place], 0);
      const gateY = D.truck.y - CR.gate, clearZ = () => tr.bedZ() + GR.layers * IH + CR.clearLift, xOk = x => Math.abs(cr.x - x) < 0.004 && Math.abs(cr.xV) < 0.01 && Math.abs(cr.L * cr.thx) < CR.gateSway.pos && Math.abs(cr.L * cr.thxV) < CR.gateSway.vel;
      const dstSupport = () => J.kind === 'store' ? (J.stack.list.length ? J.stack.list[J.stack.list.length - 1].p[2] + IH / 2 : D.depot.floor) : S.truck.bedZ();
      switch (cr.ph) {
        case 'idle': stay(); hoist(CR.travelClaw); cr.grip = Math.max(0, cr.grip - DT * 3); if (!S.hold && steady()) { cr.job = pickJob(); if (cr.job) { cr.ph = 'toSrc'; cr.tries = 0; } } break;
        case 'toSrc': { hoist(CR.travelClaw); const p = srcXY(); if (goXY(p[0], p[1])) cr.ph = 'settleSrc'; break; }
        case 'settleSrc': stay(); holdL(); if (!S.hold && steady()) cr.ph = 'lowerSrc'; break;
        case 'lowerSrc': { const p = srcXY(); goXY(p[0], p[1]); if (hoist(bottomOf(J.ids[0]) + (F.craneZ ? 0.02 : 0), 0.06) && steady()) cr.ph = 'contact'; break; }
        case 'contact': {       // step 5: verified physical contact between the claws and the lifting notches before anything is attached
          stay(); holdL(); const c = clawP(), it = J.ids[0], dxy = Math.hypot(c[0] - it.p[0], c[1] - it.p[1]), dz = Math.abs(c[2] - bottomOf(it)), ok = dxy <= CR.tol.xy && dz <= CR.tol.z;
          ev('contact', { ids: J.ids.map(i => i.id), dxy, dz, ok, claw: c });
          if (ok) { cr.ph = 'grip'; J.ids.forEach(i => { i.gripped = true; }); } else if (++cr.tries > 3) { ev('gripMiss', { dxy, dz }); cr.ph = 'abort'; } else cr.ph = 'settleSrc';
          break; }
        case 'grip': stay(); holdL(); if (!S.hold) cr.grip = Math.min(1, cr.grip + DT / 0.35); if (cr.grip >= 1) cr.ph = 'tension'; break;
        case 'tension': stay(); holdL(); if (!S.hold) cr.tension = Math.min(1, cr.tension + DT / 0.25);
          if (cr.tension >= 1) { const c = clawP(); J.ids.forEach(it => { it.off = [it.p[0] - c[0], it.p[1] - c[1], it.p[2] - c[2]]; it.gripped = false; own(it, 'tong'); }); cr.load = J.ids.slice();
            if (J.kind === 'load') J.stack.list = []; ev('attach', { ids: J.ids.map(i => i.id) }); cr.ph = 'lift'; } break;
        case 'lift': stay(); if (hoist(CR.travelClaw)) cr.ph = 'toDst'; break;
        case 'toDst': { hoist(CR.travelClaw); const p = dstXY();       // a stack for the carrier first lines up with its lane between the stanchions, then crosses the gate line
          const ty = J.kind === 'load' && !F.noGate && !xOk(p[0]) ? Math.min(p[1], Math.max(gateY, Math.min(cr.y, p[1]))) : p[1]; if (goXY(p[0], ty) && ty === p[1]) cr.ph = 'settleDst'; break; }       // the bridge waits at the gate line until the trolley stands in the lane of the place
        case 'settleDst': { const p = dstXY(); goXY(p[0], p[1]); holdL(); if (!S.hold && steady()) cr.ph = 'lowerDst'; break; }
        case 'lowerDst': { const p = dstXY(); goXY(p[0], p[1]); const sup = dstSupport() + (F.earlyRelease ? 0.03 : 0); hoist(sup, 0.06);
          if (bottomOf(cr.load[0]) <= sup + 0.0006) { ev('supportContact', { ids: cr.load.map(i => i.id), gap: bottomOf(cr.load[0]) - dstSupport() }); cr.ph = 'transfer'; } break; }
        case 'transfer': stay(); if (J.kind === 'load') follow(dstSupport()); else holdL(); if (!S.hold) cr.tension = Math.max(0, cr.tension - DT / 0.25);
          if (cr.tension <= 0) {       // step 16: release. The load now belongs to the surface it stands on.
            if (J.kind === 'store') { cr.load.forEach(it => { it.v = [0, 0, 0]; it.stack = J.stack; own(it, 'store'); J.stack.list.push(it); }); }
            else { tr.load[J.place] = cr.load.slice(); cr.load.forEach(it => { const l = tr.toLocal(it.p[0], it.p[1]); it.off = [l[0], l[1], it.p[2] - tr.bedZ()]; own(it, 'truck'); }); J.stack.busy = false; }
            ev('release', { ids: cr.load.map(i => i.id), kind: J.kind }); cr.load = []; cr.ph = 'open'; } break;
        case 'open': stay(); if (J.kind === 'load') follow(dstSupport()); else holdL(); if (!S.hold) cr.grip = Math.max(0, cr.grip - DT / 0.3); if (cr.grip <= 0) cr.ph = 'retract'; break;
        case 'retract': stay(); if (J.kind === 'load' && !F.lowRetract) { if (hoist(clearZ())) cr.ph = 'leave'; } else if (hoist(CR.travelClaw)) { cr.ph = 'idle'; cr.job = null; } break;
        case 'leave': hoist(clearZ()); if (goXY(cr.x, gateY)) { cr.ph = 'idle'; cr.job = null; } break;       // the open jaws clear the stack upwards, then leave the carrier towards the hall
        case 'abort': stay(); cr.grip = Math.max(0, cr.grip - DT * 3); if (hoist(CR.travelClaw)) { if (J.stack) J.stack.busy = false; J.ids.forEach(i => { i.gripped = false; }); cr.ph = 'idle'; cr.job = null; } break;
      }
      // pendulum of the hook block under the trolley (two axes), driven by the accelerations of trolley and bridge
      const w2 = G / cr.L * CR.reeving, w = Math.sqrt(w2);       // CR.reeving: the four ropes are spread (anti-sway reeving), which stiffens the pendulum
      cr.thxV += (-w2 * Math.sin(cr.thx) - cr.xA / cr.L * Math.cos(cr.thx) - 2 * CR.damping * w * cr.thxV) * DT; cr.thx += cr.thxV * DT;
      cr.thyV += (-w2 * Math.sin(cr.thy) - cr.yA / cr.L * Math.cos(cr.thy) - 2 * CR.damping * w * cr.thyV) * DT; cr.thy += cr.thyV * DT;
      cr.drumA += (cr.L - L0) / CR.drumR; cr.wheelA += (cr.y - y0) / (F.bridgeR ? 0.045 : CR.wheelR);
      if (cr.load.length) { const c = clawP(); cr.load.forEach(it => { const prev = it.p; it.p = [c[0] + it.off[0], c[1] + it.off[1], c[2] + it.off[2]]; it.v = [(it.p[0] - prev[0]) / DT, (it.p[1] - prev[1]) / DT, (it.p[2] - prev[2]) / DT]; }); }
    }
    // ------------------------------------------------------------------ truck
    // The front axle follows the lane (through lane -> lay-by -> through lane); the rear axle is dragged behind it without side slip,
    // which gives the heading, the steering angle and the off-tracking of the rear wheels.
    const TK = D.truck, WB = TK.axles[1] - TK.axles[0];
    const tr = S.truck = { state: 'away', x: TK.xIn, xV: 0, xA: 0, h: 0, steer: 0, wheelA: 0, wheelRA: 0, sz: 0, szV: 0, pitch: 0, load: [[], []], timer: 0, brakeLight: false, trips: 0, prep: 0, restraint: 0, signal: 'red', indicator: 0, speed: 0 };
    tr.bedZ = () => TK.bedZ - tr.sz;
    tr.pose = () => { const u = tr.x + TK.axles[1], c = Math.cos(tr.h), s = Math.sin(tr.h), Fp = [u, TK.lane(u)], R = [Fp[0] - WB * c, Fp[1] - WB * s]; return { F: Fp, R, B: [R[0] - TK.axles[0] * c, R[1] - TK.axles[0] * s], h: tr.h, psi: Math.atan(TK.laneSlope(u)), steer: tr.steer }; };
    tr.toWorld = (ox, oy) => { const P = tr.pose(), c = Math.cos(P.h), s = Math.sin(P.h); return [P.B[0] + ox * c - oy * s, P.B[1] + ox * s + oy * c]; };
    tr.toLocal = (x, y) => { const P = tr.pose(), c = Math.cos(P.h), s = Math.sin(P.h), dx = x - P.B[0], dy = y - P.B[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
    function stepTruck() {
      if (tr.state === 'gone') { const ids = tr.load[0].concat(tr.load[1]); ids.forEach(it => { own(it, 'sold'); S.items.splice(S.items.indexOf(it), 1); }); S.sold += ids.length; ev('sale', { n: ids.length, units: ids.reduce((a, i) => a + i.units, 0) }); tr.load = [[], []]; tr.state = 'away'; tr.trips++; tr.x = TK.xIn; tr.h = 0; tr.steer = 0; tr.prep = 0; tr.restraint = 0; }
      const n = tr.load[0].length + tr.load[1].length, x0 = tr.x, lf = TK.mass / (TK.mass + n * TK.ingotMass), P0 = tr.pose();
      if (tr.state === 'away') { tr.xV = 0; tr.xA = 0; if (!S.hold && opt.trucks && coolStacks().length * GR.layers >= TK.call) { tr.state = 'in'; tr.x = TK.xIn; tr.h = 0; } }
      else if (tr.state === 'in') { if (drive(tr, 'x', TK.stopX, TK.vmax, TK.acc, TK.brake)) { tr.state = 'stand'; tr.timer = 0.6; } }
      else if (tr.state === 'stand') { drive(tr, 'x', TK.stopX, 1, TK.brake); if (!S.hold && Math.abs(tr.xV) < 1e-9) tr.prep = Math.min(1, tr.prep + DT / TK.prepTime);       // parking brake on, wheel chocks down, bed stanchions checked
        const clear = !cr.job || cr.job.kind !== 'load';       // the keeper bars swing only when the tongs have left the carrier
        if (!S.hold && n === 2 * GR.layers && clear) { if (F.noRestraint) tr.restraint = 0; else tr.restraint = Math.min(1, tr.restraint + DT / TK.secureTime);       // the chain binder bar closes over both stacks
          if (tr.restraint >= 1 || F.noRestraint) { tr.timer -= DT; if (tr.timer <= 0) tr.state = 'out'; } } }
      else if (tr.state === 'out') { if (drive(tr, 'x', TK.xOut, TK.vmax, TK.accLoaded * lf / (TK.mass / (TK.mass + 8 * TK.ingotMass)), TK.brake)) tr.state = 'gone'; }
      // steering geometry for the distance just driven
      { const u0 = x0 + TK.axles[1], u1 = tr.x + TK.axles[1], dsF = Math.sign(u1 - u0) * Math.hypot(u1 - u0, TK.lane(u1) - TK.lane(u0)), psi = Math.atan(TK.laneSlope((u0 + u1) / 2));
        tr.h += Math.sin(psi - tr.h) / WB * dsF; const P1 = tr.pose(); tr.steer = P1.psi - tr.h; const dsR = (P1.R[0] - P0.R[0]) * Math.cos(tr.h) + (P1.R[1] - P0.R[1]) * Math.sin(tr.h);
        tr.wheelA += dsF / TK.wheelR; tr.wheelRA += dsR / TK.wheelR; tr.speed = dsF / DT; }
      tr.brakeLight = tr.xA < -0.15 || (tr.state === 'stand');
      tr.signal = tr.state === 'stand' ? (tr.restraint >= 1 ? 'green' : tr.prep >= 1 ? 'yellow' : 'red') : tr.state === 'out' ? 'green' : 'red';
      tr.indicator = Math.abs(tr.steer) > 0.02 || (tr.state === 'out' && tr.x < TK.bay[1]) ? (tr.state === 'in' ? -1 : 1) : 0;
      // suspension: spring and damper; static deflection grows with the load, including the share the crane has already set down
      const part = cr.job && cr.job.kind === 'load' && (cr.ph === 'transfer') ? cr.load.length * (1 - cr.tension) : 0, w0 = 2 * Math.PI * TK.spring.hz;
      tr.szV += (-w0 * w0 * (tr.sz - TK.spring.perIngot * (n + part)) - 2 * TK.spring.damping * w0 * tr.szV) * DT; tr.sz += tr.szV * DT;
      tr.pitch += (-TK.pitchPerAcc * tr.xA - tr.pitch) * Math.min(1, 6 * DT);
      for (const it of by('truck')) { const prev = it.p, w = tr.toWorld(it.off[0], it.off[1]); it.p = [w[0], w[1], tr.bedZ() + it.off[2] + tr.pitch * it.off[0]]; it.v = [(it.p[0] - prev[0]) / DT, (it.p[1] - prev[1]) / DT, (it.p[2] - prev[2]) / DT]; }
    }
    // ------------------------------------------------------------------ cooling: every ingot, whoever holds it
    function stepCooling() {
      for (const it of S.items) { if (it.kind !== 'ingot' || it.f < 1) continue; if (F.noCoolCrane && it.owner === 'tong') continue;
        const k = it.owner === 'mould' ? (cs.spray > 0.5 && it.p[1] > C.spray[0] && it.p[1] < C.spray[1] ? D.cool.spray : D.cool.mould) : D.cool.air; it.T += -k * (it.T - D.ambient) * DT; }
    }
    // ------------------------------------------------------------------ shared environment (interface; see ENVIRONMENT.md)
    // simSeconds is the machine clock only. Civil time, solar time and weather live in world/env.js and are written into S.env by the page;
    // the simulation reads ambient temperature and wind from it and never treats simSeconds as a time of day.
    S.env = { simSeconds: 0, wind: { dir: 0.6, speed: 0.4, gust: 0 }, ambient: D.ambient, rain: 0, snow: 0, wetness: 0, cloud: 0.3, dark: 0 };
    function stepEnv() { const e = S.env; e.simSeconds += DT; e.wind.gust = 0.25 * Math.sin(e.simSeconds * 0.37) + 0.15 * Math.sin(e.simSeconds * 1.13 + 1); }
    // Every wheel that is drawn, with the angle to draw it at (EFDesign.wheelPoint). Renderers use this list; the monitor checks it against
    // the velocity of whatever touches the rim.
    S.wheels = () => { const sn = D.sense, m = S.mine, H = D.hoist, B = D.belt, E = D.elev, C = D.cast, T = D.table, CRd = D.crane, Rw = D.depot.runway, out = [], Q = Math.PI / 2;
      const add = (name, kind, c, r, a, h, extra) => out.push(Object.assign({ name, kind, c, r, a: sn[kind] * a, h }, extra));
      add('sheave1', 'sheave1', H.sheave1, H.sheaveR, m.sheaveA * (F.drawSign ? -1 : 1), 0); add('sheave2', 'sheave2', H.sheave2, H.sheaveR, m.sheave2A, 0);
      add('drum', 'drum', H.drum, H.drumR, m.drumA, 0); add('motor', 'motor', H.motor, 0.08, m.motorA, 0); add('brake', 'brake', H.brake, H.brakeDisc.r, m.drumA, 0);
      // coupling between motor and gear casing (motor speed); intermediate wheel of the gear casing behind the sight glass; the four wheels of the tub
      add('coupling', 'coupling', [H.motor[0], H.coupling.y, H.motor[2]], H.coupling.r, m.motorA, 0); add('gearMid', 'gearMid', H.gearMid, H.sight.r, -m.motorA / H.gearFirst, 0, { teeth: H.sight.teeth });
      { const P = tubPose(), TW = D.tip.wheels; let i = 0; for (const lx of TW.lx) for (const o of [-TW.y, TW.y]) { const q = tubPoint(P, lx, TW.z); add('tubWheel' + i++, 'tub', [q[0], D.YA + o, q[2]], TW.r, (m.tubX - D.tip.xCage) / TW.r, 0); } }
      const A = beltPoint(0, 0), Eh = beltPoint(B.len, 0);
      add('beltTail', 'pulley', [A[0] - B.n[0] * B.pulleyR, B.y, A[2] - B.n[1] * B.pulleyR], B.pulleyR, S.belt.pulleyA, 0); add('beltHead', 'pulley', [Eh[0] - B.n[0] * B.pulleyR, B.y, Eh[2] - B.n[1] * B.pulleyR], B.pulleyR, S.belt.pulleyA, 0);
      for (let s = B.idlerPitch, i = 0; s < B.len - 0.05; s += B.idlerPitch, i++) { const q = beltPoint(s, -B.idlerR); add('idler' + i, 'idler', [q[0], B.y, q[2]], B.idlerR, S.belt.idlerA, 0); }
      add('elevHead', 'elevHead', [E.x, E.y, E.zHead], E.r, S.elev.sprocketA, 0); add('elevTail', 'elevTail', [E.x, E.y, E.zTail], E.r, S.elev.sprocketA, 0);
      add('castTail', 'castTail', [C.x, C.y0, C.z - C.r], C.r, S.cast_.sprocketA, Q); add('castHead', 'castHead', [C.x, C.y1, C.z - C.r], C.r, S.cast_.sprocketA, Q);
      for (let x = T.x0 - 0.25, i = 0; x <= T.x1 + 0.27; x += T.rollerPitch, i++) add('roller' + i, 'roller', [x, T.y, T.z - T.rollerR], T.rollerR, S.table.rollA, 0);
      for (let i = 0; i < 2; i++) for (const o of [-0.2, 0.2]) add('craneWheel' + i + (o > 0 ? 'b' : 'a'), 'craneWheel', [Rw.x[i], S.crane.y + o, CRd.wheelZ], CRd.wheelR, S.crane.wheelA, Q);
      add('craneDrum', 'craneDrum', [S.crane.x + 0.205, S.crane.y, CRd.zT + 0.065], CRd.drumR, S.crane.drumA, Q);
      if (S.truck.state !== 'away') { const P = S.truck.pose(), TKd = D.truck; add('truckFront', 'truckFront', [P.F[0], P.F[1], TKd.wheelR], TKd.wheelR, S.truck.wheelA, P.psi); add('truckRear', 'truckRear', [P.R[0], P.R[1], TKd.wheelR], TKd.wheelR, S.truck.wheelRA, P.h); }
      return out; };
    function step() {
      S.ev.length = 0; S.hold = !!opt.stop; if (restageTo !== null) applyRestage();
      stepMine(); for (const it of S.items.slice()) if (it.owner === 'flight') stepFlight(it); stepMineLate();
      stepHopper(hop.M); stepBelt(); stepHopper(hop.F); stepElevator(); stepFurnace(); stepCaster(); stepTable(); stepCrane(); stepTruck(); stepCooling(); stepEnv();
      if (F.teleportAt && S.n >= F.teleportAt) { const it = S.items.find(i => i.owner === 'belt' && i.s < 1.5); if (it) { it.s += 0.3; F.teleportAt = 0; } }
      S.t += DT; S.n++;
    }
    let accum = 0;
    S.step = step; S.DT = DT;
    S.advance = frameDt => { accum += Math.min(frameDt, 0.1); let k = 0; while (accum >= DT && k < 40) { step(); accum -= DT; k++; } return k; };
    S.mass = () => S.items.reduce((a, i) => a + (i.owner === 'spill' ? 0 : i.kind === 'ore' ? 1 : i.f * D.fur.perIngot), 0) + fu.solid + fu.melt + fu.inPipe + S.sold * D.fur.perIngot + S.spilled;
    S.cageFloor = cageFloor; S.tubPose = tubPose; S.tubPoint = tubPoint; S.beltPoint = beltPoint; S.sag = sag; S.stock = () => by('store').length;
    return S;
  }
  const api = { create, DT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFSim = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
