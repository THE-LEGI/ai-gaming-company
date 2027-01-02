// Ground mist and markers: explored land stays clear, mist lies low, deterministic, state-driven, mysteries reveal nothing.
'use strict';
const assert = require('node:assert/strict'), F = require('../mist.js'), M = require('../markers.js');
let n = 0; const ok = (c, t) => { assert.ok(c, t); n++; };
const areas = [{ x: 10, y: 10, r: 8 }], mist = (o) => F.create(Object.assign({ bounds: { x0: -10, y0: -10, x1: 40, y1: 40 }, seed: 11 }, o)), m = mist();
const buf = (x, y, z) => { const c = m.code(x, y); return Uint8ClampedArray.from([c[0], c[1], z / F.Z_MAX * 255, 255]); };
const shade = (x, y, z, st) => { const out = new Uint8ClampedArray(4); m.shade(buf(x, y, z), out, Object.assign({ areas, style: 'B', t: 0, dark: 0 }, st)); return Array.from(out); };
ok(F.knowledge(10, 10, areas, 11) === 1 && F.knowledge(30, 30, areas, 11) === 0, 'explored known, far land unknown');
{ const radii = new Set(); for (let a = 0; a < 6.28; a += 0.3) { let r = 0; while (F.knowledge(10 + Math.cos(a) * r, 10 + Math.sin(a) * r, areas, 11) > 0.5) r += 0.1; radii.add(r.toFixed(1)); } ok(radii.size > 8, 'irregular border'); }
const way = [[0, 0], [10, 0], [10, 10]], route = p => [{ way, r: 2.5, progress: p }];
ok(F.knowledge(5, 0, route(0.5), 11) === 1 && F.knowledge(10, 8, route(0.5), 11) === 0 && F.knowledge(5, 9, route(1), 11) < 0.05, 'only the walked part of a route opens');
ok(F.knowledge(10, 8, route(1), 11) === 1 && F.knowledge(0, 0, route(0), 11) === 0, 'route: all when walked, nothing before');
{ let last = 0; for (let p = 0; p <= 1.001; p += 0.1) { let s = 0; for (let x = 0; x <= 10; x++) s += F.knowledge(x, 0, route(p), 11) + F.knowledge(10, x, route(p), 11); ok(s >= last - 1e-9, 'discovery only opens ' + p.toFixed(1)); last = s; } }
for (const style of ['A', 'B', 'C']) { const S = F.STYLES[style];
  ok(shade(10, 10, 0, { style })[3] === 0 && shade(10, 10, 2, { style })[3] === 0, 'no mist on explored land ' + style);
  let g = 0, h = 0; for (let i = 0; i < 20; i++) { g += shade(22 + i * 0.7, 30, 0, { style })[3]; h += shade(22 + i * 0.7, 30, 3, { style })[3]; }
  ok(g / 20 > 255 * S.cover * 0.6, 'covers unexplored ground ' + style); ok(h < g * 0.25, 'high things emerge ' + style); }
{ const at = s => [0, 1, 2, 3, 4, 5, 6, 7].reduce((v, i) => v + shade(24 + i, 28, 0, { style: s })[3], 0); ok(at('A') < at('B') && at('B') < at('C'), 'A lighter than B lighter than C'); }
{ const day = shade(30, 30, 0), night = shade(30, 30, 0, { dark: 1 }); ok(day[0] > day[2] && night[2] > night[0] && night[0] < day[0], 'warm by day, blue-grey by night'); }
{ const row = st => [0, 1, 2, 3, 4, 5].map(i => shade(24 + i * 1.3, 30, 0, st)[3]).join(); ok(row({ t: 1 }) === row({ t: 1 }), 'deterministic'); ok(row({ t: 0 }) !== row({ t: 20 }), 'drifts'); ok(row({ t: 1, reducedMotion: true }) === row({ t: 20, reducedMotion: true }), 'reduced motion stands still'); ok(new Set(row({ t: 0 }).split(',')).size > 2, 'irregular density'); }
{ const low = mist({ height: () => 0 }), high = mist({ height: () => 3 }); const d = x => { x.shade(buf(30, 30, 0), new Uint8ClampedArray(4), { areas, style: 'B' }); return x.density(30, 30, 0, 'B', 0); }; ok(d(high) < d(low), 'thinner on high ground'); }
{ const g = m.grids(); shade(30, 30, 0, { t: 9 }); ok(m.grids() === g, 'unchanged areas: knowledge kept'); shade(30, 30, 0, { areas: areas.concat({ x: 30, y: 30, r: 5 }) }); ok(m.grids() === g + 1 && shade(30, 30, 0, { areas: areas.concat({ x: 30, y: 30, r: 5 }) })[3] === 0, 'new area clears'); }
{ globalThis.EFSite = { create: () => ({}) }; globalThis.location = { hash: '' }; globalThis.window = globalThis; globalThis.EFMistVisibility = require('../visibility.js'); require('../demo.js');
  globalThis.EFMistKnown = x => x < 5 ? 1 : 0; ok(EFMistHide({ type: 'house', x: 9, y: 0 }) && EFMistHide({ type: 'boulders', x: 9, y: 0 }) && !EFMistHide({ type: 'house', x: 1, y: 0 }), 'unknown buildings and resources hidden'); ok(!EFMistHide({ type: 'oak', x: 9, y: 0 }), 'nature stays'); }
