// Mine mechanics (TASK-003): every moving part of the mine is state of the one fixed-step simulation. This check runs without a browser.
//   1. the item trace (which lump or ingot changes hands at which step): 5 stages x 4 speeds, 600 s each. It equals the baseline of ALPHA 09A bit for
//      bit (tests/baseline/mine-trace-09a.json). Up to ALPHA 08C it equalled the one of TASK-003a (mine-trace-003a.json, kept unchanged): since 09A the
//      ore lies on real plates in the charging hopper, goes through a gate with two blades and melts lump by lump, so lumps change hands there at other
//      steps. By design nothing changes before that: the first event that differs is a lump on its way to the furnace, never one of the mine; it is
//      stored per run and checked. Against the approved build of TASK-002a (tests/baseline/mine-trace-002a.json, kept unchanged) it
//      differs as declared in TASK-003a (the ore is carried by contacts, the ram waits for the landed cage): the first event that differs is listed
//      per run, and the amounts raised, charged, cast and sold are compared with the approved ones
//   2. every monitor of the mine stays clean in those runs, and each of them has really measured something
//   3. continuity: largest change per step and largest change of speed per step of every state of the mine
//   4. order of the cycle: ram, pawl, bank gate, keps and brake against the cage and the tub, with the margins in steps
//   5. emergency stop and restart at 12 instants (one in every phase of the cycle), full hopper (tub waits in the cage), restart
//   6. change of the mine stage in the running plant (39 > 40, 59 > 60 and back) at 8 instants each, mid-hoist included
//   7. every fault that can be switched on is found by the monitor that is meant to find it
//   8. ropes on the drum (one layer, each rope in its half), hoses (length, slack, bend), slide gate, tub load, determinism
// node tests/mine.check.js [--report <dir>]            exit code 1 when a check fails
// node tests/mine.check.js --baseline <dir>            writes tests/baseline/mine-trace-002a.json from the simulation in <dir> (design.js, sim.js,
//                                                       loadbay.js of the approved commit, e.g. taken with `git show 38258b2:<path>`)
// node tests/mine.check.js --baseline09a [--approved <dir>] [--before <dir>]   writes tests/baseline/mine-trace-09a.json from THIS simulation. Only after a change of
//                                                       the trace that has been declared and reviewed. With --approved <dir> (the mech directory of the
//                                                       approved build) the first event that differs from that build is stored per run, with --before <dir>
//                                                       (the mech directory of ALPHA 08C) the same against that build.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const MECH = path.join(__dirname, '..', 'tools', 'handover', 'mech'), BASEFILE = path.join(__dirname, 'baseline', 'mine-trace-002a.json'), BASE9A = path.join(__dirname, 'baseline', 'mine-trace-09a.json');
const HZ = 120, SECONDS = 600, TYPES = ['own', 'load', 'impact', 'spill', 'hatch', 'bucketPick', 'contact', 'gripMiss', 'attach', 'supportContact', 'release', 'pourStart', 'cast', 'sale'], TSET = new Set(TYPES);
const PHASES = ['below', 'up', 'kepsIn', 'seat', 'wait', 'ramOut', 'tip', 'tipBack', 'ramBack', 'unseat', 'kepsOut', 'down'];
const STOPS = [[1, 'below', 0.5], [1, 'up', 0.5], [1, 'kepsIn', 0.5], [1, 'seat', 0.5], [0, 'wait', 0], [1, 'ramOut', 0.5], [1, 'tip', 0.6], [2, 'tipBack', 0.5], [1, 'ramBack', 0.5], [0, 'unseat', 0.5], [1, 'kepsOut', 0.5], [2, 'down', 0.5]];       // speed, phase, part of the phase
const KNOWN = { speed: 0, n: 4600 };       // an instant at which the approved build loses a lump at the head of the bucket elevator when it is stopped (not part of the mine). A fixed step, not a phase: in which phase the mine is at that step depends on the length of its cycle

// ---------- one run: item trace, optional monitors, optional hook before each step
function evLine(n, e) { return n + '|' + e.type + '|' + (e.id === undefined ? (e.ids || []).map(x => x.id === undefined ? x : x.id).join(',') : e.id) + '|' + (e.kind || '') + '|' + (e.from || '') + '|' + (e.to || '') + '\n'; }
function run(Sim, Mon, opt, seconds, hook, state, lines) {
  const S = Sim.create(opt), W = Mon ? Mon.monitor(S) : null, hs = crypto.createHash('sha256'), h = crypto.createHash('sha256'), hp = crypto.createHash('sha256'), hq = crypto.createHash('sha256'), f8 = new Float64Array(1), b8 = Buffer.from(f8.buffer);
  let events = 0, own = 0, restages = 0;
  for (let i = 0; i < seconds * HZ; i++) {
    if (hook) hook(S, W); S.step(); if (W) W.check();
    if (state) { const m = S.mine; hs.update([m.ph, m.timer, m.z, m.zV, m.xi, m.xi2, m.drumA, m.motorA, m.brake, m.keps, m.onKeps, m.tubX, m.tilt, m.ram, m.ramV, m.pawl, m.bankGate, m.door, m.gate, m.gateT, m.cylinder, m.tub.length, S.items.length].join(',') + ';'); }       // everything of the mine that does not depend on its stage
    for (const e of S.ev) { if (e.type === 'restage') restages++; if (!TSET.has(e.type)) continue; events++; if (e.type === 'own') own++; const l = evLine(S.n, e); h.update(l); if (lines) lines.push(l); }
    if (S.n % HZ === 0) for (const it of S.items) for (let a = 0; a < 3; a++) { f8[0] = it.p[a]; hp.update(b8); if (it.owner !== 'tub') hq.update(b8); }
  }
  return { S, W, events, own, restages, state: hs.digest('hex').slice(0, 24), hash: h.digest('hex').slice(0, 24), positions: hp.digest('hex').slice(0, 24), positionsNoTub: hq.digest('hex').slice(0, 24) };
}
const counters = S => ({ created: S.created, charged: S.charged, cast: S.cast, sold: S.sold, spilled: S.spilled, items: S.items.length });
// steps at which each phase of the cycle begins (first full cycle after the start) and how long it lasts
function timeline(Sim, speed, seconds) { const S = Sim.create({ stages: [2, 2, 2], speed }), m = S.mine, out = []; let last = m.ph, n0 = 0;
  for (let i = 0; i < seconds * HZ; i++) { S.step(); if (m.ph !== last) { out.push({ ph: last, from: n0, steps: S.n - n0 }); last = m.ph; n0 = S.n; } } return out; }
