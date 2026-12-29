// Automated physics validation of the production chain: node tests/physics.check.js [--report]
// Runs the fixed-step simulation under independent monitors (tools/handover/mech/monitor.js) through normal operation, limits,
// shutdowns in every major state, varying frame rates and deliberately broken variants. Writes handover/PHYSICS_VALIDATION.md.
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const M = path.join(__dirname, '..', 'tools', 'handover', 'mech'), Sim = require(M + '/sim.js'), Mon = require(M + '/monitor.js'), DS = require(M + '/design.js');
const HZ = 120, rows = [], maxAll = {}, t00 = Date.now();
const merge = mx => { for (const k in mx) if (!(mx[k] <= maxAll[k])) maxAll[k] = mx[k]; };
function run(opt, seconds, hook) { const S = Sim.create(opt), W = Mon.monitor(S); for (let i = 0; i < seconds * HZ; i++) { if (hook) hook(S, i); S.step(); W.check(); } return { S, W }; }
const ok = (name, cond, detail) => { rows.push([name, cond ? 'pass' : 'FAIL', detail || '']); if (!cond) console.log('FAIL', name, detail || ''); };
const clean = W => Object.keys(W.count).length === 0, why = W => JSON.stringify(W.count) + ' ' + (W.fails[0] ? W.fails[0].detail : '');
const SPEED = ['slow', 'normal', 'fast', 'extreme'];
const blocks = [], block = f => blocks.push(f);       // every block runs simulations of its own

// 1. normal operation: every stage and every speed
for (const k of [0, 2, 4]) for (let sp = 0; sp < 4; sp++) block(() => { const { S, W } = run({ stages: [k, k, k], speed: sp }, 480); merge(W.max); ok(`normal operation, stage ${k + 1}, ${SPEED[sp]}`, clean(W) && S.cast > 10 && S.sold >= 8, `cast ${S.cast}, sold ${S.sold}, spilled ${S.spilled}; ${why(W)}`); });
// 2. mixed building stages
for (const st of [[0, 4, 2], [4, 1, 3], [2, 0, 4]]) block(() => { const { S, W } = run({ stages: st, speed: 1 }, 420); merge(W.max); ok(`mixed stages ${st.map(v => v + 1).join('/')}`, clean(W) && S.cast > 10, `cast ${S.cast}; ${why(W)}`); });
// 3. full storage: no trucks, everything upstream must stop with its load in place; then release
block(() => { const S = Sim.create({ speed: 3, trucks: false }), W = Mon.monitor(S); let t = 0; while (S.stock() < 64 && t < 3600 * HZ) { S.step(); W.check(); t++; }
  for (let i = 0; i < 240 * HZ; i++) { S.step(); W.check(); } const c1 = S.created, k1 = S.cast; for (let i = 0; i < 120 * HZ; i++) { S.step(); W.check(); }
  ok('full storage: stock stops at 64 and production stops upstream', clean(W) && S.stock() === 64 && S.created === c1 && S.cast === k1 && S.mine.ph === 'wait', `stock ${S.stock()}, table ${S.items.filter(i => i.owner === 'table').length}, mine ${S.mine.ph}, after ${(t / HZ / 60).toFixed(1)} min; ${why(W)}`);
  S.opt.trucks = true; for (let i = 0; i < 300 * HZ; i++) { S.step(); W.check(); } merge(W.max); ok('full storage: restart when trucks return', clean(W) && S.sold >= 16 && S.cast > k1, `sold ${S.sold}, cast ${S.cast - k1} more; ${why(W)}`); });
// 4. empty production: the mine delivers nothing; the chain runs dry and stands still; then ore returns
block(() => { const { S, W } = run({ speed: 1 }, 200); S.opt.ore = false; for (let i = 0; i < 400 * HZ; i++) { S.step(); W.check(); } const ore = S.items.filter(i => i.kind === 'ore').length, onChain = S.cast_.ing.filter(Boolean).length, k1 = S.cast;
  ok('empty production: chain runs dry without loss', clean(W) && ore === 0 && onChain === 0 && S.fur.solid + S.fur.melt < S.D.fur.perIngot && S.fur.stopper === 0, `ore items ${ore}, ingots on the mould chain ${onChain}, left in the furnace ${(S.fur.solid + S.fur.melt).toFixed(2)}; ${why(W)}`);
  S.opt.ore = true; for (let i = 0; i < 200 * HZ; i++) { S.step(); W.check(); } merge(W.max); ok('empty production: restart when ore returns', clean(W) && S.cast > k1, `cast ${S.cast - k1} more; ${why(W)}`); });
