// TASK-002 / 002a loading bay: node tests/loading.check.js [--report] [--sim-only]   (--report writes handover/diagnostics/task-002a/)
// Part A runs the fixed-step simulation and measures on the solid geometry of mech/loadbay.js (no drawing code involved).
// Part B opens the built world page and compares what is drawn with that geometry.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), M = path.join(ROOT, 'tools', 'handover', 'mech'), Sim = require(M + '/sim.js'), Mon = require(M + '/monitor.js'), LB = require(M + '/loadbay.js');
const BASE = path.join(__dirname, 'baseline', 'mech-001a'), SimOld = require(BASE + '/sim.js');
const REPORT = process.argv.includes('--report'), SIM_ONLY = process.argv.includes('--sim-only'), HZ = 120, rows = [], log = [], t00 = Date.now();
const ok = (name, cond, detail) => { rows.push([name, cond ? 'pass' : 'FAIL', detail || '']); console.log((cond ? 'ok   ' : 'FAIL ') + name + (detail ? '  [' + detail + ']' : '')); };
const mm = v => (v * 1000).toFixed(0), U = 'thousandths of a world unit (1 unit = 2 m, so 1 = 2 mm)';
const FREE_MIN = 0.010, BESIDE_MIN = 0.005;       // limits of this check: free parts keep 0.010 units (20 mm), jaw arms beside their own stack 0.005
function scanRun(S, seconds, acc, from, hook) { const W = Mon.monitor(S); for (let i = 0; i < seconds * HZ; i++) { if (hook) hook(S, i); S.step(); W.check(); if (S.t >= (from || 0) && i % 2 === 0) LB.scan(S, acc); } return W; }
const worst = (acc, kinds) => Object.entries(acc).filter(e => kinds.indexOf(e[1].kind) >= 0).sort((a, b) => a[1].min - b[1].min);
const line = e => mm(e[1].min).padStart(6) + '  ' + e[0].padEnd(64) + ' t=' + e[1].t.toFixed(2) + ' s  crane ' + e[1].ph + ', carrier ' + e[1].truck;

// ---------------------------------------------------------------- A1 clearances, every stage and speed
log.push('MINIMUM SIGNED CLEARANCES (' + U + '; negative = penetration)', '');
const CASES = [].concat.apply([], [0, 1, 2, 3, 4].map(k => [0, 1, 2, 3].map(sp => [k, sp])));
const scans = require('./lib/par.js').map(__filename, 'clearances', CASES, ([k, sp]) => { const S = Sim.create({ stages: [k, k, k], speed: sp }), acc = {}, W = scanRun(S, 560, acc, 150); return { acc, sold: S.sold, count: W.count }; });       // in several processes
for (const [ci, [k, sp]] of CASES.entries()) {       // TASK-002a: stages 1 / 3 / 5 x speed settings 0 - 3; TASK-003: stages 2 and 4 added (the reviewer's extended matrix), all five stages x four speeds
  const { acc, sold, count } = scans[ci];
  const free = worst(acc, ['free']), beside = worst(acc, ['beside own load']), sup = worst(acc, ['support']), toe = worst(acc, ['toe over support']);
  ok(`clearances, stage ${k + 1}, speed ${sp}: free parts keep at least ${mm(FREE_MIN)}`, free[0][1].min >= FREE_MIN && beside[0][1].min >= BESIDE_MIN && sup[0][1].min >= -0.001 && toe[0][1].min >= 0 && sold >= 8 && !Object.keys(count).length,
    `smallest free ${mm(free[0][1].min)} (${free[0][0]}), jaw beside own stack ${mm(beside[0][1].min)}, support ${mm(sup[0][1].min)}, toe over support ${mm(toe[0][1].min)}, sold ${sold}, monitors ${JSON.stringify(count)}`);
  log.push(`stage ${k + 1}, speed ${sp} — ten smallest free clearances`); free.slice(0, 10).forEach(e => log.push(line(e))); log.push('  intended contacts and near parts:'); beside.slice(0, 2).concat(sup.slice(0, 3), toe.slice(0, 2), worst(acc, ['grip']).slice(0, 2), worst(acc, ['hinge or latch']).slice(0, 2)).forEach(e => log.push(line(e))); log.push(''); }
