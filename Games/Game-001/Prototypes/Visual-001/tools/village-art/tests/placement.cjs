// node tests/placement.cjs : writes PLACEMENT.json (entrances, walking routes, clearances, water, heights, surroundings)
// from the drawing sources, and fails if a route leaves the parcel, misses the door or crosses a fence.
'use strict';
const path = require('path'), fs = require('fs'), src = f => path.join(__dirname, '..', 'src', f);
const ei = f => require(path.join(__dirname, '..', '..', 'early-industry', 'src', f));
globalThis.EFRegionalKit = { hull: q => q }; globalThis.EFEIScale = ei('scale-spec.js'); globalThis.EFEIFigure = ei('figure.js'); globalThis.EFEIKit = ei('kit.js');
const Kit = require(src('kit.js')), V = require(src('village.js')); ['residential.js', 'food.js', 'infra.js'].forEach(f => require(src(f)));
let fences = [], paths = []; const fence = Kit.fence, lane = Kit.path;
Kit.fence = (G, pts, pal, h) => { fences.push(pts.map(p => p.slice(0, 2))); return fence(G, pts, pal, h); };
Kit.path = (G, from, to, w, pal, seed) => { paths.push({ from, to, widthTiles: w }); return lane(G, from, to, w, pal, seed); };
const r2 = v => Array.isArray(v) ? v.map(r2) : +v.toFixed(2), REGIONS = ['alpine', 'lowland', 'arid'];

function draw(type, region) {
  const pts = [], c = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => k.startsWith('create') ? { addColorStop() {} } : undefined });
  const K = { sc: 1, lightK: { shadowA: 0, L: [0.6, -0.4, 0.7], lz: 0.7 }, env: { dark: 0, sun: { el: 0.9 } }, P: p => { pts.push(p.slice(0, 3)); return [(p[0] - p[1]) * 60, (p[0] + p[1]) * 30 - (p[2] || 0) * 73.485]; }, lit: x => x, css: () => '#000' };
  const o = V.object(type, { id: 'place.' + type, region, state: { active: true, t: 1 } }); fences = []; paths = [];
  V.paint(K, c, o); const standing = pts.splice(0), out = { fences, paths }; V.paintLive(K, c, o);
  return Object.assign(out, { standing, moving: pts, plan: V.context(o).plan });
}
// walking routes in local tiles [a, b, z], from the door to the parcel edge; the houses' doors face +b
const front = type => P => { const d = P.doors[0], box = V.TYPES[type].box; return [[d.u, d.c, d.z], [d.u, box[3], 0]]; };
const ROUTES = {
  timber_house: front('timber_house'), house: front('house'), brick_house: front('brick_house'), apartment: front('apartment'), farm: front('farm'), bakery: front('bakery'), watermill: front('watermill'),
  fishing_hut: P => { const d = P.doors[0]; return [[d.u, d.c, d.z], [d.u, 0.04, 0], [-1, 0.04, 0]]; },
  windmill: P => { const d = P.doors[0]; return [[d.c, d.u, d.z], [0.98, d.u, 0]]; },
  warehouse: P => [[P.doors[0].u, 0.62, P.floor], [P.doors[0].u, 0.74, P.floor], [1.25, 0.74, P.floor], [1.85, 0.74, 0], [2, 0.74, 0]],
  granary: P => { const d = P.doors[0]; return [[d.u, d.c, d.z], [d.u, 0.6, d.z], [d.u, 1.15, 0], [d.u, 1.2, 0]]; },
  station: P => { const d = P.doors[0]; return [[d.u, d.c, d.z], [d.u, 1.4, 0], [0.3, 1.4, 0], [0.3, 1.5, 0]]; },
  tower: () => [[0, 0.5, 0], [0, 0.9, 0]],
  garden: () => [[0, 1.42, 0], [0, 1.5, 0]],
  grain_field: null
};
const EXTRA = {
  farm: { yardOnlyDoors: 1, note: 'the second door (+a side) opens into the fenced yard; not a public connection' },
  fishing_hut: { note: 'the front is water: connect from the -a side; no path is drawn there' },
  windmill: { note: 'the door faces +a; no path is drawn' },
  warehouse: { note: 'one route for both doors along the dock; a cart stands outside the +b edge, only 0.38 tiles from the dock' },
  station: { note: 'one access at the middle of the +b edge (a 0.3), from there to the entrance building and to the ramp; the track lies behind (-b)', platformRoute: [[2.4, 0.1, 0.24], [2.4, 0.35, 0.24], [2.4, 1.15, 0], [2.4, 1.5, 0]] },
  tower: { note: 'the stair starts inside the legs' }, garden: { note: 'gate into the beds' }, grain_field: { note: 'no entrance: the field may be entered from any side' }
};
const crosses = (p, q, r, s) => { const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); return side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0; };
const bad = [], buildings = {};
for (const type of Object.keys(V.TYPES)) {
  const T = V.TYPES[type], box = T.box, regions = {}; let first;
  for (const region of REGIONS) {
    const d = draw(type, region), P = d.plan, route = ROUTES[type] && ROUTES[type](P).map(r2);
    if (route) {
      if (route.some(p => p[0] < box[0] - 0.01 || p[0] > box[2] + 0.01 || p[1] < box[1] - 0.01 || p[1] > box[3] + 0.01)) bad.push(type + ' route leaves the parcel');
      const e = route[route.length - 1]; if (![e[0] - box[0], e[0] - box[2], e[1] - box[1], e[1] - box[3]].some(v => Math.abs(v) < 0.011)) bad.push(type + ' route does not reach an edge');
      for (const f of d.fences) for (let i = 1; i < f.length; i++) for (let j = 1; j < route.length; j++) if (crosses(route[j - 1], route[j], f[i - 1], f[i])) bad.push(type + ' ' + region + ' route crosses a fence');
    }
    const zmax = a => a.reduce((m, p) => Math.max(m, p[2] || 0), 0);
    regions[region] = { standingTopTiles: r2(zmax(d.standing)), movingTopTiles: r2(zmax(d.moving)), roof: region === 'arid' ? 'flat where the building has a gable elsewhere' : Kit.REGION[region].roofKind,
      fences: r2(d.fences), drawnPaths: d.paths.map(p => ({ from: r2(p.from), to: r2(p.to), widthTiles: p.widthTiles })), route };
    first = first || { d, P };
  }
  const P = first.P, surroundings = {}; for (const k of ['bench', 'barrel', 'plants', 'laundry', 'tree']) if (P[k]) surroundings[k] = P[k];
  buildings[type] = Object.assign({ parcel: box, sortBox: [...box, T.height], liveBox: { marginTiles: r2(0.4 + (T.reach || 0)), z: [-0.6, r2(T.height + 1.4)] },
    entrances: V.record(type).entrances, needsCart: T.cart, surroundings: r2Obj(surroundings), regions }, EXTRA[type] || {});
}
function r2Obj(o) { return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, r2(v)])); }
// windmill sails: a thin upright plane across a at b = 0.92, turning about z = 3.45 (values of HUB in food.js)
const hub = { a: 0, b: 0.92, z: 3.45 }, reach = Math.hypot(1.72, 0.4), box = V.TYPES.windmill.box;
buildings.windmill.sailClearance = { plane: { b: [0.86, 0.98] }, a: r2([hub.a - reach, hub.a + reach]), z: r2([hub.z - reach, hub.z + reach]), beyondParcelTiles: r2(reach - box[2]),
  rule: 'nothing taller than z[0] may stand in this strip on either neighbouring parcel' };
