// Gate acceptance tests of the mine (TASK-003a; object rules section 4, items 1 to 3 and 6). No browser.
//   bank gate (Schachtsperre), end door of the tub (Entladeklappe), slide plate under the hopper (Trichterschieber)
// The geometry is computed in tests/lib/gate-geometry.js from the design and the state of the simulation, independently of mech/monitor.js.
//   1. clearance of every gate against the complete moving envelope (tub with wheels, load, end door, ram; lumps), at every step of
//      5 stages x 4 speeds and at three positions between two steps (swept test), with time, phase, stage and the two parts
//   2. closed or partly open gate: the load stops in front of it (stalled bank gate, shut slide plate under a full hopper, door on a level tub)
//   3. the gate never closes on the trailing edge (bank gate behind the tub, slide plate behind the lump, door on the last lump)
//   4. emergency stop and restart before, during and after the crossing; backed-up cargo; items owned exactly once, no jump
//   5. negative controls: forced passage through the shut bank gate, bank gate closing early, slide plate closing through the lump, stuck door.
//      Each must be reported by the check that is meant to find it, and by no other mechanism.
// The hose table of K-036 (bend radius over the whole tilt, two definitions) is printed and checked here too, because the routing belongs to the
// same tipping gear.   node tests/gates.check.js [--report <dir>] [--quick]          exit code 1 when a check fails
'use strict';
const fs = require('fs'), path = require('path');
const MECH = path.join(__dirname, '..', 'tools', 'handover', 'mech');
const Sim = require(path.join(MECH, 'sim.js')), GG = require('./lib/gate-geometry.js');
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; }, QUICK = process.argv.includes('--quick');
const HZ = 120, SECONDS = QUICK ? 60 : 150, EPS = 1e-6;
// Ore lies on the slide plate in contact (contact model of TASK-003a; before it was drawn at a fixed height above the plate). At the end of a step no lump
// may be inside the plate (EPS). Between two steps this file joins the two states by straight lines, while a lump that rolls over the edge of the
// moving plate follows a curve: the straight line cuts it by at most step^2 / (8 r). With the plate travel of one step and r = 0.064 that is 3.05e-4.
const DS = Sim.create({ stages: [2, 2, 2], speed: 1, seed: 7 }).D, CHORD = Math.pow(DS.hopM.gate.stroke * DS.hopM.gate.rate / HZ, 2) / (8 * 0.064);
const LIMIT = { leaf: 0.005, doorFixed: 0.005, plateBetween: CHORD };       // tiles: the leaf must stay 10 mm off everything on the track; the door 10 mm off fixed steel
let failed = 0; const results = [], report = { limits: LIMIT, runs: [], scenarios: [], negative: [], hoses: null };
const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail }); if (!pass) failed++; console.log((pass ? 'ok   ' : 'FAIL ') + name + (detail ? '  — ' + detail : '')); };
const num = (v, d) => v === Infinity || v === -Infinity ? String(v) : (+v).toFixed(d === undefined ? 4 : d);