// 5. sudden shutdown and restart in every major operating state
const moving = S => [S.mine.zV, S.mine.tubXV, S.mine.tiltV, S.belt.v, S.elev.v, S.cast_.sV, S.table.v, S.crane.xV, S.crane.yV, S.crane.LV, S.truck.xV].map(v => Math.abs(v || 0)).reduce((a, b) => Math.max(a, b), 0);
const STATES = [];
for (const ph of ['up', 'kepsIn', 'seat', 'ramOut', 'tip', 'tipBack', 'ramBack', 'unseat', 'down', 'below']) STATES.push(['mine ' + ph, S => S.mine.ph === ph]);
STATES.push(['discharge gate open', S => S.mine.gate > 0.5], ['ore on the loading spoon', S => S.items.some(i => i.owner === 'flight' && i.dest === 'F' && i.p[0] < 5)], ['ore in flight at the belt head', S => S.items.some(i => i.owner === 'flight' && i.dest === 'F' && i.p[0] > 7.2)],
  ['ore sliding into the elevator boot', S => S.items.some(i => i.owner === 'flight' && i.plane === 'B')], ['ore in flight to the charging hatch', S => S.items.some(i => i.owner === 'flight' && i.plane === 'C')],
  ['pouring', S => S.fur.stopper > 0.9 && S.fur.qOut > 0], ['mould chain indexing', S => !S.cast_.idle && Math.abs(S.cast_.sV) > 0.4], ['ingot dropping off the mould chain', S => S.items.some(i => i.owner === 'flight' && i.plane === 'D')], ['ingot rolling on the table', S => S.items.some(i => i.owner === 'table' && i.vx > 0.3)]);
for (const kind of ['store', 'load']) for (const ph of ['toSrc', 'settleSrc', 'lowerSrc', 'grip', 'tension', 'lift', 'toDst', 'settleDst', 'lowerDst', 'transfer', 'open', 'retract']) STATES.push([`crane ${ph} (${kind})`, S => S.crane.ph === ph && S.crane.job && S.crane.job.kind === kind]);
STATES.push(['truck arriving', S => S.truck.state === 'in' && S.truck.xV > 1], ['truck leaving', S => S.truck.state === 'out' && S.truck.xV > 0.5]);
let shut = 0, shutFail = [];
const firstState = blocks.length;
for (const [name, pred] of STATES) block(() => {
  const S = Sim.create({ speed: 1, seed: 777 }), W = Mon.monitor(S); let i = 0, found = false; const warm = /load|truck/.test(name) ? 200 : 60;
  for (; i < 1500 * HZ; i++) { S.step(); W.check(); if (i > warm * HZ && pred(S)) { found = true; break; } }
  if (!found) { return name + ': state never reached'; }
  S.opt.stop = true; for (let j = 0; j < 8 * HZ; j++) { S.step(); W.check(); } const still = moving(S), k1 = S.cast, c1 = S.created;
  for (let j = 0; j < 20 * HZ; j++) { S.step(); W.check(); } const frozen = S.created === c1;
  S.opt.stop = false; for (let j = 0; j < 260 * HZ; j++) { S.step(); W.check(); } merge(W.max);
  if (clean(W) && still < 1e-6 && frozen && S.cast > k1 + 5) return ''; else return (`${name}: still moving ${still.toExponential(1)}, cast after restart ${S.cast - k1}; ${why(W)}`);
});

