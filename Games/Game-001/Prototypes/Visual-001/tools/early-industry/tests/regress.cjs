// ALPHA 10A.1 regressions: drive, connecting rod, stores, stopping, access geometry. node tests/regress.cjs
'use strict';
const P = require('../src/process.js'), SPEC = require('../src/spec.js');
const out = [], check = (name, ok, detail) => out.push({ name, ok: !!ok, detail });
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-9);
for (const stage of [1, 2, 3]) {
  let rod = 0, sync = 0, guide = 0, turn = 0, lo = 9, hi = -9, prev = null; const T = P.cycleOf('sawmill', stage);
  for (let w = 0; w <= 3 * T; w += 0.02) { const s = P.at('sawmill', stage, w, { input: 0.6, output: 0.4 }), m = s.drive;
    rod = Math.max(rod, Math.abs(Math.hypot(m.pin[0] - m.wrist[0], m.pin[1] - m.wrist[1]) - m.rodL));
    sync = Math.max(sync, Math.abs(m.shaftPhi + s.engine.angle * m.flyR / m.pulleyR), Math.abs(m.flyPhi + s.engine.angle), Math.abs(m.beltRun - s.engine.angle * m.flyR),
      Math.abs(m.pin[0] - P.DRIVE.shaft[0] - m.crankR * Math.cos(m.shaftPhi)), Math.abs(m.pin[1] - P.DRIVE.shaft[1] - m.crankR * Math.sin(m.shaftPhi)));
    guide = Math.max(guide, Math.abs(m.wrist[0] - P.DRIVE.shaft[0])); if (prev !== null) turn = Math.max(turn, s.engine.angle - prev < -1e-9 ? 1 : 0); prev = s.engine.angle; lo = Math.min(lo, m.wrist[1]); hi = Math.max(hi, m.wrist[1]); }
  check('drive stage ' + stage + ': pulley, crank and pin follow the flywheel by the radius ratio, same sense', sync < 1e-9 && !turn, { maxError: sync });
  check('drive stage ' + stage + ': connecting rod has one length', rod < 1e-9, { maxChangeTiles: rod });
  check('drive stage ' + stage + ': sash is guided vertically, stroke = 2 x crank radius', guide < 1e-12 && near(hi - lo, 2 * P.DRIVE.crankR, 2e-3), { stroke: +(hi - lo).toFixed(4) });
}
// ---- stores
const at = (type, u, stock, orders, stage) => P.at(type, stage || 1, (3 + u) * P.cycleOf(type, stage || 1), stock, orders);
for (const stage of [1, 2, 3]) {
  const s = at('sawmill', 0, { input: 0, output: 0 }, {}, stage), f = at('forestry', 0, { input: 0, output: 0 }, {}, stage), q = at('quarry', 0, { input: 0, output: 0 }, {}, stage);
  check('stage ' + stage + ': empty stores are empty and nothing is in progress at rest', s.deck === 0 && s.pile === 0 && s.pileBase === 0 && !s.pileTop.length && !s.boards.length && !s.waiting.length && !s.whole && !s.cut && !s.arriving && f.base === 0 && !f.logs.length && q.pile === 0, { sawmill: [s.deck, s.pile, !!s.whole], forestry: f.base, quarry: q.pile });
}
{ const a = at('sawmill', 0.45, { input: 0, output: 0 }); check('a started cycle shows its log as work in progress, not as stock', a.deck === 0 && a.whole && a.cut, {});
  const b = at('sawmill', 0.3, { input: 0.6, output: 0 }); check('no collection wagon for an empty store', !b.wagon && !b.loaded.length);
  const c = at('sawmill', 0.3, { input: 0.6, output: 0.5 }, { collect: false, deliver: false }); check('host can switch delivery and collection off', !c.wagon && !c.loaded.length && !at('sawmill', 0.4, { input: 0.6, output: 0.5 }, { deliver: false }).delivery);
  check('no delivery into a full log store', !at('sawmill', 0.3, { input: 1, output: 0.4 }).delivery && !at('sawmill', 0.5, { input: 1, output: 0.4 }).arriving);
  check('a full store without collection stops the work', P.effectiveMode('sawmill', 'running', { input: 0.5, output: 1 }, { collect: false }) === 'blocked' && P.effectiveMode('quarry', 'running', { output: 1 }, {}) === 'running');
  const f = at('forestry', 0.8, { output: 0.4 }, { collect: false }); check('forestry without collection: logs stay in the store, no wagon', !f.wagon && f.logs.every(l => l.place === 'stack') && !f.hoist.carrying);
  check('quarry without collection: no cart and the pile only grows', !at('quarry', 0.9, { output: 0.4 }, { collect: false }).wagon && at('quarry', 0.99, { output: 0.4 }, { collect: false }).taken === 0); }
