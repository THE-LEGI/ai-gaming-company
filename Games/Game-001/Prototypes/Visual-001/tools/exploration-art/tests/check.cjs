// Exploration art: explored land stays clear, unexplored stays covered, deterministic, state-driven, mysteries reveal nothing.
'use strict';
const assert = require('node:assert/strict'), F = require('../fog.js'), M = require('../markers.js');
let n = 0; const ok = (c, t) => { assert.ok(c, t); n++; };
// canvases that record what is done with them
function fake(log) { const make = (w, h) => { const ctx = new Proxy({ createImageData: (a, b) => ({ data: new Uint8ClampedArray(a * b * 4) }), createRadialGradient: () => ({ addColorStop: () => {} }), putImageData: img => { c.alpha = img.data.slice(); } }, {
    get: (t, k) => k in t ? t[k] : (...a) => log.push(k + JSON.stringify(a.map(v => typeof v === 'number' ? Math.round(v * 100) / 100 : typeof v === 'object' ? 'obj' : v))), set: (t, k, v) => { t[k] = v; log.push(k + '=' + (typeof v === 'object' ? 'obj' : v)); return true; } });
  const c = { width: w, height: h, getContext: () => ctx }; return c; }; return make; }
const view = { sc: 0.35, ox: 120, oy: 220, z: 1.5, tx: 0, ty: 0, w: 400, h: 700 }, areas = [{ x: 10, y: 10, r: 8 }];
const state = extra => Object.assign({ areas, style: 'C', t: 0, dark: 0 }, extra);
function run(st, seed) { const log = [], make = fake(log), masks = [], fog = F.create({ bounds: { x0: -10, y0: -10, x1: 30, y1: 30 }, seed: seed || 11, canvas: (w, h) => { const c = make(w, h); masks.push(c); return c; } });
  fog.draw(make(400, 700).getContext(), view, st); return { log: log.join('\n'), alpha: masks[0].alpha, fog }; }
ok(F.knowledge(10, 10, areas, 11) === 1 && F.knowledge(13, 12, areas, 11) === 1, 'explored land is fully known');
ok(F.knowledge(25, 25, areas, 11) === 0 && F.knowledge(10, 10, [], 11) === 0, 'unexplored land is unknown');
{ const radii = new Set(); for (let a = 0; a < 6.28; a += 0.3) { let r = 0; while (F.knowledge(10 + Math.cos(a) * r, 10 + Math.sin(a) * r, areas, 11) > 0.5) r += 0.1; radii.add(r.toFixed(1)); } ok(radii.size > 8, 'the boundary is irregular: ' + radii.size); }
{ let last = 0; for (let p = 0; p <= 1.001; p += 0.1) { const a = [{ x: 10, y: 10, r: 8, progress: p }]; let sum = 0; for (let x = 0; x < 24; x++) sum += F.knowledge(x, 10, a, 11); ok(sum >= last - 1e-9, 'discovery only ever opens, at ' + p.toFixed(1)); last = sum; } ok(F.knowledge(10, 10, [{ x: 10, y: 10, r: 8, progress: 0 }], 11) === 0, 'nothing before the discovery starts'); }
for (const id of ['A', 'B', 'C']) { const a = run(state({ style: id })); ok(a.log.length > 300 && a.log === run(state({ style: id })).log, 'same input, same picture: ' + id);
  ok(a.log !== run(state({ style: id, dark: 1 })).log, 'night differs: ' + id); ok(a.log.includes('destination-out'), 'known land is punched out: ' + id);
  ok(run(state({ style: id, reducedMotion: true, t: 1 })).log === run(state({ style: id, reducedMotion: true, t: 9 })).log, 'reduced motion stands still: ' + id);
  if (id !== 'B') ok(run(state({ style: id, t: 1 })).log !== run(state({ style: id, t: 9 })).log, 'fog drifts: ' + id);
  ok(F.STYLES[id].cover >= 0.96, 'hidden land is covered: ' + id); }
{ const r = run(state()), w = 160; const at = (x, y) => r.alpha[((y + 10) * 4 * w + (x + 10) * 4) * 4 + 3]; ok(at(10, 10) === 255 && at(28, 28) === 0, 'mask: explored 255, unexplored 0'); ok(r.fog.builds() === 1, 'one mask build');
  const c = fake([])(400, 700).getContext(); r.fog.draw(c, view, state({ t: 5 })); ok(r.fog.builds() === 1, 'unchanged areas: mask reused'); r.fog.draw(c, view, state({ areas: areas.concat({ x: 0, y: 0, r: 3 }) })); ok(r.fog.builds() === 2, 'changed areas: mask rebuilt'); }
const marks = (st, known) => { const log = [], c = fake(log)(1, 1).getContext(); M.draw(c, view, st, known || (() => 0), 1); return log.join('\n'); };
const m = { id: 'm', x: 3, y: 3 };
ok(marks({ mysteries: [m] }) === marks({ mysteries: [Object.assign({ contents: 'gold', kind: 'settlement', name: 'Ruine' }, m)] }), 'a mystery shows nothing of its content');
ok(marks({ mysteries: [m] }).length > 100 && marks({ mysteries: [m] }, () => 1) === marks({}), 'a mystery marker ends once the place is known');
for (const key of ['discoveries', 'homes']) { const st = { [key]: [{ id: 'd', x: 3, y: 3, kind: 'news' }] }; ok(marks(st) === marks({}) && marks(st, () => 1) !== marks({}), key + ' only on known land'); }
{ const way = [[0, 0], [4, 0], [4, 4]], a = M.along(way, 0.25), b = M.along(way, 0.25, true); ok(a.x === 2 && a.y === 0 && a.dir[0] === 1, 'group on its way'); ok(b.x === 4 && b.y === 2 && b.dir[1] === -1, 'group returning walks back'); }
ok([0.1, 0.3, 0.9].map(M.lodOf).join() === '0,1,2', 'three levels of detail');
console.log('exploration art check: ' + n + ' passed, 0 failed');