function stopInstants(Sim) { const tl = {}; return STOPS.map(([speed, ph, part]) => { const t = tl[speed] || (tl[speed] = timeline(Sim, speed, 120)), seg = t.filter(s => s.ph === ph)[1]; return { speed, ph, n: seg.from + Math.floor(seg.steps * part) }; }); }
function stopRun(Sim, Mon, speed, n, hold, seconds) { const S = Sim.create({ stages: [2, 2, 2], speed }), W = Mon ? Mon.monitor(S) : null, at = {}; let brake = null, moving = null;
  for (let i = 0; i < seconds * HZ; i++) { S.opt.stop = S.n >= n && S.n < n + hold; if (S.n === n) Object.assign(at, { ph: S.mine.ph, tub: S.mine.tub.length, belt: S.items.filter(q => q.owner === 'belt').length, z: S.mine.z, zV: S.mine.zV });
    if (S.n === n + hold - 1) { const m = S.mine; brake = m.brake; moving = [m.zV, m.tubXV, m.tiltV, m.ramV, m.bankGateV].some(v => v !== 0 && v !== undefined); } S.step(); if (W) W.check(); }
  return { S, W, at, brake, moving }; }

// ---------- baseline from the approved build
if (arg('--baseline')) {
  const dir = path.resolve(arg('--baseline')), Sim = require(path.join(dir, 'sim.js')), runs = [], t0 = Date.now();
  for (let k = 0; k < 5; k++) for (let sp = 0; sp < 4; sp++) { const r = run(Sim, null, { stages: [k, k, k], speed: sp }, SECONDS); runs.push(Object.assign({ stage: k, speed: sp, events: r.events, own: r.own, hash: r.hash, positions: r.positions, positionsNoTub: r.positionsNoTub }, counters(r.S))); }
  const stops = stopInstants(Sim).concat([Object.assign({ ph: 'down', known: true }, KNOWN)]).map(s => Object.assign(s, { spilled: stopRun(Sim, null, s.speed, s.n, 3 * HZ, 150).S.spilled }));
  fs.writeFileSync(BASEFILE, JSON.stringify({ about: 'approved behaviour of commit 38258b2 (TASK-002a): per run the hash of the ordered item event stream (step|type|id(s)|kind|from|to), the number of events, a digest of all item positions once a second (positions; positionsNoTub: without the lumps in the tub) and the counters at the end; stops: the instants of the emergency stop test with the material the approved build loses there', seconds: SECONDS, types: TYPES, runs, stops }, null, 1));
  console.log('baseline written: ' + BASEFILE + ' (' + runs.length + ' runs, ' + stops.length + ' stop instants, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)'); process.exit(0);
}

// ---------- baseline of ALPHA 09A from this simulation
if (process.argv.includes('--baseline09a')) {
  const Sim = require(path.join(MECH, 'sim.js')), Old = arg('--approved') ? require(path.join(path.resolve(arg('--approved')), 'sim.js')) : null, Bef = arg('--before') ? require(path.join(path.resolve(arg('--before')), 'sim.js')) : null, runs = [], t0 = Date.now(), prev = fs.existsSync(BASE9A) ? JSON.parse(fs.readFileSync(BASE9A, 'utf8')) : null;
  const jobs = []; for (let k = 0; k < 5; k++) for (let sp = 0; sp < 4; sp++) jobs.push([k, sp]);
  runs.push(...require('./lib/par.js').map(__filename, 'baseline09a', jobs, ([k, sp]) => { const la = [], r = run(Sim, null, { stages: [k, k, k], speed: sp }, SECONDS, null, false, la), row = Object.assign({ stage: k, speed: sp, events: r.events, own: r.own, hash: r.hash, positions: r.positions }, counters(r.S));
    const first = (B, key) => { const o = prev && prev.runs.find(q => q.stage === k && q.speed === sp); if (!B) { if (o && o[key]) row[key] = o[key]; return; }
      const lb = []; run(B, null, { stages: [k, k, k], speed: sp }, SECONDS, null, false, lb); let i = 0; while (i < la.length && i < lb.length && la[i] === lb[i]) i++;
      const f = l => { if (!l) return null; const q = l.trim().split('|'); return { step: +q[0], t: +(q[0] / HZ).toFixed(3), type: q[1], id: q[2], kind: q[3], from: q[4], to: q[5] }; }; row[key] = { index: i, approved: f(lb[i]), now: f(la[i]) }; };
    first(Old, 'firstDifference'); first(Bef, 'firstDifference08c');
    return row; }));
  fs.writeFileSync(BASE9A, JSON.stringify({ about: 'behaviour of ALPHA 09A: per run the hash of the ordered item event stream (step|type|id(s)|kind|from|to), the number of events, a digest of all item positions once a second and the counters at the end; firstDifference: the first event of the stream that differs from the approved build of TASK-002a (mine-trace-002a.json), found by running both builds; firstDifference08c: the same against ALPHA 08C', seconds: SECONDS, types: TYPES, runs }, null, 1));
  console.log('baseline written: ' + BASE9A + ' (' + runs.length + ' runs, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)'); process.exit(0);
}

// ---------- the check
const DS = require(path.join(MECH, 'design.js')), Sim = require(path.join(MECH, 'sim.js')), Mon = require(path.join(MECH, 'monitor.js')), BASE = JSON.parse(fs.readFileSync(BASEFILE, 'utf8')), NOW9A = fs.existsSync(BASE9A) ? JSON.parse(fs.readFileSync(BASE9A, 'utf8')) : { runs: [] };
const T0 = Date.now(), results = [], tables = {}, timing = {};
const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail: detail || '' }); console.log((pass ? 'ok   ' : 'FAIL ') + name + (detail ? '  —  ' + detail : '')); };
const clean = W => Object.keys(W.count).length === 0, why = W => clean(W) ? 'no monitor failed' : JSON.stringify(W.count) + ' first: ' + W.fails.slice(0, 2).map(f => f.t + ' s ' + f.check + ' | ' + f.detail).join(' ; ');
const table = (title, head, rows) => { tables[title] = { head, rows }; const w = head.map((h, i) => Math.max(String(h).length, ...rows.map(r => String(r[i]).length))); console.log('\n' + title); for (const r of [head].concat(rows)) console.log('  ' + r.map((c, i) => String(c).padEnd(w[i])).join('  ')); console.log(''); };
const num = (v, d) => v === undefined ? '-' : Math.abs(v) < 1e-3 && v !== 0 ? v.toExponential(1) : (+v).toFixed(d === undefined ? 4 : d);
const section = (name, f) => { const t = Date.now(); f(); timing[name] = (Date.now() - t) / 1000; };
const MAX = {}; const merge = W => { for (const k in W.max) if (!(W.max[k] <= MAX[k])) MAX[k] = W.max[k]; };