// the same measurement on the geometry of the previous build (005 / 001a)
{ const S = SimOld.create({ stages: [2, 2, 2], speed: 1 }), acc = {}; for (let i = 0; i < 440 * HZ; i++) { S.step(); if (S.t > 200 && i % 2 === 0) LB.scan(S, acc); } const neg = worst(acc, ['free']).filter(e => e[1].min < 0);
  ok('control: the same measurement finds the penetrations of the previous build', neg.length >= 20, `${neg.length} pairs of parts intersect, deepest ${mm(neg[0][1].min)} (${neg[0][0]})`);
  log.push('PREVIOUS BUILD (001a), stage 3, speed 1 — pairs that intersect: ' + neg.length); neg.forEach(e => log.push(line(e))); log.push(''); }

// ALPHA 09A: at stage 5, speed 1 the empty tongs come from loading and fetch an ingot from the table while the truck stands. Without the rule that they keep to the hall side of the table until they are past the
// stanchions (fault noLane) they cut the corner there. (The case depends on the moment at which the ingot arrives: when the pace of the works changes, look for another stage and speed.)
{ const S = Sim.create({ stages: [4, 4, 4], speed: 1, faults: { noLane: true } }), acc = {}; for (let i = 0; i < 400 * HZ; i++) { S.step(); if (S.t > 150 && i % 2 === 0) LB.scan(S, acc); } const f = worst(acc, ['free'])[0]; ok('control: tongs that cut the corner past the stanchions of the truck are found', f[1].min < FREE_MIN, mm(f[1].min) + ' (' + f[0] + ')'); }

