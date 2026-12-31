// World logic audit: what the generators and the placement put into each country, asked rule by rule. node audit.cjs [out.json] [from:to]
// Countries: the original and 30 per biome (the list of trade/tests/countries.cjs). A finding names country (biome seed), thing and tile coordinates.
const fs = require('fs'), path = require('path'), W0 = path.join(__dirname, '..'), T = path.join(W0, '..'), K = require(T + '/settlement-world/tests/kit.cjs'), X = K.load().X;
const root = { EFSettlementWorld: X }; for (const n of ['region', 'resources', 'sites']) root['EFWorld' + n[0].toUpperCase() + n.slice(1)] = require(T + '/settlement-world/src/' + n + '.js');
for (const f of ['src/expand', 'src/supply', 'index']) new Function('globalThis', 'module', 'require', fs.readFileSync(path.join(W0, f + '.js'), 'utf8'))(root, undefined);
const catalog = K.game().Catalog, FP = require(W0 + '/preview/build.cjs').footprints(), Gr = X.Ground || require(T + '/settlement-world/src/ground.js'), IS = Gr.IS;
// id, what is asked, who would correct it
const RULES = { quarry_without_rock: ['Quarry with no rock under its footprint or within 2 tiles of it (a dug pit is exempt)', 'claude2'], forestry_without_wood: ['Forestry with fewer than 6 tree squares under or within 3 tiles of it (a planted forest is exempt)', 'claude2'],
  farm_without_soil: ['Farm plot in a dry country with neither drawn fields nor water within 10 tiles (grass is taken as soil elsewhere)', 'claude2 / claude1 (generator)'], fishing_without_water: ['Fishing plot with no water within 3 tiles', 'claude2'],
  building_on_water_or_outside: ['Building footprint on water or past the edge of the country', 'claude2'], buildings_overlap: ['Two buildings, or two extraction sites, share ground', 'claude2'],
  lane_blocked: ['Vehicle area of one building runs into another building', 'claude2 / claude3'], road_ends_nowhere: ['The way of a building ends neither on a road or path of the country nor on the way of an earlier building', 'claude2 / claude1'],
  no_drawn_track: ['No free 0.6 tile track from the gate of the drawing (the way of the building exists)', 'claude3 (gate) / claude2'], no_drawing: ['Building type without a drawing, so without a physical entrance', 'claude3'],
  plot_unavailable: ['A plot of the village that the country cannot give', 'claude2 (documented fallback)'], deposit_without_space: ['Kind of deposit present, but no site on it has room and a road', 'claude2 / claude1'] };
