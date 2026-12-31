// ALPHA 10E checks: node check.cjs [report.json] [--seeds 10]. The countries are those of the game (settlement-world/tests/source.cjs), the sizes Claude 3's.
'use strict';
const fs = require('fs'), path = require('path'), K = require('../../settlement-world/tests/kit.cjs'), B = require('../preview/build.cjs');
// faults.cjs plants one mistake at a time: EW_FAULT={file, from, to} in a module of this folder or of settlement-world
const fault = process.env.EW_FAULT ? JSON.parse(process.env.EW_FAULT) : null, mine = fault && fault.file.startsWith('../');
const root = { EFSettlementWorld: K.load(fault && !mine ? fault : undefined).X };
for (const f of ['../src/expand', '../src/supply', '../index']) { let t = fs.readFileSync(path.join(__dirname, f + '.js'), 'utf8'); if (mine && fault.file === f) { [].concat(fault.from).forEach((from, i) => { if (t.split(from).length !== 2) throw new Error('fault does not fit: ' + fault.name); t = t.replace(from, () => [].concat(fault.to)[i]); }); } new Function('globalThis', 'module', 'require', t)(root, undefined); }
const EW = root.EFWidened, E = root.EFWorldExpansion, FP = B.footprints(), catalog = K.game().Catalog;
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; }, N = +(arg('--seeds') === null ? 10 : arg('--seeds'));
const results = []; const ok = (name, good, detail) => { results.push({ name, ok: !!good, detail: detail === undefined ? '' : String(detail).slice(0, 300) }); if (!good) console.log('FAILED ' + name + ' ' + String(detail).slice(0, 300)); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), over = (a, b) => a[0] < b[2] - 1e-6 && a[2] > b[0] + 1e-6 && a[1] < b[3] - 1e-6 && a[3] > b[1] + 1e-6;

// the countries: the original one and the first N seeds of every biome that the generator accepts
const list = [['original', 0]]; for (const biome of N ? ['alpine', 'lowland', 'arid'] : []) { let got = 0; for (let s = 1; got < N && s < 80; s++) if (K.country(biome, s).ok) { list.push([biome, s]); got++; } ok(biome + ': ' + N + ' seeds found', got === N, got); }

