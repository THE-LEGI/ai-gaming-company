// node tests/check.cjs : footprints, bounds, determinism, host states and placement of the village buildings (no browser).
'use strict';
const path = require('path'), src = f => path.join(__dirname, '..', 'src', f), fs = require('fs');
globalThis.EFRegionalKit = { hull: q => q };
const ei = f => require(path.join(__dirname, '..', '..', 'early-industry', 'src', f));
globalThis.EFEIScale = ei('scale-spec.js'); globalThis.EFEIFigure = ei('figure.js'); globalThis.EFEIKit = ei('kit.js');
require(src('kit.js')); const V = require(src('village.js'));
for (const f of ['residential.js', 'food.js', 'infra.js']) if (fs.existsSync(src(f))) require(src(f));
const FP = require('../../settlement-world/src/footprints.js'), CAT = require('../../handover/world/procgen/catalog.js');
let pass = 0, fail = 0; const ok = (c, msg) => { if (c) pass++; else { fail++; console.log('FAIL', msg); } };

// a pen that records what is drawn: every world point and every call
function record(fn) {
  const pts = [], log = [];
  const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { log.push(k + ':' + a.map(v => typeof v === 'number' ? v.toFixed(2) : '').join()); return k === 'createLinearGradient' || k === 'createRadialGradient' ? { addColorStop() {} } : undefined; }, set: (t, k, v) => { t[k] = v; log.push(k + '=' + v); return true; } });
  const K = { sc: 1, lightK: { shadowA: 0, L: [0.6, -0.4, 0.7], lz: 0.7, el: 0.9 }, env: { dark: 0, sun: { el: 0.9 } }, P: p => { pts.push(p.slice(0, 3)); return [(p[0] - p[1]) * 60, (p[0] + p[1]) * 30 - (p[2] || 0) * 73.485]; }, lit: rgb => rgb, css: (rgb, a) => 'rgba(' + rgb.map(Math.round) + ',' + (a === undefined ? 1 : a) + ')' };
  fn(K, ctx); return { pts, log: log.join(';') };
}
const drawn = (o, dark) => record((K, c) => { K.env.dark = dark || 0; V.paint(K, c, o); });
const moving = (o, dark) => record((K, g) => { K.env.dark = dark || 0; V.paintLive(K, g, o); });
const types = Object.keys(V.TYPES);