buildings.watermill.water = { kind: 'flowing', checkPoint: [0.82, 0], mustCover: { a: [0.67, 0.97], b: [-0.8, 0.8] }, wheel: { a: [0.67, 0.97], b: [-0.8, 0.8], z: [-0.28, 1.32] }, landUpToA: 0.45, flowsAlong: 'b' };
buildings.fishing_hut.water = { kind: 'still', checkPoint: [0.55, 0.86], mustCover: { a: [-0.34, 0.8], b: [0.24, 1.0] }, jetty: { a: [0.34, 0.8], b: [0.02, 1.04] }, boat: { a: [-0.34, 0.08], b: [0.18, 0.98] }, landUpToB: 0.2 };
fs.writeFileSync(path.join(__dirname, '..', 'PLACEMENT.json'), JSON.stringify({ version: 1, tileMetres: 2,
  coordinates: 'local [a, b, z] in tiles from the object origin; axis x: world = (x + a, y + b); axis y: world = (x + b, y + a); z = ground + z',
  buildings }) + '\n');
console.log(Object.keys(buildings).length + ' buildings written; problems: ' + (bad.length ? '\n' + [...new Set(bad)].join('\n') : 'none'));
for (const [t, b] of Object.entries(buildings)) console.log(t, b.sortBox[4], REGIONS.map(r => b.regions[r].standingTopTiles + '/' + b.regions[r].movingTopTiles).join(' '));
process.exit(bad.length ? 1 : 0);