// 1 + 2: trace against the approved build, monitors in the same runs
section('trace and monitors, 20 runs of 600 s', () => {
  const rows = [], rows2 = []; let same = 0, cleanRuns = 0, pos = 0, declared = 0, known = 0; const dirty = [], off = [], pct = (a, b) => (b ? (100 * (a - b) / b).toFixed(1) : '0.0') + ' %';
  const done = require('./lib/par.js').map(__filename, 'runs', BASE.runs, b => { const r = run(Sim, Mon, { stages: [b.stage, b.stage, b.stage], speed: b.speed }, BASE.seconds); return { hash: r.hash, positions: r.positions, events: r.events, own: r.own, counters: counters(r.S), W: { count: r.W.count, max: r.W.max, fails: r.W.fails.slice(0, 5) } }; });
  for (const [bi, b] of BASE.runs.entries()) { const r = done[bi], c = r.counters, n = NOW9A.runs.find(q => q.stage === b.stage && q.speed === b.speed) || {}, fd = n.firstDifference; merge(r.W);
    const t = r.hash === n.hash && r.events === n.events && r.own === n.own && ['created', 'charged', 'cast', 'sold', 'spilled', 'items'].every(k => c[k] === n[k]); if (t) same++; if (clean(r.W)) cleanRuns++; else dirty.push('stage ' + b.stage + ' speed ' + b.speed + ': ' + why(r.W)); if (r.positions === n.positions) pos++;
    // against the approved build: nothing lost; the mine cycle is about 1.9 s longer (the ram waits for the landed cage and goes home before the cage
    // leaves), so where the mine sets the pace less is raised. Declared band: raised, charged and cast between 88 % and 101 % of the approved
    // amounts, the sales the same or one truck load (8 ingots) later.
    const inBand = (x, y) => x >= 0.88 * y && x <= 1.01 * y + 1, band = c.spilled === 0 && (c.sold === b.sold || c.sold === b.sold - 8) && inBand(c.created, b.created) && inBand(c.charged, b.charged) && inBand(c.cast, b.cast); if (band) declared++; else off.push('stage ' + b.stage + ' speed ' + b.speed + ': ' + [c.created, c.charged, c.cast, c.sold, c.spilled].join('/') + ' against ' + [b.created, b.charged, b.cast, b.sold, 0].join('/')); if (fd) known++;
    rows.push([b.stage, b.speed, n.events, r.events, n.hash, r.hash === n.hash ? 'same' : r.hash, r.positions === n.positions ? 'same' : 'DIFFERENT', Object.keys(r.W.count).length]);
    rows2.push([b.stage, b.speed, r.hash === b.hash ? 'same' : 'differs', fd ? fd.index : '-', fd && fd.approved ? fd.approved.t + ' s: ' + fd.approved.type + ' ' + fd.approved.kind + ' ' + fd.approved.id + ' ' + fd.approved.from + '>' + fd.approved.to : '-', fd && fd.now ? fd.now.t + ' s: ' + fd.now.type + ' ' + fd.now.kind + ' ' + fd.now.id + ' ' + fd.now.from + '>' + fd.now.to : '-', [b.created, b.charged, b.cast, b.sold].join('/'), [c.created, c.charged, c.cast, c.sold].join('/'), pct(c.created, b.created), pct(c.charged, b.charged), pct(c.cast, b.cast), c.sold - b.sold, c.spilled]); }
  table('Item trace against the baseline of ALPHA 09A (' + BASE.seconds + ' s per run)', ['stage', 'speed', 'events baseline', 'events now', 'hash baseline', 'hash now', 'positions of all items', 'failed monitors'], rows);
  table('Against the approved build of TASK-002a: first event that differs, and amounts after ' + BASE.seconds + ' s', ['stage', 'speed', 'trace', 'events before the first difference', 'approved build: event at that place', 'now: event at that place', 'raised/charged/cast/sold approved', 'now', 'raised', 'charged', 'cast', 'sold (ingots, difference)', 'lost'], rows2);
  ok('item trace identical to the baseline of ALPHA 09A in all ' + BASE.runs.length + ' runs', same === BASE.runs.length, same + ' of ' + BASE.runs.length + ' runs: same hash, number of events and counters');
  ok('positions of all items identical to the baseline of ALPHA 09A (sampled once a second)', pos === BASE.runs.length, pos + ' of ' + BASE.runs.length + ' runs');
  ok('against the approved build of TASK-002a: the trace differs as declared, nothing is lost, sales are the same, amounts stay within the declared band', declared === BASE.runs.length && known === BASE.runs.length, declared + ' of ' + BASE.runs.length + ' runs with raised, charged and cast between 88 % and 101 % of the approved amounts, sales equal or one truck load later, nothing lost; first difference on record for ' + known + ' runs' + (off.length ? '; outside: ' + off.slice(0, 3).join(' || ') : ''));
  { const own = e => e && e.type === 'own' && e.kind === 'ore' && e.from === 'flight' && e.to === 'hopF', d8 = BASE.runs.map(b => (NOW9A.runs.find(q => q.stage === b.stage && q.speed === b.speed) || {}).firstDifference08c), good = d8.filter(d => d && d.index >= 60 && own(d.approved) && own(d.now) && d.approved.id === d.now.id && Math.abs(d.now.step - d.approved.step) <= 2);
    ok('against ALPHA 08C: mine, belt and everything else before the charging hopper are the same event by event; the first event that differs is the first lump that comes into the hopper', good.length === BASE.runs.length, good.length + ' of ' + BASE.runs.length + ' runs on record; ' + (d8[0] ? d8[0].index + ' equal events before it, at most ' + Math.max(...d8.map(d => d ? Math.abs(d.now.step - d.approved.step) : 0)) + ' steps apart there' : 'no record')); }
  ok('all monitors clean in all ' + BASE.runs.length + ' runs', cleanRuns === BASE.runs.length, cleanRuns + ' clean' + (dirty.length ? '; ' + dirty.slice(0, 3).join(' || ') : ''));
  // each monitor of the mine has measured: the recorded extreme must show that the part has moved through its range
  const D = DS.design(2, 2, 2), seen = [['tipping cylinder: longest', v => v > 0.77], ['tub door: widest, against the tub (rad)', v => v > D.tip.maxTilt], ['wraps on the drum, rope 1', v => v > 4.5], ['wraps on the drum, rope 2', v => v > 4.5], ['change per step: ram', v => v > 0.005], ['change per step: bankGate', v => v > 0.015],
    ['change per step: counter', v => v > 0.015], ['change per step: gate', v => v > 0.04], ['hose 2: largest move of a point in one step', v => v > 1e-4], ['fleet angle, degrees', v => v > 0.2 && v < 1.5], ['counterweight: elastic stretch', v => v > 0.001], ['rim vs contact: tub', v => v >= 0], ['intermediate wheel vs motor (first gear stage)', v => v >= 0], ['brake disc vs drum', v => v >= 0], ['coupling vs motor', v => v >= 0], ['lump to the beams of the headframe (smallest, as -x)', v => v < -0.01 && v > -0.2], ['cradle to the edge of the bank floor (smallest, as -x)', v => v < -0.01 && v > -0.1]];
  const missing = seen.filter(([k, f]) => !(k in MAX) || !f(MAX[k])).map(q => q[0] + ' = ' + MAX[q[0]]);
  ok('the monitors of the mine have measured the full motion', missing.length === 0, missing.length ? 'not exercised: ' + missing.join(', ') : seen.length + ' recorded extremes show cylinder, door, ropes, ram, gates, hoses, wheels and the heaped load moving through their range');
});