for (const type of types) {
  const T = V.TYPES[type], o = V.object(type, { id: 't.' + type, x: 10, y: 20, region: 'alpine' }), b = V.footprint(o);
  // the parcel of claude2 is kept: never larger, and never shrunk by more than a tenth of a tile per side
  const parcel = FP.size(type, CAT).box, w = [o.x + parcel[0], o.y + parcel[1], o.x + parcel[2], o.y + parcel[3]];
  ok(b.every((v, i) => Math.abs(v - w[i]) < 0.101), type + ' footprint ' + JSON.stringify(T.box) + ' differs from parcel ' + JSON.stringify(parcel));
  for (const region of ['alpine', 'lowland', 'arid']) for (const axis of ['x', 'y']) {
    const q = V.object(type, { id: 't.' + type, x: 10, y: 20, region, axis }), f = V.footprint(q), all = drawn(q).pts.concat(moving(Object.assign(q, { env: Object.assign(q.env, { active: true, t: 3.2 }) })).pts);
    // only a declared moving part may reach beyond, and only well above people
    const out = all.filter(p => { const m = 0.2 + (p[2] > 1.2 ? T.reach || 0 : 0); return !(p[0] >= f[0] - m && p[0] <= f[2] + m && p[1] >= f[1] - m && p[1] <= f[3] + m); });
    // smoke and the notice rise above the roof; nothing drawn into the kept picture may
    const high = drawn(q).pts.filter(p => p[2] > T.height + 0.05), low = drawn(q).pts.filter(p => p[2] < -0.35);
    ok(all.length > 50, type + ' ' + region + ' draws');
    ok(!out.length, type + ' ' + region + ' ' + axis + ' leaves its parcel: ' + out.length + ' points, e.g. ' + JSON.stringify(out[0]));
    ok(!high.length, type + ' ' + region + ' ' + axis + ' higher than its box ' + T.height + ': ' + Math.max(...high.map(p => p[2]), 0).toFixed(2));
    ok(!low.length, type + ' ' + region + ' ' + axis + ' reaches below the ground');
    ok(all.every(p => p.every(Number.isFinite)), type + ' finite numbers');
  }
  ok(drawn(o).log === drawn(o).log, type + ' still picture repeats');
  const at = (state, t, dark) => moving(V.object(type, { id: 't.' + type, region: 'alpine', state: Object.assign({ t }, state) }), dark).log;
  ok(at({ occupied: 1, active: true }, 4) === at({ occupied: 1, active: true }, 4), type + ' same time gives the same picture');
  ok(at({ occupied: 1, active: true, reducedMotion: true }, 1) === at({ occupied: 1, active: true, reducedMotion: true }, 9), type + ' reduced motion holds still');
  if (T.occupants) {
    ok(at({ occupied: 0 }, 1, 0.9) === at({ occupied: 0 }, 5, 0.9), type + ' an empty home does not move');
    ok(!V.lights(V.object(type, { id: 'a', state: { occupied: 0 } })).length && V.lights(V.object(type, { id: 'a' })).length > 0, type + ' lamps only when lived in');
    ok(at({ occupied: 1 }, 1, 0.9) !== at({ occupied: 1 }, 1, 0), type + ' windows light at night');
    ok(at({ occupied: 1, notify: 'news' }, 1) !== at({ occupied: 1 }, 1), type + ' shows a home notification');
  }
  const rec = V.record(type);
  for (const e of rec.entrances) ok(e.heightM >= 2 && e.widthM >= 0.9, type + ' entrance ' + e.widthM + ' x ' + e.heightM + ' m fits an adult');
  ok(!T.occupants || rec.entrances.length > 0, type + ' a home has an entrance');
  // placement: flat free ground passes, a slope and a neighbour on the same ground do not
  const flat = { height: () => 0, water: () => null, others: [] };
  if (!T.needs) { ok(V.check(o, flat).length === 0, type + ' stands on flat ground'); ok(V.check(o, Object.assign({}, flat, { height: (x, y) => x * 0.2 })).some(m => /level/.test(m)), type + ' rejects a slope'); }
  else { const shore = (x, y) => (type === 'watermill' ? x - o.x >= 0.45 : y - o.y >= 0.15) ? T.needs : null;
    ok(V.check(o, flat).some(m => m.includes(T.needs)), type + ' rejects dry ground');
    ok(V.check(o, Object.assign({}, flat, { water: shore })).every(m => !/water/.test(m)), type + ' accepts a straight ' + T.needs + ' shore');
    ok(V.check(o, Object.assign({}, flat, { water: () => T.needs })).some(m => /foundation/.test(m)), type + ' rejects open water');
    ok(V.check(o, Object.assign({}, flat, { water: (x, y) => { const p = V.context(o).plan.water; return Math.hypot(x - o.x - p[0], y - o.y - p[1]) < 0.15 ? T.needs : null; } })).some(m => m.includes(T.needs)), type + ' rejects a puddle at one point'); }
  ok(V.check(o, Object.assign({}, flat, { roadDist: () => -0.5 })).some(m => /road/.test(m)), type + ' rejects a road');
  ok(V.check(o, Object.assign({}, flat, { others: [V.object(type, { id: 'n', x: 10.2, y: 20 })] })).some(m => /overlaps/.test(m)), type + ' rejects overlap');
}
// shoreline buildings: the drawing against the areas the placement check asks of the world
const SHORE = V.SHORE;
const HALF = 0.1;          // half the width a person needs, tiles
for (const [type, s] of Object.entries(SHORE)) for (const region of ['alpine', 'lowland', 'arid']) {
  const o = V.object(type, { id: 't.' + type, region }), pts = drawn(o).pts, floor = V.context(o).plan.floor, [a0, b0, a1, b1] = s.wet[0];
  for (let i = 1; i < s.walk.length; i++) { const p = s.walk[i - 1], q = s.walk[i], x0 = Math.min(p[0], q[0]) - HALF, x1 = Math.max(p[0], q[0]) + HALF, y0 = Math.min(p[1], q[1]) - HALF, y1 = Math.max(p[1], q[1]) + HALF;
    ok(!(x0 < a1 && a0 < x1 && y0 < b1 && b0 < y1), type + ' walk leg ' + i + ' stays dry');
    // nothing above the doorstep stands on the way (the door's own face is where it starts)
    const on = pts.filter(v => v[2] > floor + 0.02 && v[2] < 1.0 && v[0] > x0 && v[0] < x1 && v[1] > y0 && v[1] < y1 && v[1] > s.walk[0][1] + 0.07);
    ok(!on.length, type + ' ' + region + ' walk leg ' + i + ' is free: ' + JSON.stringify(on[0])); }
}
let threw = 0; try { V.object('house', {}); } catch (e) { threw++; } try { V.object('castle', { id: 'a' }); } catch (e) { threw++; } ok(threw === 2, 'needs an id and a known type');
console.log(types.length + ' buildings, ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