const first = [['original', 0]], more = []; for (const b of ['alpine', 'lowland', 'arid']) { let n = 0; for (let s = 1; n < 30 && s < 400; s++) if (K.country(b, s).ok) { (n < 10 ? first : more).push([b, s]); n++; } }
const list = first.concat(more), [from, to] = (process.argv[3] || '0:' + list.length).split(':').map(Number);
const r2 = v => Math.round(v * 10) / 10, hit = (a, b) => a[0] < b[2] - 0.01 && a[2] > b[0] + 0.01 && a[1] < b[3] - 0.01 && a[3] > b[1] + 0.01;
const findings = [], checked = {};
for (const [biome, seed] of list.slice(from, to)) { const c = K.country(biome, seed), W = root.EFWidened.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FP }), g = W.wide.ground, name = biome + ' ' + seed;
  const bad = (rule, thing, at) => findings.push({ rule, country: name, thing, at: at ? [r2(at[0]), r2(at[1])] : null }), ask = (rule, n) => { checked[rule] = (checked[rule] || 0) + (n === undefined ? 1 : n); };
  const shown = W.showcase(W.wide), region = W.region(biome);
  const squares = (box, f) => g.each(box[0] + 1e-6, box[1] + 1e-6, box[2] - 1e-6, box[3] - 1e-6, f), around = (at, d, test) => { let n = 0; g.each(Math.max(g.x0, at[0] - d), Math.max(g.y0, at[1] - d), Math.min(g.x0 + g.nx * 0.5 - 0.01, at[0] + d), Math.min(g.y0 + g.ny * 0.5 - 0.01, at[1] + d), k => { const [x, y] = g.mid(k); if (Math.hypot(x - at[0], y - at[1]) <= d) n += test(k, x, y); }); return n; };
  const touch = (b, d, field) => { let n = 0; g.each(Math.max(b[0] - d, g.x0), Math.max(b[1] - d, g.y0), Math.min(b[2] + d, g.x0 + g.nx * 0.5 - 0.01), Math.min(b[3] + d, g.y0 + g.ny * 0.5 - 0.01), k => { if (field[k]) n++; }); return n; };
  const water = (at, d) => around(at, d, k => g.wet[k] ? 1 : 0) > 0;
  // the extraction sites of the region, where wood and stone are really got
  const sites = region.failed ? [] : region.sites.filter(s => s.kind === 'wood' || s.kind === 'stone');
  for (const s of sites) { const box = [s.at[0] - FP.buildings[s.kind === 'wood' ? 'forestry' : 'quarry'].footprint.w / 2, s.at[1] - FP.buildings[s.kind === 'wood' ? 'forestry' : 'quarry'].footprint.d / 2]; box.push(2 * s.at[0] - box[0], 2 * s.at[1] - box[1]); s.box = box;
    if (s.method === 'quarry') { ask('quarry_without_rock'); if (!touch(box, 2, g.stone)) bad('quarry_without_rock', s.id, s.at); }
    if (s.method === 'forestry') { ask('forestry_without_wood'); if (touch(box, 3, g.wood) < 6) bad('forestry_without_wood', s.id, s.at); }
    ask('building_on_water_or_outside'); let wet = 0, out = box[0] < g.x0 || box[1] < g.y0; squares(box, k => { if (g.wet[k]) wet++; }); if (wet || out) bad('building_on_water_or_outside', s.id, s.at); }
  for (let i = 0; i < sites.length; i++) for (let j = i + 1; j < sites.length; j++) { ask('buildings_overlap'); if (hit(sites[i].box, sites[j].box)) bad('buildings_overlap', sites[i].id + ' / ' + sites[j].id, sites[i].at); }
  for (const m of ['forestry', 'quarry']) { const have = W.wide.ground && (region.resources || []).some(d => d.method === m); if (have) { ask('deposit_without_space'); if (!sites.some(s => s.method === m)) bad('deposit_without_space', m, (region.resources.find(d => d.method === m) || {}).at); } }
  // the plots and the example buildings the world page shows
  for (const p of W.wide.plots) { if (p.role === 'railway' || p.role === 'iron') continue; ask('plot_unavailable'); if (p.state === 'unavailable') bad('plot_unavailable', p.id + ' (' + p.reason + ')', null);
    if (p.centre && p.role === 'agricultural') { ask('farm_without_soil'); let fields = 0; for (let k = 0; k < g.N; k++) if (W.wide.found.owner[k] === p.number && g.code[k] === IS.FIELD) fields++; if (biome === 'arid' && !fields && !water(p.centre, 10)) bad('farm_without_soil', p.id, p.centre); }
    if (p.centre && p.role === 'fishing') { ask('fishing_without_water'); let near = false; for (let k = 0; k < g.N && !near; k += 3) if (W.wide.found.owner[k] === p.number && water(g.mid(k), 3)) near = true; if (!near) bad('fishing_without_water', p.id, p.centre); } }
  const laid = (shown.bridged || []).map(b => b.pts), open = [], on = e => around(e, 1.2, k => g.way[k] || g.network[k] || g.code[k] === IS.ROAD || g.code[k] === IS.PATH ? 1 : 0) || laid.some(l => l.some((a, i) => { const b = l[i + 1] || a, dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((e[0] - a[0]) * dx + (e[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + u * dx - e[0], a[1] + u * dy - e[1]) <= 1.2; }));
  for (const q of shown) { const id = q.id + ' ' + q.type; ask('building_on_water_or_outside'); let wet = 0; squares(q.box, k => { if (g.wet[k]) wet++; }); if (wet || q.box[0] < g.x0 || q.box[1] < g.y0) bad('building_on_water_or_outside', id, q.at);
    for (const o of shown) if (o.id > q.id) { ask('buildings_overlap'); if (hit(q.box, o.box)) bad('buildings_overlap', id + ' / ' + o.id, q.at); }
    ask('no_drawing'); if (!q.art) bad('no_drawing', id, q.at); else { ask('no_drawn_track'); if (!q.access || !q.access.path) bad('no_drawn_track', id + ' (' + (q.access && q.access.why) + ')', q.at);
      for (const l of q.lanes || []) for (const o of shown) if (o.id !== q.id) { ask('lane_blocked'); if (hit(l, o.box)) bad('lane_blocked', id + ' / ' + o.id, q.at); } }
    const pts = q.connection && q.connection.pts; ask('road_ends_nowhere'); if (!pts || !pts.length) bad('road_ends_nowhere', id, q.at); else { open.push({ id, pts }); } }
  // a way counts if it ends on the country's roads, or on a way that does (in whatever order they were laid)
  for (let more = true; more;) { more = false; for (let i = open.length - 1; i >= 0; i--) { const { pts } = open[i]; if (on(pts[pts.length - 1]) || on(pts[0])) { laid.push(pts); open.splice(i, 1); more = true; } } }
  for (const q of open) bad('road_ends_nowhere', q.id, q.pts[q.pts.length - 1]); }
fs.writeFileSync(process.argv[2] || path.join(__dirname, 'audit-report.json'), JSON.stringify({ countries: list.slice(from, to).length, rules: RULES, checked, findings }, null, 1));