// 3: continuity table and limits
section('continuity', () => {
  const D = DS.design(2, 2, 2), M = Mon.monitor(Sim.create({})).MINE, rows = [];
  const unit = { ram: 'tiles', bankGate: '0..1', door: 'rad', gate: '0..1', pawl: '0..1', keps: '0..1', brake: '0..1', cylinder: 'tiles', counter: 'tiles', cage: 'tiles', tilt: 'rad', tubX: 'tiles', yLeave: 'tiles', z: 'tiles' };
  for (const k of Object.keys(unit)) rows.push([k, unit[k], num(MAX['change per step: ' + k], 5), num(MAX['change per step: ' + k] * HZ, 3), num(MAX['change of speed per step: ' + k], 4), num(MAX['change of speed per step: ' + k] * HZ, 2)]);
  table('Continuity of the mine state over all 20 runs (largest values)', ['state', 'unit', 'change per step', 'as speed (/s)', 'change of speed per step (/s)', 'as acceleration (/s2)'], rows);
  const lim = [['ram: speed', Math.max(D.tip.ram.vmax, D.tip.ram.push * Math.max(...D.tempo))], ['ram: change of speed in one step', Math.max(D.tip.ram.acc, D.tip.ram.pushAcc) / HZ], ['bankGate: speed', D.tip.bankGate.rate], ['bankGate: change of speed in one step', D.tip.bankGate.acc / HZ], ['ram: step against its speed', M.snap], ['bankGate: step against its speed', 1e-9]];
  const bad = lim.filter(([k, v]) => !(MAX[k] <= v * (1 + 1e-6) + 1e-9));
  ok('ram and bank gate keep their speed and acceleration limits', bad.length === 0, lim.map(([k, v]) => k + ' ' + num(MAX[k]) + ' (limit ' + num(v) + ')').join('; '));
  const H = D.hoist, vz = (H.vmax * Math.max(...D.tempo) + 0.2) / HZ, vc = Math.hypot(D.tip.cylinder.eye[0], D.tip.cylinder.eye[1]) * Math.max(...D.tempo) / HZ, vy = H.rope.pitch / (2 * Math.PI) * H.vmax * Math.max(...D.tempo) / H.drumR / HZ * 1.001;       // fastest winding (+ 0.2 for the stretch), fastest tilt at the rod eye, one pitch per turn of the drum
  ok('cage, counterweight, cylinder and rope leaving point move without a jump', MAX['change per step: cage'] <= vz && MAX['change per step: counter'] <= vz && MAX['change per step: cylinder'] <= vc && MAX['change per step: yLeave'] <= vy,
    'largest step: cage ' + num(MAX['change per step: cage']) + ', counterweight ' + num(MAX['change per step: counter']) + ', cylinder ' + num(MAX['change per step: cylinder']) + ', leaving point ' + num(MAX['change per step: yLeave'], 6) + ' tiles (limits ' + num(vz) + ', ' + num(vz) + ', ' + num(vc) + ', ' + num(vy, 6) + ')');
});