// ---------- one measured run. hook(S, n) is called before every step, after(S, n) after it.
function measure(opt, seconds, hook, after) {
  const S = Sim.create(opt), D = S.D, T = D.tip;
  const w = { leaf: { c: Infinity }, doorOre: { c: Infinity }, doorFixed: { c: Infinity }, plate: { c: Infinity }, plateMid: { c: Infinity }, sweep: {}, steps: 0, jump: { tubX: 0, leaf: 0, door: 0, gate: 0 }, dup: 0, lost: 0, maxTubXStalled: -Infinity, doorWidest: 0, cycles: 0, delivered: 0,
    leafAtCrossing: Infinity, plateShutOre: { c: Infinity }, belowShut: 0, doorLevelOpen: 0, phases: {}, contact: { leaf: 0, doorOre: 0, plate: 0 } };
  let prev = GG.snapshot(S); const seen = new Set();
  const note = (slot, c, s, extra) => { if (c.c < w[slot].c) w[slot] = Object.assign({ c: c.c, id: c.id, t: +s.t.toFixed(4), n: s.n, ph: s.ph, stage: s.stage, speed: s.speed }, extra || {}); };
  for (let i = 0; i < seconds * HZ; i++) {
    if (hook) hook(S, i); const phBefore = S.mine.ph; S.step(); if (after) after(S, i);
    const cur = GG.snapshot(S); w.steps++; w.phases[cur.ph] = (w.phases[cur.ph] || 0) + 1; if (phBefore === 'down' && cur.ph === 'below') w.cycles++;
    for (const e of S.ev) if (e.type === 'own' && e.to === 'hopM') w.delivered++;
    w.jump.tubX = Math.max(w.jump.tubX, Math.abs(cur.tubX - prev.tubX)); w.jump.leaf = Math.max(w.jump.leaf, Math.abs(cur.bankGate - prev.bankGate)); w.jump.gate = Math.max(w.jump.gate, Math.abs(cur.gate - prev.gate));
    // every lump exists exactly once
    seen.clear(); for (const it of S.items) { if (seen.has(it.id)) w.dup++; seen.add(it.id); } for (const it of S.mine.tub) { if (!seen.has(it.id)) w.lost++; if (it.owner !== 'tub') w.dup++; }
    const moving = cur.bankGate !== prev.bankGate || cur.tubX !== prev.tubX || cur.ram !== prev.ram || cur.tilt !== prev.tilt || cur.door !== prev.door;
    const tipping = cur.tilt > 0 || cur.door > 0 || prev.tilt > 0, plateBusy = cur.hop.length || cur.flight.length || cur.gate > 0;
    for (let k = 1; k <= 4; k++) {       // three states between the two steps, then the step itself
      const s = k === 4 ? cur : GG.mix(prev, cur, k / 4);
      if (moving || i === 0) { const c = GG.bankGateClearance(D, s); note('leaf', c, cur, { open: +s.bankGate.toFixed(4), tubX: +s.tubX.toFixed(4) }); if (Math.abs(c.c) <= EPS) w.contact.leaf++;
        if (k === 4) for (const id of GG.inLeafSweep(D, s)) w.sweep[id] = (w.sweep[id] || 0) + 1;
        // while a body of the track straddles the plane of the shut leaf, the leaf must be fully open
        const B = T.bankGate, tb = GG.trackBodies(D, s).filter(b => /tub|ore|door/.test(b.id)); if (tb.some(b => b.poly[0][0] < B.hinge[0] + B.thick / 2 && b.poly[2][0] > B.hinge[0] - B.thick / 2 && b.z[1] > B.z[0])) w.leafAtCrossing = Math.min(w.leafAtCrossing, s.bankGate); }
      // The door is set by the ore in every step (contact-driven flap), so its angle between two steps is not a state of its own: it is tested at
      // the steps, and the travel of lump and door edge within one step is recorded (it must stay far below a lump radius: no crossing between steps).
      if (tipping && k === 4) { const c = GG.doorClearance(D, s); note('doorOre', c.ore, cur, { door: +s.door.toFixed(4), tilt: +s.tilt.toFixed(4) }); note('doorFixed', c.fixed, cur, { door: +s.door.toFixed(4), tilt: +s.tilt.toFixed(4) }); if (Math.abs(c.ore.c) <= EPS) w.contact.doorOre++; w.doorWidest = Math.max(w.doorWidest, s.door); }
      else if (k === 4 && cur.tub.length) { const c = GG.doorClearance(D, cur); note('doorOre', c.ore, cur, { door: 0, tilt: 0 }); if (cur.door > 1e-9) w.doorLevelOpen++; }
      if (plateBusy) { const c = GG.plateClearance(D, s); note(k === 4 ? 'plate' : 'plateMid', c.ore, cur, { gate: +s.gate.toFixed(4) }); if (Math.abs(c.ore.c) <= EPS) w.contact.plate++;
        if (s.gate <= 0 && k === 4) { note('plateShutOre', c.ore, cur); } } }
    if (tipping) { const d0 = GG.doorSeg(D, prev), d1 = GG.doorSeg(D, cur); let mv = Math.hypot(d1.b[0] - d0.b[0], d1.b[1] - d0.b[1]); for (const it of cur.tub.concat(cur.flight)) { const p = prev.tub.concat(prev.flight).find(q => q.id === it.id); if (p) mv = Math.max(mv, Math.hypot(it.p[0] - p.p[0], it.p[2] - p.p[2])); } w.jump.door = Math.max(w.jump.door, mv); }
    prev = cur;
  }
  return { S, w };
}

