// World logic audit (ALPHA 10F.1): reads the worlds of the other modules (read only) and reports spatial facts that break physical logic.
//   node audit.cjs            run all worlds, write findings.json, print the summary
// Every finding is a measurement in world coordinates; whether it is a defect is decided in DEFECTS.md, not here.
'use strict';
const fs = require('fs'), path = require('path'), H = path.join(__dirname, '..', 'handover');
for (const f of fs.readdirSync(path.join(H, 'world', 'landart'))) if (f.endsWith('.js')) require(path.join(H, 'world', 'landart', f));
const G = require(path.join(H, 'mech', 'design.js')).design(), Site = require(path.join(H, 'world', 'site.js')), Gen = require(path.join(H, 'world', 'procgen', 'procgen.js'));

const segDist = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
const lineDist = (x, y, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(x, y, pts[i - 1], pts[i])); return d; };
const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
// a field is a rectangle turned by a about its first corner; m: how far inside a point must lie to count
const inField = (f, x, y, m) => { const c = Math.cos(-(f.a || 0)), s = Math.sin(-(f.a || 0)), dx = x - f.x, dy = y - f.y, u = dx * c - dy * s, v = dx * s + dy * c; return u > m && v > m && u < f.w - m && v < f.d - m; };
const HALF = { house: [1.1, 0.95], church: [1.3, 2.1], barn: [1.6, 1.2], windmill: [0.95, 0.95], cabin: [1.25, 1.05], lookout: [0.75, 0.75], well: [0.4, 0.4] };
const BUILDING = new Set(Object.keys(HALF).filter(k => k !== 'well'));
const halfOf = o => { const q = HALF[o.type]; return !q ? null : o.axis === 'y' ? [q[1], q[0]] : q; };

// one shape for every kind of world
function fromSite(biome, seed) {
  const site = Site.create(G, { biome, seed, land: true }), L = site.land;
  return { id: 'original/' + biome + '/' + seed, biome, bounds: site.bounds, height: site.height, inWater: (x, y, m) => L.inWater(x, y, m),
    surface: site.river.surface, trees: site.trees, shrubs: site.shrubs, rocks: site.rocks, fields: site.fields, orchard: L.orchardTrees || [], roads: site.roads.concat(L.paths.map((p, i) => Object.assign({ id: p.id || 'path.' + i }, p))), objects: L.objects, poles: site.props.powerPoles, own: site.check() };
}
function fromPlan(biome, seed) {
  const P = Gen.generate(Gen.config({ biome, seed })), read = require(path.join(H, 'world', 'procgen', 'validate.js')).reader(P);
  const objects = []; for (const s of P.settlements) { for (const o of s.buildings) objects.push(o); for (const o of s.props || []) objects.push(o); } for (const d of P.discoveries) objects.push(d); for (const l of P.landmarks) if (l.object) objects.push(l.object);
  const orchard = []; for (const o of P.vegetation.orchards || []) for (const t of o.trees || []) orchard.push(t);
  return { id: 'generated/' + biome + '/' + seed, biome, bounds: P.bounds, height: read.height, inWater: (x, y, m) => read.wet(x, y, 1) < (m || 0), surface: P.water.surface, plan: P,
    trees: P.vegetation.trees, shrubs: P.vegetation.shrubs, rocks: P.rocks, fields: P.vegetation.fields, orchard, roads: P.roads.concat(P.paths), objects, poles: P.utilities.poles || [], own: P.validation.violations || [] };
}