// D: strength follows the distance to explored land
{ const d = mist({ height: () => 0 }), seen = [{ x: -10, y: 10, r: 10 }], at = (x, y, st) => { d.shade(buf(x, y, 0), new Uint8ClampedArray(4), Object.assign({ areas: seen, style: 'D' }, st)); return d.density(x, y, 0, 'D', 0); };
  at(0, 10); const mean = x => { let s = 0; for (let y = -8; y <= 30; y += 0.7) s += at(x, y); return s / 55; };
  const edge = at(1.5, 10), near = mean(3), mid = mean(13), far = mean(38);
  ok(near < mid && mid < far, 'light at the border, denser farther, dense far away ' + [near, mid, far].map(v => v.toFixed(2)));
  ok(at(-5, 10) === 0, 'D leaves explored land clear');
  ok(Math.abs(d.distance(20, 10, seen) - 20) < 2.5, 'distance is in world tiles');
  let jump = 0; for (let x = 2; x < 38; x += 0.25) jump = Math.max(jump, Math.abs(mean(x + 0.25) - mean(x))); ok(jump < 0.06, 'no walls between the three strengths: ' + jump.toFixed(3));
  const wood = mist({ height: () => 0, trees: [{ x: 20, y: 20 }, { x: 20.5, y: 20 }, { x: 20, y: 20.5 }] }), lake = mist({ height: () => 0, water: (x, y) => Math.hypot(x - 20, y - 20) < 3 }), hill = mist({ height: () => 3 }), flat = mist({ height: () => 0 });
  ok(wood.local(20, 20) > flat.local(20, 20) && lake.local(20, 20) > flat.local(20, 20) && hill.local(20, 20) < flat.local(20, 20), 'denser in woods and by water, thinner on heights');
  ok([wood, lake, hill].every(m2 => { const v = m2.local(20, 20); return v >= 0.77 && v <= 1.23; }), 'local variation stays within about a quarter');
  const grey = (dark, style) => { const out = new Uint8ClampedArray(4); d.shade(buf(30, 30, 0), out, { areas: seen, style, dark }); return Array.from(out); };
  ok(grey(0, 'D')[0] < grey(0, 'B')[0] && grey(0, 'D')[0] > grey(0, 'D')[2] && grey(1, 'D')[2] > grey(1, 'D')[0] && grey(1, 'D')[0] < grey(1, 'B')[0], 'D darker: warm grey by day, blue-grey by night');
  const row = t => [0, 1, 2, 3, 4, 5].map(i => { const out = new Uint8ClampedArray(4); d.shade(buf(22 + i * 1.3, 25, 0), out, { areas: seen, style: 'D', t, reducedMotion: t < 0 }); return out[3]; }).join(); ok(row(1) === row(1) && row(0) !== row(20) && row(-1) === row(-9), 'D drifts, deterministic, still with reduced motion'); }