// ---------- 1. all stages and speeds
const table = [];
{ const tot = { leaf: { c: Infinity }, doorOre: { c: Infinity }, doorFixed: { c: Infinity }, plate: { c: Infinity }, plateMid: { c: Infinity } }; let sweep = {}, dup = 0, lost = 0, cross = Infinity, cycles = 0, levelOpen = 0, shut = Infinity, doorStep = 0;
  const jobs = []; for (let stage = 0; stage < 5; stage++) for (let speed = 0; speed < 4; speed++) jobs.push([stage, speed]);       // independent runs, spread over processes (tests/lib/par.js)
  const runs = require('./lib/par.js').map(__filename, 'runs', jobs, ([stage, speed]) => measure({ stages: [stage, stage, stage], speed, seed: 7 }, SECONDS).w);
  for (let r = 0; r < jobs.length; r++) { const [stage, speed] = jobs[r], w = runs[r];
    for (const k of Object.keys(tot)) if (w[k].c < tot[k].c) tot[k] = w[k]; for (const k of Object.keys(w.sweep)) sweep[k] = (sweep[k] || 0) + w.sweep[k]; dup += w.dup; lost += w.lost; cross = Math.min(cross, w.leafAtCrossing); cycles += w.cycles; levelOpen += w.doorLevelOpen; shut = Math.min(shut, w.plateShutOre.c); doorStep = Math.max(doorStep, w.jump.door);
    table.push({ stage, speed, cycles: w.cycles, leaf: w.leaf, doorOre: w.doorOre, doorFixed: w.doorFixed, plate: w.plate, doorWidest: w.doorWidest, leafAtCrossing: w.leafAtCrossing }); }
  report.runs = table; report.minima = tot; report.leafSweep = sweep;
  console.log('\nClearance minima over 5 stages x 4 speeds, ' + SECONDS + ' s each (' + cycles + ' winding cycles), swept between steps:');
  for (const [k, label] of [['leaf', 'bank gate leaf  - tub, load, door, ram'], ['doorOre', 'tub end door   - ore'], ['doorFixed', 'tub end door   - chute, pivot shaft, bank'], ['plate', 'slide plate    - ore']]) { const m = tot[k]; console.log('  ' + label.padEnd(44) + num(m.c).padStart(9) + '  ' + (m.id || '') + '  t ' + m.t + ' s  ' + m.ph + '  stage ' + m.stage + ' speed ' + m.speed + '  ' + JSON.stringify(Object.fromEntries(Object.entries(m).filter(e => ['open', 'tubX', 'door', 'tilt', 'gate'].includes(e[0]))))); }
  console.log('  bodies inside the quarter circle swept by the leaf (steps): ' + JSON.stringify(sweep));
  ok('bank gate: leaf keeps at least ' + LIMIT.leaf + ' tiles from tub, load, door and ram (swept)', tot.leaf.c >= LIMIT.leaf, 'smallest ' + num(tot.leaf.c) + ' to ' + tot.leaf.id + ' at t ' + tot.leaf.t + ' s (' + tot.leaf.ph + ', leaf ' + tot.leaf.open + ')');
  ok('bank gate: fully open whenever tub, load or door straddle its shut plane (an open flag is not taken for it)', cross >= 1 - 1e-12 && cross !== Infinity, 'smallest opening during a crossing ' + num(cross, 6));
  ok('bank gate: the bodies that cross its sweep are the tub, its door, its load and the ram, nothing else', Object.keys(sweep).length > 0 && Object.keys(sweep).every(k => /^(tub|tub door|ore|ram head|ram stages)$/.test(k)), Object.keys(sweep).join(', '));
  ok('tub door: no lump through the plate at any step (contact allowed), and no lump or door edge travels more than 0.03 tiles in one step', tot.doorOre.c >= -EPS && doorStep < 0.03, 'smallest ' + num(tot.doorOre.c, 6) + ' to ' + tot.doorOre.id + ' at t ' + tot.doorOre.t + ' s (' + tot.doorOre.ph + '); largest travel in one step ' + num(doorStep, 5) + ' (lump radius 0.064)');
  ok('tub door: shut on a level tub; keeps ' + LIMIT.doorFixed + ' tiles from chute, pivot shaft and bank over its whole swing', levelOpen === 0 && tot.doorFixed.c >= LIMIT.doorFixed, 'steps with the door open on a level loaded tub ' + levelOpen + '; smallest to fixed steel ' + num(tot.doorFixed.c) + ' (' + tot.doorFixed.id + ', door ' + tot.doorFixed.door + ' rad)');
  ok('slide plate: never inside a lump at the end of a step, shut, moving or open; between two steps not more than the chord of the rolling lump (' + CHORD.toExponential(2) + ')', tot.plate.c >= -EPS && tot.plateMid.c >= -CHORD, 'between steps ' + num(tot.plateMid.c, 6) + ' to ' + tot.plateMid.id + ' at t ' + tot.plateMid.t + ' s; at step ends ' + 'smallest ' + num(tot.plate.c, 6) + ' to ' + tot.plate.id + ' at t ' + tot.plate.t + ' s, plate ' + tot.plate.gate + '; shut plate to the lump on it ' + num(shut, 6));
  ok('every lump exists exactly once at every step', dup === 0 && lost === 0, dup + ' doubles, ' + lost + ' in the tub but not in the item list');
}