// 4: order of the cycle
section('order of the cycle', () => {
  const rows = [], bad = [];
  for (const sp of [0, 1, 2, 3]) { const S = Sim.create({ stages: [2, 2, 2], speed: sp }), m = S.mine, D = S.D, T = D.tip, C = D.hoist.cage; let last = m.ph, n0 = 0, cyc = 0, mk = {}, seatJump = 0, pf = S.cageFloor(), gateShutAtOpen = true, wasBusy = false, minClosed = 1e9, closedAt = 0, lowAtBolt = 0, pawlLead = 1, pg = 0;
    const mark = (k, v) => { if (!(k in mk)) mk[k] = v === undefined ? S.n : v; }, cycles = [];
    for (let i = 0; i < 300 * HZ; i++) { const ph0 = m.ph; S.step(); const fl = S.cageFloor(); if (ph0 === 'seat' && m.ph === 'wait') seatJump = Math.max(seatJump, Math.abs(fl - pf)); pf = fl;       // the step in which the cage is handed from the rope to the keps
      if (m.gateBusy && !wasBusy) { if (pg !== 0) gateShutAtOpen = false; minClosed = Math.min(minClosed, S.n - closedAt); } if (m.gate > 0) closedAt = -1; else if (closedAt < 0) closedAt = S.n; wasBusy = m.gateBusy; pg = m.gate;
      if (m.keps > 0 && m.keps < 1) lowAtBolt = Math.max(lowAtBolt, D.hoist.keps.bolt[1] + D.hoist.keps.boltSize[1] / 2 - fl);
      if (m.ph === 'tip') pawlLead = Math.min(pawlLead, Math.max(0, 1 - 2 * Math.hypot(T.ram.pawl.pin[0], T.ram.pawl.pin[1]) * Math.sin(m.tilt / 2) / T.ram.pawl.clear) - m.pawl);
      if (m.ph !== last) { if (m.ph === 'kepsIn') { if (cyc) cycles.push(mk); cyc++; mk = {}; } mark('start ' + m.ph); last = m.ph; n0 = S.n; }
      if (!cyc) continue; const inCage = m.ram > C.x - C.w / 2;
      if (inCage) mark('head enters the cage'); if (m.ramOn) mark('head at the tub'); if (m.pawl >= 1) mark('pawl hooked'); if (m.tubX > T.xCage) mark('tub moves'); if (m.bankGate >= 1) mark('gate open'); if (m.tubX + T.tubL / 2 >= T.bankGate.hinge[0]) mark('tub nose at the leaf');
      if ('start ramBack' in mk) { if (m.bankGate <= 0) mark('gate shut'); if (m.ram === T.ram.rest) mark('head home'); if (!inCage) mark('head out of the cage'); } if ('start unseat' in mk) { if (m.pawl <= 0) mark('pawl lifted'); if (m.zV > 0) mark('cage lifts off'); }
      if (inCage && !(m.ph === 'kepsIn' || m.ph === 'seat' || m.ph === 'wait' || m.ph === 'ramOut' || m.ph === 'tip' || m.ph === 'tipBack' || m.ph === 'ramBack' || m.ph === 'unseat')) bad.push('speed ' + sp + ': head in the cage in ' + m.ph);
      if (m.ph === 'ramBack' && m.tubXV !== 0 && m.pawl < 1) bad.push('speed ' + sp + ': tub pulled without the pawl'); }
    const mg = (a, b) => Math.min(...cycles.map(c => c[b] - c[a])), r = { speed: sp, cycles: cycles.length, a: mg('head at the tub', 'tub moves'), b: mg('pawl hooked', 'tub moves'), c: mg('gate open', 'tub nose at the leaf'), d: mg('gate shut', 'start down'), e: mg('head home', 'start down'), f: mg('pawl lifted', 'cage lifts off'), g: mg('start kepsIn', 'head enters the cage'), h: mg('head out of the cage', 'start down') };
    rows.push([sp, r.cycles, r.g, r.a, r.b, r.c, r.f, r.h, r.e, r.d, num(pawlLead, 3), num(seatJump, 6), num(lowAtBolt, 5), gateShutAtOpen ? 'yes, >= ' + minClosed + ' steps' : 'NO']);
    for (const k of 'abcdefgh') if (!(r[k] > 0)) bad.push('speed ' + sp + ': margin ' + k + ' = ' + r[k]); if (!gateShutAtOpen) bad.push('speed ' + sp + ': slide gate opened before it had closed'); if (seatJump > 0.15 / HZ + 1e-4) bad.push('speed ' + sp + ': cage floor jumps by ' + seatJump + ' when it seats'); if (lowAtBolt > 0) bad.push('speed ' + sp + ': cage floor below the bolt tops while the bolts move'); if (pawlLead < -1e-12) bad.push('speed ' + sp + ': pawl in the way of the rising pin');
  }
  table('Order of the cycle, stage index 2: smallest margins in steps of 1/120 s over all cycles of 300 s', ['speed', 'cycles', 'head enters the cage after kepsIn began', 'head at the tub before the tub moves', 'pawl hooked before the tub moves', 'gate open before the tub nose is at the leaf', 'pawl lifted before the cage lifts off', 'head out of the cage before the cage leaves', 'head home before the cage leaves', 'gate shut before the cage leaves', 'pawl ahead of the rising pin (0..1)', 'step of the cage floor when it is handed to the keps', 'floor below bolt tops while bolts move', 'slide gate shut before it opens again'], rows);
  ok('order of the cycle: ram, pawl, bank gate and keps always lead the cage and the tub', bad.length === 0, bad.length ? bad.slice(0, 4).join('; ') : 'all margins positive at 4 speeds; the head is in the cage only between kepsIn and unseat; the cage floor moves no faster than the creep speed when it is handed to the keps');
});

// 5: emergency stop and restart, full hopper
section('emergency stop, full hopper, restart', () => {
  const rows = [], bad = []; let loadedBelt = 0, midShaft = 0; const inst = stopInstants(Sim), ref = BASE.stops || [];
  inst.concat([Object.assign({ ph: 'step of the approved build', known: true }, KNOWN)]).forEach((s, i) => { const r = stopRun(Sim, Mon, s.speed, s.n, 3 * HZ, 150), b = ref[i] || {}, c = Object.assign({}, r.W.count); merge(r.W);
    const samePlace = true, spillOk = s.known ? r.S.spilled <= 1 : r.S.spilled === 0; if (s.known && r.S.spilled) delete c['receiving volume'];       // (the instants are those of this build: the cycle is not the approved one any more)
    const good = samePlace && spillOk && (s.known || r.at.ph === s.ph) && Object.keys(c).length === 0 && r.brake === 1 && !r.moving && r.S.mine.ph !== undefined && r.S.created > 0; if (!good) bad.push(s.ph + ' at step ' + s.n + ': ' + (samePlace ? '' : 'instant differs from the approved build (' + b.ph + ' ' + b.n + '); ') + (spillOk ? '' : 'lost ' + r.S.spilled + ' (approved ' + b.spilled + '); ') + why(r.W));
    if (r.at.belt > 0) loadedBelt++; if (r.at.tub > 0 && Math.abs(r.at.zV) > 0.5) midShaft++;
    rows.push([s.speed, s.known ? r.at.ph + ' (known loss at the elevator)' : s.ph, s.n, r.at.tub, r.at.belt, num(r.at.z, 2), num(r.at.zV, 2), r.brake, r.moving ? 'MOVING' : 'at rest', r.S.spilled, b.spilled, Object.keys(c).length ? JSON.stringify(c) : 'clean']); });
  table('Emergency stop for 3 s and restart, stage index 2 (run 150 s)', ['speed', 'stopped in', 'at step', 'lumps in the tub', 'lumps on the belt', 'cage z', 'cage speed', 'brake after 3 s', 'mine after 3 s', 'material lost', 'lost in the approved build', 'monitors'], rows);
  ok('emergency stop and restart at ' + inst.length + ' instants (every phase of the cycle): monitors clean, brake applied, everything at rest', bad.length === 0, bad.length ? bad.slice(0, 3).join(' || ') : loadedBelt + ' instants with ore on the belt, ' + midShaft + ' with the loaded cage moving in the shaft; at the instant known from the approved build (a lump lost at the head of the bucket elevator, not part of the mine) at most that one lump is lost');
  ok('the stop instants include a loaded belt and a loaded cage in mid-shaft', loadedBelt >= 3 && midShaft >= 1, loadedBelt + ' / ' + midShaft);
  // full hopper: without trucks the depot fills, production stops from the far end, and the loaded tub waits in the cage with the ram at the tub
  const S = Sim.create({ stages: [2, 2, 2], speed: 3, trucks: false }), W = Mon.monitor(S), m = S.mine; let waited = 0, n = 0, state = null;
  while (n < 3600 * HZ && waited < 60 * HZ) { S.step(); W.check(); n++; if (m.ph === 'wait' && m.tub.length === S.D.tip.lumps) { waited++; if (waited === 30 * HZ) state = { ramOn: m.ramOn, pawl: m.pawl, gate: m.bankGate, keps: m.keps, brake: m.brake, onKeps: m.onKeps, hop: S.hop.M.list.length }; } else waited = 0; }
  const c0 = S.created; ok('full hopper: the loaded tub waits in the cage on the keps, ram at the tub, bank gate open, brake applied', clean(W) && waited >= 60 * HZ && state && state.ramOn && state.pawl === 1 && state.gate === 1 && state.keps === 1 && state.brake === 1 && state.onKeps, 'after ' + (n / HZ).toFixed(0) + ' s without trucks: ' + JSON.stringify(state) + '; ' + why(W));
  S.opt.trucks = true; for (let i = 0; i < 400 * HZ; i++) { S.step(); W.check(); } merge(W);
  ok('full hopper: restart under load when trucks return', clean(W) && S.created > c0 && S.spilled === 0, 'loads raised after the restart: ' + (S.created - c0) / S.D.tip.lumps + '; ' + why(W));
});