// ---- stopping, waiting, restart
for (const type of SPEC.IDS) for (const stage of [1, 2, 3]) {
  const T = P.cycleOf(type, stage), h = SPEC.BUILDINGS[type].holds.blocked, run = (w, mode) => { for (let i = 0; i < 4000; i++) w = P.advance(type, stage, w, 0.05, mode); return w; };
  const early = run(2.1 * T, 'blocked'), late = run(2.9 * T, 'blocked'), starve = run(2.1 * T, 'shortage'), fresh = run(2 * T, 'blocked');
  const s = P.at(type, stage, early, { input: 0.6, output: 1 }, {}, true), vehicles = !!(s.wagon || s.delivery);
  const supported = type === 'sawmill' ? s.waiting.length === 3 && !s.boards.length : type === 'forestry' ? s.logs.length === 2 && s.logs.every(l => l.place === 'lane') : s.block.place === 'pried' && s.block.p[2] === 0;
  check(type + ' ' + stage + ': blocked waits with supported material, engine off, no vehicle in the way', near(early, (2 + h) * T, 1e-6) && supported && (!s.engine || s.engine.power === 0) && !vehicles && P.status(type, stage, early, 'blocked') === 'waiting_supported', { at: +(early / T).toFixed(4) });
  check(type + ' ' + stage + ': past that point it finishes; shortage finishes and waits empty; nothing new is started', near(late, 3 * T, 1e-6) && near(starve, 3 * T, 1e-6) && fresh === 2 * T && P.status(type, stage, starve, 'shortage') === 'waiting_input');
  let paused = early + 0.3; for (let i = 0; i < 100; i++) paused = P.advance(type, stage, paused, 0.05, 'paused');
  const on = P.advance(type, stage, early, 0.05, 'running'), marks = P.marks(type, stage, 2 * T, early).concat(P.marks(type, stage, early, 3 * T)).map(m => m.name);
  check(type + ' ' + stage + ': pause freezes, restart continues from the same place, each event once', near(paused, early + 0.3) && near(on, early + 0.05) && new Set(marks).size === marks.length && marks.length === P.MARKS[type].length, { marks });
}
// ---- access geometry and vehicle envelopes
for (const type of SPEC.IDS) { const B = SPEC.BUILDINGS[type], bad = [];
  for (let w = 0; w < 2 * P.cycleOf(type, 1); w += 0.05) { const s = P.at(type, 1, w, { input: 0.6, output: 0.4 });
    for (const [v, off, id] of [[s.wagon, type === 'sawmill' ? -0.4 : 0, 'front_lane'], [s.delivery, 0, 'rear_lane']]) if (v && v.fade > 0.02) { const e = B.external.find(x => x.id === id), a0 = v.p[0] + off, a1 = a0 + 3.4; if (a0 < e.a0 - 1e-6 || a1 > e.a1 + 1e-6 || v.p[1] - 0.35 < e.b0 - 1e-6 || v.p[1] + 0.35 > e.b1 + 1e-6) bad.push([id, +a0.toFixed(2), +a1.toFixed(2)]); } }
  check(type + ': visible vehicles stay inside the documented external envelopes', !bad.length, bad.slice(0, 3));
  check(type + ': footprint unchanged from 10A', JSON.stringify([B.footprint.w, B.footprint.d]) === JSON.stringify(type === 'forestry' ? [6, 5] : [6.2, 5.2]));
  check(type + ': walkable areas lie in the plot and occluders carry a depth', B.local.walkable.every(q => q.a0 >= 0 && q.b0 >= 0 && q.a1 <= B.footprint.w && q.b1 <= B.footprint.d) && B.local.occluders.every(q => q.depth > 0)); }
// ---- host-supplied track: nothing without data, a given path exactly, lanes described
{ global.EFEIProcess = P; const A = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'adapter.js'), 'utf8');
  check('adapter holds no preview road coordinate', !/12\.65|PREVIEW_ROAD/.test(A));
  for (const type of SPEC.IDS) { const L = SPEC.BUILDINGS[type].access.lanes; check(type + ': lanes are machine readable and required', L.length === (type === 'sawmill' ? 2 : 1) && L.every(l => l.required && l.travel === '+a' && (l.edge === '+b' || l.edge === '-b') && l.entry[0] < 0 && l.exit[0] > SPEC.BUILDINGS[type].footprint.w)); } }
const failed = out.filter(r => !r.ok);
if (require.main === module) { console.log(failed.map(r => 'FAIL ' + r.name + ' ' + JSON.stringify(r.detail)).join('\n')); console.log(out.length - failed.length, 'passed,', failed.length, 'failed'); process.exit(failed.length ? 1 : 0); }
module.exports = out;