// ---------------------------------------------------------------- A2 one loading cycle followed step by step
{ const S = Sim.create({ speed: 1 }), W = Mon.monitor(S), D = S.D, CR = D.crane, TK = D.truck, I = D.ING, G = LB.spec(D), gateY = TK.y - CR.gate;
  const last = new Map(), owners = {}, ev = { attach: [], contact: [], support: [], release: [], sale: [] }; let jump = 0, jumpAt = '', laneErr = 0, lowCarry = Infinity, leaveLow = Infinity, openEarly = 0, szLog = [], lockAtOut = null, prevState = 'away', cycleDone = false, engage = [], hotMax = 0, barLen = [new Set(), new Set()], barTop = Infinity, tipErr = null, seenEv = 0, dupOwner = 0, stackTopAtBar = 0;
  for (let i = 0; i < 700 * HZ && !cycleDone; i++) { S.step(); W.check(); const cr = S.crane, tr = S.truck, J = cr.job;
    for (const it of S.items) { if (it.kind !== 'ingot' || it.f < 1) continue; const o = it.owner; if (o === 'store' || o === 'tong' || o === 'truck') { const p = last.get(it.id); if (p) { const d = Math.hypot(it.p[0] - p[0], it.p[1] - p[1], it.p[2] - p[2]); if (d > jump) { jump = d; jumpAt = 'ingot ' + it.id + ' (' + o + ') t=' + S.t.toFixed(2); } } last.set(it.id, it.p.slice()); (owners[it.id] = owners[it.id] || []); if (owners[it.id][owners[it.id].length - 1] !== o) owners[it.id].push(o); } }
    for (const e of S.ev) { if (e.type === 'attach') { const its = e.ids.map(id => S.items.find(q => q.id === id)), low = its[0], tp = LB.tong(S), T = Math.max.apply(null, its.map(q => q.T)); if (J && J.kind === 'load') { hotMax = Math.max(hotMax, T);
          const eng = tp.jaws.map(j => I.ly / 2 - Math.abs(j.tipY - low.p[1])), toeTop = Math.max.apply(null, tp.jaws.map(j => j.toeZ[1])) - (low.p[2] - I.h / 2); engage.push({ ids: e.ids, eng, toeTop, grip: cr.grip, tension: cr.tension, T, t: S.t }); ev.attach.push(e); } }
      if (e.type === 'supportContact' && J && J.kind === 'load') ev.support.push({ t: e.t, gap: e.gap, ids: e.ids }); if (e.type === 'release' && e.kind === 'load') ev.release.push({ t: e.t, ids: e.ids, tension: cr.tension, gap: Math.min.apply(null, e.ids.map(id => S.items.find(q => q.id === id).p[2] - I.h / 2)) - tr.bedZ() }); if (e.type === 'sale') ev.sale.push({ t: e.t, n: e.n, state: prevState }); if (e.type === 'contact' && J && J.kind === 'load') ev.contact.push(e); }
    if (J && J.kind === 'load') { const p = tr.toWorld(TK.places[J.place], 0);
      if ((cr.ph === 'toDst' || cr.ph === 'settleDst' || cr.ph === 'lowerDst') && cr.y > gateY + 0.01) laneErr = Math.max(laneErr, Math.abs(cr.x - p[0]));
      if (cr.ph === 'toDst' && cr.load.length) lowCarry = Math.min(lowCarry, cr.load[0].p[2] - I.h / 2 - tr.bedZ());
      if (cr.ph === 'leave') { const top = Math.max.apply(null, tr.load[J.place].map(q => q.p[2] + I.h / 2)); leaveLow = Math.min(leaveLow, Math.min.apply(null, LB.tong(S).jaws.map(j => j.toeZ[0])) - top); }
      if (cr.ph === 'open' && tr.load[J.place].length !== 4) openEarly++; }
    if (tr.state === 'stand') szLog.push([S.t, tr.sz]);
    if (tr.restraint > 0 && tr.state === 'stand') { const bs = LB.bars(S); bs.forEach((b, k) => barLen[k].add(b.len.toFixed(6))); const top = Math.max.apply(null, tr.load[0].concat(tr.load[1]).map(q => q.p[2] + I.h / 2)); barTop = Math.min(barTop, Math.min.apply(null, bs.map(b => b.low)) - top); stackTopAtBar = top - tr.bedZ(); if (tr.restraint >= 1) tipErr = Math.max.apply(null, bs.map(b => Math.hypot(b.tip[0] - TK.latch[0], b.tip[1] - TK.latch[1]) - TK.post)); }
    if (tr.state === 'out' && prevState === 'stand') lockAtOut = tr.restraint; if (prevState === 'gone' || (prevState === 'out' && tr.state === 'away')) cycleDone = true; prevState = tr.state; }
  const loaded = Object.entries(owners).filter(e => e[1].indexOf('truck') >= 0), path8 = loaded.every(e => e[1].join('>').endsWith('store>tong>truck'));
  log.push('LOADING CYCLE, stage 3, normal speed', ''); for (const [id, o] of loaded) log.push('  ingot ' + id + ': ' + o.join(' -> ') + ' -> sold'); log.push('');
  engage.forEach((e, k) => log.push(`  pickup ${k + 1} t=${e.t.toFixed(2)} s: ingots ${e.ids.join(',')}; jaw grip ${e.grip.toFixed(2)}, rope tension ${e.tension.toFixed(2)}; toes reach ${mm(e.eng[0])} and ${mm(e.eng[1])} under the lowest ingot (notch depth ${mm(I.notch.d)}); toe top ${mm(e.toeTop)} above its underside (notch height ${mm(I.notch.h)}); hottest ingot ${e.T.toFixed(0)} deg C`));
  ev.contact.forEach((e, k) => log.push(`  contact check ${k + 1}: claw to notch level horizontally ${mm(e.dxy)}, vertically ${mm(e.dz)} (limits ${mm(CR.tol.xy)} / ${mm(CR.tol.z)}), ${e.ok ? 'accepted' : 'rejected'}`));
  ev.support.forEach((e, k) => log.push(`  set-down ${k + 1} t=${e.t.toFixed(2)} s: support gap at contact ${mm(e.gap)}`)); ev.release.forEach((e, k) => log.push(`  release ${k + 1} t=${e.t.toFixed(2)} s: rope tension ${e.tension.toFixed(2)}, gap to the bed ${mm(e.gap)}`)); log.push('');
  ok('eight ingots go store -> tongs -> carrier, each with one owner at a time', loaded.length === 8 && path8, loaded.map(e => e[0]).join(','));
  ok('no jump in position across the changes of owner (largest step per 1/120 s)', jump < 0.03, mm(jump) + ' at ' + jumpAt + '; hoist speed x step = ' + mm(CR.hoist.v / HZ));
  ok('both pickups: jaws closed and ropes taut before the stack leaves the floor', engage.length === 2 && engage.every(e => e.grip >= 1 && e.tension >= 1));
  ok('both pickups: toes sit inside the notches of the lowest ingot', engage.every(e => e.eng.every(v => v >= 0.03 && v <= I.notch.d) && e.toeTop <= I.notch.h && e.toeTop > 0) && Math.abs(G.tg.armX - I.notch.x) + G.tg.toeW / 2 <= I.notch.w / 2 + 1e-9, engage.map(e => e.eng.map(mm).join('/') + ' deep, top ' + mm(e.toeTop)).join('; ') + `; toe width ${mm(G.tg.toeW)} in notch width ${mm(I.notch.w)}`);
  ok('both pickups: contact check inside the existing tolerances', ev.contact.length >= 2 && ev.contact.every(e => e.ok && e.dxy <= CR.tol.xy && e.dz <= CR.tol.z), ev.contact.map(e => mm(e.dxy) + '/' + mm(e.dz)).join('; '));
  ok('loading temperature: hottest loaded ingot not above 350 deg C', hotMax <= TK.maxLoadT && hotMax > 0, hotMax.toFixed(1));
  ok('the stack crosses the gate line only in its lane (trolley on the place)', laneErr <= 0.006, 'largest offset ' + mm(laneErr));
  ok('the stack is carried clear of the bed', lowCarry >= 0.1, 'lowest underside ' + mm(lowCarry) + ' above the bed');
  ok('both releases: weight is on the bed before the ropes go slack, one contact each', ev.support.length === 2 && ev.release.length === 2 && ev.release.every(e => e.tension <= 0 && Math.abs(e.gap) <= 0.001) && ev.support.every(e => Math.abs(e.gap) <= 0.001), ev.release.map(e => 'gap ' + mm(e.gap)).join('; '));
  ok('jaws open only after the carrier holds the stack', openEarly === 0);
  ok('open jaws rise clear of the stack before the crane leaves', leaveLow >= 0.03, 'toes ' + mm(leaveLow) + ' above the stack top while leaving');
  { const s0 = szLog.find(q => q[0] >= ev.release[0].t + 1.2), s1 = szLog[szLog.length - 1], peak = Math.max.apply(null, szLog.map(q => q[1])), e4 = TK.spring.perIngot * 4, e8 = TK.spring.perIngot * 8;
    ok('suspension: the bed sinks with each stack and settles', Math.abs(s0[1] - e4) < e4 * 0.15 && Math.abs(s1[1] - e8) < e8 * 0.1 && peak < e8 * 1.3, `after stack 1 ${mm(s0[1])} (static ${mm(e4)}), at departure ${mm(s1[1])} (static ${mm(e8)}), peak ${mm(peak)}`); }
  ok('keeper bars: constant length about fixed hinges', barLen.every(s => s.size === 1), barLen.map(s => [...s].join(',')).join(' / '));
  ok('keeper bars: seated at the latch when locked', tipErr !== null && Math.abs(tipErr) < 0.003, 'tip to latch post ' + mm(tipErr));
  ok('keeper bars: just above the real stack top, never in it', barTop >= 0.005 && barTop <= 0.06, 'underside ' + mm(barTop) + ' above the top ingot; stack top ' + mm(stackTopAtBar) + ' above the bed');
  ok('carrier leaves only with the bars locked', lockAtOut >= 1, 'restraint ' + lockAtOut);
  ok('one sale, booked when the carrier has left the site', ev.sale.length === 1 && ev.sale[0].n === 8 && ev.sale[0].state === 'gone', JSON.stringify(ev.sale));
  ok('existing monitors stay clean over the cycle', !Object.keys(W.count).length, JSON.stringify(W.count)); }

