// node tests/real.cjs <dir> : the village buildings on the places claude2's world code really gives them (last run: 0a1a5d2).
// <dir> holds an export of that commit:  git archive 0a1a5d2 Games/Game-001/Prototypes/Visual-001/tools | tar -x -C <dir>
// Writes REAL_PLACEMENT.json (findings per building type, and the places of the original country for the preview).
'use strict';
const fs = require('fs'), path = require('path');
const dir = path.join(path.resolve(process.argv[2] || ''), 'Games/Game-001/Prototypes/Visual-001/tools');
if (!fs.existsSync(path.join(dir, 'settlement-world/src/sites.js'))) { console.log('usage: node tests/real.cjs <export of eee4943>'); process.exit(2); }
process.env.EF_WORLD = process.env.EF_WORLD || path.join(__dirname, '../../..');
const mine = f => path.join(__dirname, '..', 'src', f), ei = f => require(path.join(__dirname, '..', '..', 'early-industry', 'src', f));
globalThis.EFRegionalKit = { hull: q => q }; globalThis.EFEIScale = ei('scale-spec.js'); globalThis.EFEIFigure = ei('figure.js'); globalThis.EFEIKit = ei('kit.js');
require(mine('kit.js')); const V = require(mine('village.js')); ['residential.js', 'food.js', 'infra.js'].forEach(f => require(mine(f)));
const PL = require('../PLACEMENT.json').buildings;
// their modules, loaded the way tests/integrity.cjs of settlement-world does
const T = dir, K = require(path.join(dir, 'settlement-world/tests/kit.cjs')), root = { EFSettlementWorld: K.load().X };
for (const [n, f] of [['EFWorldRegion', 'region'], ['EFWorldResources', 'resources'], ['EFWorldSites', 'sites']]) root[n] = require(path.join(T, 'settlement-world/src/' + f + '.js'));
for (const f of ['src/expand', 'src/supply', 'index']) new Function('globalThis', 'module', 'require', fs.readFileSync(T + '/world-expansion/' + f + '.js', 'utf8'))(root, undefined);
const S = root.EFWorldSites, FP = JSON.parse(fs.readFileSync(T + '/early-industry/footprints.json', 'utf8')), catalog = K.game().Catalog;
const list = [['original', 0]]; for (const b of ['alpine', 'lowland', 'arid']) { let n = 0; for (let s = 1; n < 30 && s < 800; s++) if (K.country(b, s).ok) { list.push([b, s]); n++; } }
const put = (b, p) => b.axis === 'y' ? [b.at[0] + p[1], b.at[1] + p[0]] : [b.at[0] + p[0], b.at[1] + p[1]];
const stats = {}, original = [];
const g51 = { huts: 0, hutsLakeDrawingFits: 0, hutVariant: {}, seated: 0, worstSunkBefore: 0, worstFloatBefore: 0, worstGapAfter: 0, needLevelling: 0, sunkOver5cmBefore: 0, floatOver5cmBefore: 0 };
const add = (type, key, value) => { const s = stats[type] || (stats[type] = { placed: 0, countries: new Set(), problems: {}, maxSlopeTiles: 0, maxDoorGapTiles: 0 }); if (key === 'problem') s.problems[value] = (s.problems[value] || 0) + 1; else if (key) s[key] = Math.max(s[key], value); return s; };
for (const [biome, seed] of list) {
  const c = K.country(biome, seed), W = root.EFWidened.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FP }), g = W.wide.ground, shown = W.showcase(W.wide), res = root.EFWorldResources.find(g);
  const built = S.settle({ ground: g, found: W.wide.found, buildings: shown, standing: root.EFWorldRegion.built({ ground: g, found: W.wide.found, buildings: shown, supply: res.supply }) });
  const water = S.waterOf(g), roadDist = W.land.site.roadDist, region = biome === 'original' ? 'alpine' : biome;
  for (const b of built) {
    const type = b.type; if (!V.TYPES[type]) { continue; }
    const id = biome + seed + '.' + b.id, s = add(type); s.placed++; s.countries.add(biome + seed);
    const o = V.object(type, { id, x: b.at[0], y: b.at[1], axis: b.axis, region }), others = built.filter(q => q !== b && V.TYPES[q.type]).map(q => V.object(q.type, { id: q.id, x: q.at[0], y: q.at[1], axis: q.axis }));
    const height = (x, y) => g.height ? g.height(x, y) : 0;
    for (const m of V.check(o, { water, roadDist, others, height })) add(type, 'problem', m.replace(/overlaps .*/, 'overlaps another village building').replace(/: [\d.]+ tiles$/, ''));
    // G5.1: foundations (before: drawing at the height of its centre) and the fishing hut's variants, all at the given place
    { const f0 = V.footprint(o), hs = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) hs.push(height(f0[0] + (f0[2] - f0[0]) * i / 8, f0[1] + (f0[3] - f0[1]) * j / 8)); const mid = height(b.at[0], b.at[1]), sunk = Math.max(...hs) - mid, float = mid - Math.min(...hs), sit = V.seat(o, height);
      g51.seated++; g51.worstSunkBefore = Math.max(g51.worstSunkBefore, +sunk.toFixed(3)); g51.worstFloatBefore = Math.max(g51.worstFloatBefore, +float.toFixed(3)); if (sunk > 0.025) g51.sunkOver5cmBefore++; if (float > 0.025) g51.floatOver5cmBefore++; g51.worstGapAfter = Math.max(g51.worstGapAfter, +Math.max(0, sit.fall - V.DEEPEST).toFixed(3)); if (sit.needsLevelling) g51.needLevelling++; }
    if (type === 'fishing_hut') { g51.huts++; if (['x', 'y'].some(axis => !V.check(Object.assign({}, o, { axis }), { water }).length)) g51.hutsLakeDrawingFits++; const v = V.fit(o, { water }), k = v ? v.shore : 'none'; g51.hutVariant[k] = (g51.hutVariant[k] || 0) + 1; }
    const f = V.footprint(o), h = [[f[0], f[1]], [f[2], f[1]], [f[0], f[3]], [f[2], f[3]]].filter(p => !g.inWater(...p)).map(p => height(...p)); if (h.length) add(type, 'maxSlopeTiles', +(Math.max(...h) - Math.min(...h)).toFixed(3));
    // another building's ground (industry included) under the taller drawing
    if (built.some(q => q !== b && q.box && f[0] < q.box[2] - 0.05 && q.box[0] < f[2] - 0.05 && f[1] < q.box[3] - 0.05 && q.box[1] < f[3] - 0.05)) add(type, 'problem', 'parcel overlaps another placed thing');
    // the door: where the drawing's way leaves the parcel, against where their way starts
    const route = PL[type].regions[region].route;
    if (route) { const end = put(b, route[route.length - 1]);
      if (g.inWater(...end)) add(type, 'problem', 'way out of the door ends in water');
      if (roadDist && roadDist(...end) < -0.05) add(type, 'problem', 'way out of the door ends on a road');
      if (b.connection && b.connection.pts && b.connection.pts.length) { const p = b.connection.pts[0], gap = Math.hypot(p[0] - end[0], p[1] - end[1]); add(type, 'maxDoorGapTiles', +gap.toFixed(2)); if (gap > 1) add(type, 'problem', 'their way starts more than 1 tile from the door side'); }
      else add(type, 'problem', 'no way given');
    }
    if (biome === 'original') original.push({ id: b.id, type, x: b.at[0], y: b.at[1], axis: b.axis, way: b.connection ? b.connection.pts : null });
  }
}
const types = {}; for (const type of Object.keys(V.TYPES)) { const s = stats[type]; types[type] = s ? Object.assign({}, s, { countries: s.countries.size }) : { placed: 0 }; }
fs.writeFileSync(path.join(__dirname, '..', 'REAL_PLACEMENT.json'), JSON.stringify({ source: 'settlement-world and world-expansion of the given export', g51, countries: list.length, types, original }, null, 1) + '\n');
console.log(list.length + ' countries', JSON.stringify(g51)); for (const [t, s] of Object.entries(types)) console.log(t, JSON.stringify(s));