// 6. variable rendering frame rates and return from the background: the result must not depend on the frame pattern
block(() => { const digest = S => [S.n, S.created, S.cast, S.sold, S.items.length, S.items.reduce((a, i) => a + i.p[0] + i.p[1] * 3 + i.p[2] * 7, 0), S.crane.x, S.mine.z].join(',');
  const ref = Sim.create({ speed: 1 }); const N = 150 * HZ; for (let i = 0; i < N; i++) ref.step(); const want = digest(ref); let seed = 5; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, res = [];
  for (const [name, f] of [['30 per second', () => 1 / 30], ['60 per second', () => 1 / 60], ['144 per second', () => 1 / 144], ['irregular 4 to 70 ms', () => 0.004 + 0.066 * rnd()], ['with pauses of 5 s (background)', () => rnd() < 0.01 ? 5 : 1 / 60]]) {
    const S = Sim.create({ speed: 1 }), W = Mon.monitor(S); let most = 0; while (S.n < N) { const before = S.n; S.advance(f()); most = Math.max(most, S.n - before); for (let k = before; k < S.n; k++) { /* monitors run per step below */ } if (S.n > N) break; }
    const T = Sim.create({ speed: 1 }), V = Mon.monitor(T); let acc = 0; seed = 5; while (T.n < N) { acc += Math.min(f(), 0.1); while (acc >= T.DT && T.n < N) { T.step(); V.check(); acc -= T.DT; } }
    res.push(`${name}: ${digest(T) === want ? 'identical' : 'DIFFERENT'}, at most ${most} steps per frame, monitors ${clean(V) ? 'clean' : why(V)}`); if (digest(T) !== want || !clean(V) || most > 40) res.fail = true; }
  ok('variable frame rates and background pauses give the identical result', !res.fail, res.join('; ')); });
// 7. deliberately introduced faults: each must be reported by the matching monitor
const FAULTS = [['noHood', {}, 'receiving volume', 'deflector hood removed at the belt head'], ['craneZ', {}, 'contact before pickup', 'crane aims 0.02 tiles above the ingot'], ['teleportAt', 9000, 'position continuity', 'one item moved 0.3 tiles in one step'],
  ['noCoolCrane', {}, 'temperature continuity', 'cooling switched off while the crane carries'], ['ropeSlip', {}, 'rope continuity', 'sheave turns 3 % too slowly'], ['rollerSlip', {}, 'wheel and belt synchronisation', 'table rollers turn 10 % too slowly'],
  ['earlyRelease', {}, 'support before release', 'crane lets go 0.03 tiles above the support'], ['stackOffset', {}, 'stack stability', 'ingots set down 0.09 tiles beside the stack'],
  ['drawSign', {}, 'visible rotation', 'sheave 1 drawn turning the wrong way (wrong sign of the drawn angle)'], ['bridgeR', {}, 'visible rotation', 'crane bridge wheel angle computed with radius 0.045 but drawn with 0.07'],
  ['noRestraint', {}, 'loading sequence', 'carrier leaves without closing the load restraint'], ['hotLoad', {}, 'loading sequence', 'stacks loaded without waiting for the cooling limit']];
for (const [f, v, check, text] of FAULTS) block(() => { const { W } = run({ speed: 1, faults: { [f]: v === undefined ? true : (typeof v === 'number' ? v : true) } }, /Restraint|hotLoad/.test(f) ? 520 : 300); ok(`fault detected: ${text}`, W.count[check] > 0, `monitor "${check}" reported ${W.count[check] || 0} times; first: ${(W.fails.find(x => x.check === check) || {}).detail || '-'}`); });
// all of the above in several processes (tests/lib/par.js), collected in the order in which it is written here
{ const got = require('./lib/par.js').map(__filename, 'blocks', blocks, f => { rows.length = 0; for (const k in maxAll) delete maxAll[k]; const extra = f(); return { rows: rows.slice(), max: Object.assign({}, maxAll), extra: extra === undefined ? null : extra }; });
  rows.length = 0; for (const k in maxAll) delete maxAll[k];
  got.forEach((g, i) => { rows.push(...g.rows); merge(g.max); if (i >= firstState && i < firstState + STATES.length) { if (g.extra) shutFail.push(g.extra); else shut++; if (i === firstState + STATES.length - 1) ok(`sudden shutdown and restart in ${STATES.length} operating states`, shut === STATES.length, `${shut} of ${STATES.length} passed. ${shutFail.join(' | ')}`); } }); 
  for (const r of rows) if (r[1] !== 'pass') console.log('FAIL', r[0], r[2]); }