// 6: change of stage in the running plant
section('change of stage', () => {
  const deq = (a, b) => typeof a === 'function' ? true : a && typeof a === 'object' ? !!b && typeof b === 'object' && Object.keys(a).every(k => deq(a[k], b[k])) && Object.keys(b).every(k => k in a) : a === b;
  const refs = {}, ref = k => refs[k] || (refs[k] = run(Sim, null, { stages: [k, 2, 2], speed: 1 }, 120, null, true)), tl = timeline(Sim, 1, 60), at = (ph, part) => { const s = tl.filter(q => q.ph === ph)[1]; return s.from + Math.floor(s.steps * part); };
  const inst = [['up', 0.5], ['down', 0.5], ['seat', 0.5], ['ramOut', 0.5], ['tip', 0.6], ['ramBack', 0.5], ['kepsOut', 0.5], ['below', 0.5]], rows = [], bad = []; let nRuns = 0;
  ok('the stage of the mine changes neither the item trace nor the motion of the mine', [0, 1, 3, 4].every(k => ref(k).hash === ref(2).hash && ref(k).state === ref(2).state), 'stages [k, 2, 2], k = 0..4, 120 s at speed 1: trace ' + [0, 1, 2, 3, 4].map(k => ref(k).hash.slice(0, 8)).join(' ') + '; mine state at every step ' + [0, 1, 2, 3, 4].map(k => ref(k).state.slice(0, 8)).join(' '));
  for (const [from, to, label] of [[1, 2, 'level 39 > 40'], [2, 3, 'level 59 > 60'], [3, 2, 'level 60 > 59'], [2, 1, 'level 40 > 39']]) { let good = 0, worst = 0; const dirty = [];
    for (const [ph, part] of inst) { const n = at(ph, part); let obj = null, phAt = null, turn = 0, before = null; nRuns++;
      const r = run(Sim, Mon, { stages: [from, 2, 2], speed: 1 }, 120, S => { if (!obj) obj = [S.D, S.D.hoist, S.D.hoist.cage, S.D.tip, S.mine]; if (S.n === n) { phAt = S.mine.ph; before = [S.mine.sheaveA, S.mine.sheave2A]; S.restage(to); } else if (S.n === n + 1) turn = Math.max(Math.abs(S.mine.sheaveA - before[0]), Math.abs(S.mine.sheave2A - before[1])); }, true);
      merge(r.W); worst = Math.max(worst, turn);
      const same = r.hash === ref(to).hash, kept = r.state === ref(to).state, design = deq(r.S.D, DS.design(to, 2, 2)), ident = obj[0] === r.S.D && obj[1] === r.S.D.hoist && obj[2] === r.S.D.hoist.cage && obj[3] === r.S.D.tip && obj[4] === r.S.mine;
      if (same && kept && design && ident && clean(r.W) && r.restages === 1 && phAt === ph && turn <= 2 * 1.3 / 0.4 / HZ) good++; else dirty.push(ph + ': trace ' + same + ', mine state ' + kept + ', design ' + design + ', same objects ' + ident + ', events ' + r.restages + ', sheave step ' + turn + ', ' + why(r.W)); }
    rows.push([label, from + ' > ' + to, inst.map(q => q[0]).join(' '), good + ' of ' + inst.length, num(worst, 4)]); if (dirty.length) bad.push(label + ': ' + dirty.slice(0, 2).join(' | ')); }
  table('Change of the mine stage in the running plant (speed 1, 120 s per run)', ['change', 'stage index', 'changed in the middle of', 'monitors clean, same trace, same mine state at every step, design patched in place', 'largest turn of a sheave in the step of the change (rad)'], rows);
  ok('change of stage at ' + inst.length + ' instants in 4 directions (' + nRuns + ' runs): nothing is reset, monitors clean, trace unchanged', bad.length === 0, bad.length ? bad.slice(0, 2).join(' || ') : 'phase, timers, positions and angles of the mine are at every step those of a plant that never changed its stage; the design objects are patched in place and equal a fresh design of the new stage; one restage event per change; the sheaves turn on without a jump');
  const S = Sim.create({ stages: [2, 2, 2], speed: 1 }); let evs = 0; const r1 = S.restage(2), r2 = S.restage(7), r3 = S.restage('x'); for (let i = 0; i < 10; i++) { S.step(); evs += S.ev.filter(e => e.type === 'restage').length; }
  S.restage(3); S.step(); const e = S.ev.find(q => q.type === 'restage');
  ok('restage: the same stage changes nothing, a wrong stage is refused, the event names both stages', r1 === true && r2 === false && r3 === false && evs === 0 && e && e.from === 2 && e.to === 3 && S.D.stages[0] === 3 && S.opt.stages[0] === 3, JSON.stringify({ same: r1, seven: r2, text: r3, events: evs, event: e && { from: e.from, to: e.to } }));
});