// ---------------------------------------------------------------- A3 partial load (fixture), stop and restart while suspended
{ const S = Sim.create({ speed: 1 }), W = Mon.monitor(S), acc = {}; let first = false, t1 = 0, leftEarly = false, heated = [];
  for (let i = 0; i < 900 * HZ; i++) { S.step(); W.check(); if (i % 2 === 0 && S.t > 200) LB.scan(S, acc); const tr = S.truck;
    if (!first && tr.load[0].length === 4) { first = true; t1 = S.t; for (const s of S.store.stacks) for (const it of s.list) { heated.push([it, it.T]); it.T = 600; } }       // TEST FIXTURE: the rest of the stock is made too hot to load
    if (first && S.t < t1 + 60 && (tr.state !== 'stand' || tr.restraint > 0 || tr.load[1].length)) leftEarly = true;
    if (first && heated && S.t >= t1 + 60) { heated.forEach(([it, T]) => { it.T = Math.min(it.T, T); }); heated = null; }
    if (first && tr.trips >= 1) break; }
  const free = worst(acc, ['free']);
  ok('partial load (test fixture: remaining stock too hot for 60 s): carrier waits unsecured, then takes the second stack and leaves', first && !leftEarly && S.truck.trips >= 1 && S.sold === 8 && !Object.keys(W.count).filter(k => k !== 'temperature continuity').length && free[0][1].min >= FREE_MIN, `smallest free clearance ${mm(free[0][1].min)} (${free[0][0]}); monitors ${JSON.stringify(W.count)} (the fixture changes temperatures by hand, so only "temperature continuity" may report)`); }
