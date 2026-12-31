// Fixed-step simulation of the complete production chain. Pure JavaScript, no drawing: it runs in the browser preview and
// in Node for the automated physics checks. Every visible piece of material is an item with identity, position, velocity,
// orientation, temperature (ingots) and exactly one physical owner at any time.
// Owners of ore:   tub -> flight(A) -> hopM -> flight(A) -> belt -> flight(A) -> hopF -> flight(B) -> boot -> bucket -> flight(C) -> furnace (closed)
// Owners of ingot: mould -> flight(D) -> table -> tong -> store -> tong -> truck -> sold when the truck has left the site
'use strict';
(function (root) {
  const DS = typeof module !== 'undefined' && module.exports ? require('./design.js') : root.EFDesign;
  const SM = typeof module !== 'undefined' && module.exports ? require('./smelter.js') : root.EFSmelter;       // ALPHA 09A: the inside of the furnace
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
    function glide(o, k, target, vmax, acc, dec) {       // dec: braking, where it differs from the acceleration
      const d = target - o[k], v0 = o[k + 'V'] || 0, a = (dec || acc) * DT, up = acc * DT; let v;
      if (S.hold) v = Math.abs(v0) <= a ? 0 : v0 - Math.sign(v0) * a;
      else if (d === 0 && Math.abs(v0) <= a) v = 0;
      else if (d && v0 * Math.sign(d) < 0) v = Math.abs(v0) <= a ? 0 : v0 - Math.sign(v0) * a;       // moving away from a new target: brake first
      else { const sg = d ? Math.sign(d) : Math.sign(v0), u0 = v0 * sg, D = Math.abs(d), lo = Math.max(0, u0 - a), hi = Math.max(lo, Math.min(vmax, u0 + up));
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
    // TASK-003a: hopperSprings (charging hopper without contacts), lateralOffset (tiles: one lump of each load beside its seat), intersectingPair (tiles: two lumps that far apart), blockedOutlet (a foreign
    // body under the outlet of the hopper), ramEarly (the ram starts while the cage creeps onto the keps), pawlLate (the cradle lifts with the pawl down).
    const H = D.hoist, TP = D.tip;
    const m = S.mine = { ph: 'below', timer: 1.0, z: H.cage.zBottom, zV: 0, zA: 0, xi: 0, xiV: 0, xi2: 0, xi2V: 0, drumA: 0, sheaveA: 0, sheave2A: 0, motorA: 0, brake: 1, keps: 0, onKeps: false, tubX: TP.xCage, tubXV: 0, tilt: 0, tiltV: 0, tub: [],
      gate: 0, gateQ: 0, gateT: 1, gateBusy: false, gateLump: null, cylinder: 0, ram: TP.ram.rest, ramV: 0, ramA: 0, ramOn: false, pawl: 0, bankGate: 0, bankGateV: 0, bankGateA: 0, door: 0, loose: false, muMin: 1, gateOpen: 0, gateStarve: 0, gateOut: [] };
    // the cage hangs on its rope (z + xi); once the keps are in under it, it cannot be lower than they are
    const cageFloor = () => m.keps >= 1 && m.z > H.cage.zBank - 0.01 ? Math.max(H.cage.zBank, m.z + m.xi) : m.z + m.xi;
    function tubPose() { return { px: m.tubX + TP.tubL / 2 + 0.005, pz: cageFloor(), th: m.tilt }; }
    function tubPoint(P, lx, lz) { const c = Math.cos(P.th), s = Math.sin(P.th); return [P.px + lx * c + lz * s, D.YA, P.pz - lx * s + lz * c]; }
    // Load in the tub (TASK-003a). Every lump is a rigid body with a core sphere of radius D.LUMP. A level tub carries the eight lumps at rest in the
    // places of S.seat (tub frame: lx, ly, lz), which the sphere model below has found by letting them settle in the tub as it is built; they hold by
    // friction while the tub is hoisted and pushed. When the tilt passes the friction angle of the weakest lump the load comes loose (m.loose) and from
    // then on every lump moves as a sphere under gravity (stepOre): tub, wheel arches, chute, hopper walls, slide plate, spoon and the other lumps hold it.
    function lumpInTub(P, it) { const p = tubPoint(P, it.loc[0], it.loc[2]); p[1] += it.loc[1]; return p; }
    function loadTub() {
      m.loose = false; m.muMin = 1;
      for (let i = 0; i < TP.lumps; i++) {
        const shape = rnd(), it = { id: S.nextId++, kind: 'ore', r: D.LUMP, shape, variant: Math.floor(rnd() * 6), tint: rnd(), rot: rnd() * 6.28, w: 0, p: [0, 0, 0], v: [0, 0, 0], owner: 'tub', since: S.t, units: batch(),
          mu: 0.52 + 0.2 * rnd(), loc: S.seat[i].slice(), dyn: false, rest: false, still: 0 };
        if (F.lateralOffset && i === 0) it.loc[1] += F.lateralOffset; if (F.intersectingPair && i === 1) it.loc = [S.seat[0][0] + F.intersectingPair, S.seat[0][1], S.seat[0][2]];
        if (it.mu < m.muMin) m.muMin = it.mu; S.items.push(it); m.tub.push(it); S.created += 1;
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
      const hoistTo = (z, v, ready) => { const up = m.zV !== 0 ? m.zV > 0 : z > m.z, q = hoistAcc(up);       // (the way it moves, so that the braking does not change in the last step)
        if (S.hold && !F.brakeOpen) { if (m.zV !== 0) glide(m, 'z', z, v, q.acc, q.dec); else { m.zA = 0; m.brake = Math.min(1, m.brake + 6 * DT); } return false; }
        m.brake = Math.max(0, m.brake - 6 * DT); return m.brake > 0.02 || ready === false ? false : glide(m, 'z', z, v, q.acc, q.dec); };
      const hold = () => { m.zV = 0; m.zA = 0; m.brake = Math.min(1, m.brake + 6 * DT); };
      const wasZ = m.z;
      switch (m.ph) {
        case 'below': hold(); if (!S.hold && opt.ore && !m.tub.length) { m.timer -= DT * T; if (m.timer <= 0) { loadTub(); m.ph = 'up'; } } else if (m.tub.length) m.ph = 'up'; break;
        case 'up': if (hoistTo(C.zBank + C.overshoot, H.vmax * T)) m.ph = 'kepsIn'; break;
        case 'kepsIn': hold(); if (!S.hold) m.keps = Math.min(1, m.keps + DT * 3.5); if (m.keps >= 1) m.ph = 'seat'; break;
        case 'seat': if (hoistTo(C.zBank, 0.15)) { m.onKeps = true; m.ph = 'wait'; } break;
        // the tub leaves the cage only when the hopper has room for its load and the ram stands at the tub with the pawl on the coupling pin
        case 'wait': hold(); if (!S.hold) { const inM = S.items.filter(i => i.owner === 'hopM' || i.dest === 'M').length; if (m.tub.length === 0) m.ph = 'unseat'; else if (D.hopM.cap - inM >= m.tub.length && m.ramOn && m.pawl >= 1 && m.bankGate >= 1) m.ph = 'ramOut'; } break;
        // the ram pushes the tub onto the tippler; as long as the bank gate is not fully open the tub stops short of the leaf
        case 'ramOut': hold(); { const lim = m.bankGate >= 1 ? TP.xTip : Math.min(TP.xTip, BG.hinge[0] - BG.clear - TP.tubL / 2); if (glide(m, 'tubX', lim, RM.push * T, RM.pushAcc) && lim === TP.xTip) { m.ph = 'tip'; m.timer = 0.3; } } break;
        // the load is not tipped out while the slide plate is away: the tippler waits just below the angle at which the load comes loose
        // and the cradle is not lifted before the pawl is out of the coupling and the tub stands (F.pawlLate: the old order, for the tests)
        case 'tip': hold(); if (m.pawl > 0 && !F.pawlLate && m.tilt === 0) { m.tiltV = 0; m.tiltA = 0; break; } glide(m, 'tilt', !m.loose && m.tub.length && (m.gate > 0 || m.gateBusy) ? Math.min(TP.maxTilt, Math.max(m.tilt, Math.atan(TP.ore.slipAt * m.muMin) - 0.05)) : TP.maxTilt, 0.8 * T, 1.4); if (!m.tub.length && !S.hold) { m.timer -= DT; if (m.timer <= 0) m.ph = 'tipBack'; } break;
        case 'tipBack': hold(); if (glide(m, 'tilt', 0, 1.0 * T, 1.6)) m.ph = 'ramBack'; break;
        case 'ramBack': hold(); if (m.pawl >= 1 && glide(m, 'tubX', TP.xCage, RM.push * T, RM.pushAcc)) m.ph = 'unseat'; break;       // the ram pulls the tub back into the cage by the pawl, once the pawl has dropped
        // the cage lifts off the keps only when the pawl is out of the coupling, the ram is home and the bank gate is shut: until then it stands on the keps with the brake on
        case 'unseat': if (m.onKeps && !((m.pawl <= 0 && !m.ramOn && m.ram === RM.rest && m.bankGate <= 0) || F.ramThroughCage)) { hold(); break; } m.onKeps = false; if (hoistTo(C.zBank + C.overshoot, 0.15)) m.ph = 'kepsOut'; break;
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
      // (F.ramEarly: the old rule, by which the ram started while the cage was still creeping onto the keps; for the tests)
      const landed = m.onKeps && m.keps >= 1 && m.zV === 0 && m.z === C.zBank && m.xi === 0;
      const atBank = ((ph === 'wait' || ph === 'ramOut' || ph === 'tip' || ph === 'tipBack' || ph === 'ramBack') && ((landed && m.bankGate >= 1) || m.ram > RM.rest || m.ramOn)) || (F.ramEarly && (ph === 'seat' || ph === 'wait' || (ph === 'kepsIn' && m.brake > 0.5))) || late;
      const touch = m.tubX - TP.tubL / 2 - RM.gap;
      if (m.ramOn) { if (atBank || m.pawl > 0) { const v0 = m.ramV; m.ram = touch; m.ramV = ph === 'ramOut' || ph === 'ramBack' ? m.tubXV : 0; m.ramA = (m.ramV - v0) / DT; } else m.ramOn = false; }
      if (!m.ramOn && glide(m, 'ram', atBank ? touch : RM.rest, RM.vmax, RM.acc) && atBank) m.ramOn = true;
      // Pawl: dropped on the coupling pin while the ram is coupled, lifted for tipping; while the cradle comes down it rides on the pin, which is
      // out of its seat by the chord of its arc about the pivot.
      { const PW = RM.pawl, want = m.ramOn && atBank && ph !== 'tip' && (ph !== 'tipBack' || F.pawlLate) && !late ? 1 : 0, d = want - m.pawl, st = PW.rate * DT;
        if (!S.hold) m.pawl = Math.abs(d) <= st ? want : m.pawl + Math.sign(d) * st;
        const allowed = clamp(1 - 2 * Math.hypot(PW.pin[0], PW.pin[1]) * Math.sin(m.tilt / 2) / PW.clear, 0, 1); if (m.pawl > allowed) m.pawl = allowed; }
      // Bank gate: opens when the keps are in under the cage, closes behind the tub on its way back into the cage.
      { const nose = m.tubX + TP.tubL / 2, open = m.keps >= 1 && ((ph === 'seat' && F.ramEarly) || (ph === 'wait' && (landed || m.bankGate > 0)) || ph === 'ramOut' || ph === 'tip' || ph === 'tipBack' || (ph === 'ramBack' && !F.gateEarly && nose > BG.hinge[0] - BG.clear));
        glide(m, 'bankGate', open ? 1 : 0, BG.rate, BG.acc); }
      // lumps in the tub: rigid with the tub until the tilt overcomes the friction of the weakest lump, then every lump is on its own (stepOre)
      const P = tubPose();
      if (m.tub.length && !m.loose && Math.tan(m.tilt) > TP.ore.slipAt * m.muMin) { m.loose = true; for (const it of m.tub) it.dyn = true; }
      if (!m.loose) for (const it of m.tub) { const prev = it.p; it.p = lumpInTub(P, it); it.v = [(it.p[0] - prev[0]) / DT, 0, (it.p[2] - prev[2]) / DT]; }
      for (const it of m.tub.slice()) if (it.owner !== 'tub') m.tub.splice(m.tub.indexOf(it), 1);       // (a lump the fault duplicateLoad has kept for one step)
      // Slide gate under the hopper: one lump per opening, at irregular intervals, only when the way is free and the heap is at rest. The plate opens
      // under the lump that lies at rest on it furthest down the spoon (gateLump), stays open until that lump has fallen out and has left the path of the
      // plate, and then closes; it never pushes a lump. A single plate under a heap cannot let out one lump and hold the rest, so the model does that for
      // the plate: while the plate is away the other lumps of the hopper are still carried at the level of the plate (they move and settle as before
      // but do not follow through the outlet). The spoon runs only 0.11 under the plate, so the lump that is let out can be caught under lumps that
      // lie in front of it: a lump that stands in the path of the plate lets the carried lump it touches in front follow it out (gateOut holds all of
      // them), as long as the charging hopper has room for it; the plate opens only when there is room for one such follower too. See DESIGN_DECISIONS, 'slide gate'.
      const hl = hop.M.list, bl = S.belt, GT = D.hopM.gate, gl = m.gateLump, rate = GT.rate * DT, x0 = D.planes.A.segs[1][0] + 0.01;       // x0: a lump behind it would lodge between spoon and hopper wall
      const transit = S.items.filter(i => i.dest === 'F').length + hop.F.list.length - smelter.called();       // (the lump the feed gate is letting out makes room)
      if (!m.gateBusy) {
        m.gateQ = Math.max(0, m.gateQ - DT * 5); if (!S.hold) m.gateT -= DT * T;
        const clear = !S.items.some(i => (i.owner === 'belt' && i.s < 0.45) || (i.owner === 'flight' && i.dest === 'F' && i.p[0] < D.belt.T0[0] + 0.5));
        if (!S.hold && !F.gateShut && m.gateT <= 0 && m.gate === 0 && !m.gateOut.length && bl.v > 0.9 * D.belt.speed[opt.speed] && clear && transit + 1 < D.hopF.cap && hl.length && hl.every(i => i.rest) && !(ph === 'tip' && m.tub.length) && !S.items.some(i => i.dyn && (i.owner === 'tub' || i.dest === 'M'))) {
          const zc = D.hopM.z0 + GT.z[1] + D.LUMP + 0.002; let L = null;
          for (const it of hl) if (it.p[2] <= zc && it.p[0] >= x0 && (!L || it.p[0] > L.p[0] + 1e-9)) L = it;
          if (L) { m.gateBusy = true; m.gateLump = L; m.gateOut = [L]; m.gateOpen = 0; m.gateStarve = 0; L.block = 0; } else if (hl.some(i => i.p[0] >= x0)) m.gateStarve += DT;       // (lumps behind x0 are dead stock: see x0)
        }
      } else {
        m.gateQ = Math.min(1, m.gateQ + DT * 5); if (m.gate >= 1 && !S.hold) m.gateOpen += DT;
        if (gl.owner !== 'hopM') { m.gateBusy = false; m.gateT = 0.8 * (0.55 + 0.9 * rnd()); }       // it has left the hopper: the next opening is timed from here
      }
      // lumps that have left the path of the plate; a lump that stands or creeps in it (slower than 0.1: a falling lump is faster after two steps) takes
      // the carried lump in front along, or, if none is in front, one that props it
      const inPath = q => !(q.p[0] - q.r >= D.hopM.c[0] + GT.x[1] + 0.005 || q.p[2] + q.r <= D.hopM.z0 + GT.z[0] - 0.005 || q.owner === 'spill' || q.owner === 'belt');
      if (m.gate >= 1) for (const q of m.gateOut.slice()) { if (Math.hypot(q.v[0], q.v[1], q.v[2]) < 0.1 && inPath(q)) q.block++; else q.block = 0;
        if (q.block > 30) q.shaken = true;       // the knocker of the gate: a lump that hangs on friction alone is shaken loose, it slides on what it touches without friction until it is out
        if (q.block > 30 && transit + m.gateOut.filter(i => i.owner === 'hopM').length < D.hopF.cap) { let o = null; for (const from of [q.p[0] - 0.01, x0]) { if (o) break; for (const it of hl) if (m.gateOut.indexOf(it) < 0 && it.p[0] >= from && it.p[0] >= x0 && Math.hypot(it.p[0] - q.p[0], it.p[1] - q.p[1], it.p[2] - q.p[2]) < it.r + q.r + 1e-3 && (!o || it.p[0] > o.p[0])) o = it; }       // first one in front of it, else one that props it from behind or from the side
          if (o) { o.block = 0; m.gateOut.push(o); wake(o); q.block = 0; ev('gateFollow', { id: o.id, behind: q.id }); } } }
      if (!m.gateBusy) { m.gateOut = m.gateOut.filter(q => inPath(q) || (q.shaken = false)); if (!m.gateOut.length) m.gateLump = null; else if (m.gateOut.indexOf(m.gateLump) < 0) m.gateLump = m.gateOut[0]; }
      if (F.gateCut) m.gate = m.gateQ; else if (S.hold) { /* the plate stands */ } else if (m.gateBusy) m.gate = Math.min(1, m.gate + rate); else if (!m.gateOut.length) m.gate = Math.max(0, m.gate - rate);
    }
    // Parts of the mine that are moved by the ore: they are set after the ore has moved in this step.
    function stepMineLate() {
      // End door of the tub: it hangs plumb from its hinge when the tub tips (angle against the tub = tilt); ore that leaves pushes it further
      // (the plate lies on the lump, or its lower edge rides on it); when nothing holds it, it falls back at the rate of tip.door.
      const P = tubPose(), c = Math.cos(P.th), s = Math.sin(P.th), DO = TP.door, len = DO.len; let need = m.tilt;
      const push = it => { const dx = it.p[0] - P.px, dzw = it.p[2] - P.pz, lx = dx * c - dzw * s - DO.hinge[0], lz = DO.hinge[1] - (dx * s + dzw * c), rho = Math.hypot(lx, lz), r = it.r + (DO.thick || 0);       // the lump meets the inner face of the plate, which lies DO.thick inside the hinge line
        if (rho >= len + r || rho <= r) return; const a = Math.atan2(lx, lz) + (rho * rho - r * r <= len * len ? Math.asin(r / rho) : Math.acos((len * len + rho * rho - r * r) / (2 * len * rho))); if (a > need) need = a; };
      if (!F.doorStuck) { for (const it of m.tub) push(it); for (const it of S.items) if (it.owner === 'flight' && it.dest === 'M' && it.p[0] < P.px + 0.6) push(it); }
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
    // An ingot on its way from the mould chain to the roller table is a turning body with its real cross-section (ALPHA 09A, K-052: before, its centre was a round proxy and a corner went up to
    // 0.03 tiles into the steel). Its four corners are pushed out of slide plate, table and side guard; each push also turns it, as a push at a corner does. Friction acts at the corner.
    // Faults for the tests: levelSlide, centreContact (the two older ways).
    const ingotCorners = [[-0.5 * D.ING.taper * D.ING.ly, -D.ING.h / 2], [0.5 * D.ING.taper * D.ING.ly, -D.ING.h / 2], [-D.ING.ly / 2, D.ING.h / 2], [D.ING.ly / 2, D.ING.h / 2]], INERTIA = (D.ING.ly ** 2 + D.ING.h ** 2) / 12, SUB = 3;
    function stepIngot(it, segs) {
      const h = DT / SUB, v0 = [it.v[1], it.v[2]]; let hit = false;
      for (let n = 0; n < SUB; n++) {
        const lag = tb.v > 1e-6 && Math.abs(Math.sin(it.ang)) > 1e-3 ? Math.abs(it.v[1]) / Math.hypot(it.v[1], tb.v) : 1;       // while only its edge touches, the rollers slip under it: friction points against the whole slip and across the table only this share is left (so it cannot stay hanging in the knee)
        const y0 = it.p[1], z0 = it.p[2], a0 = it.ang; it.v[2] -= G * h; let y = y0 + it.v[1] * h, z = z0 + it.v[2] * h, a = a0 + it.angV * h; const c0 = Math.cos(a0), s0 = Math.sin(a0), J = new Array(12).fill(0), T = new Array(12).fill(0);
        for (let k = 0; k < 24; k++) { let deep = 0;
          for (let q = 0; q < 4; q++) for (let g = 0; g < 3; g++) {
            const C = ingotCorners[q], sg = segs[g], c = Math.cos(a), s = Math.sin(a), ry = C[0] * c + C[1] * s, rz = -C[0] * s + C[1] * c, cy = y + ry, cz = z + rz; if (g < 2 ? cy < sg[0] || cy > sg[2] : cz > sg[3]) continue;
            const l = Math.hypot(sg[2] - sg[0], sg[3] - sg[1]), ny = g < 2 ? -(sg[3] - sg[1]) / l : -1, nz = g < 2 ? (sg[2] - sg[0]) / l : 0, d = (cy - sg[0]) * ny + (cz - sg[1]) * nz; if (d >= 0 || d < -0.06) continue; if (-d > deep) deep = -d;
            const push = (uy, uz, m) => { const t = rz * uy - ry * uz, w = 1 + t * t / INERTIA; y += uy * m / w; z += uz * m / w; a += t * m / w / INERTIA; return m / w; };       // moves the corner by m along (uy, uz): the body shifts and turns
            const i = q * 3 + g; J[i] += push(ny, nz, -d); hit = true;
            const oy = y0 + C[0] * c0 + C[1] * s0, oz = z0 - C[0] * s0 + C[1] * c0, cc = Math.cos(a), ss = Math.sin(a), ty = nz, tz = -ny, slip = (y + C[0] * cc + C[1] * ss - oy) * ty + (z - C[0] * ss + C[1] * cc - oz) * tz, tt = rz * ty - ry * tz, w = 1 + tt * tt / INERTIA, most = sg[4] * J[i] * (g === 1 ? lag : 1), f = clamp(T[i] - slip / w, -most, most); push(ty, tz, (f - T[i]) * w); T[i] = f; }
          if (deep < 1e-6) break; }
        it.p[1] = y; it.p[2] = z; it.ang = a; it.v[1] = (y - y0) / h; it.v[2] = (z - z0) / h; it.angV = (a - a0) / h; }
      const j = Math.hypot(it.v[1] - v0[0], it.v[2] - v0[1] + G * DT); if (j > 0.5) ev('impact', { id: it.id, p: it.p.slice(), j });
      const flat = Math.round(it.ang / Math.PI) * Math.PI;
      it.still = hit && Math.hypot(it.v[1], it.v[2]) < 0.04 && Math.abs(it.angV) < 0.05 && Math.abs(it.ang - flat) < 1e-3 && it.p[2] < D.table.z + D.ING.h / 2 + 0.002 ? (it.still || 0) + DT : 0;
      if (it.still > 0.1) { it.v = [0, 0, 0]; it.angV = 0; it.ang = flat; it.p[2] = D.table.z + D.ING.h / 2; it.vx = 0; own(it, 'table'); return; }
      if (it.p[2] < it.cr - 0.6) { S.spilled++; ev('spill', { id: it.id, p: it.p.slice() }); it.v = [0, 0, 0]; own(it, 'spill'); }
    }
    function stepFlight(it) {
      if (it.dyn || it.inF) return;       // moved by stepOre, or by the charging hopper it is about to land in (smelter.js)
      const P = D.planes[it.plane], ui = P.axis === 'x' ? 0 : 1, z0 = it.p[2]; if (it.kind === 'ingot' && !F.levelSlide && !F.centreContact) return stepIngot(it, P.segs);
      it.v[2] -= G * DT; it.p[ui] += it.v[ui] * DT; it.p[2] += it.v[2] * DT; it.rot += it.w * DT; if (it.plane === 'B') { it.v[0] += ((D.planes.B.x - it.p[0]) * 4 - it.v[0]) * Math.min(1, 12 * DT); it.p[0] += it.v[0] * DT; }       // the cheeks of the feed chute lead it from its place in the gate to the middle of the elevator boot
      const hit = collide(it, P.segs, ui);
      if (it.kind === 'ore') {
        if (it.plane === 'A') {
          const B = D.belt, rx = it.p[0] - B.T0[0], rz = it.p[2] - B.T0[1], s = rx * B.t[0] + rz * B.t[1], h = rx * B.n[0] + rz * B.n[1] - it.r, vn = it.v[0] * B.n[0] + it.v[2] * B.n[1];
          if (it.dest === 'F' && s >= -0.03 && s <= B.len && h - sag(Math.max(0, s)) <= 0 && h - vn * DT > -0.012 && vn < 0) {       // it must arrive from above; a lump already below the belt line beside the head pulley is not picked up again       // contact with the belt where it really is, sag included
            it.s = s; it.sv = it.v[0] * B.t[0] + it.v[2] * B.t[1]; it.h = 0; it.hv = vn < -0.35 ? -0.25 * vn : 0; own(it, 'belt'); return; }
          if (it.dest === 'F' && it.p[2] < D.hopF.open.z + 2 * it.r + 0.02 && it.p[0] >= D.hopF.open.x[0] && it.p[0] <= D.hopF.open.x[1] + 0.04 && !F.hopperSprings) { it.inF = S.n; return; }
          for (const k of ['M', 'F']) { const o = D['hop' + k].open; if (z0 > o.z && it.p[2] <= o.z && it.p[0] >= o.x[0] && it.p[0] <= o.x[1]) { it.dest = null; it.rest = false; hop[k].list.push(it); own(it, 'hop' + k); return; } }
        } else if (it.plane === 'B') {
          for (const o of S.items) if (o !== it && o.p[1] < it.p[1] && (o.owner === 'boot' || (o.owner === 'flight' && o.plane === 'B'))) {       // it stops against the lump that still waits for its bucket (elevator held)
            const dx = it.p[0] - o.p[0], dy = it.p[1] - o.p[1], dz = it.p[2] - o.p[2], l = Math.hypot(dy, dz), gap = l - Math.sqrt((it.r + o.r) ** 2 - dx * dx); if (gap >= 0) continue;       // (the cheeks of the chute keep both in the plane)
            const vn = Math.min(0, ((it.v[1] - o.v[1]) * dy + (it.v[2] - o.v[2]) * dz) / l); it.p[1] -= gap * dy / l; it.p[2] -= gap * dz / l; it.v[1] -= vn * dy / l; it.v[2] -= vn * dz / l; }
          it.still = hit && Math.hypot(it.v[1], it.v[2]) < 0.04 && it.p[1] < D.elev.y + 0.12 && !by('boot').length ? (it.still || 0) + DT : 0;       // (behind a lump in the boot it waits on the plate and slides on when that one is taken)
          if (it.still > 0.12) { it.v = [0, 0, 0]; it.w = 0; own(it, 'boot'); return; }
        } else if (it.plane === 'C') {
          if (it.p[0] >= D.hatch.x - 0.02) { ev('hatch', { id: it.id, door: fu.door, p: it.p.slice() }); own(it, 'furnace'); S.items.splice(S.items.indexOf(it), 1); fu.solid += 1; S.charged += 1; smelter.take(it); return; }
        }
      } else {
        it.ang += it.angV * DT;
        // TASK-003a: an ingot in contact lies ON what carries it. On the inclined slide plate it takes the slope of the plate (before, it slid down the plate
        // lying level, its lower edge up to 0.05 tiles inside the plate); on the table it lies flat, and it swings level while it passes the knee
        // between the two. The collision proxy is its half thickness, so the face touches.
        if (hit) { const sl = P.segs[0], hl = D.ING.ly / 2, on = F.levelSlide || it.p[1] < sl[0] ? 0 : Math.atan2(sl[1] - sl[3], sl[2] - sl[0]) * clamp((sl[2] + hl - it.p[1]) / (2 * hl), 0, 1), flat = Math.round((it.ang - on) / Math.PI) * Math.PI + on; it.angV = 0; it.ang += (flat - it.ang) * Math.min(1, (F.levelSlide ? 14 : 60) * DT); }
        it.still = hit && Math.hypot(it.v[1], it.v[2]) < 0.04 && it.p[2] < D.table.z + 0.075 ? (it.still || 0) + DT : 0;
        if (it.still > 0.1) { it.v = [0, 0, 0]; it.ang = Math.round(it.ang / Math.PI) * Math.PI; it.p[2] = D.table.z + D.ING.h / 2; it.vx = 0; own(it, 'table'); return; }
      }
      if (it.p[2] < (it.cr || it.r) - 0.6 || (it.p[2] < (it.cr || it.r) + 0.001 && it.kind === 'ore')) { S.spilled++; ev('spill', { id: it.id, p: it.p.slice() }); it.v = [0, 0, 0]; own(it, 'spill'); }
    }
    // ------------------------------------------------------------------ hoppers: the lists of their lumps. Mine: stepOre; furnace: smelter.stepHopper (ALPHA 09A, before: springs)
    const hop = S.hop = { M: { list: [], d: D.hopM }, F: { list: [], d: D.hopF } };
    // ------------------------------------------------------------------ ore as spheres (TASK-003a): tub -> chute -> hopper -> slide gate -> spoon -> belt
    // One model for the whole way: each lump is a sphere (centre it.p, radius it.r) that gravity moves and that nothing may enter. Every step (the one
    // clock of 1/120 s) the free lumps are moved and then pushed out of everything they would enter, repeatedly, until the deepest remaining overlap is
    // below ORE.eps; friction is Coulomb friction on the way each lump has slid over what it touches in this step (sliding rock: a lump does not roll).
    // What holds the ore: the tub as built (floor, walls, wheel arches; moving with the tub), the fixed plates (chute, hopper walls, spoon; polygons), the
    // slide plate (moving), lumps at rest and lumps on the belt (as spheres that do not give way).  it.dyn: the lump is moved here;  it.rest: it has come
    // to rest and stands until something touches it or its support leaves;  it.pin: held while the slide plate is open (see the gate).
    // S.ore: { worst: deepest overlap left after a step, iters: most repetitions needed, seatSteps }.  S.oreSolids(): the same solids for the monitors.
    const ORE = S.ore = { eps: 2e-8, max: 150, restEps: 2e-7, restSpeed: 0.01, restSteps: 18, over: 1.5, sweep: 5e-4, worst: 0, iters: 0, total: 0, polish: 0, woken: 0, steps: 0, seatSteps: 0 }, CH = TP.chute, BD = TP.body, HM = D.hopM, SP = HM.spoon;
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    function poly(name, V, mu) { const n = cross(sub3(V[1], V[0]), sub3(V[2], V[0])), l = Math.hypot(n[0], n[1], n[2]), N = [n[0] / l, n[1] / l, n[2] / l], E = [], M = [], lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < V.length; i++) { const e = sub3(V[(i + 1) % V.length], V[i]); E.push([e[0], e[1], e[2], dot(e, e)]); M.push(cross(N, e)); for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], V[i][a]); hi[a] = Math.max(hi[a], V[i][a]); } }
      return { name, V, n: N, E, M, lo, hi, mu }; }
    // nearest point of a flat convex plate to p. On the rim of the plate the result says so: q.e is the direction of the edge it lies on, q.corner a corner.
    // The result stands in NP (place x, y, z, direction of the edge), the kind of point is returned: 0 on the face, 1 on an edge, 2 on a corner, 3 centre
    // inside the solid. One small array of numbers is used again and again, because this runs many thousand times a second.
    const NP = new Float64Array(6);
    // length of a vector with exactly the digits of Math.hypot (largest part taken out, sum of squares with carry), but without the slow call
    const hyp3 = (x, y, z) => { x = Math.abs(x); y = Math.abs(y); z = Math.abs(z); const m = x > y ? (x > z ? x : z) : (y > z ? y : z); if (m === 0) return 0; const a = x / m, b = y / m, c = z / m, s1 = a * a, b2 = b * b, s2 = s1 + b2, k = (s2 - s1) - b2; return Math.sqrt(s2 + (c * c - k)) * m; };
    const within = (x, y, z, R) => { const d2 = x * x + y * y + z * z, R2 = R * R; return d2 > R2 * 1.0000000001 ? false : d2 < R2 * 0.9999999999 ? true : hyp3(x, y, z) < R; };       // hyp3(x, y, z) < R
    const apart3 = (a, b, R) => within(a[0] - b[0], a[1] - b[1], a[2] - b[2], R);
    function polyNear(Q, px, py, pz) { const V = Q.V, n = Q.n, a0 = V[0], d = (px - a0[0]) * n[0] + (py - a0[1]) * n[1] + (pz - a0[2]) * n[2], qx = px - d * n[0], qy = py - d * n[1], qz = pz - d * n[2]; let inside = true;
      for (let i = 0; i < V.length; i++) { const a = V[i], mm = Q.M[i]; if ((qx - a[0]) * mm[0] + (qy - a[1]) * mm[1] + (qz - a[2]) * mm[2] < 0) { inside = false; break; } }
      if (inside) { NP[0] = qx; NP[1] = qy; NP[2] = qz; return 0; } let bd = Infinity, bi = 0, bt = 0;
      for (let i = 0; i < V.length; i++) { const a = V[i], e = Q.E[i], t = clamp(((px - a[0]) * e[0] + (py - a[1]) * e[1] + (pz - a[2]) * e[2]) / e[3], 0, 1), cx = a[0] + e[0] * t, cy = a[1] + e[1] * t, cz = a[2] + e[2] * t, dd = (px - cx) * (px - cx) + (py - cy) * (py - cy) + (pz - cz) * (pz - cz);
        if (dd < bd) { bd = dd; bi = i; bt = t; NP[0] = cx; NP[1] = cy; NP[2] = cz; } }
      if (bt > 0 && bt < 1) { const e = Q.E[bi], l = Math.sqrt(e[3]); NP[3] = e[0] / l; NP[4] = e[1] / l; NP[5] = e[2] / l; return 1; } return 2; }
    const fixed = [], fixedBoxes = [], tubBoxes = [];
    { const YA = D.YA, sg = D.planes.A.segs, c0 = sg[0], zf = (q, x) => q[1] + (x - q[0]) * (q[3] - q[1]) / (q[2] - q[0]);
      fixed.push(poly('tippler chute', [[c0[0], YA - CH.half, c0[1]], [c0[2], YA - CH.half, c0[3]], [c0[2], YA + CH.half, c0[3]], [c0[0], YA + CH.half, c0[1]]], c0[4]));
      [-1, 1].forEach((u, k) => { const y = YA + u * CH.half, h = CH.cheek[k]; fixed.push(poly('chute cheek', [[CH.x0, y, zf(c0, CH.x0)], [c0[2], y, c0[3]], [c0[2], y, c0[3] + h], [CH.x0, y, zf(c0, CH.x0) + h]], c0[4])); });
      const hc = HM.c, hb = z => HM.h0 + (HM.h1 - HM.h0) * (z - HM.z0) / (HM.z1 - HM.z0), cn = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      ['-y', '+x', '+y', '-x'].forEach((nm, i) => { const j = (i + 1) % 4, zc = HM.z0 + HM.lip + (i === 1 ? HM.mouth : 0), b = hb(zc);
        fixed.push(poly('hopper wall ' + nm, [[hc[0] + cn[i][0] * b, hc[1] + cn[i][1] * b, zc], [hc[0] + cn[j][0] * b, hc[1] + cn[j][1] * b, zc], [hc[0] + cn[j][0] * HM.h1, hc[1] + cn[j][1] * HM.h1, HM.z1], [hc[0] + cn[i][0] * HM.h1, hc[1] + cn[i][1] * HM.h1, HM.z1]], HM.mu)); });
      { const L = HM.liner, a = hb(L.z), b = hb(L.top); fixed.push(poly('hopper guide plate', [[L.x, hc[1] - a, L.z], [L.x, hc[1] + a, L.z], [L.x1, hc[1] + b, L.top], [L.x1, hc[1] - b, L.top]], HM.mu)); }
      const s1 = sg[1], sl = (s1[3] - s1[1]) / (s1[2] - s1[0]);
      fixed.push(poly('loading spoon', [[s1[0], YA - SP.half, s1[1]], [s1[2], YA - SP.half, s1[3]], [s1[2], YA + SP.half, s1[3]], [s1[0], YA + SP.half, s1[1]]], s1[4]));
      [-1, 1].forEach((u, k) => { const y = YA + u * SP.half, h = SP.cheek[k], xs = Math.max(s1[0], s1[0] + (SP.cap - s1[1]) / sl), xk = s1[0] + (SP.cap - h - s1[1]) / sl, V = [[xs, y, zf(s1, xs)], [s1[2], y, s1[3]], [s1[2], y, Math.min(SP.cap, s1[3] + h)]];
        if (xk > xs && xk < s1[2]) V.push([xk, y, SP.cap]); else V.push([xs, y, Math.min(SP.cap, zf(s1, xs) + h)]); fixed.push(poly('spoon cheek', V, s1[4])); });
      fixedBoxes.push({ name: 'spoon back plate', lo: [s1[0] - SP.back[0], YA - SP.back[1], s1[1] - SP.back[2]], hi: [s1[0], YA + SP.back[1], SP.cap], mu: s1[4] });
      // the tub in its own frame (lx along the tub, ly across, lz above the rails)
      const x0 = -0.005 - TP.tubL, x1 = -0.005 - BD.lip, w = TP.tubW / 2;
      tubBoxes.push({ name: 'tub floor', lo: [x0, -w, TP.floor - BD.floorT], hi: [x1, w, TP.floor] }, { name: 'tub side wall (far)', lo: [x0, -w, TP.floor], hi: [x1, -w + BD.side, TP.tubH] }, { name: 'tub side wall (near)', lo: [x0, w - BD.side, TP.floor], hi: [x1, w, TP.tubH] },
        { name: 'tub rear wall', lo: [x0, -w + BD.side, TP.floor], hi: [x0 + BD.rear, w - BD.side, TP.tubH] });
      for (const ax of BD.arch.lx) for (const u of [-1, 1]) tubBoxes.push({ name: 'tub wheel arch', lo: [-0.005 + ax - BD.arch.half[0], u * BD.arch.y - BD.arch.half[1], TP.floor], hi: [-0.005 + ax + BD.arch.half[0], u * BD.arch.y + BD.arch.half[1], BD.arch.top] }); }
    const doorBox = { name: 'tub end door (shut)', lo: [-0.005 - BD.door, -TP.tubW / 2 + 0.003, TP.tubH - TP.door.len], hi: [-0.005, TP.tubW / 2 - 0.003, TP.tubH] };
    const plateBox = g => { const GT = HM.gate, o = GT.stroke * g; return { name: 'slide plate', lo: [HM.c[0] + GT.x[0], HM.c[1] + GT.y[0] - 0.23 - o, HM.z0 + GT.z[0]], hi: [HM.c[0] + GT.x[1], HM.c[1] + GT.y[1] - o, HM.z0 + GT.z[1]], mu: HM.mu }; };       // plate and its tail in the guide
    const blockBox = { name: 'foreign body under the outlet (fault)', lo: [HM.c[0] - 0.15, HM.c[1] - 0.15, HM.z0 - 0.05], hi: [HM.c[0] + 0.15, HM.c[1] + 0.15, HM.z0 - 0.04], mu: 0.3 };
    S.oreSolids = () => ({ fixed, fixedBoxes: F.blockedOutlet ? fixedBoxes.concat([blockBox]) : fixedBoxes, tubBoxes, doorBox, plate: plateBox(m.gate) });
    function wake(it) { if (it.rest) { it.rest = false; it.woke = true; } it.still = 0; support.delete(it); }
    // what a lump touches when it comes to rest, with the places at that moment: it wakes as soon as one of them has moved or gone, however slowly
    const support = new WeakMap();       // lump at rest -> the lumps it lies on and where they were (kept beside the lumps: their state stays plain data that can be written out)
    const bed = (it, all) => all.filter(o => o !== it && Math.hypot(it.p[0] - o.p[0], it.p[1] - o.p[1], it.p[2] - o.p[2]) < it.r + o.r + 1e-3).map(o => [o, o.p[0], o.p[1], o.p[2]]);
    const bedGone = it => support.has(it) && support.get(it).some(([o, x, y, z]) => !o.dyn || Math.abs(o.p[0] - x) + Math.abs(o.p[1] - y) + Math.abs(o.p[2] - z) > 2e-4);
    // nearest point of a box to p (lo, hi); a centre inside the box is taken to the nearest face. Like polyNear it says when the point lies on an edge
    // (q.e: direction of the edge) or on a corner: a lump tips freely over an edge and rubs only along it, and a corner does not rub at all.
    function boxNear(lo, hi, x, y, z) { const a = clamp(x, lo[0], hi[0]), b = clamp(y, lo[1], hi[1]), c = clamp(z, lo[2], hi[2]), i = a !== x ? 1 : 0, j = b !== y ? 1 : 0, k = c !== z ? 1 : 0; NP[0] = a; NP[1] = b; NP[2] = c;
      const n = i + j + k; if (n === 3) return 2; if (n === 2) { NP[3] = i ? 0 : 1; NP[4] = j ? 0 : 1; NP[5] = k ? 0 : 1; return 1; } if (n === 1) return 0;
      let ax = 0, best = Infinity, to = 0; if (x - lo[0] < best) { best = x - lo[0]; ax = 0; to = lo[0]; } if (hi[0] - x < best) { best = hi[0] - x; ax = 0; to = hi[0]; } if (y - lo[1] < best) { best = y - lo[1]; ax = 1; to = lo[1]; } if (hi[1] - y < best) { best = hi[1] - y; ax = 1; to = hi[1]; } if (z - lo[2] < best) { best = z - lo[2]; ax = 2; to = lo[2]; } if (hi[2] - z < best) { best = hi[2] - z; ax = 2; to = hi[2]; }
      NP[ax] = to; return 3; }
    // working numbers of relax(): places X and places at the start of the step F of the free lumps (three each), radius, friction, hardest push. Kept side by side in plain
    // number arrays: the lumps themselves carry many different fields, and reading those hundreds of times per step cost more than the arithmetic.
    let CAP = 0, X, F0, RR, MU, JN; const room = n => { if (n <= CAP) return; CAP = Math.max(32, 2 * n); X = new Float64Array(3 * CAP); F0 = new Float64Array(3 * CAP); RR = new Float64Array(CAP); MU = new Float64Array(CAP); JN = new Float64Array(CAP); };
    const TS = [0, 0, 0], NONE = [];
    // push lump i out along NP -> its centre (or the other way when the centre is inside the solid), then take away the way it has slid, up to friction x depth.
    // (dx, dy, dz) is the way of the touched point in this step; over: push a little further, no friction; free: no friction
    function hit(i, kind, mu, dx, dy, dz, over, free) { const k = 3 * i, r = RR[i]; let nx = X[k] - NP[0], ny = X[k + 1] - NP[1], nz = X[k + 2] - NP[2], pen; const d2 = nx * nx + ny * ny + nz * nz; if (kind !== 3 && d2 > r * r * 1.0000000001) return 0; const d = hyp3(nx, ny, nz);
      if (kind === 3) { if (d < 1e-12) return 0; nx = -nx / d; ny = -ny / d; nz = -nz / d; pen = r + d; } else { if (d >= r || d < 1e-12) return 0; nx /= d; ny /= d; nz /= d; pen = r - d; }
      if (over) { const w = over * pen + 1e-7; X[k] += nx * w; X[k + 1] += ny * w; X[k + 2] += nz * w; return pen; }
      const x = X[k] + nx * pen, y = X[k + 1] + ny * pen, z = X[k + 2] + nz * pen; X[k] = x; X[k + 1] = y; X[k + 2] = z; if (pen > JN[i]) JN[i] = pen; if (free || kind === 2) return pen;
      let tx = x - F0[k] - dx, ty = y - F0[k + 1] - dy, tz = z - F0[k + 2] - dz; if (kind === 1) { const te = tx * NP[3] + ty * NP[4] + tz * NP[5]; tx = te * NP[3]; ty = te * NP[4]; tz = te * NP[5]; }
      const tn = tx * nx + ty * ny + tz * nz; tx -= tn * nx; ty -= tn * ny; tz -= tn * nz; const lim = mu * pen, t2 = tx * tx + ty * ty + tz * tz; let w = 1; if (t2 < 1.01e-30 || t2 > lim * lim * 0.9999999999) { const tl = hyp3(tx, ty, tz); if (!(tl > 1e-15)) return pen; if (tl > lim) w = lim / tl; }
      X[k] = x - tx * w; X[k + 1] = y - ty * w; X[k + 2] = z - tz * w; return pen; }
    // One step of the free lumps A. env: { P, P0: pose of the tub now and one step ago (null: no tub), door: the shut door holds, plate, plate0, fixed: true,
    // still: lumps that do not give way }.
    function relax(A, env) {
      const P = env.P, P0 = env.P0, c = P ? Math.cos(P.th) : 1, s = P ? Math.sin(P.th) : 0, c0 = P0 ? Math.cos(P0.th) : 1, s0 = P0 ? Math.sin(P0.th) : 0, eps = env.eps || ORE.eps, over = env.over || 0, still = env.still || NONE, boxes = env.boxes || NONE, max = env.max || ORE.max;
      const tb = env.door ? tubBoxes.concat([doorBox]) : tubBoxes, nA = A.length, FX = env.fixed === true ? fixed : env.fixed, RD = env.round || NONE, ML = env.ml; let it2 = 0, err = 0; room(nA);       // (ALPHA 09A: fixed may be another list of plates, round: surfaces of revolution, ml: friction between the lumps)
      // What can be touched in this step is listed once: a lump moves less than 'reach' while it is pushed out. A lump that touched nothing and has not
      // been moved since is left out until a neighbour moves it: looking at it again would give the same (act).
      const reach = 0.03, PI = [], PJ = [], PR = [], PM = [], PF = [], NS = new Array(nA), NB = new Array(nA), NR = new Array(nA), act = new Uint8Array(nA).fill(1), inTub = new Uint8Array(nA), free = new Uint8Array(nA), jn0 = new Array(nA);
      for (let i = 0; i < nA; i++) { const a = A[i], p = a.p, k = 3 * i; X[k] = p[0]; X[k + 1] = p[1]; X[k + 2] = p[2]; F0[k] = a.q[0]; F0[k + 1] = a.q[1]; F0[k + 2] = a.q[2]; RR[i] = a.r; MU[i] = a.mu; JN[i] = jn0[i] = a.jn; inTub[i] = P && (a.owner === 'tub' || a.dest === 'M' || !a.owner) ? 1 : 0; free[i] = env.smooth || a.shaken ? 1 : 0; }
      for (let i = 0; i < nA; i++) { const a = A[i], k = 3 * i, x = X[k], y = X[k + 1], z = X[k + 2], r = a.r, g = r + 0.05, hm = a.owner === 'hopM';
        const ns = still.filter(o => within(x - o.p[0], y - o.p[1], z - o.p[2], r + o.r + reach)); if (ns.length) { const l = NS[i] = new Float64Array(9 * ns.length); ns.forEach((o, n) => { const w = o.d || TS; l.set([o.p[0], o.p[1], o.p[2], o.r, ML !== undefined ? ML : hm || o.owner === 'hopM' ? HM.muLump : TP.ore.lump, w[0], w[1], w[2], (r + o.r) * (r + o.r)], 9 * n); }); } else NS[i] = null;
        NB[i] = env.fixed ? (a.bx || boxes).filter(b => x > b.lo[0] - r - reach && x < b.hi[0] + r + reach && y > b.lo[1] - r - reach && y < b.hi[1] + r + reach && z > b.lo[2] - r - reach && z < b.hi[2] + r + reach) : NONE;
        NR[i] = FX ? FX.filter(Q => x > Q.lo[0] - g && x < Q.hi[0] + g && y > Q.lo[1] - g && y < Q.hi[1] + g && z > Q.lo[2] - g && z < Q.hi[2] + g) : NONE;       // the plates within reach in this step
        for (let j = i + 1; j < nA; j++) { const b = A[j]; if (within(x - X[3 * j], y - X[3 * j + 1], z - X[3 * j + 2], r + b.r + 2 * reach)) { PI.push(i); PJ.push(j); PR.push(r + b.r); PM.push(ML !== undefined ? ML : hm || b.owner === 'hopM' ? HM.muLump : TP.ore.lump); PF.push(over || a.shaken || b.shaken ? 1 : 0); } } }
      const nP = PI.length;
      for (; it2 < max; it2++) { err = 0;
        for (let i = 0; i < nA; i++) { if (!act[i]) continue; const k = 3 * i, r = RR[i], fr = free[i]; let top = 0;
          if (inTub[i] && X[k] < P.px + 0.25 && X[k] > P.px - 0.75) { const dx = X[k] - P.px, dz = X[k + 2] - P.pz, lx = dx * c - dz * s, ly = X[k + 1] - D.YA, lz = dx * s + dz * c;       // (the place in the tub is that at the start of this pass, as for all its walls)
            if (lz < TP.tubH + r && lz > -r) for (let q = 0; q < tb.length; q++) { const b = tb[q], kind = boxNear(b.lo, b.hi, lx, ly, lz); if (kind !== 3 && !within(NP[0] - lx, NP[1] - ly, NP[2] - lz, r)) continue;
              const qx = NP[0], qz = NP[2]; NP[0] = P.px + qx * c + qz * s; NP[1] = D.YA + NP[1]; NP[2] = P.pz - qx * s + qz * c; if (kind === 1) { const ex = NP[3], ez = NP[5]; NP[3] = ex * c + ez * s; NP[5] = -ex * s + ez * c; } const e = hit(i, kind, b.mu === undefined ? MU[i] : b.mu, NP[0] - (P0.px + qx * c0 + qz * s0), 0, NP[2] - (P0.pz - qx * s0 + qz * c0), over, fr); if (e > top) top = e; } }
          const near = NR[i], nb = NB[i], ns = NS[i];
          for (let q = 0; q < near.length; q++) { const Q = near[q], a0 = Q.V[0], n = Q.n, d = (X[k] - a0[0]) * n[0] + (X[k + 1] - a0[1]) * n[1] + (X[k + 2] - a0[2]) * n[2]; if (d >= r || d <= -r) continue; const kind = polyNear(Q, X[k], X[k + 1], X[k + 2]), e = hit(i, kind, Q.mu, 0, 0, 0, over, fr); if (e > top) top = e; }
          for (let q = 0; q < RD.length; q++) { const Q = RD[q], kind = Q.near(X[k], X[k + 1], X[k + 2], r, NP); if (kind < 0) continue; const e = hit(i, kind, Q.mu, 0, 0, 0, over, fr); if (e > top) top = e; }
          for (let q = 0; q < nb.length; q++) { const b = nb[q], x = X[k], y = X[k + 1], z = X[k + 2]; if (x <= b.lo[0] - r || x >= b.hi[0] + r || y <= b.lo[1] - r || y >= b.hi[1] + r || z <= b.lo[2] - r || z >= b.hi[2] + r) continue; const kind = boxNear(b.lo, b.hi, x, y, z), w = b.d || TS, e = hit(i, kind, b.mu, w[0], w[1], w[2], over, fr); if (e > top) top = e; }
          if (ns) for (let q = 0; q < ns.length; q += 9) { const ox = ns[q], oy = ns[q + 1], oz = ns[q + 2], dx = X[k] - ox, dy = X[k + 1] - oy, dz = X[k + 2] - oz, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= ns[q + 8]) continue; const or = ns[q + 3], l = Math.sqrt(d2); NP[0] = ox + dx * or / l; NP[1] = oy + dy * or / l; NP[2] = oz + dz * or / l; const e = hit(i, 0, ns[q + 4], ns[q + 5], ns[q + 6], ns[q + 7], over, fr); if (e > top) top = e; }
          act[i] = top > 0 ? 1 : 0; if (top > err) err = top;
        }
        for (let i = 0; i < nP; i++) { const ia = PI[i], ib = PJ[i], a = 3 * ia, b = 3 * ib, dx = X[a] - X[b], dy = X[a + 1] - X[b + 1], dz = X[a + 2] - X[b + 2], R = PR[i], d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R * R || d2 < 1e-24) continue;
          act[ia] = act[ib] = 1; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, pen = R - d, h = over ? (over * pen + 1e-7) / 2 : pen / 2; if (pen > err) err = pen;
          const px = X[a] + nx * h, py = X[a + 1] + ny * h, pz = X[a + 2] + nz * h, qx = X[b] - nx * h, qy = X[b + 1] - ny * h, qz = X[b + 2] - nz * h; X[a] = px; X[a + 1] = py; X[a + 2] = pz; X[b] = qx; X[b + 1] = qy; X[b + 2] = qz;
          if (PF[i]) continue;
          let tx = (px - F0[a]) - (qx - F0[b]), ty = (py - F0[a + 1]) - (qy - F0[b + 1]), tz = (pz - F0[a + 2]) - (qz - F0[b + 2]); const tn = tx * nx + ty * ny + tz * nz; tx -= tn * nx; ty -= tn * ny; tz -= tn * nz;
          const lim = PM[i] * pen, t2 = tx * tx + ty * ty + tz * tz; let w = 1; if (t2 < 1.01e-30 || t2 > lim * lim * 0.9999999999) { const tl = hyp3(tx, ty, tz); if (!(tl > 1e-15)) continue; if (tl > lim) w = lim / tl; } w /= 2;
          X[a] = px - tx * w; X[a + 1] = py - ty * w; X[a + 2] = pz - tz * w; X[b] = qx + tx * w; X[b + 1] = qy + ty * w; X[b + 2] = qz + tz * w; }
        if (err < eps) break;
      }
      for (let i = 0; i < nA; i++) { const a = A[i], p = a.p, k = 3 * i; p[0] = X[k]; p[1] = X[k + 1]; p[2] = X[k + 2]; if (JN[i] > jn0[i]) a.jn = JN[i]; }
      return { err, iters: it2 + 1 };
    }
    // The places of the load in a level tub: eight spheres are let down into the tub as it is built (shut door included) and settle; the result is S.seat.
    S.seat = (() => { const r = D.LUMP, mid = -0.005 - (BD.door + TP.tubL - BD.rear) / 2 - 0.0025, A = [], y = TP.tubW / 2 - BD.side - r - 0.002;
      for (let i = 0; i < TP.lumps; i++) { const low = i < 6, lx = low ? mid + ((i >> 1) - 1) * (2 * r + 0.002) : mid + (i === 6 ? -1 : 1) * (r + 0.001); A.push({ r, mu: 0.52, p: [lx, D.YA + (low ? (i % 2 ? y : -y) : 0), TP.floor + r + 0.02 + (low ? 0 : 2 * r)], v: [0, 0, 0] }); }
      const env = { P: { px: 0, pz: 0, th: 0 }, P0: { px: 0, pz: 0, th: 0 }, door: false, max: 400, eps: 1e-9 }; let quiet = 0, n = 0;
      for (; n < 2400 && quiet < 60; n++) { let vm = 0; for (const it of A) { it.q = it.p.slice(); it.jn = 0; it.v[2] -= G * DT; for (let a = 0; a < 3; a++) it.p[a] += it.v[a] * DT; } relax(A, env);
        for (const it of A) { for (let a = 0; a < 3; a++) it.v[a] = (it.p[a] - it.q[a]) / DT; vm = Math.max(vm, Math.hypot(it.v[0], it.v[1], it.v[2])); } quiet = vm < 1e-7 ? quiet + 1 : 0; }
      for (const it of A) it.q = it.p.slice(); ORE.seatErr = relax(A, { P: env.P, P0: env.P0, max: 4000, eps: 1e-12, smooth: true }).err; ORE.seatSteps = n; return A.map(it => [it.p[0], it.p[1] - D.YA, it.p[2]]); })();
    let orePose = null, oreGate = 0;
    function stepOre() {
      const P = tubPose(), P0 = orePose || P, plate = plateBox(m.gate), dGate = -(m.gate - oreGate) * HM.gate.stroke; orePose = P; oreGate = m.gate; plate.d = [0, dGate, 0];
      const all = S.items.filter(i => i.dyn); if (!all.length) return;
      const tubStill = P.px === P0.px && P.pz === P0.pz && P.th === P0.th; if (!tubStill) for (const it of m.tub) if (it.rest) wake(it);       // a lump rests in the tub only while the tub stands
      for (const it of all) if (it.rest && !it.pin && it.owner !== 'tub' && bedGone(it)) wake(it);
      // lumps that have just come loose or woken up wake what touches them; a moving lump wakes the lump at rest it touches
      for (const a of all) if (a.woke || (!a.rest && !a.pin && hyp3(a.v[0], a.v[1], a.v[2]) > 0.05)) { for (const b of all) if (b.rest && !b.pin && apart3(a.p, b.p, a.r + b.r + 2e-3)) wake(b); a.woke = false; }
      for (const a of m.gateOut) { if (a.rest && m.gate > 0) wake(a); for (const b of all) if (b.rest && apart3(a.p, b.p, a.r + b.r + 2e-3)) wake(b); }       // the lumps over the opening plate, and what they lean on
      const A = [], still = [];
      for (const it of all) { if (it.rest || it.pin) { it.v = [0, 0, 0]; still.push(it); } else A.push(it); }
      if (!A.length) return;
      for (const it of S.items) if (it.owner === 'belt' && it.s < 0.7) still.push({ p: it.p, r: it.r, d: [it.v[0] * DT, 0, it.v[2] * DT] });
      for (const it of A) { it.q = it.p.slice(); it.jn = 0; it.v[2] -= G * DT; it.p = [it.p[0] + it.v[0] * DT, it.p[1] + it.v[1] * DT, it.p[2] + it.v[2] * DT]; }
      const boxes = [plate].concat(fixedBoxes); if (F.blockedOutlet) boxes.push(blockBox);
      const shut = plateBox(0), held = [shut].concat(boxes.slice(1));       // what carries the lumps of the hopper that are not being let out
      const cut = F.gateCut ? boxes.slice(1) : boxes;       // fault: the plate goes through the lump it has let out
      for (const it of A) it.bx = it.owner === 'hopM' && m.gateOut.indexOf(it) < 0 ? held : cut;
      const res = relax(A, { P, P0, fixed: true, boxes, still }); ORE.steps++; if (res.iters > ORE.iters) ORE.iters = res.iters; ORE.total += res.iters;
      // What the step above leaves (friction keeps it from closing exactly) is taken out here: the free lumps are pushed out of everything and of each
      // other once more, without gravity and friction, until nothing is left to ORE.restEps. A lump squeezed between lumps that already rest cannot
      // be freed that way: those neighbours are woken and take part. Only a step that ends clean lets a lump come to rest.
      let left = res.err;
      for (let k = 0; k < 60 && left > ORE.restEps / 4; k++) {
        left = relax(A, { P, P0, fixed: true, boxes, still, max: 600, eps: ORE.restEps / 4, smooth: true, over: ORE.over }).err; ORE.polish++; if (left <= ORE.restEps) break;
        let n = 0; for (const a of A.slice()) for (let j = still.length - 1; j >= 0; j--) { const b = still[j]; if (b.rest && Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) < a.r + b.r + (k ? 1e-3 : 0)) { b.rest = false; b.still = 0; b.q = b.p.slice(); b.jn = 0; b.bx = b.owner === 'hopM' && m.gateOut.indexOf(b) < 0 ? held : cut; still.splice(j, 1); A.push(b); n++; } }
        ORE.woken += n; }
      // Two fast lumps that pass or turn round each other touch at both ends of the step, but on the straight ways in between (which are drawn) they cut
      // the corner. Where that would be more than ORE.sweep they are moved apart a little at the end of the step, and what that disturbs is cleaned again.
      for (let k = 0; k < 8; k++) { let cut = 0;
        for (let i = 0; i < A.length; i++) { const a = A[i]; for (let q = i + 1, nn = A.length + still.length; q < nn; q++) { const b = q < A.length ? A[q] : still[q - A.length]; if (!b.dyn) continue; const R = a.r + b.r, b0 = b.rest || b.pin ? b.p : b.q, u0 = a.q[0] - b0[0], u1 = a.q[1] - b0[1], u2 = a.q[2] - b0[2]; if (Math.abs(u0) > 2 * R || Math.abs(u1) > 2 * R || Math.abs(u2) > 2 * R) continue;
          const e0 = a.p[0] - b.p[0] - u0, e1 = a.p[1] - b.p[1] - u1, e2 = a.p[2] - b.p[2] - u2, ee = e0 * e0 + e1 * e1 + e2 * e2; if (ee < 8 * R * ORE.sweep) continue;
          const t = clamp(-(u0 * e0 + u1 * e1 + u2 * e2) / ee, 0, 1), c = [u0 + e0 * t, u1 + e1 * t, u2 + e2 * t], d = hyp3(c[0], c[1], c[2]), ex = R - d - ORE.sweep; if (ex <= 0 || t < 0.05 || d < R / 2) continue;
          const w = Math.min(2e-3, 1.3 * ex / t + 1e-7), free = !(b.rest || b.pin); for (let j = 0; j < 3; j++) { a.p[j] += c[j] / d * w * (free ? 0.5 : 1); if (free) b.p[j] -= c[j] / d * w * 0.5; } cut++; } }
        if (!cut) break; ORE.swept = (ORE.swept || 0) + cut; left = relax(A, { P, P0, fixed: true, boxes, still, max: 600, eps: ORE.restEps / 4, smooth: true, over: ORE.over }).err; }
      if (left > ORE.worst) ORE.worst = left; const canRest = left <= ORE.restEps;
      const c = Math.cos(P.th), s = Math.sin(P.th), B = D.belt, o = HM.open;
      for (const it of A) {
        const z0 = it.q[2], v = [(it.p[0] - it.q[0]) / DT, (it.p[1] - it.q[1]) / DT, (it.p[2] - it.q[2]) / DT], sp = hyp3(v[0], v[1], v[2]);
        if (it.jn / DT > 0.5) ev('impact', { id: it.id, p: it.p.slice(), j: it.jn / DT });
        it.rot += (v[0] - v[2]) / it.r * DT * 0.5; it.v = v;       // the drawn lump tumbles with the way it travels
        if (it.owner === 'tub') { const lx = (it.p[0] - P.px) * c - (it.p[2] - P.pz) * s; if (lx > -0.005) { m.tub.splice(m.tub.indexOf(it), 1); it.plane = 'A'; it.dest = 'M'; own(it, 'flight'); if (F.duplicateLoad && !it.twice) { it.twice = true; m.tub.push(it); } } }
        else if (it.owner === 'flight' && it.dest === 'M') { if (z0 > o.z && it.p[2] <= o.z && it.p[0] >= o.x[0] && it.p[0] <= o.x[1] && it.p[1] >= o.y[0] && it.p[1] <= o.y[1]) { it.dest = null; hop.M.list.push(it); own(it, 'hopM'); } }
        else if (it.owner === 'hopM') { if (it.p[2] < HM.z0) { hop.M.list.splice(hop.M.list.indexOf(it), 1); it.plane = 'A'; it.dest = 'F'; own(it, 'flight'); } }
        else if (it.owner === 'flight' && it.dest === 'F') {       // onto the belt where the belt really is, sag included; it must arrive from above
          const rx = it.p[0] - B.T0[0], rz = it.p[2] - B.T0[1], sb = rx * B.t[0] + rz * B.t[1], h = rx * B.n[0] + rz * B.n[1] - it.r, vn = v[0] * B.n[0] + v[2] * B.n[1];
          if (sb >= -0.03 && sb <= B.len && h - sag(Math.max(0, sb)) <= 0 && h - vn * DT > -0.012 && vn < 0) { it.s = sb; it.sv = v[0] * B.t[0] + v[2] * B.t[1]; it.h = 0; it.hv = vn < -0.35 ? -0.25 * vn : 0; it.by = it.p[1] - B.y; it.dyn = false; own(it, 'belt'); continue; } }
        if (it.p[2] < it.r + 0.001) { S.spilled++; ev('spill', { id: it.id, p: it.p.slice() }); it.v = [0, 0, 0]; it.dyn = false; if (it.owner === 'hopM') hop.M.list.splice(hop.M.list.indexOf(it), 1); if (it.owner === 'tub') m.tub.splice(m.tub.indexOf(it), 1); own(it, 'spill'); continue; }
        // rest: see below; in the tub only while the tub stands, and not while the lump is on its way out of the gate
        if ((it.owner !== 'tub' || tubStill) && sp < ORE.restSpeed && m.gateOut.indexOf(it) < 0) it.still++; else it.still = 0;
      }
      // Lumps that touch each other come to rest together, when none of them has moved for 0.15 s. If they stood still one by one, the last ones would be
      // squeezed between neighbours that no longer give way, and the heap would never come to rest.
      if (canRest) { const seen = new Set();
        for (const a of A) { if (seen.has(a) || !a.dyn) continue; const isle = [a]; seen.add(a); let ready = true;
          for (let k = 0; k < isle.length; k++) { if (isle[k].still < ORE.restSteps) ready = false; for (const b of A) if (b.dyn && !seen.has(b) && apart3(isle[k].p, b.p, isle[k].r + b.r + 1e-3)) { seen.add(b); isle.push(b); } }
          if (ready) for (const it of isle) { it.rest = true; it.v = [0, 0, 0]; } if (ready) for (const it of isle) support.set(it, bed(it, all)); } }
      for (const a of A) a.bx = null;       // working list of this step; nothing of it stays with the lump
    }
    // ------------------------------------------------------------------ conveyor
    const bl = S.belt = { v: 0, vA: 0, travel: 0, pulleyA: 0, idlerA: 0 };
    function beltPoint(s, up) { const B = D.belt; return [B.T0[0] + B.t[0] * s + B.n[0] * up, D.YA, B.T0[1] + B.t[1] * s + B.n[1] * up]; }
    function sag(s) { const B = D.belt, x = (s / B.idlerPitch) % 1; return s <= 0 || s >= B.len ? 0 : -0.016 * x * (1 - x); }
    function stepBelt() {
      const B = D.belt, target = S.hold ? 0 : B.speed[opt.speed], v0 = bl.v, eH = beltPoint(B.len, 0), headC = [eH[0] - B.n[0] * B.pulleyR, eH[2] - B.n[1] * B.pulleyR]; bl.v += clamp(target - bl.v, -B.brake * DT, B.acc * DT); bl.vA = (bl.v - v0) / DT;
      bl.travel += bl.v * DT; bl.pulleyA += bl.v * DT / B.pulleyR; bl.idlerA += bl.v * DT / B.idlerR;
      for (const it of by('belt')) {
        const prev = it.p, s0 = it.s, h0 = it.h;
        if (it.h > 0 || it.hv !== 0) { it.hv -= G * B.t[0] * DT; it.h += it.hv * DT; if (it.h <= 0) { it.h = 0; it.hv = it.hv < -0.35 ? -0.25 * it.hv : 0; } }
        if (it.s >= B.len && it.h === 0) {
          // On the head pulley the lump rides round with the belt until its weight no longer presses it on (discharge of a slow belt):
          // normal force N = g sin(phi) - v^2 / R, friction up to mu N, gravity along the arc g cos(phi); phi is the angle of the contact normal.
          const R = B.pulleyR + it.r, phiN = Math.atan2(B.n[1], B.n[0]), phi = phiN - (it.s - B.len) / R, N = G * Math.sin(phi) - it.sv * it.sv / R, c = [headC[0], headC[1]];
          if (N <= 0 || phi < 0.2) { it.v = [it.sv * Math.sin(phi), 0, -it.sv * Math.cos(phi)]; it.w = 0; own(it, 'flight'); continue; }
          const ga = G * Math.cos(phi) * DT, f = clamp(bl.v - it.sv - ga, -B.mu * N * DT, B.mu * N * DT); it.rot += (it.sv - bl.v) / it.r * DT; it.sv += ga + f; it.s += it.sv * DT;
          const ph2 = phiN - (it.s - B.len) / R; it.p = [c[0] + R * Math.cos(ph2), B.y + (it.by || 0), c[1] + R * Math.sin(ph2)]; it.v = [(it.p[0] - prev[0]) / DT, 0, (it.p[2] - prev[2]) / DT]; continue;
        }
        if (it.h === 0) { const dv = clamp(bl.v - it.sv, -B.mu * G * B.t[0] * DT, B.mu * G * B.t[0] * DT); it.rot += (it.sv - bl.v) / it.r * DT; it.sv += dv; } else it.sv -= G * B.t[1] * DT;
        it.s += it.sv * DT; it.p = beltPoint(it.s, it.r + it.h + sag(it.s)); it.p[1] += it.by || 0;
        // a lump that bounces on the belt under the spoon and meets a falling one stops where they touch (TASK-003a); the same for one that has landed and still rolls back for a moment (ALPHA 09A)
        if ((it.h > 0 || (it.sv < 0 && !F.beltBack)) && it.s < 0.7) { const free = S.items.filter(o => o.dyn && o !== it), at = f => { const q = beltPoint(s0 + (it.s - s0) * f, it.r + h0 + (it.h - h0) * f + sag(s0 + (it.s - s0) * f)); q[1] += it.by || 0; return q; }, hits = q => free.some(o => Math.hypot(q[0] - o.p[0], q[1] - o.p[1], q[2] - o.p[2]) < it.r + o.r - 5e-8);
          if (hits(it.p)) { let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const f = (lo + hi) / 2; if (hits(at(f))) hi = f; else lo = f; } it.p = at(lo); it.s = s0 + (it.s - s0) * lo; it.h = h0 + (it.h - h0) * lo; it.hv = Math.min(it.hv, 0); S.ore.beltMet = (S.ore.beltMet || 0) + 1; } }
        it.v = [(it.p[0] - prev[0]) / DT, 0, (it.p[2] - prev[2]) / DT];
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
      // feed gate of the charging hopper: one lump when the furnace has room and the lump before it is in the boot or nearly there (its bucket comes before the next lump does; a slow elevator needs a longer lead)
      const lower = S.items.filter(i => i.owner === 'boot' || (i.owner === 'flight' && i.plane === 'B')).length + smelter.called(), toFur = lower + S.items.filter(i => i.owner === 'bucket' || (i.owner === 'flight' && i.plane === 'C')).length;
      el.feed = Math.max(0, el.feed - DT * 4); if (!S.hold && (lower === 0 || (lower === 1 && !smelter.called() && S.items.every(i => i.owner !== 'flight' || i.plane !== 'B' || i.p[1] < E.y + 0.4 - 0.9 * Math.max(0, E.pitch / el.v - E.pitch / E.speed)))) && el.v > 0.5 * E.speed && smelter.room(toFur)) smelter.feed();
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
    // The ore inside (S.smelt), its drops, the blast and the bath are advanced by smelter.js. solid: units still in lumps, drip: units in drops on their way, melt: units in the bath,
    // tapped: units of the ingot being poured that have left the stopper, pipe / pipeT: what each piece of the runner carries and the temperature at which it entered, qT: temperature at the spout.
    // MIX: most by which the metal in a mould changes its temperature in one step while new metal comes in (K). Faults for the tests: mixJump (no such limit), beltBack (a lump rolling back on the belt does not stop at a falling one).
    const MIX = 5, PIPE = Math.max(2, Math.round(D.fur.runnerLen / D.fur.flowSpeed / DT));
    const fu = S.fur = { d: D.fur, solid: 0, drip: 0, melt: 0, heat: 0, door: 0, stopper: 0, tapped: 0, pipe: new Array(PIPE).fill(0), pipeT: new Array(PIPE).fill(0), pi: 0, inPipe: 0, qOut: 0, qT: 0, spark: 0 };
    const smelter = SM.create(S, D, { DT, G, opt, ev, own, glide, relax, poly, hop, el, fu });
    function stepFurnace() {
      const d = fu.d, coming = S.items.some(i => i.owner === 'flight' && i.plane === 'C');
      fu.door = clamp(fu.door + (coming ? 5 : -2.5) * DT, 0, 1);
      // stopper: opens only over a waiting, incomplete mould and only for liquid metal; the pour ends exactly when one ingot's worth has left the tap hole
      const spoutMould = cs.at0(), ing = spoutMould === null ? null : cs.ing[spoutMould], tap = !S.hold && cs.idle && spoutMould !== null && fu.tapped < d.perIngot - 1e-9 && (!ing || ing.f < 1) && fu.melt + fu.tapped >= d.perIngot - 1e-9 && fu.melt > 1e-9;
      const active = smelter.stepBlast(smelter.busy(S.items.some(i => i.owner === 'bucket' || i.owner === 'boot') || coming || (hop.F.list.length > 0 && smelter.room(0)), tap)) && !S.hold;
      fu.heat = clamp(fu.heat + (active ? DT / d.heatUp : -DT / d.heatDown), 0, 1);
      const want = tap && fu.heat > 0.5 && S.smelt.flowing;
      fu.stopper = clamp(fu.stopper + (want ? 7 : -7) * DT, 0, 1);
      const q = Math.max(0, Math.min(d.pourRate * fu.stopper, (d.perIngot - fu.tapped) / DT, fu.melt / DT));
      fu.melt -= q * DT; fu.tapped += q * DT; fu.qOut = fu.pipe[fu.pi]; if (fu.qOut > 0) fu.qT = smelter.atSpout(fu.pipeT[fu.pi]); fu.pipe[fu.pi] = q; fu.pipeT[fu.pi] = S.smelt.bathT; fu.pi = (fu.pi + 1) % fu.pipe.length; fu.inPipe += (q - fu.qOut) * DT; if (fu.inPipe < 1e-12) fu.inPipe = 0;
      fu.spark = fu.qOut > 0 ? 1 : Math.max(0, fu.spark - DT * 3);
      if (fu.qOut > 0 && spoutMould !== null) {
        let it = cs.ing[spoutMould];
        if (!it) { it = { id: S.nextId++, kind: 'ingot', f: 0, T: fu.qT, p: [0, 0, 0], v: [0, 0, 0], ang: 0, angV: 0, cr: 0.06, r: 0.06, owner: 'mould', since: S.t, mi: spoutMould, units: d.perIngot * batch(), w: 0, rot: 0 }; S.items.push(it); cs.ing[spoutMould] = it; ev('pourStart', { id: it.id }); }
        const f = Math.min(1, it.f + fu.qOut * DT / d.perIngot), late = (it.late || 0) + (fu.qT - it.T - (it.late || 0)) * (f - it.f) / f, dT = F.mixJump ? late : clamp(late, -MIX, MIX); it.T += dT; it.late = late - dT; it.f = f;       // the metal that arrives mixes with what is in the mould; on a little metal that has cooled during a stop its heat spreads at a limited rate (late: what is still to come)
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
        const any = cs.ing.some(Boolean), dry = fu.melt + fu.solid + fu.drip < fu.d.perIngot && fu.tapped === 0 && fu.stopper === 0 && !S.items.some(i => i.kind === 'ore' && i.owner !== 'spill');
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
        case 'toSrc': { hoist(CR.travelClaw); const p = srcXY();       // ALPHA 09A: while a truck is there, the empty tongs keep to the hall side of the table until they are past its stanchions (fault for the tests: noLane)
          const far = J.kind === 'store' && tr.state !== 'away' && Math.abs(cr.x - p[0]) > 0.2 && !F.noLane; if (goXY(p[0], far ? p[1] - 0.06 : p[1]) && !far) cr.ph = 'settleSrc'; break; }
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
    // Every whole ingot cools; a half filled mould does so while no metal can come (plant stopped, or the bath is frozen).
    function stepCooling() {
      for (const it of S.items) { if (it.kind !== 'ingot' || (it.f < 1 && !S.hold && S.smelt.flowing)) continue; if (F.noCoolCrane && it.owner === 'tong') continue;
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
      // blast fan outside the east wall and the blade of its damper in the main (a quarter turn from shut to open, across the pipe when shut); w: angular speed in rad/s
      add('blastFan', 'fan', D.smelt.fan.c, D.smelt.fan.r, S.smelt.blastA, 0, { w: S.smelt.blast * D.smelt.fan.speed }); add('blastDamper', 'damper', D.smelt.blast.damper, D.smelt.blast.r, (1 - S.smelt.damper) * Q, 0, { w: -S.smelt.damperV * Q });
      if (S.truck.state !== 'away') { const P = S.truck.pose(), TKd = D.truck; add('truckFront', 'truckFront', [P.F[0], P.F[1], TKd.wheelR], TKd.wheelR, S.truck.wheelA, P.psi); add('truckRear', 'truckRear', [P.R[0], P.R[1], TKd.wheelR], TKd.wheelR, S.truck.wheelRA, P.h); }
      return out; };
    function step() {
      S.ev.length = 0; S.hold = !!opt.stop; if (restageTo !== null) applyRestage();
      stepMine(); stepOre(); for (const it of S.items.slice()) if (it.owner === 'flight') stepFlight(it); stepMineLate();
      stepBelt(); smelter.stepHopper(); stepElevator(); stepFurnace(); smelter.step(); stepCaster(); stepTable(); stepCrane(); stepTruck(); stepCooling(); stepEnv();
      if (F.teleportAt && S.n >= F.teleportAt) { const it = S.items.find(i => i.owner === 'belt' && i.s < 1.5); if (it) { it.s += 0.3; F.teleportAt = 0; } }
      S.t += DT; S.n++;
    }
    let accum = 0;
    S.step = step; S.DT = DT;
    S.advance = frameDt => { accum += Math.min(frameDt, 0.1); let k = 0; while (accum >= DT && k < 40) { step(); accum -= DT; k++; } return k; };
    S.mass = () => S.items.reduce((a, i) => a + (i.owner === 'spill' ? 0 : i.kind === 'ore' ? 1 : i.f * D.fur.perIngot), 0) + fu.solid + fu.drip + fu.melt + fu.inPipe + S.sold * D.fur.perIngot + S.spilled;
    S.cageFloor = cageFloor; S.tubPose = tubPose; S.tubPoint = tubPoint; S.beltPoint = beltPoint; S.sag = sag; S.stock = () => by('store').length;
    return S;
  }
  const api = { create, DT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFSim = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
