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
    const by = owner => S.items.filter(i => i.owner === owner);
    // ------------------------------------------------------------------ mine
    const H = D.hoist, TP = D.tip;
    const m = S.mine = { ph: 'below', timer: 1.0, z: H.cage.zBottom, zV: 0, zA: 0, xi: 0, xiV: 0, drumA: 0, sheaveA: 0, sheave2A: 0, motorA: 0, brake: 1, keps: 0, onKeps: false, tubX: TP.xCage, tubXV: 0, tilt: 0, tiltV: 0, tub: [], gate: 0, gateT: 1, gateBusy: false, cylinder: 0 };
    const cageFloor = () => m.onKeps ? H.cage.zBank : m.z + m.xi;
    function tubPose() { return { px: m.tubX + TP.tubL / 2 + 0.005, pz: cageFloor(), th: m.tilt }; }
    function tubPoint(P, lx, lz) { const c = Math.cos(P.th), s = Math.sin(P.th); return [P.px + lx * c + lz * s, D.YA, P.pz - lx * s + lz * c]; }
    function loadTub() {
      for (let i = 0; i < TP.lumps; i++) {
        const r = D.LUMP * (0.9 + 0.2 * rnd()), it = { id: S.nextId++, kind: 'ore', r, variant: Math.floor(rnd() * 6), tint: rnd(), rot: rnd() * 6.28, w: 0, p: [0, 0, 0], v: [0, 0, 0], owner: 'tub', since: S.t, units: batch(),
          s: 0.05 + (i >> 1) * 0.105, ly: (i % 2 ? 0.075 : -0.075), sv: 0, mu: 0.52 + 0.2 * rnd(), lz: TP.floor + r };
        S.items.push(it); m.tub.push(it); S.created += 1;
      }
      const P = tubPose(); m.tub.forEach(it => { it.p = tubPoint(P, -0.005 - it.s, it.lz); it.p[1] += it.ly; }); ev('load', { ids: m.tub.map(i => i.id) });
    }
    function hoistAcc(up) {       // load-dependent: unbalanced weight helps or opposes the motor
      const M = H.mass, cage = M.cage + M.tub + m.tub.length * M.lump, tot = cage + M.counter + M.rotating, unb = (cage - M.counter) * G;
      return { acc: Math.max(0.3, (H.force - (up ? unb : -unb)) / tot), dec: Math.max(0.3, (H.brakeForce + (up ? unb : -unb)) / tot) };
    }
    function stepMine() {
      const T = tau(), C = H.cage, a0 = m.zA;
      const hoistTo = (z, v) => { const up = z > m.z, q = hoistAcc(up); m.brake = Math.max(0, m.brake - 6 * DT); return m.brake > 0.02 ? false : drive(m, 'z', z, v, q.acc, q.dec); };
      const hold = () => { m.zV = 0; m.zA = 0; m.brake = Math.min(1, m.brake + 6 * DT); };
      const wasZ = m.z;
      switch (m.ph) {
        case 'below': hold(); if (!S.hold && opt.ore && !m.tub.length) { m.timer -= DT * T; if (m.timer <= 0) { loadTub(); m.ph = 'up'; } } else if (m.tub.length) m.ph = 'up'; break;
        case 'up': if (hoistTo(C.zBank + C.overshoot, H.vmax * T)) m.ph = 'kepsIn'; break;
        case 'kepsIn': hold(); if (!S.hold) m.keps = Math.min(1, m.keps + DT * 3.5); if (m.keps >= 1) m.ph = 'seat'; break;
        case 'seat': if (hoistTo(C.zBank, 0.15)) { m.onKeps = true; m.xi = 0; m.xiV = 0; m.ph = 'wait'; } break;
        case 'wait': hold(); if (!S.hold) { const inM = S.items.filter(i => i.owner === 'hopM' || i.dest === 'M').length; if (m.tub.length === 0) m.ph = 'unseat'; else if (D.hopM.cap - inM >= m.tub.length) m.ph = 'ramOut'; } break;
        case 'ramOut': hold(); if (drive(m, 'tubX', TP.xTip, 0.9 * T, 1.6)) { m.ph = 'tip'; m.timer = 0.3; } break;
        case 'tip': hold(); drive(m, 'tilt', TP.maxTilt, 0.8 * T, 1.4); if (!m.tub.length && !S.hold) { m.timer -= DT; if (m.timer <= 0) m.ph = 'tipBack'; } break;
        case 'tipBack': hold(); if (drive(m, 'tilt', 0, 1.0 * T, 1.6)) m.ph = 'ramBack'; break;
        case 'ramBack': hold(); if (drive(m, 'tubX', TP.xCage, 0.9 * T, 1.6)) m.ph = 'unseat'; break;
        case 'unseat': m.onKeps = false; if (hoistTo(C.zBank + C.overshoot, 0.15)) m.ph = 'kepsOut'; break;
        case 'kepsOut': hold(); if (!S.hold) m.keps = Math.max(0, m.keps - DT * 3.5); if (m.keps <= 0) m.ph = 'down'; break;
        case 'down': if (hoistTo(C.zBottom, H.vmax * T)) { m.ph = 'below'; m.timer = TP.loadTime; } break;
      }
      // rope, drum, sheaves, motor: all driven by the same rope speed (drum angle is positive when the cage rises)
      const dz = m.z - wasZ; m.drumA += dz / H.drumR; m.sheaveA += dz / H.sheaveR * (F.ropeSlip ? 0.97 : 1); m.sheave2A -= dz / H.sheaveR; m.motorA += dz / H.drumR * H.gear;
      // rope stretch: a damped spring excited by the drive acceleration (none while the cage sits on the keps)
      if (!m.onKeps) { const hz = m.tub.length ? H.stretch.hzLoaded : H.stretch.hzEmpty, w0 = 2 * Math.PI * hz; m.xiV += (-w0 * w0 * m.xi - 2 * H.stretch.damping * w0 * m.xiV - (m.zA - 0) * 0.35) * DT; m.xi += m.xiV * DT; }
      m.cylinder = Math.hypot(TP.pivot[0] - TP.tubL - TP.cylinder.base[0] + TP.tubL * (1 - Math.cos(m.tilt)), TP.pivot[1] + TP.tubL * Math.sin(m.tilt) - TP.cylinder.base[1]);
      // lumps in the tub: rigid with the tub until the tilt overcomes their friction, then they slide towards the open end
      const P = tubPose(); m.tub.sort((a, b) => a.s - b.s);
      for (let i = 0; i < m.tub.length; i++) {
        const it = m.tub[i], prev = it.p;
        if (m.tilt > 0.01) {
          const a = G * (Math.sin(m.tilt) - it.mu * Math.cos(m.tilt));
          if (it.sv > 0 || Math.tan(m.tilt) > it.mu * 1.12) { it.sv = Math.max(0, it.sv + a * DT); it.s -= it.sv * DT; it.rot += it.sv / it.r * DT; }
          let ah = null; for (let j = i - 1; j >= 0 && !ah; j--) if (m.tub[j].ly === it.ly) ah = m.tub[j]; if (ah && it.s < ah.s + 0.1) { it.s = Math.min(it.s + it.sv * DT, ah.s + 0.1); it.sv = Math.min(it.sv, ah.sv); }
        }
        it.p = tubPoint(P, -0.005 - it.s, it.lz); it.p[1] += it.ly; it.v = [(it.p[0] - prev[0]) / DT, 0, (it.p[2] - prev[2]) / DT];
      }
      for (const it of m.tub.slice()) if (it.s <= 0) { m.tub.splice(m.tub.indexOf(it), 1); it.plane = 'A'; it.dest = 'M'; own(it, 'flight'); }
      // discharge gate under the hopper: a slide plate; one lump per opening, at irregular intervals, only when the way is free
      const bottom = hop.M.list[0], bl = S.belt;
      if (!m.gateBusy) {
        m.gate = Math.max(0, m.gate - DT * 5); if (!S.hold) m.gateT -= DT * T;
        const transit = S.items.filter(i => i.dest === 'F').length + hop.F.list.length;
        const clear = !S.items.some(i => (i.owner === 'belt' && i.s < 0.45) || (i.owner === 'flight' && i.dest === 'F' && i.p[0] < D.belt.T0[0] + 0.5));
        if (!S.hold && m.gateT <= 0 && bottom && bottom.rest && bl.v > 0.9 * D.belt.speed[opt.speed] && clear && transit < D.hopF.cap) m.gateBusy = true;
      } else {
        m.gate = Math.min(1, m.gate + DT * 5);
        if (m.gate >= 1) { if (bottom && bottom.rest) { hop.M.list.shift(); bottom.plane = 'A'; bottom.dest = 'F'; bottom.v = [0, 0, 0]; own(bottom, 'flight'); } m.gateBusy = false; m.gateT = 0.8 * (0.55 + 0.9 * rnd()); }
      }
    }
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
          if (it.dest === 'F' && s >= -0.03 && s <= B.len && h <= 0 && vn < 0) { it.s = s; it.sv = it.v[0] * B.t[0] + it.v[2] * B.t[1]; it.h = 0; it.hv = vn < -0.35 ? -0.25 * vn : 0; own(it, 'belt'); return; }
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
      const B = D.belt, target = S.hold ? 0 : B.speed[opt.speed], v0 = bl.v; bl.v += clamp(target - bl.v, -B.brake * DT, B.acc * DT); bl.vA = (bl.v - v0) / DT;
      bl.travel += bl.v * DT; bl.pulleyA += bl.v * DT / B.pulleyR; bl.idlerA += bl.v * DT / B.idlerR;
      for (const it of by('belt')) {
        const prev = it.p;
        if (it.h > 0 || it.hv !== 0) { it.hv -= G * B.t[0] * DT; it.h += it.hv * DT; if (it.h <= 0) { it.h = 0; it.hv = it.hv < -0.35 ? -0.25 * it.hv : 0; } }
        if (it.h === 0) { const dv = clamp(bl.v - it.sv, -B.mu * G * B.t[0] * DT, B.mu * G * B.t[0] * DT); it.rot += (it.sv - bl.v) / it.r * DT; it.sv += dv; } else it.sv -= G * B.t[1] * DT;
        it.s += it.sv * DT; it.p = beltPoint(it.s, it.r + it.h + sag(it.s)); it.v = [(it.p[0] - prev[0]) / DT, 0, (it.p[2] - prev[2]) / DT];
        if (it.s >= B.len) { it.v = [it.sv * B.t[0] + it.hv * B.n[0], 0, it.sv * B.t[1] + it.hv * B.n[1]]; it.w = 0; own(it, 'flight'); }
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
    function pickJob() {
      const tr = S.truck;
      if (tr.state === 'stand') { const place = tr.load.findIndex(l => !l.length), full = st.stacks.filter(s => s.list.length === GR.layers).pop();
        if (place >= 0 && full) { full.busy = true; return { kind: 'load', stack: full, place, ids: full.list.slice() }; } }
      const it = by('table').find(i => i.atEnd), free = st.stacks.find(s => s.list.length < GR.layers && !s.busy);
      if (it && free && !(tr.state === 'stand' && st.stacks.some(s => s.list.length === GR.layers) && tr.load.some(l => !l.length))) return { kind: 'store', stack: free, ids: [it] };
      return null;
    }
    function stepCrane() {
      const nL = cr.load.length, lf = 1 / (1 + CR.loadFactor * nL), tr = S.truck, x0 = cr.x, L0 = cr.L, y0 = cr.y;
      const goXY = (x, y) => { const a = drive(cr, 'x', x, CR.trolley.v, CR.trolley.acc * lf), b = drive(cr, 'y', y, CR.bridge.v, CR.bridge.acc * lf); return a && b; };
      const stay = () => { drive(cr, 'x', cr.x, 1, CR.trolley.acc * 2); drive(cr, 'y', cr.y, 1, CR.bridge.acc * 2); };
      const hoist = (clawZ, creepZone) => { const L = CR.zT - CR.tong - clawZ, near = Math.abs(L - cr.L) < (creepZone || 0); return drive(cr, 'L', L, near ? CR.hoist.creep : CR.hoist.v, CR.hoist.acc * lf); };
      const holdL = () => drive(cr, 'L', cr.L, 1, CR.hoist.acc * 2);
      // while the load stands on the truck with the rope slack, the tongs follow the bed as the springs give way (contact, not drive)
      const follow = z => { const L = (CR.zT - CR.tong - z) / (Math.cos(cr.thx) * Math.cos(cr.thy)); cr.LV = (L - cr.L) / DT; cr.LA = 0; cr.L = L; };
      const J = cr.job;
      const srcXY = () => J.kind === 'store' ? [J.ids[0].p[0], J.ids[0].p[1]] : [J.ids[0].p[0], J.ids[0].p[1]];
      const dstXY = () => J.kind === 'store' ? [J.stack.x + (F.stackOffset && J.stack.list.length ? 0.09 : 0), J.stack.y] : [tr.x + D.truck.places[J.place], D.truck.y];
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
        case 'toDst': { hoist(CR.travelClaw); const p = dstXY(); if (goXY(p[0], p[1])) cr.ph = 'settleDst'; break; }
        case 'settleDst': { const p = dstXY(); goXY(p[0], p[1]); holdL(); if (!S.hold && steady()) cr.ph = 'lowerDst'; break; }
        case 'lowerDst': { const p = dstXY(); goXY(p[0], p[1]); const sup = dstSupport() + (F.earlyRelease ? 0.03 : 0); hoist(sup, 0.06);
          if (bottomOf(cr.load[0]) <= sup + 0.0006) { ev('supportContact', { ids: cr.load.map(i => i.id), gap: bottomOf(cr.load[0]) - dstSupport() }); cr.ph = 'transfer'; } break; }
        case 'transfer': stay(); if (J.kind === 'load') follow(dstSupport()); else holdL(); if (!S.hold) cr.tension = Math.max(0, cr.tension - DT / 0.25);
          if (cr.tension <= 0) {       // step 16: release. The load now belongs to the surface it stands on.
            if (J.kind === 'store') { cr.load.forEach(it => { it.v = [0, 0, 0]; it.stack = J.stack; own(it, 'store'); J.stack.list.push(it); }); }
            else { tr.load[J.place] = cr.load.slice(); cr.load.forEach(it => { it.off = [it.p[0] - tr.x, it.p[1] - D.truck.y, it.p[2] - tr.bedZ()]; own(it, 'truck'); }); J.stack.busy = false; }
            ev('release', { ids: cr.load.map(i => i.id), kind: J.kind }); cr.load = []; cr.ph = 'open'; } break;
        case 'open': stay(); if (J.kind === 'load') follow(dstSupport()); else holdL(); if (!S.hold) cr.grip = Math.max(0, cr.grip - DT / 0.3); if (cr.grip <= 0) cr.ph = 'retract'; break;
        case 'retract': stay(); if (hoist(CR.travelClaw)) { cr.ph = 'idle'; cr.job = null; } break;
        case 'abort': stay(); cr.grip = Math.max(0, cr.grip - DT * 3); if (hoist(CR.travelClaw)) { if (J.stack) J.stack.busy = false; J.ids.forEach(i => { i.gripped = false; }); cr.ph = 'idle'; cr.job = null; } break;
      }
      // pendulum of the hook block under the trolley (two axes), driven by the accelerations of trolley and bridge
      const w2 = G / cr.L * CR.reeving, w = Math.sqrt(w2);       // CR.reeving: the four ropes are spread (anti-sway reeving), which stiffens the pendulum
      cr.thxV += (-w2 * Math.sin(cr.thx) - cr.xA / cr.L * Math.cos(cr.thx) - 2 * CR.damping * w * cr.thxV) * DT; cr.thx += cr.thxV * DT;
      cr.thyV += (-w2 * Math.sin(cr.thy) - cr.yA / cr.L * Math.cos(cr.thy) - 2 * CR.damping * w * cr.thyV) * DT; cr.thy += cr.thyV * DT;
      cr.drumA += (cr.L - L0) / 0.08; cr.wheelA += (cr.y - y0) / 0.07;
      if (cr.load.length) { const c = clawP(); cr.load.forEach(it => { const prev = it.p; it.p = [c[0] + it.off[0], c[1] + it.off[1], c[2] + it.off[2]]; it.v = [(it.p[0] - prev[0]) / DT, (it.p[1] - prev[1]) / DT, (it.p[2] - prev[2]) / DT]; }); }
    }
    // ------------------------------------------------------------------ truck
    const TK = D.truck, tr = S.truck = { state: 'away', x: TK.xIn, xV: 0, xA: 0, wheelA: 0, sz: 0, szV: 0, pitch: 0, load: [[], []], timer: 0, brakeLight: false, trips: 0 };
    tr.bedZ = () => TK.bedZ - tr.sz;
    function stepTruck() {
      if (tr.state === 'gone') { const ids = tr.load[0].concat(tr.load[1]); ids.forEach(it => { own(it, 'sold'); S.items.splice(S.items.indexOf(it), 1); }); S.sold += ids.length; ev('sale', { n: ids.length, units: ids.reduce((a, i) => a + i.units, 0) }); tr.load = [[], []]; tr.state = 'away'; tr.trips++; tr.x = TK.xIn; }
      const n = tr.load[0].length + tr.load[1].length, x0 = tr.x, lf = TK.mass / (TK.mass + n * TK.ingotMass);
      if (tr.state === 'away') { tr.xV = 0; tr.xA = 0; if (!S.hold && opt.trucks && st.stacks.filter(s => s.list.length === GR.layers).length * GR.layers >= TK.call) { tr.state = 'in'; tr.x = TK.xIn; } }
      else if (tr.state === 'in') { if (drive(tr, 'x', TK.stopX, TK.vmax, TK.acc, TK.brake)) { tr.state = 'stand'; tr.timer = 0.6; } }
      else if (tr.state === 'stand') { drive(tr, 'x', TK.stopX, 1, TK.brake); const clear = cr.ph === 'idle' || (cr.job && cr.job.kind !== 'load') || (cr.ph === 'retract' && clawP()[2] > tr.bedZ() + 4 * IH + 0.1);
        if (!S.hold && (n === 2 * GR.layers || !opt.trucks && n > 0 && false) && clear) { tr.timer -= DT; if (tr.timer <= 0) tr.state = 'out'; } }
      else if (tr.state === 'out') { if (drive(tr, 'x', TK.xOut, TK.vmax, TK.accLoaded * lf / (TK.mass / (TK.mass + 8 * TK.ingotMass)), TK.brake)) tr.state = 'gone'; }
      tr.wheelA += (tr.x - x0) / TK.wheelR; tr.brakeLight = tr.xA < -0.15 || (tr.state === 'stand');
      // suspension: spring and damper; static deflection grows with the load, including the share the crane has already set down
      const part = cr.job && cr.job.kind === 'load' && (cr.ph === 'transfer') ? cr.load.length * (1 - cr.tension) : 0, w0 = 2 * Math.PI * TK.spring.hz;
      tr.szV += (-w0 * w0 * (tr.sz - TK.spring.perIngot * (n + part)) - 2 * TK.spring.damping * w0 * tr.szV) * DT; tr.sz += tr.szV * DT;
      tr.pitch += (-TK.pitchPerAcc * tr.xA - tr.pitch) * Math.min(1, 6 * DT);
      for (const it of by('truck')) { const prev = it.p; it.p = [tr.x + it.off[0], TK.y + it.off[1], tr.bedZ() + it.off[2] + tr.pitch * it.off[0]]; it.v = [(it.p[0] - prev[0]) / DT, 0, (it.p[2] - prev[2]) / DT]; }
    }
    // ------------------------------------------------------------------ cooling: every ingot, whoever holds it
    function stepCooling() {
      for (const it of S.items) { if (it.kind !== 'ingot' || it.f < 1) continue; if (F.noCoolCrane && it.owner === 'tong') continue;
        const k = it.owner === 'mould' ? (cs.spray > 0.5 && it.p[1] > C.spray[0] && it.p[1] < C.spray[1] ? D.cool.spray : D.cool.mould) : D.cool.air; it.T += -k * (it.T - D.ambient) * DT; }
    }
    // ------------------------------------------------------------------ shared environment (interface; see ENVIRONMENT.md)
    S.env = { wind: { dir: 0.6, speed: 0.4, gust: 0 }, ambient: D.ambient, rain: 0, snow: 0, wetness: 0, cloud: 0.3, dark: 0, time: 0 };
    function stepEnv() { const e = S.env; e.time += DT; e.wind.gust = 0.25 * Math.sin(e.time * 0.37) + 0.15 * Math.sin(e.time * 1.13 + 1); }
    function step() {
      S.ev.length = 0; S.hold = !!opt.stop;
      stepMine(); for (const it of S.items.slice()) if (it.owner === 'flight') stepFlight(it);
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