// ---------- 2. closed and partly open gates block the load
for (const held of [0, 0.5, 0.97]) {
  let lim = null, stalled = 0, maxX = -Infinity, released = false, t0 = null;
  const { S, w } = measure({ stages: [2, 2, 2], speed: 1, seed: 7 }, 60, null, (S, i) => { const m = S.mine, T = S.D.tip, B = T.bankGate; lim = B.hinge[0] - B.clear - T.tubL / 2;
    // the leaf is held by an obstruction from the moment it would open for the first loaded tub, for 6 s (720 steps)
    if (!released && (m.ph === 'seat' || m.ph === 'wait' || m.ph === 'ramOut') && m.bankGate >= held) { if (t0 === null) t0 = i; if (i - t0 < 720) { m.bankGate = held; m.bankGateV = 0; m.bankGateA = 0; stalled++; maxX = Math.max(maxX, m.tubX); } else released = true; } });
  report.scenarios.push({ name: 'bank gate held at ' + held, stalledSteps: stalled, tubXmax: maxX, limit: lim, leaf: w.leaf, delivered: w.delivered, cycles: w.cycles });
  if (process.argv.includes('--debug')) console.log(JSON.stringify({ stalled, maxX, lim, leaf: w.leaf, delivered: w.delivered, dup: w.dup }));
  ok('bank gate held at ' + held + ' of its swing for 6 s: the tub stops in front of the leaf and goes on after the release', stalled >= 700 && maxX + S.D.tip.tubL / 2 + 0.005 < S.D.tip.bankGate.hinge[0] - S.D.tip.bankGate.thick / 2 && w.leaf.c >= LIMIT.leaf && w.delivered >= 8 && w.dup === 0,
    'tub centre at most ' + num(maxX, 6) + ' (stop line of the design ' + num(lim, 6) + ', overrun ' + (maxX - lim).toExponential(1) + '), smallest clearance ' + num(w.leaf.c) + ', ' + w.delivered + ' lumps delivered afterwards');
}
{ // backed-up cargo: the slide plate gets no opening command for 90 s; the hopper fills, the loaded tub waits in the cage; then the plant runs on
  let waited = 0, fullAt = null, gateMoved = 0;
  const { S, w } = measure({ stages: [2, 2, 2], speed: 3, seed: 7 }, QUICK ? 150 : 240, (S, i) => { const m = S.mine; if (i < 90 * HZ) { m.gateT = 1; if (m.gate !== 0 && i > 600) gateMoved++; const n = S.items.filter(q => q.owner === 'hopM').length; if (n >= S.D.hopM.cap && fullAt === null) fullAt = i; if (m.ph === 'wait' && m.tub.length) waited++; } });
  const afterwards = w.delivered;
  report.scenarios.push({ name: 'backed-up hopper', fullAtStep: fullAt, stepsTheLoadedTubWaited: waited, plate: w.plate, leaf: w.leaf, plateShut: w.plateShutOre, delivered: afterwards });
  ok('backed-up hopper: the shut slide plate carries the full hopper, the loaded tub waits in the cage, nothing passes a gate; the plant runs on afterwards', fullAt !== null && waited > 20 * HZ && w.plate.c >= -EPS && w.plateMid.c >= -CHORD && w.plateShutOre.c >= -EPS && w.leaf.c >= LIMIT.leaf && w.doorOre.c >= -EPS && w.dup === 0 && w.lost === 0 && S.items.filter(q => q.owner === 'hopM').length < S.D.hopM.cap,
    'hopper full at step ' + fullAt + ', loaded tub waited ' + waited + ' steps, shut plate to ore ' + num(w.plateShutOre.c, 6) + ', leaf ' + num(w.leaf.c) + ', ' + afterwards + ' lumps into the hopper in all');
}