for (const ph of ['toDst', 'lowerDst', 'transfer', 'leave']) { const S = Sim.create({ speed: 1 }), W = Mon.monitor(S), acc = {}; let stopT = 0, held = null, drop = false, done = false, moved = 0, p0 = null;
  for (let i = 0; i < 900 * HZ && !done; i++) { S.step(); W.check(); if (i % 2 === 0 && S.t > 200) LB.scan(S, acc); const cr = S.crane, J = cr.job;
    if (!stopT && J && J.kind === 'load' && J.place === 1 && cr.ph === ph && (ph !== 'toDst' || cr.y > S.D.truck.y - 0.6)) { stopT = S.t; S.hold = true; held = cr.load.slice(); }
    if (stopT && S.hold) { if (held.some(it => it.owner !== 'tong' && it.owner !== 'truck')) drop = true; if (S.t > stopT + 6) { if (!p0) p0 = held.length ? held[0].p.slice() : cr.claw(); else moved = Math.max(moved, held.length ? Math.hypot(held[0].p[0] - p0[0], held[0].p[1] - p0[1], held[0].p[2] - p0[2]) : 0); } if (S.t > stopT + 20) S.hold = false; }
    if (stopT && !S.hold && S.truck.trips >= 1) done = true; }
  const free = worst(acc, ['free']);
  ok(`stop for 20 s and restart, crane in "${ph}" with the second stack`, stopT > 0 && !drop && done && S.sold === 8 && moved < 0.004 && !Object.keys(W.count).length && free[0][1].min >= FREE_MIN, `load at rest within ${mm(moved)} after 6 s; smallest free clearance ${mm(free[0][1].min)} (${free[0][0]}); monitors ${JSON.stringify(W.count)}`); }