// 7: faults
section('faults', () => {
  const F = [['drawSign', 'visible rotation'], ['ropeSlip', 'rope continuity'], ['detachedRope', 'rope attachment'], ['duplicateLoad', 'single owner'], ['ramThroughCage', 'tub ram'], ['gateEarly', 'bank gate'], ['cwOffGuide', 'counterweight'], ['brakeOpen', 'brake'], ['gateCut', 'slide gate'], ['doorStuck', 'tub door'], ['ramEarly', 'interlock order'], ['pawlLate', 'interlock order'], ['lateralOffset', 'ore contact'], ['intersectingPair', 'ore contact'], ['blockedOutlet', 'slide gate']], rows = [], bad = [];
  const go = (faults, stop) => { const S = Sim.create({ stages: [2, 2, 2], speed: 1, faults }), W = Mon.monitor(S); for (let i = 0; i < 60 * HZ; i++) { if (stop) S.opt.stop = S.n >= 400 && S.n < 700; S.step(); W.check(); } return W; };
  const W0 = go({}, true); if (!clean(W0)) bad.push('run without a fault: ' + why(W0));
  for (const [f, check] of F) { const W = go({ [f]: f === 'lateralOffset' ? 0.03 : f === 'intersectingPair' ? 0.05 : true }, f === 'brakeOpen'), hit = W.count[check] > 0; if (!hit) bad.push(f + ' not found by "' + check + '"'); rows.push([f, check, hit ? 'found' : 'NOT FOUND', W.count[check] || 0, hit ? W.fails.find(q => q.check === check).t + ' s: ' + W.fails.find(q => q.check === check).detail.slice(0, 90) : '', Object.keys(W.count).filter(k => k !== check).join(', ') || '-']); }
  table('Faults switched on one at a time (speed 1, 60 s, stage index 2)', ['fault', 'monitor meant to find it', 'result', 'failures', 'first failure', 'other monitors that also failed'], rows);
  ok(F.length + ' faults are each found by their monitor; the same run without a fault is clean', bad.length === 0, bad.join('; '));
});

// 8: ropes on the drum, hoses, slide gate, tub load, determinism
section('ropes, hoses, slide gate, tub load, determinism', () => {
  // ropes: over the whole travel, from the pose function itself
  { const S = Sim.create({ stages: [2, 2, 2], speed: 1 }), m = S.mine, H = S.D.hoist, R = H.rope, ext = [{ lo: 9, hi: -9, w0: 9, w1: 0 }, { lo: 9, hi: -9, w0: 9, w1: 0 }], tot = [null, null]; let dev = 0, layer = 0, speedErr = 0, pa = null, n = 0;
    for (let i = 0; i < 60 * HZ; i++) { const z0 = m.z; S.step(); const dr = S.drumRope(); dr.ropes.forEach((r, k) => { const e = ext[k]; e.lo = Math.min(e.lo, r.yLeave, r.yAnchor); e.hi = Math.max(e.hi, r.yLeave, r.yAnchor); e.w0 = Math.min(e.w0, r.wraps); e.w1 = Math.max(e.w1, r.wraps); if (tot[k] === null) tot[k] = r.total; dev = Math.max(dev, Math.abs(r.total - tot[k])); layer = Math.max(layer, Math.abs(Math.abs(r.yLeave - r.yAnchor) - r.wraps * R.pitch)); });
      if (pa !== null) { speedErr = Math.max(speedErr, Math.abs((m.drumA - pa) * H.drumR - (m.z - z0))); if (m.z !== z0) n++; } pa = m.drumA; }
    const mid = H.drum[1], half = R.flange / 2 + R.d / 2, in1 = ext[0].lo >= H.drumY[0] + half && ext[0].hi <= mid - half, in2 = ext[1].lo >= mid + half && ext[1].hi <= H.drumY[1] - half;
    table('Ropes on the drum over the whole travel (stage index 2)', ['rope', 'wraps, least', 'wraps, most', 'band on the drum, y from', 'to', 'its half of the drum, from', 'to'], [['1 cage', num(ext[0].w0, 3), num(ext[0].w1, 3), num(ext[0].lo), num(ext[0].hi), num(H.drumY[0] + half), num(mid - half)], ['2 counterweight', num(ext[1].w0, 3), num(ext[1].w1, 3), num(ext[1].lo), num(ext[1].hi), num(mid + half), num(H.drumY[1] - half)]]);
    ok('ropes on the drum: one layer, each rope within its half, total length constant, rim speed = rope speed', in1 && in2 && R.pitch >= R.d && layer < 1e-9 && dev < 1e-6 && speedErr < 1e-9 && n > 1000 && ext[0].w0 > R.dead - 0.002 && ext[1].w0 > R.dead - 0.002,
      'pitch ' + R.pitch + ' >= rope ' + R.d + '; width of the wraps = turns x pitch to ' + layer.toExponential(1) + '; length change ' + dev.toExponential(1) + '; drum rim against cage travel ' + speedErr.toExponential(1) + ' per step over ' + n + ' moving steps'); }
  // hoses: over the whole tilt, from the pose function itself
  { const S = Sim.create({ stages: [2, 2, 2], speed: 1 }), m = S.mine, T = S.D.tip, w = [{ e: 0, s: 9, r: 9, ends: 0 }, { e: 0, s: 9, r: 9, ends: 0 }]; let tilts = new Set();
    for (let i = 0; i < 30 * HZ; i++) { S.step(); if (tilts.has(m.tilt)) continue; tilts.add(m.tilt); const cp = S.cylinderPose(); S.hoses().forEach((h, k) => { let L = 0, turn = 0; const p = h.pts, N = p.length - 1; for (let j = 1; j <= N; j++) { L += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1], p[j][2] - p[j - 1][2]); if (j < N) { const u = [p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1], p[j][2] - p[j - 1][2]], v = [p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1], p[j + 1][2] - p[j][2]]; turn = Math.max(turn, Math.acos(Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)))); } }
        const port = [cp.base[0] + cp.axis[0] * T.hoses[k].port - cp.axis[1] * T.hosePort[1], S.D.YA + T.hosePort[0], cp.base[2] + cp.axis[1] * T.hoses[k].port + cp.axis[0] * T.hosePort[1]], f = T.hoses[k].from;
        w[k].e = Math.max(w[k].e, Math.abs(L - T.hoses[k].len)); w[k].s = Math.min(w[k].s, h.slack); w[k].r = Math.min(w[k].r, T.hoses[k].len / N / turn); w[k].ends = Math.max(w[k].ends, Math.hypot(p[0][0] - f[0], p[0][1] - f[1], p[0][2] - f[2]) + Math.hypot(p[N][0] - port[0], p[N][1] - port[1], p[N][2] - port[2])); }); }
    table('Hoses over the whole tilt (' + tilts.size + ' different angles)', ['hose', 'length', 'largest length error', 'least slack', 'smallest bend radius', 'in hose radii', 'ends off their fittings'], w.map((q, k) => [k + 1, T.hoses[k].len, q.e.toExponential(1), (q.s * 100).toFixed(1) + ' %', num(q.r), num(q.r / T.hoseR, 2), q.ends.toExponential(1)]));
    ok('hoses: fixed length, ends on their fittings, slack, no kink', w.every(q => q.e < 1e-4 && q.s >= 0.03 && q.r / T.hoseR >= 4 && q.ends < 1e-9) && tilts.size > 300, 'length error below ' + Math.max(w[0].e, w[1].e).toExponential(1) + ' (limit 1e-4); slack at least ' + (Math.min(w[0].s, w[1].s) * 100).toFixed(1) + ' %; bend radius at least ' + num(Math.min(w[0].r, w[1].r) / T.hoseR, 2) + ' hose radii'); }
  // slide gate: the plate stays clear of the lump it has released (the approved build closed it through the lump)
  { const depth = faults => { const S = Sim.create({ stages: [2, 2, 2], speed: 1, faults }), W = Mon.monitor(S); for (let i = 0; i < 120 * HZ; i++) { S.step(); W.check(); } return { d: W.max['plate inside a lump'], n: W.count['slide gate'] || 0 }; }, now = depth({}), old = depth({ gateCut: true });
    ok('slide gate: the plate never closes into a lump (it did in the approved build)', now.n === 0 && now.d <= 1e-6 && old.n > 0 && old.d > 0.05, 'the lumps lie on the plate and touch it (deepest ' + num(now.d) + ' tiles, allowed 1e-6); with the approved closing rule (fault gateCut) it cuts ' + num(old.d) + ' tiles into the lump'); }
  // tub load at rest: no lump in another lump or in the steel of the tub as built (inner faces of the walls, floor, rim)
  { const S = Sim.create({ stages: [2, 2, 2], speed: 1 }), m = S.mine, T = S.D.tip, B = T.body, st = { pairs: 0, deep: -9, front: -9, rear: -9, side: -9, top: -9, floor: -9, loads: 0, ids: 0 }; let last = '';
    for (let i = 0; i < 300 * HZ; i++) { S.step(); if (m.ph !== last) { last = m.ph; if (m.ph !== 'seat') continue; st.loads++; if (new Set(m.tub.map(it => it.id)).size === T.lumps) st.ids++; const P = S.tubPose(), c = Math.cos(P.th), s = Math.sin(P.th), L = m.tub.map(it => { const dx = it.p[0] - P.px, dz = it.p[2] - P.pz; return { lx: dx * c - dz * s, ly: it.p[1] - S.D.YA, lz: dx * s + dz * c, r: it.r }; });
        L.forEach((A, a) => { st.front = Math.max(st.front, A.lx + A.r + 0.005 + B.door); st.rear = Math.max(st.rear, -0.005 - T.tubL + B.rear - (A.lx - A.r)); st.side = Math.max(st.side, Math.abs(A.ly) + A.r - (T.tubW / 2 - B.side)); st.top = Math.max(st.top, A.lz + A.r - T.tubH); st.floor = Math.max(st.floor, T.floor - (A.lz - A.r)); for (let b = a + 1; b < L.length; b++) { const o = A.r + L[b].r - Math.hypot(A.lx - L[b].lx, A.ly - L[b].ly, A.lz - L[b].lz); st.deep = Math.max(st.deep, o); if (o > 1e-6) st.pairs++; } }); } }
    table('Load in the level tub (' + st.loads + ' loads, stage index 2, speed 1; tiles, negative: clear)', ['overlapping pairs per load (approved build: 18.0, TASK-003: 7.9)', 'deepest pair (approved: 0.125)', 'beyond the inner face of the door (approved: 0.065 beyond its plane)', 'beyond the inner face of the rear wall (approved: 0.030 beyond the outline)', 'beyond the inner face of a side wall (approved: 0.040 beyond the outline)', 'below the floor', 'above the rim'], [[(st.pairs / st.loads).toFixed(1), num(st.deep), num(st.front), num(st.rear), num(st.side), num(st.floor), num(st.top)]]);
    ok('tub load at rest: eight lumps with eight ids, none in another and none in the door, a wall, the floor or above the rim of the tub as built', st.loads >= 10 && st.ids === st.loads && st.pairs === 0 && Math.max(st.deep, st.front, st.rear, st.side, st.floor, st.top) <= 1e-6, st.loads + ' loads; deepest pair ' + num(st.deep) + ', door ' + num(st.front) + ', rear wall ' + num(st.rear) + ', side wall ' + num(st.side) + ', floor ' + num(st.floor) + ', rim ' + num(st.top) + ' (allowed 1e-6; inner width ' + num(T.tubW - 2 * B.side, 3) + ', lump radius ' + S.D.LUMP + ')'); }
  // determinism of the new state
  { const sig = () => { const S = Sim.create({ stages: [2, 2, 2], speed: 2 }), h = crypto.createHash('sha256'); for (let i = 0; i < 60 * HZ; i++) { S.step(); if (i % 7 === 0) { const m = S.mine; h.update([m.ram, m.ramV, m.pawl, m.bankGate, m.door, m.gate, m.xi2, m.cylinder, S.counterZ(), S.drumRope().ropes[0].yLeave, S.hoses()[1].pts[12][2], S.doorPose().tip[0]].join(',')); } } return h.digest('hex').slice(0, 16); }, a = sig(), b = sig();
    ok('the new state of the mine is deterministic', a === b, a + ' = ' + b); }
});