// ---------- 3 + 4. emergency stop and restart around every crossing
{ const B0 = Sim.create({ stages: [2, 2, 2], speed: 1, seed: 7 }).D.tip.bankGate;
  const WHEN = [
    ['before the tub reaches the bank gate', m => m.ph === 'ramOut' && m.tubX > 3.12 && m.tubX < 3.2],
    ['tub in the plane of the bank gate, outward', (m, T) => m.ph === 'ramOut' && m.tubX + T.tubL / 2 > B0.hinge[0] + 0.05 && m.tubX - T.tubL / 2 < B0.hinge[0] - 0.05],
    ['after the crossing, tub tipping, door open, ore leaving', m => m.ph === 'tip' && m.door > 0.3 && m.tub.length > 0 && m.tub.length < 8],
    ['tub in the plane of the bank gate, on its way back', (m, T) => m.ph === 'ramBack' && m.tubX + T.tubL / 2 > B0.hinge[0] + 0.05 && m.tubX - T.tubL / 2 < B0.hinge[0] - 0.05],
    ['bank gate closing behind the tub', m => m.bankGate > 0.2 && m.bankGate < 0.8 && (m.ph === 'ramBack' || m.ph === 'unseat')],
    ['bank gate opening', m => m.bankGate > 0.2 && m.bankGate < 0.8 && (m.ph === 'seat' || m.ph === 'wait')],
    ['slide plate half open', m => m.gate > 0.3 && m.gate < 0.7 && m.gateBusy],
    ['slide plate open, lump in the opening', m => m.gate >= 1 && !!m.gateLump],
    ['slide plate closing', m => m.gate > 0.3 && m.gate < 0.7 && !m.gateBusy]];
  for (const [label, when] of WHEN) {
    let at = null, moved = 0, ref = null;
    const { S, w } = measure({ stages: [2, 2, 2], speed: 1, seed: 7 }, 90, (S, i) => { const m = S.mine; if (at === null && i > 600 && when(m, S.D.tip)) at = i; S.opt.stop = at !== null && i >= at && i < at + 480;
      if (at !== null && i === at + 300) ref = [m.tubX, m.bankGate, m.gate, m.tilt, m.z]; if (at !== null && i > at + 300 && i < at + 480 && ref) moved = Math.max(moved, Math.abs(m.tubX - ref[0]), Math.abs(m.bankGate - ref[1]), Math.abs(m.gate - ref[2]), Math.abs(m.tilt - ref[3]), Math.abs(m.z - ref[4])); });
    const T = S.D.tip, vmax = Math.max(T.ram.push * S.D.tempo[1], T.ram.vmax) / HZ * 1.05;
    report.scenarios.push({ name: 'stop: ' + label, atStep: at, leaf: w.leaf, doorOre: w.doorOre, plate: w.plate, movedWhileStopped: moved, cycles: w.cycles, delivered: w.delivered, tubStep: w.jump.tubX });
    ok('stop and restart: ' + label, at !== null && w.leaf.c >= LIMIT.leaf && w.doorOre.c >= -EPS && w.plate.c >= -EPS && w.plateMid.c >= -CHORD && w.doorFixed.c >= LIMIT.doorFixed && moved === 0 && w.dup === 0 && w.lost === 0 && w.jump.tubX <= vmax && w.cycles >= 3,
      at === null ? 'the instant was not reached' : 'stopped at step ' + at + ' for 4 s; leaf ' + num(w.leaf.c) + ', door-ore ' + num(w.doorOre.c, 6) + ', plate-ore ' + num(w.plate.c, 6) + ' (between steps ' + num(w.plateMid.c, 6) + '); gates and tub at rest while stopped (moved ' + moved + '); largest tub step ' + num(w.jump.tubX, 5) + ' (limit ' + num(vmax, 5) + '); ' + w.cycles + ' cycles, ' + w.delivered + ' lumps into the hopper');
  }
}