// ---------------------------------------------------------------- A4 deliberately broken variants must be detected
{ const run = (faults, secs) => { const S = Sim.create({ speed: 1, faults }), acc = {}, W = scanRun(S, secs || 520, acc, 200); return { S, W, free: worst(acc, ['free']) }; };
  { const r = run({ earlyRelease: true }); ok('control: premature release is detected (monitor "support before release")', r.W.count['support before release'] > 0, JSON.stringify(r.W.count)); }
  { const r = run({ lowRetract: true }); ok('control: jaws that leave without rising are detected by the clearance measurement', r.free[0][1].min < 0, mm(r.free[0][1].min) + ' ' + r.free[0][0]); }
  { const lane = faults => { const S = Sim.create({ speed: 1, faults }), gy = S.D.truck.y - S.D.crane.gate; S.D.crane.trolley.v /= 8; let off = 0; for (let i = 0; i < 480 * HZ; i++) { S.step(); const cr = S.crane, J = cr.job; if (J && J.kind === 'load' && cr.ph === 'toDst' && cr.y > gy + 0.01) off = Math.max(off, Math.abs(cr.x - S.truck.toWorld(S.D.truck.places[J.place], 0)[0])); } return { off, sold: S.sold }; }, a = lane({}), c = lane({ noGate: true });       // TEST FIXTURE: trolley eight times slower, so that the bridge would reach the carrier before the trolley is in its lane
    ok('gate line (test fixture: trolley 8x slower): the bridge waits until the trolley is in the lane; without the gate the stack cuts the corner and is detected', a.off <= 0.006 && c.off > 0.006, `offset with gate ${mm(a.off)}, without ${mm(c.off)} (limit 6). In normal play the trolley is always in its lane first, so the gate never has to hold the bridge.`); }
  { const r = run({ noRestraint: true }); ok('control: departure without locked bars is detected (monitor "loading sequence")', r.W.count['loading sequence'] > 0, JSON.stringify(r.W.count)); }
  { const r = run({ hotLoad: true }); ok('control: loading above 350 deg C is detected (monitor "loading sequence")', r.W.count['loading sequence'] > 0, JSON.stringify(r.W.count)); } }