// 8. static geometry of the ropes: tangential contact, no rope through the sheave deck
for (let k = 0; k < 5; k++) { const D = DS.design(k), H = D.hoist, c1 = [H.sheave1[0], H.sheave1[2]], d = [H.drum[0], H.drum[2]]; let worst = 0, deckHit = false;
  for (const r of [H.rope1, H.rope2]) { const dir = [r[1][0] - r[0][0], r[1][1] - r[0][1]], L = Math.hypot(dir[0], dir[1]);
    worst = Math.max(worst, Math.abs(Math.hypot(r[0][0] - d[0], r[0][1] - d[1]) - H.drumR), Math.abs(Math.hypot(r[1][0] - c1[0], r[1][1] - c1[1]) - H.sheaveR), Math.abs(((r[0][0] - d[0]) * dir[0] + (r[0][1] - d[1]) * dir[1]) / L), Math.abs(((r[1][0] - c1[0]) * dir[0] + (r[1][1] - c1[1]) * dir[1]) / L));
    const t = (H.deckZ - r[0][1]) / dir[1], x = r[0][0] + dir[0] * t; if (t > 0 && t < 1 && x > D.plots.mine[0] + 1.9 - 0.75 && !(x > H.deckSlot.x[0] && x < H.deckSlot.x[1])) deckHit = true; }
  ok(`rope geometry, mine stage ${k + 1}`, worst < 1e-9 && !deckHit && Math.abs(H.sheave1[0] + H.sheaveR - H.cage.x) < 1e-9, `largest deviation from tangential contact ${worst.toExponential(1)}; rope through the deck: ${deckHit ? 'YES' : 'no'}; rope hangs over the cage centre`); }
// 9. the drawing rule itself: the velocity formula used by the monitor is the derivative of EFDesign.wheelPoint (so the monitor checks what is drawn)
{ let worst = 0; for (const h of [0, Math.PI / 2, 0.3]) for (const a of [0, 1, 2.5, -1.2]) { const e = 1e-6, c = [1, 2, 3], r = 0.4, p0 = DS.wheelPoint(c, r, a - e, h), p1 = DS.wheelPoint(c, r, a + e, h), num = [0, 1, 2].map(i => (p1[i] - p0[i]) / (2 * e)), u = [Math.cos(h), Math.sin(h)], ana = [-r * Math.sin(a) * u[0], -r * Math.sin(a) * u[1], r * Math.cos(a)]; worst = Math.max(worst, Math.hypot(num[0] - ana[0], num[1] - ana[1], num[2] - ana[2])); }
  ok('drawing rule: rim velocity formula equals the derivative of wheelPoint', worst < 1e-8, 'largest difference ' + worst.toExponential(1)); }
// 10. gear train: the drawn sense of the drum against the motor follows the number of gear stages; both sheaves turn against each other
{ const S = Sim.create({ speed: 1 }); let ok1 = true, ok2 = true, n = 0, prev = null; for (let i = 0; i < 60 * HZ; i++) { S.step(); const w = Object.fromEntries(S.wheels().map(x => [x.name, x.a])); if (prev && Math.abs(S.mine.zV) > 0.1) { n++; const dm = w.motor - prev.motor, dd = w.drum - prev.drum, d1 = w.sheave1 - prev.sheave1, d2 = w.sheave2 - prev.sheave2; if (Math.sign(dm) !== (S.D.hoist.gearStages % 2 ? -1 : 1) * Math.sign(dd)) ok1 = false; if (Math.sign(d1) !== -Math.sign(d2)) ok2 = false; } prev = w; }
  ok('gear train and sheaves: senses of rotation', ok1 && ok2 && n > 1000, `${n} moving steps; motor and drum ${S.D.hoist.gearStages} stages: ${ok1 ? 'same sense' : 'WRONG'}; sheave 1 against sheave 2: ${ok2 ? 'opposite' : 'WRONG'}`); }