// ---------- 5. negative controls: each must fail, and for the intended reason
{ const neg = (name, expect, run) => { const w = run(), got = expect(w); report.negative.push({ name, detected: !!got.hit, by: got.by, value: got.value }); ok('negative control is found: ' + name, got.hit, got.by + ' = ' + num(got.value, 6)); };
  neg('tub forced through the shut bank gate', w => ({ hit: w.leaf.c < 0 && /tub|ore|door/.test(w.leaf.id), by: 'bank gate clearance to ' + w.leaf.id, value: w.leaf.c }),
    () => measure({ stages: [2, 2, 2], speed: 1, seed: 7 }, 30, null, S => { const m = S.mine; if (m.ph === 'wait' && m.tub.length) m.ph = 'ramOut';       /* the interlock of the simulation would hold the tub: the fault overrides it */ if (m.ph === 'ramOut' || m.ph === 'wait' || m.ph === 'seat') { m.bankGate = 0; m.bankGateV = 0; if (m.ph === 'ramOut' && m.tubX < 3.9) { m.tubX += 0.004; } } }).w);
  neg('bank gate open flag set while the leaf is still shut (flag without geometry)', w => ({ hit: w.leafAtCrossing < 1, by: 'opening of the leaf during a crossing', value: w.leafAtCrossing }),
    () => measure({ stages: [2, 2, 2], speed: 1, seed: 7 }, 30, null, S => { const m = S.mine; if (m.ph === 'ramOut' && m.tubX > 3.3 && m.tubX < 3.6) m.bankGate = 0.6; }).w);
  neg('bank gate closes early, on the tub (fault gateEarly)', w => ({ hit: w.leaf.c < LIMIT.leaf, by: 'bank gate clearance to ' + w.leaf.id, value: w.leaf.c }), () => measure({ stages: [2, 2, 2], speed: 1, seed: 7, faults: { gateEarly: true } }, 40).w);
  neg('slide plate closes at once, through the lump (fault gateCut)', w => ({ hit: w.plate.c < -EPS, by: 'slide plate clearance to ' + w.plate.id, value: w.plate.c }), () => measure({ stages: [2, 2, 2], speed: 1, seed: 7, faults: { gateCut: true } }, 60).w);
  neg('door stuck shut while the ore leaves (fault doorStuck)', w => ({ hit: w.doorOre.c < -EPS, by: 'door clearance to ' + w.doorOre.id, value: w.doorOre.c }), () => measure({ stages: [2, 2, 2], speed: 1, seed: 7, faults: { doorStuck: true } }, 40).w);
  neg('lump duplicated at the door (fault duplicateLoad)', w => ({ hit: w.dup + w.lost > 0 || w.delivered > 8 * Math.max(1, w.cycles + 1), by: 'lumps counted twice', value: w.dup + w.lost + Math.max(0, w.delivered - 8 * (w.cycles + 1)) }), () => measure({ stages: [2, 2, 2], speed: 1, seed: 7, faults: { duplicateLoad: true } }, 40).w);
}