function audit(W) {
  const out = [], add = (check, x, y, value, note) => out.push({ world: W.id, check, x: +x.toFixed(2), y: +y.toFixed(2), value: value === undefined ? null : +(+value).toFixed(2), note: note || '' });
  const b = W.bounds, inside = (x, y, m) => x > b.x[0] + m && x < b.x[1] - m && y > b.y[0] + m && y < b.y[1] - m;
  const houses = W.objects.filter(o => BUILDING.has(o.type)).map(o => Object.assign({ o }, { box: (q => [o.x - q[0], o.y - q[1], o.x + q[0], o.y + q[1]])(halfOf(o)) }));
  const roadAt = (x, y, m) => W.roads.find(r => lineDist(x, y, r.pts) < r.w / 2 + m);
  const green = W.trees.map(t => Object.assign({ what: 'tree', m: 0 }, t)).concat(W.shrubs.map(t => Object.assign({ what: 'bush', m: 0 }, t)));
  for (const t of green) {
    if (!inside(t.x, t.y, 0)) continue;
    if (W.fields.some(f => inField(f, t.x, t.y, 0.1))) add(t.what + ' in field', t.x, t.y);
    const r = roadAt(t.x, t.y, 0); if (r) add(t.what + ' on road or path', t.x, t.y, undefined, r.id);
    const h = houses.find(q => t.x > q.box[0] && t.x < q.box[2] && t.y > q.box[1] && t.y < q.box[3]); if (h) add(t.what + ' in building', t.x, t.y, undefined, h.o.type);
    if (W.inWater && W.inWater(t.x, t.y, 0)) add(t.what + ' in water', t.x, t.y);
  }
  for (const r of W.rocks) { if (!inside(r.x, r.y, 0.5)) continue; const g = W.height(r.x, r.y), gap = (r.z || 0) - g; if (gap > 0.12) add('rock above ground', r.x, r.y, gap);
    const road = roadAt(r.x, r.y, 0); if (road) add('rock on road or path', r.x, r.y, r.r, road.id); }
  for (const q of houses) { const c = [[0, 1], [2, 1], [2, 3], [0, 3]].map(k => W.height(q.box[k[0]], q.box[k[1]])), span = Math.max(...c) - Math.min(...c), z = q.o.z;
    if (z !== undefined && z - Math.min(...c) > 0.2) add('building above ground', q.o.x, q.o.y, z - Math.min(...c), q.o.type);
    if (span > 0.55) add('building on a slope', q.o.x, q.o.y, span, q.o.type);
    const near = Math.min(...W.roads.map(r => lineDist(q.o.x, q.o.y, r.pts) - r.w / 2)); if (near > 2.5) add('building without road or path', q.o.x, q.o.y, near, q.o.type);
    if (W.fields.some(f => inField(f, q.o.x, q.o.y, 0))) add('building in field', q.o.x, q.o.y, undefined, q.o.type); }
  // water lies level: dry ground next to the river that is lower than the water surface would have to be flooded
  if (W.surface !== undefined && W.inWater) { let n = 0, worst = 0, at = null; for (let x = b.x[0] + 1; x < b.x[1] - 1; x += 0.5) for (let y = b.y[0] + 1; y < b.y[1] - 1; y += 0.5) { if (W.inWater(x, y, 0.05)) continue; const d = W.surface - W.height(x, y); if (d > 0.05) { n++; if (d > worst) { worst = d; at = [x, y]; } } } if (n) add('dry ground below the water level', at[0], at[1], worst, n + ' sample points'); }
  // where a road or path ends inside the world there must be something: another way, a building, an object, a bridge
  for (const r of W.roads) for (const end of [r.pts[0], r.pts[r.pts.length - 1]]) { const [x, y] = end; if (!inside(x, y, 1.5)) continue;
    if (inPoly([[0.2, 0.9], [18.9, 0.9], [18.9, 11], [0.2, 11]], x, y)) continue;
    const way = W.roads.some(o => o !== r && lineDist(x, y, o.pts) < o.w / 2 + 0.6), thing = W.objects.some(o => Math.hypot(o.x - x, o.y - y) < 2.2);
    if (!way && !thing) add('way ends nowhere', x, y, undefined, r.id); }
  // overland line: wires hang near 2.2 tiles; anything reaching that under a span is a conflict
  const poles = W.poles.map(p => Array.isArray(p) ? p : [p.x, p.y]);
  for (let i = 1; i < poles.length; i++) { const a = poles[i - 1], c = poles[i]; if (Math.hypot(c[0] - a[0], c[1] - a[1]) > 12) continue;
    for (const t of W.trees) { if (segDist(t.x, t.y, a, c) >= 0.35) continue; const u = Math.max(0, Math.min(1, ((t.x - a[0]) * (c[0] - a[0]) + (t.y - a[1]) * (c[1] - a[1])) / ((c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2))), wire = 1.78 - 0.22 * Math.sin(Math.PI * u), top = (t.z || W.height(t.x, t.y)) + t.h;
      if (top > wire) add('tree in power line', t.x, t.y, top - wire); }
    // the wire is drawn at a fixed height above zero, not above the ground the poles stand on
    for (let k = 0; k <= 8; k++) { const u = k / 8, x = a[0] + (c[0] - a[0]) * u, y = a[1] + (c[1] - a[1]) * u, g = W.height(x, y), wire = 1.78 - 0.22 * Math.sin(Math.PI * u); if (inside(x, y, 0) && wire - g < 1.0) { add('power line near or in the ground', x, y, wire - g); break; } }
    for (const q of houses) if (segDist(q.o.x, q.o.y, a, c) < Math.min(q.box[2] - q.box[0], q.box[3] - q.box[1]) / 2) add('power line over building', q.o.x, q.o.y, undefined, q.o.type); }
  // repetition: a neighbour of the same kind and nearly the same height within one tile and a half
  let same = 0, pairs = 0; const cells = new Map(); for (const t of W.trees) { const k = (t.x / 1.5 | 0) + ',' + (t.y / 1.5 | 0); (cells.get(k) || cells.set(k, []).get(k)).push(t); }
  for (const list of cells.values()) for (let i = 1; i < list.length; i++) for (let j = 0; j < i; j++) { pairs++; if (list[i].kind === list[j].kind && Math.abs(list[i].h - list[j].h) < 0.1) same++; }
  const hs = W.trees.map(t => t.h).sort((p, q) => p - q), at = f => hs.length ? +hs[Math.floor((hs.length - 1) * f)].toFixed(2) : 0;
  const measures = { trees: W.trees.length, kinds: [...new Set(W.trees.map(t => t.kind))], treeHeightTiles: [at(0.05), at(0.5), at(0.95)], lookalikeShare: pairs ? +(same / pairs).toFixed(3) : 0, objects: W.objects.length, roads: W.roads.length };
  return { world: W.id, measures, own: (W.own || []).map(v => ({ check: v.rule || v.check, text: v.text || v.fix || '' })), findings: out };
}

const WORLDS = [];
for (const [biome, seed] of [['alpine', 1000], ['lowland', 1000], ['arid', 1000]]) WORLDS.push(() => fromSite(biome, seed));
for (const biome of ['alpine', 'lowland', 'arid']) for (const seed of [11, 12, 13, 21, 35]) WORLDS.push(() => fromPlan(biome, seed));
if (require.main === module) {
  const results = WORLDS.map(f => audit(f())), sum = {};
  for (const r of results) for (const f of r.findings) { const k = r.world.split('/').slice(0, 2).join('/') + ' | ' + f.check; sum[k] = (sum[k] || 0) + 1; }
  fs.writeFileSync(path.join(__dirname, 'findings.json'), JSON.stringify(results));
  console.log(Object.entries(sum).sort().map(e => e[1] + '  ' + e[0]).join('\n'));
  for (const r of results) console.log(r.world, JSON.stringify(r.measures), r.own.length ? 'OWN ' + JSON.stringify(r.own.slice(0, 3)) : '');
}
module.exports = { audit, fromSite, fromPlan, inField };