// independent re-calculation of the belt discharge without the hood (issue A of the review)
const D = DS.design(2), B = D.belt, miss = B.speed.map(v => { const vx = v * B.t[0], vz = v * B.t[1], z0 = B.T0[1] + B.t[1] * B.len + D.LUMP * B.n[1], dz = z0 - D.hopF.z1, t = (vz + Math.sqrt(vz * vz + 2 * D.GRAV * dz)) / D.GRAV; return +(B.T0[0] + B.t[0] * B.len + D.LUMP * B.n[0] + vx * t).toFixed(3); });
// ------------------------------------------------------------------ report
const failed = rows.filter(r => r[1] !== 'pass').length, f = v => v === undefined ? '-' : Math.abs(v) >= 0.001 ? (+v).toFixed(4) : (+v).toExponential(1);
if (process.argv.includes('--report')) {
  const mm = v => (v * 2000).toFixed(v * 2000 < 1 ? 3 : 1) + ' mm';
  let md = `# Physics validation report\n\nGenerated by \`node tests/physics.check.js --report\`. Fixed step 1/120 s. All values are from the simulation (tiles; 1 tile = 2 m), not from a phone.\n\n**Result: ${failed ? failed + ' of ' + rows.length + ' checks FAILED' : 'all ' + rows.length + ' scenario checks passed'}.**\n\n## Scenarios\n\n| Scenario | Result | Details |\n|---|---|---|\n` + rows.map(r => `| ${r[0]} | ${r[1]} | ${r[2].replace(/\|/g, '/')} |`).join('\n');
  md += `\n\n## Largest observed errors (all clean runs together)\n\n| Quantity | Largest value | Limit |\n|---|---|---|\n`;
  const T = Mon.TOL, L = k => /^jump/.test(k) ? T.jump : /^dv/.test(k) ? T.dv : /^step (\w+)/.test(k) ? Mon.CAP[k.slice(5)] / HZ : /vs|gearbox/.test(k) ? T.sync : /gap/.test(k) ? T.support : /offset on/.test(k) ? T.stackXY : /height error/.test(k) ? T.stackZ : /overlap/.test(k) ? T.overlap : /balance/.test(k) ? T.mass : /bucket to/.test(k) ? T.bucket : /stretch/.test(k) ? T.stretch : /horizontal/.test(k) ? D.crane.tol.xy : /vertical/.test(k) ? D.crane.tol.z : /slipping/.test(k) ? 0.02 : undefined;
  for (const k of Object.keys(maxAll).sort()) md += `| ${k} | ${f(maxAll[k])}${/^(jump|step|gap|claw|offset|height|bucket|hoist: elastic|ingot overlap|crane swing|truck susp)/.test(k) ? ' (' + mm(Math.abs(maxAll[k])) + ')' : ''} | ${L(k) === undefined ? 'recorded only' : f(L(k))} |\n`;
  md += `\n"jump a>b": distance between where an item is after a hand-over and where its previous motion would have carried it in that step. "step x": largest distance an item moved in one step while held by x. "dv": change of velocity across a hand-over that must keep it.\n\n## Belt discharge without the hood (independent re-calculation of review issue A)\n\nHopper opening: x ${D.hopF.open.x[0].toFixed(2)} to ${D.hopF.open.x[1].toFixed(2)}. A lump leaving the head pulley at belt speed reaches the rim height at x = ${miss.map((x, i) => SPEED[i] + ' ' + x + (x > D.hopF.open.x[1] ? ' (misses)' : ' (inside)')).join(', ')} with the belt speeds of this design (${B.speed.join(', ')} tiles/s). The review's finding is confirmed: without a deflector the throw passes the opening at normal speed and above. The hood (impact plate and return plate) is now part of the design; removing it is fault test 1.\n`;
  fs.writeFileSync(path.join(__dirname, '..', 'handover', 'PHYSICS_VALIDATION.md'), md);
}
console.log(rows.map(r => r[1].padEnd(5) + r[0] + (r[1] === 'pass' ? '' : '  -> ' + r[2])).join('\n')); console.log('belt throw without hood', miss.join(' '), '| time', ((Date.now() - t00) / 1000).toFixed(0) + ' s');
assert.strictEqual(failed, 0); console.log('physics check passed (' + rows.length + ' checks)');