// ---------- K-036: hoses over the whole tilt. Two definitions of the bend radius: (a) the local one, from three neighbouring points of the drawn
// chain (mean piece length / turn); (b) the one mech/monitor.js uses (hose length / pieces / largest turn). Target: tip.hoseBendMin diameters by (a).
{ const S = Sim.create({ stages: [2, 2, 2], speed: 1, seed: 7 }), m = S.mine, T = S.D.tip, D = S.D, tilts = new Set(), w = T.hoses.map(() => ({ a: Infinity, b: Infinity, slack: Infinity, lenErr: 0, ends: 0, stand: Infinity, at: 0 })); let pair = Infinity;
  const cheeks = T.solids.filter(so => /cylinder stand/.test(so.name));
  for (let i = 0; i < 40 * HZ; i++) { S.step(); if (tilts.has(m.tilt)) continue; tilts.add(m.tilt); const hs = S.hoses(), cp = S.cylinderPose();
    hs.forEach((h, k) => { const p = h.pts, N = p.length - 1, q = w[k]; let L = 0, turnMax = 0;
      for (let j = 1; j <= N; j++) { const u = [p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1], p[j][2] - p[j - 1][2]], lu = Math.hypot(u[0], u[1], u[2]); L += lu;
        for (const so of cheeks) q.stand = Math.min(q.stand, Math.hypot(Math.max(so.min[0] - p[j][0], 0, p[j][0] - so.max[0]), Math.max(so.min[1] - p[j][1], 0, p[j][1] - so.max[1]), Math.max(so.min[2] - p[j][2], 0, p[j][2] - so.max[2])) - T.hoseR);
        if (j < N) { const v = [p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1], p[j + 1][2] - p[j][2]], lv = Math.hypot(v[0], v[1], v[2]), turn = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / lu / lv))); turnMax = Math.max(turnMax, turn); const r = (lu + lv) / 2 / turn; if (r < q.a) { q.a = r; q.at = m.tilt; } } }
      const port = [cp.base[0] + cp.axis[0] * T.hoses[k].port - cp.axis[1] * T.hosePort[1], D.YA + T.hosePort[0], cp.base[2] + cp.axis[1] * T.hoses[k].port + cp.axis[0] * T.hosePort[1]], f = T.hoses[k].from;
      q.b = Math.min(q.b, T.hoses[k].len / N / turnMax); q.slack = Math.min(q.slack, h.slack); q.lenErr = Math.max(q.lenErr, Math.abs(L - T.hoses[k].len)); q.ends = Math.max(q.ends, Math.hypot(p[0][0] - f[0], p[0][1] - f[1], p[0][2] - f[2]) + Math.hypot(p[N][0] - port[0], p[N][1] - port[1], p[N][2] - port[2])); });
    if (hs.length > 1) for (const a of hs[0].pts) for (const b of hs[1].pts) pair = Math.min(pair, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 2 * T.hoseR); }
  const dia = 2 * T.hoseR, target = T.hoseBendMin || 4;
  report.hoses = { target_diameters: target, hose_diameter_tiles: dia, tilts: tilts.size, hoses: w.map((q, k) => ({ hose: k + 1, length: T.hoses[k].len, from: T.hoses[k].from, bend_local_tiles: q.a, bend_local_diameters: q.a / dia, at_tilt_rad: q.at, bend_monitor_definition_diameters: q.b / dia, least_slack: q.slack, length_error: q.lenErr, ends_off: q.ends, clear_of_stand: q.stand })), hose_to_hose: pair };
  console.log('\nHoses over the whole tilt (' + tilts.size + ' different angles); hose diameter ' + dia + ' tiles; design target of this animation: ' + target + ' diameters (no claim of industrial compliance)');
  w.forEach((q, k) => console.log('  hose ' + (k + 1) + ': length ' + T.hoses[k].len + ', smallest bend radius ' + num(q.a) + ' tiles = ' + num(q.a / dia, 2) + ' diameters (local, at tilt ' + num(q.at, 3) + ' rad); by the monitor\'s definition ' + num(q.b / dia, 2) + ' diameters; slack ' + num(q.slack * 100, 1) + ' %; clear of the cylinder stand ' + num(q.stand)));
  ok('hoses (K-036): bend radius at least ' + target + ' hose diameters at every tilt, by the local definition', w.every(q => q.a / dia >= target) && tilts.size > 300, w.map((q, k) => 'hose ' + (k + 1) + ' ' + num(q.a / dia, 2)).join(', ') + ' diameters');
  ok('hoses: fixed length, ends on fitting and port, slack, clear of the cylinder stand and of each other', w.every(q => q.lenErr < 1e-4 && q.ends < 1e-9 && q.slack >= 0.03 && q.stand >= 0.004) && pair >= 0.004, 'length error ' + Math.max(w[0].lenErr, w[1].lenErr).toExponential(1) + ', clear of the stand ' + num(Math.min(w[0].stand, w[1].stand)) + ', hose to hose ' + num(pair));
}

report.results = results; report.failed = failed;
const dir = arg('--report'); if (dir) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'gates.check.json'), JSON.stringify(report, null, 1)); }
console.log('\n' + (results.length - failed) + ' of ' + results.length + ' checks passed' + (QUICK ? ' (quick run)' : '')); process.exit(failed ? 1 : 0);