// ---------------------------------------------------------------- A6 (TASK-002a) the load on the bed: places, support, axle loads
{ const S = Sim.create({ speed: 1 }), D = S.D, TK = D.truck, I = D.ING, tr = S.truck, seq = []; let last = '', at = null;
  for (let i = 0; i < 450 * HZ; i++) { S.step(); const c = S.items.filter(x => x.owner === 'truck').length + '/' + S.sold; if (c !== last) { seq.push(c); log.push('  count on carrier / sold changes to ' + c + ' at t=' + S.t.toFixed(3) + ' s'); last = c; } if (!at && tr.restraint >= 1) at = { bed: tr.bedZ(), st: tr.load.map(l => l.map(q => ({ id: q.id, off: q.off.slice(), z: q.p[2] }))) }; }
  ok('aggregate sequence of one cycle: 0 on the carrier, 4, 8, then 8 sold (events found by state, not by time)', JSON.stringify(seq) === '["0/0","4/0","8/0","0/8"]', seq.join(' -> '));
  let gap = 0, off = 0; for (const l of at.st) l.forEach((q, k) => { gap = Math.max(gap, Math.abs(q.z - I.h / 2 - (k ? l[k - 1].z + I.h / 2 : at.bed))); off = Math.max(off, Math.hypot(q.off[0] - l[0].off[0], q.off[1] - l[0].off[1])); });
  const ends = at.st.map(l => [l[0].off[0] - I.lx / 2, l[0].off[0] + I.lx / 2]), tail = ends[0][0] + 1.5, shield = 0.765 - ends[1][1], between = ends[1][0] - ends[0][1];
  ok('secured load: every layer rests on the one below and the lowest on the bed; both stacks stand inside the bed', gap <= 0.001 && off <= D.crane.tol.xy && tail >= 0.2 && shield >= 0.5 && between >= 0.2,
    `largest gap under a layer ${mm(gap)}, largest sideways offset in a stack ${mm(off)} (tolerance ${mm(D.crane.tol.xy)}); steel to tail ${mm(tail)}, between the stacks ${mm(between)}, steel to heat shield ${mm(shield)}`);
  // static estimate, not simulated: the simulation keeps the bed level and lets it sink 6 per ingot. Assumptions: empty carrier 8 mass units with its centre of mass 0.20 ahead of the bed
  // reference point (cab and engine at the front), each ingot 0.5 at the centre of its place, both axles equally stiff.
  const ax = TK.axles, wb = ax[1] - ax[0], cgE = 0.20, cases = [['empty', []], ['stack at place 1', [0]], ['stack at place 2', [1]], ['both stacks', [0, 1]]], est = [], k = TK.ingotMass / TK.spring.perIngot / 2;       // stiffness of one axle: the simulated bed sinks perIngot for each ingot on two equal axles
  let minFront = 1, maxPitch = 0; for (const [name, pl] of cases) { const m = TK.mass + pl.length * 4 * TK.ingotMass, mom = TK.mass * (cgE - ax[0]) + pl.reduce((a, p) => a + 4 * TK.ingotMass * (TK.places[p] - ax[0]), 0), front = mom / wb, rear = m - front, pitch = Math.atan((rear - front) / k / wb) * 180 / Math.PI;
    est.push({ name, front, rear, share: front / m, pitch }); minFront = Math.min(minFront, front / m); }
  const p0 = est[0].pitch; est.forEach(e => { e.dp = e.pitch - p0; maxPitch = Math.max(maxPitch, Math.abs(e.dp)); });
  ok('static estimate of the axle loads (not simulated): both axles stay loaded, pitch change from the load stays small', minFront >= 0.25 && maxPitch <= 2 && TK.places.every(p => p > ax[0] - 0.05 && p < ax[1]),
    est.map(e => `${e.name}: front ${e.front.toFixed(2)} / rear ${e.rear.toFixed(2)} mass units (front ${(e.share * 100).toFixed(0)} %), nose-up against empty ${e.dp.toFixed(2)} deg`).join('; ') + `; places ${TK.places.join(' and ')}, axles ${ax.join(' and ')}; limits of this check: front share at least 25 %, pitch change at most 2 deg; with the previous places -0.42 and 0.42 the same estimate gives ${(Math.atan((4 * (ax[1] - 0) / wb - 4 * (0 - ax[0]) / wb) / k / wb) * 180 / Math.PI).toFixed(2)} deg`);
  log.push('', 'STATIC AXLE ESTIMATE (assumptions: empty carrier 8 with centre of mass 0.20 ahead of the bed reference, ingots 0.5 each at their place, equal axle stiffness; the simulation itself keeps the bed level):'); est.forEach(e => log.push(`  ${e.name.padEnd(18)} front ${e.front.toFixed(2)}  rear ${e.rear.toFixed(2)}  front share ${(e.share * 100).toFixed(0)} %  pitch change ${e.dp.toFixed(2)} deg`)); log.push(''); }

const finish = () => { const fails = rows.filter(r => r[1] !== 'pass').length; console.log(`\nloading check ${fails ? 'FAILED' : 'passed'} (${rows.length} checks, ${fails} failed, ${((Date.now() - t00) / 1000).toFixed(0)} s)`);
  if (REPORT) { const out = path.join(ROOT, 'handover', 'diagnostics', 'task-002a'); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'loading-check.log'), rows.map(r => (r[1] === 'pass' ? 'ok   ' : 'FAIL ') + r[0] + (r[2] ? '  [' + r[2] + ']' : '')).join('\n') + `\n\nloading check ${fails ? 'FAILED' : 'passed'} (${rows.length} checks, ${fails} failed)\n`); fs.writeFileSync(path.join(out, 'clearances.log'), log.join('\n') + '\n'); }
  process.exit(fails ? 1 : 0); };
if (SIM_ONLY) finish(); else require('./loading.browser.js')({ ok, log, rows, ROOT, REPORT }).then(finish, e => { console.error(e); process.exit(2); });