ok(EFMistHide({ type: 'vl_warehouse', x: 9, y: 0 }) && EFMistHide({ type: 'vl_granary', x: 9, y: 0 }), 'village buildings and their goods stay unknown');
// G5: real areas
{ const C = require('../cells.js'), geo = require('../data/areas-original.json'), land = C.land(geo, [[0, -8, 32, 16]]), d = mist({});
  const two = { size: 8, home: 'a', areas: [{ id: 'a', x: 0, y: 0, links: ['b'], state: 'owned' }, { id: 'b', x: 1, y: 0, links: ['a', 'c'], state: 'accessible' }, { id: 'c', x: 2, y: 0, links: ['b'], state: 'unknown' }, { id: 'z', x: 5, y: 5, links: [], state: 'unknown' }] }, t = C.land(two);
  const k = (x, y) => F.knowledge(x, y, [t.shape], 11);
  ok([1, 3, 4, 5, 7].every(y => k(8, y) === 1 || y === 1 || y === 7) && k(8, 4) === 1, 'no seam between two known squares');
  ok(k(20, 4) === 0 && k(12, 4) === 1, 'unknown square covered, known square clear');
  ok(t.known(15.9, 4) && !t.known(16.1, 4), 'what may be shown follows the square exactly');
  ok(t.route('c').length === 3 && t.route('c')[0][0] === 4 && t.route('z') === null, 'ways go over real neighbours only');
  ok(C.land(two).shape.land === t.shape.land && C.land(Object.assign({}, two, { areas: two.areas.map(a => Object.assign({}, a, { state: 'unknown' })) })).shape.land !== t.shape.land, 'the shape says when it changed');
  ok(land.known(12, 4) && land.known(1, -7) && !land.known(40, 40), 'real country: home and built land known, far land not');
  const byId = new Map(geo.areas.map(a => [a.id, a])), r = land.route('g:0:1'); ok(r && r.every((p, i) => !i || Math.abs(p[0] - r[i - 1][0]) + Math.abs(p[1] - r[i - 1][1]) === geo.size), 'real route steps from square to square'); void byId;
  const l = { land: t.shape.land, at: t.shape.at }, g = (x, r) => ({ x, y: 20, r, sight: true }), grid = (st) => { const o = new Uint8ClampedArray(4); d.shade(buf(x0, 20, 0), o, { areas: st, style: 'D' }); return o[3]; }; let x0 = 24;
  const alone = grid([l]); ok(alone > 40, 'covered before the group arrives'); const n0 = d.bases(); ok(grid([l, g(24, 2.4)]) === 0, 'clear around the walking group'); ok(grid([l, g(30, 2.4)]) === alone, 'and covered again behind it'); ok(d.bases() === n0, 'the land shape is not worked out again for a moving group'); }
// G5.1
{ const d = mist({ height: () => 0 }), st = { areas, style: 'D', t: 0 };
  const px = new Uint8ClampedArray(8), two = new Uint8ClampedArray(8); const c1 = d.code(10, 10), c2 = d.code(30, 30); const b = Uint8ClampedArray.from([c1[0], c1[1], 0, 255, c2[0], c2[1], 0, 255]);
  ok(d.shade(b, px, st) === 1 && px[3] === 0 && px[7] > 40, 'only pixels over unknown ground are worked on');
  two.fill(9); d.shade(b, two, st); ok(two.join() === px.join(), 'the kept list gives the same picture');
  ok(d.shade(b, px, { areas: [{ x: 20, y: 20, r: 60 }], style: 'D' }) === 0 && px[7] === 0, 'new knowledge renews the list'); }
ok(!EFMistVisibility.NATURE.includes('bush') && EFMistHide({ type: 'bush', x: 9, y: 0 }) && EFMistHide({ type: 'boulders', x: 9, y: 0 }) && EFMistHide({ type: 'footbridge', x: 9, y: 0 }), 'bushes, boulders and foot bridge hidden in unknown land');
// markers (unchanged from 11C)
const fake = log => new Proxy({ createRadialGradient: () => ({ addColorStop: () => {} }) }, { get: (t, k) => k in t ? t[k] : (...a) => log.push(k + JSON.stringify(a)), set: (t, k, v) => { t[k] = v; log.push(k + '=' + (typeof v === 'object' ? 'obj' : v)); return true; } });
const view = { sc: 0.35, ox: 120, oy: 220, z: 1.5, tx: 0, ty: 0 }, marks = (st, known) => { const log = []; M.draw(fake(log), view, st, known || (() => 0), 1); return log.join('\n'); };
const q = { id: 'm', x: 3, y: 3 };
{ const f = { x0: 20, y0: 20, x1: 40, y1: 40 }, c = m.code(30, 30, f), out = new Uint8ClampedArray(4); m.shade(Uint8ClampedArray.from([c[0], c[1], 0, 255]), out, { areas, style: 'B' }, f); ok(c[0] === 128 && Math.abs(out[3] - shade(30.04, 30.04, 0)[3]) < 12, 'a local frame decodes to the same place'); }
ok(marks({ mysteries: [q] }) === marks({ mysteries: [Object.assign({ contents: 'gold', kind: 'settlement' }, q)] }), 'a mystery shows nothing of its content');
ok(marks({ mysteries: [q] }).length > 100 && marks({ mysteries: [q] }, () => 1) === marks({}), 'mystery marker ends once known');
for (const key of ['discoveries', 'homes']) { const st = { [key]: [{ id: 'd', x: 3, y: 3, kind: 'news' }] }; ok(marks(st) === marks({}) && marks(st, () => 1) !== marks({}), key + ' only on known land'); }
{ const a = M.along([[0, 0], [4, 0], [4, 4]], 0.25); ok(a.x === 2 && a.y === 0, 'group on its way'); }
ok([0.1, 0.3, 0.9].map(M.lodOf).join() === '0,1,2', 'three levels of detail');
console.log('exploration art check: ' + n + ' passed, 0 failed');