const sum = {}, times = [], mem = [], perCountry = [], tracks = { drawn: 0, none: 0 }; let savedBuildings = 0;
for (const [biome, seed] of list) { const name = biome + ' ' + seed, c = K.country(biome, seed), before = { trees: JSON.stringify(c.site.trees), roads: JSON.stringify(c.site.roads), river: [-30, 0, 30].map(x => c.site.river.c(x)) };
  const m0 = process.memoryUsage().heapUsed; let t = process.hrtime.bigint(); const X = EW.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FP }); const land = X.land, S = land.site; times.push(Number(process.hrtime.bigint() - t) / 1e6); mem.push((process.memoryUsage().heapUsed - m0) / 1e6);
  const core = land.core.bounds;
  // ---- the old country is exactly what it was
  let diff = 0, n = 0; for (let x = core.x[0]; x <= core.x[1]; x += 0.75) for (let y = core.y[0]; y <= core.y[1]; y += 0.75) { n++; if (S.height(x, y) !== c.site.height(x, y)) diff++; } for (let x = core.x[0]; x <= core.x[1]; x += 0.5) if (S.river.c(x) !== c.site.river.c(x) || S.river.half(x) !== c.site.river.half(x)) diff++;
  ok(name + ': centre heights and river unchanged', !diff, diff + ' of ' + n);
  ok(name + ': centre objects, trees and stones kept in order', ['trees', 'shrubs', 'rocks', 'tufts'].every(k => !c.site[k] || same(S[k].slice(0, c.site[k].length), c.site[k])) && same(S.land.objects, c.site.land.objects) && JSON.stringify(c.site.trees) === before.trees);
  ok(name + ': nothing new inside the centre', ['trees', 'shrubs', 'rocks', 'tufts'].every(k => !c.site[k] || S[k].slice(c.site[k].length).every(q => !land.inCore(q.x, q.y))));
  ok(name + ': old roads are the start of the new ones', c.site.roads.every(r => { const q = S.roads.find(v => v.id === r.id); return q && JSON.stringify(q.pts).includes(JSON.stringify(r.pts).slice(1, -1)); }) && JSON.stringify(c.site.roads) === before.roads);
  ok(name + ': twice the width and height', Math.abs((S.land.RECT.x1 - S.land.RECT.x0) / (c.site.land.RECT.x1 - c.site.land.RECT.x0) - 2) < 1e-9 && Math.abs((S.land.RECT.y1 - S.land.RECT.y0) / (c.site.land.RECT.y1 - c.site.land.RECT.y0) - 2) < 1e-9);
  // ---- no step at the border, no jump anywhere along the river and the ways beyond it
  let step = 0; const E_ = 0.02; for (let x = core.x[0]; x <= core.x[1]; x += 0.25) for (const [y, d] of [[core.y[0], -E_], [core.y[1], E_]]) step = Math.max(step, Math.abs(S.height(x, y + d) - c.site.height(x, y))); for (let y = core.y[0]; y <= core.y[1]; y += 0.25) for (const [x, d] of [[core.x[0], -E_], [core.x[1], E_]]) step = Math.max(step, Math.abs(S.height(x + d, y) - c.site.height(x, y)));
  ok(name + ': no step where new land meets old', step < 0.12, step.toFixed(3));
  let jump = 0; for (let x = land.bounds.x[0]; x < land.bounds.x[1]; x += 0.25) jump = Math.max(jump, Math.abs(S.river.c(x + 0.25) - S.river.c(x))); ok(name + ': river continuous', jump < 0.8, jump.toFixed(3));
  let dry = 0; for (let x = land.bounds.x[0]; x < land.bounds.x[1]; x += 0.5) if (!land.inCore(x, S.river.c(x)) && S.height(x, S.river.c(x)) > S.river.surface - 0.1) dry++; ok(name + ': the river bed stays below the water beyond the centre', !dry, dry);
  let bump = 0; for (const w of land.ways) { const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); let last = null; for (let u = 0; u <= L; u += 0.25) { const x = w.a[0] + (w.b[0] - w.a[0]) * u / L, y = w.a[1] + (w.b[1] - w.a[1]) * u / L; if (land.inCore(x, y)) continue; const h = S.height(x, y); if (last !== null && Math.abs(y - S.river.c(x)) > S.river.half(x) + 2) bump = Math.max(bump, Math.abs(h - last)); last = h; } }
  ok(name + ': the continued ways have no steps', bump < 0.3, bump.toFixed(3));
  const ends = land.ways.every(w => Math.abs(w.b[0] - land.bounds.x[0]) < 1e-6 || Math.abs(w.b[0] - land.bounds.x[1]) < 1e-6 || Math.abs(w.b[1] - land.bounds.y[0]) < 1e-6 || Math.abs(w.b[1] - land.bounds.y[1]) < 1e-6); ok(name + ': every continued way reaches the edge', ends && land.ways.length >= 3, land.ways.length);
  // ---- the same every time, and every piece the same alone
  const again = E.expand(c.site, { world: X.core.world }), one = land.chunks[land.chunks.length - 1], solo = E.expand(c.site, { world: X.core.world }).chunk(one[0], one[1]);
  ok(name + ': same country, same chunks, in any order', same(land.chunks, again.chunks) && land.chunks.slice().reverse().every(([i, j]) => same(land.chunk(i, j), again.chunk(i, j))) && same(solo, land.chunk(one[0], one[1])));
  const places = new Set(); let twice = 0, trees = 0; for (const [i, j] of land.chunks) for (const q of land.chunk(i, j).trees) { const k = q.x.toFixed(3) + ',' + q.y.toFixed(3); if (places.has(k)) twice++; places.add(k); trees++; } const shapes = new Set(land.chunks.map(([i, j]) => land.chunk(i, j)).filter(q => q.trees.length > 5).map(q => JSON.stringify(q.trees.slice(0, 5).map(t => [+(t.x - q.box[0]).toFixed(2), +(t.y - q.box[1]).toFixed(2)])))), full = land.chunks.filter(([i, j]) => land.chunk(i, j).trees.length > 5).length;
  ok(name + ': no doubled scenery, no repeated chunk', !twice && shapes.size === full, twice + ' ' + shapes.size + '/' + full);
  ok(name + ': no new landmark', S.land.objects.length === c.site.land.objects.length);
  // ---- plots and buildings
  const kept = X.core.plots.filter(p => p.number).every(p => { const q = X.wide.plots.find(v => v.id === p.id); return q && same(q.polygon, p.polygon) && q.number === p.number; }); ok(name + ': plots of the old picture stay as they were', kept);
  ok(name + ': plot ids unique', new Set(X.wide.plots.map(p => p.id)).size === X.wide.plots.length);
  const shown = X.showcase(X.wide), G = X.wide.ground; let hit = '', door = '', size = '';
  for (let a = 0; a < shown.length; a++) for (let b = a + 1; b < shown.length; b++) { const p = shown[a], q = shown[b]; if (over(p.box, q.box) || (p.lanes || []).some(l => over(l, q.box)) || (q.lanes || []).some(l => over(l, p.box))) hit = p.id + '/' + q.id; }
  for (const q of shown) { const pts = q.connection.pts; if (!pts || !pts.length) door = q.id; if (q.art) { const f = FP.buildings[q.type].footprint; if (Math.abs(q.box[2] - q.box[0] - f.w) > 0.02 || Math.abs(q.box[3] - q.box[1] - f.d) > 0.02) size = q.id; } let blocked = 0; G.each(q.box[0] + 1e-6, q.box[1] + 1e-6, q.box[2] - 1e-6, q.box[3] - 1e-6, k => { if (G.code[k] === 1 || G.code[k] === 2 || G.code[k] === 3 || G.code[k] === 4) blocked++; }); if (blocked && q.type !== 'quarry') hit = q.id + ' on works, water or road'; }
  // the track of a drawing (10A.2: the host answers for it over its whole width), looked at a second way: no other building, no other's vehicle area, no open water
  let track = ''; for (const q of shown) { if (!q.art) continue; const a = q.access; if (!a || !a.path && !a.why) { track = q.id + ': no answer'; break; } tracks[a.path ? 'drawn' : 'none']++; if (!a.path) continue; for (let i = 1; i < a.path.length; i++) { const [u, v] = [a.path[i - 1], a.path[i]], n = Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]) / 0.1) || 1; for (let j = 0; j <= n; j++) { const x = u[0] + (v[0] - u[0]) * j / n, y = u[1] + (v[1] - u[1]) * j / n; for (const [dx, dy] of [[0, 0], [0.29, 0], [-0.29, 0], [0, 0.29], [0, -0.29]]) { const px = x + dx, py = y + dy, k = G.idx(px, py); if (G.wet[k] && !G.deck[k]) track = q.id + ' in water'; for (const o of shown) if (o !== q && [o.box].concat(o.lanes || []).some(b => px > b[0] + 0.01 && px < b[2] - 0.01 && py > b[1] + 0.01 && py < b[3] - 0.01)) track = q.id + ' over ' + o.id; } } } }
  ok(name + ': every track is free over its width', !track, track);
  ok(name + ': buildings and lanes free of each other', !hit, hit); ok(name + ': every building has a way to its door or lane', !door, door); ok(name + ': drawings at full size', !size, size);
  ok(name + ': every offered plot holds its building', X.wide.plots.filter(p => p.number && ['settlement', 'quarry', 'forestry'].includes(p.role)).every(p => shown.some(q => q.plot === p.id && (p.role === 'settlement' ? q.type === 'sawmill' : q.type === p.role))), X.wide.plots.filter(p => p.number && ['settlement', 'quarry', 'forestry'].includes(p.role) && !shown.some(q => q.plot === p.id && (p.role === 'settlement' ? q.type === 'sawmill' : q.type === p.role))).map(p => p.id));
  // ---- what was built in the old picture and saved stays valid in the wider one
  const old = X.core.place, first = X.showcase(X.core); let built = 0; for (const q of first) { if (first.bridged.some(b => b.building === q.id)) continue; if (old.add(q.id, q.type, q.at[0], q.at[1], { axis: q.axis }).valid) built++; } const saved = old.save(), loaded = X.wide.place.load(saved);
  ok(name + ': a save of the old picture loads in the wider one', loaded.ok && same(X.wide.place.save(), saved), loaded.reason + ' ' + loaded.id + ' ' + JSON.stringify(loaded.conflicts)); savedBuildings += built; for (const b of saved.row) old.remove(b.id); X.wide.place.load({ ...saved, row: [] });
  // ---- what the country has, and what must come from outside
  const sup = X.supply(), grown = X.wide.plots, tally = sum[biome] || (sum[biome] = { n: 0, local: 0, expansion: 0, trade: 0, goods: {}, missing: {} }); tally.n++; tally[sup.level]++; for (const [g, v] of Object.entries(sup.goods)) { tally.goods[g] = tally.goods[g] || { works: 0, core: 0, expansion: 0, import: 0, none: 0 }; tally.goods[g][v.source]++; } for (const p of grown) if (p.state === 'unavailable') tally.missing[p.role] = (tally.missing[p.role] || 0) + 1;
  ok(name + ': the way to steel is named', sup.goods.iron.source === 'works' && sup.steel.needs.every(q => q.source === 'expansion' || sup.imports.some(i => i.good === (q.source === 'none' ? 'sawn_wood' : q.good) && i.status === 'planned')));
  perCountry.push({ country: name, ms: Math.round(times[times.length - 1]), level: sup.level, goods: Object.fromEntries(Object.entries(sup.goods).map(([g, v]) => [g, v.source])), buildings: shown.length, bridged: shown.bridged.length, unavailable: grown.filter(p => p.state === 'unavailable').map(p => p.role + ':' + p.reason) });
  tally.bridged = (tally.bridged || 0) + (shown.bridged.length ? 1 : 0);
  const A = X.areas(); ok(name + ': corridors, protected areas and parcels', A.corridors.length >= 3 && A.parcels.length === grown.length && A.protected.every(q => q.trees > 0)); }

const med = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
const report = { pass: results.filter(r => r.ok).length, total: results.length, countries: list.length, supply: sum, tracks, savedBuildings, ms: { median: Math.round(med(times)), max: Math.round(Math.max(...times)) }, heapMB: { median: +med(mem).toFixed(1), max: +Math.max(...mem).toFixed(1) }, perCountry, results };
if (process.argv[2] && !process.argv[2].startsWith('--')) fs.writeFileSync(process.argv[2], JSON.stringify(report, null, 1));
console.log('check: ' + report.pass + '/' + report.total + '  countries ' + list.length + '  ms ' + JSON.stringify(report.ms) + '  heap MB ' + JSON.stringify(report.heapMB)); console.log(JSON.stringify(sum));
process.exit(report.pass === report.total ? 0 : 1);
