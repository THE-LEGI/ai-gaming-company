// Node check without a browser: nothing moving may jump, at any stage, across cycle borders.
'use strict';
const P = require('../src/process.js'), SPEC = require('../src/spec.js');
const LIMIT = 0.16;       // tiles per 0.05 s of production, i.e. 6.4 m/s: faster than any load, wagon or person here
function points(type, s) { const o = {}; const put = (k, p, vis) => { if (vis !== false) o[k] = p; };
  s.workers.forEach((w, i) => put('worker' + i, w.p));
  if (s.wagon) put('wagon', s.wagon.p); if (s.delivery) put('delivery', s.delivery.p);
  if (type === 'forestry') { s.logs.forEach(l => put(l.id, l.p, l.fade > 0.05)); put('hook', s.hoist.hook); }
  if (type === 'sawmill') { s.boards.forEach(b => put(b.id, b.p)); s.loaded.forEach(b => put(b.id, b.p, b.fade > 0.05)); if (s.arriving) put('arriving', s.arriving.p, s.arriving.fade > 0.05); if (s.whole) put('logfront', [s.whole.from, s.whole.b, s.whole.z]); }
  if (type === 'quarry') { if (s.block && s.block.place !== 'face') put('block', s.block.p); put('tip', [s.tip[0], s.tip[1], s.hookZ]); put('trolley', [s.trolley.a, 0, s.trolley.z]); }
  return o; }
const fails = []; let samples = 0; const max = {};
for (const type of SPEC.IDS) for (const stage of [1, 2, 3]) for (const stock of [{ input: 0, output: 0 }, { input: 1, output: 1 }, { input: 0.6, output: 0.4 }]) {
  const T = P.cycleOf(type, stage); let prev = null, prevW = 0;
  for (let w = 0; w <= T * 4; w += 0.05) { const s = P.at(type, stage, w, stock), now = points(type, s); samples++;
    if (prev) for (const k of Object.keys(now)) if (prev[k]) { const d = Math.hypot(...now[k].map((v, i) => v - prev[k][i])); if (!(max[type + '.' + k] >= d)) max[type + '.' + k] = d; if (!(d <= LIMIT)) fails.push({ type, stage, k, u: +s.u.toFixed(4), n: s.n, d: +d.toFixed(3), stock: stock.input }); }
    prev = now; prevW = w; }
}
// determinism, holds, pause
for (const type of SPEC.IDS) { const a = JSON.stringify(P.at(type, 2, 123.4)), b = JSON.stringify(P.at(type, 2, 123.4)); if (a !== b) fails.push({ type, k: 'not deterministic' });
  const T1 = P.cycleOf(type, 1), h = SPEC.BUILDINGS[type].holds.blocked, p0 = (17 / T1) % 1, want = p0 < h ? (Math.floor(17 / T1) + h) * T1 : Math.ceil(17 / T1) * T1;       // 10A.1: blocked rests at a supported point, not only at the end of the cycle
  let w = 17; for (let i = 0; i < 2000; i++) w = P.advance(type, 1, w, 0.05, 'blocked'); if (!P.atRest(type, 1, w, 'blocked') || Math.abs(w - want) > 1e-3) fails.push({ type, k: 'hold not reached', w, want });
  if (P.advance(type, 1, 17, 1, 'paused') !== 17) fails.push({ type, k: 'pause moved' }); }
const first = {}; for (const f of fails) { const k = f.type + '.' + f.k + '.' + (f.u !== undefined ? f.u.toFixed(2) : ''); if (!first[k]) first[k] = f; }
const out = { samples, limit: LIMIT, failures: fails.length, examples: Object.values(first).slice(0, 25), largestStep: Object.fromEntries(Object.entries(max).map(([k, v]) => [k, +v.toFixed(3)])) };
if (require.main === module) { console.log(JSON.stringify(out, null, 1)); process.exit(fails.length ? 1 : 0); }
module.exports = out;
