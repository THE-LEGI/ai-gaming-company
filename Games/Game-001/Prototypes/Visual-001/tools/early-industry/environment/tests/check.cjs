// Environment assets: stable and deterministic, driven only by the supplied state, stages as 10E models them.
'use strict';
const assert = require('node:assert/strict'), path = require('path');
const E = require('../assets.js'); let n = 0; const ok = (c, t) => { assert.ok(c, t); n++; };
// a pen that records every drawing call instead of painting it
function record(o, s) { const log = [], note = name => (...a) => log.push(name + JSON.stringify(a, (k, v) => typeof v === 'function' ? undefined : typeof v === 'number' ? Math.round(v * 1000) / 1000 : v));
  const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : note('c.' + String(k)), set: (t, k, v) => { t[k] = v; return true; } });
  globalThis.EFRegionalKit = { hull: q => q };
  const Kit = require('../../src/kit.js'), K = { sc: s || 1, P: p => [(p[0] - p[1]) * 60, (p[0] + p[1]) * 30 - p[2] * 73.485], css: c => c.join(), lit: c => c, env: { dark: 0, snowCover: 0 }, lightK: { shadowA: 0.2 }, dim: c => c };
  E.paint(Kit.pen(K, ctx, [o.x, o.y, o.z]), o); return log.join('\n'); }
const forest = st => E.object('forest', { id: 'env.f1', x: 2, y: 3, w: 4, d: 3, state: st });
ok([0, 7.9, 8, 36, 72, 143, 144].map(E.stageOf).join() === 'planted,planted,sapling,young,mature,mature,full', 'stage thresholds');
for (const st of E.STAGES) { const a = record(forest({ stage: st })); ok(a.length > 200 && a === record(forest({ stage: st })), 'same input, same picture: ' + st); }
ok(E.HEIGHT.every((h, i) => !i || h > E.HEIGHT[i - 1]), 'each stage is taller');
ok(JSON.stringify(E.plan(forest({}))) === JSON.stringify(E.plan(forest({ harvested: 0.5 }))), 'felling does not move trees');
for (const [w, d] of [[2, 2], [4, 3], [6, 5]]) { const P = E.plan(E.object('forest', { id: 'p', x: 0, y: 0, w, d })); ok(P.trees.every(t => t.a > 0 && t.a < w && t.b > 0 && t.b < d), 'trees inside the parcel ' + w + 'x' + d); }
ok(record(forest({ stage: 'mature', harvested: 0 })) !== record(forest({ stage: 'mature', harvested: 0.5 })), 'harvest shows');
const wet = t => record(forest({ stage: 'young', irrigated: true, flowing: true, t })), off = t => record(forest({ stage: 'young', irrigated: true, flowing: false, t }));
ok(wet(0) !== wet(0.5), 'water moves while flowing'); ok(off(0) === off(0.5), 'water stands when not flowing');
for (const [kind, key, size] of [['well', 'drawing'], ['deepwell', 'pumping'], ['earthwork', 'active', { w: 3, d: 3 }]]) {
  globalThis.EFEIScale = require('../../src/scale-spec.js'); globalThis.EFEIFigure = { draw: (G, p) => { G.line([p, [p[0], p[1], p[2] + 1]], 'x', 1); return []; } };
  const make = (on, t, progress) => record(E.object(kind, Object.assign({ id: 'env.x', x: 0, y: 0, state: { [key]: on, t, progress: progress === undefined ? (kind === 'earthwork' ? 0.5 : 1) : progress } }, size)));
  ok(make(true, 0.3) !== make(true, 1.4), kind + ' moves while ' + key); ok(make(false, 0.3) === make(false, 1.4), kind + ' stands still otherwise'); ok(make(false, 0, 0.2) !== make(false, 0, 1), kind + ' shows its building progress'); }
assert.throws(() => E.object('forest', { id: 'a', x: 0, y: 0 })); assert.throws(() => E.object('well', { x: 0, y: 0 })); n += 2;
ok(E.FOOTPRINT.well.join() === '-0.4,-0.4,0.4,0.4' && E.FOOTPRINT.deepwell.join() === '-1,-0.7,1,0.7', 'footprints stay as published');
console.log('environment check: ' + n + ' passed, 0 failed');