const failed = results.filter(r => !r.pass), secs = (Date.now() - T0) / 1000;
console.log('\n' + (results.length - failed.length) + ' of ' + results.length + ' checks passed in ' + secs.toFixed(0) + ' s  (' + Object.keys(timing).map(k => k + ' ' + timing[k].toFixed(0) + ' s').join('; ') + ')');
if (arg('--report')) { const dir = path.resolve(arg('--report')); fs.mkdirSync(dir, { recursive: true });
  const mineMax = {}; for (const k of Object.keys(MAX).sort()) mineMax[k] = MAX[k];
  fs.writeFileSync(path.join(dir, 'mine-check.json'), JSON.stringify({ passed: results.length - failed.length, checks: results.length, seconds: secs, timing, results, tables, limits: Mon.monitor(Sim.create({})).MINE, extremes: mineMax }, null, 1));
  let md = '# Mine mechanics check\n\n' + (results.length - failed.length) + ' of ' + results.length + ' checks passed in ' + secs.toFixed(0) + ' s.\n\n| result | check | measured |\n|---|---|---|\n' + results.map(r => '| ' + (r.pass ? 'ok' : 'FAIL') + ' | ' + r.name + ' | ' + r.detail.replace(/\|/g, '/') + ' |').join('\n') + '\n';
  for (const t of Object.keys(tables)) md += '\n## ' + t + '\n\n| ' + tables[t].head.join(' | ') + ' |\n|' + tables[t].head.map(() => '---').join('|') + '|\n' + tables[t].rows.map(r => '| ' + r.join(' | ') + ' |').join('\n') + '\n';
  fs.writeFileSync(path.join(dir, 'mine-check.md'), md); console.log('report written to ' + dir); }
process.exit(failed.length ? 1 : 0);
