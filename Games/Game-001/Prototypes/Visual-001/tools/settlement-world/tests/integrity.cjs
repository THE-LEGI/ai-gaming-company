// ALPHA 10G.2 (K-127): no two pieces of land of a region meet. node integrity.cjs [from:to]   without a range: countries that had a conflict before,
// and further seeds; with a range: that part of the original and 30 seeds per biome (0:91).
'use strict';
const fs = require('fs'), path = require('path'), T = path.join(__dirname, '../..'), K = require('./kit.cjs');
const root = { EFSettlementWorld: K.load().X }; for (const [n, f] of [['EFWorldRegion', 'region'], ['EFWorldResources', 'resources'], ['EFWorldSites', 'sites']]) root[n] = require('../src/' + f + '.js');
for (const f of ['src/expand', 'src/supply', 'index']) new Function('globalThis', 'module', 'require', fs.readFileSync(T + '/world-expansion/' + f + '.js', 'utf8'))(root, undefined);
const S = root.EFWorldSites, FP = JSON.parse(fs.readFileSync(T + '/early-industry/footprints.json', 'utf8')), catalog = K.game().Catalog;
let failed = 0; const ok = (good, what, more) => { if (!good) failed++; console.log((good ? 'PASS ' : 'FAIL ') + what + (good ? '' : ' ' + JSON.stringify(more))); };
// the check itself
const F = (id, kind, x, y, method) => S.footprint({ id, kind, at: [x, y], method }, FP, catalog);
ok(S.conflicts([F('a', 'wood', 10, 10), F('b', 'farm', 11, 10)]).length === 1, 'two plots on one another are found');
ok(S.conflicts([F('q', 'stone', 10, 10, 'quarry'), F('b', 'farm', 14, 10)]).length === 1 && S.conflicts([F('a', 'wood', 10, 10), F('b', 'farm', 30, 10)]).length === 0, 'quarry ground counts, distance does not');
ok(S.conflicts([{ id: 'a', box: [0, 0, 2, 2], lanes: [[2, 0, 4, 1]] }, { id: 'b', box: [3, 0, 5, 2] }]).length === 1 && S.conflicts([{ id: 'a', box: [0, 0, 2, 2], lanes: [[2, 0, 4, 1]] }, { id: 'b', box: [4, 0, 6, 2], lanes: [[2, 0, 4, 1]] }]).length === 0, 'a lane over a building counts, a shared lane does not');
// the needs of the village drawings (39a2be2), on made-up ground
const env = (still, river) => ({ water: (x, y) => still && still(x, y) ? 'still' : river && river(x, y) ? 'flowing' : null, roadDist: (x, y) => y > 11.55 && y < 13.05 ? 0 : 1 });
const T2 = (type, x, y, half) => ({ id: type, type, at: [x, y], box: [x - half, y - half, x + half, y + half] });
const one = (t, e) => S.inspect([t], e)[0], at = (x, y, h) => S.inspect([T2('fishing_hut', 0, 0, 1)], env(h))[0];
ok(one(T2('fishing_hut', 0, 0, 1), env((x, y) => y > 0.2 && x > -0.5)).axis === 'x' && one(T2('fishing_hut', 0, 0, 1), env((x, y) => x > 0.2 && y > -0.5)).axis === 'y' && one(T2('fishing_hut', 0, 0, 1), env((x, y) => y > 1.2)).axis === null, 'fishing hut: still water under the front, not merely beside the hut');
ok(one(T2('watermill', 0, 0, 1.3), env(null, (x, y) => x > 0.45)).axis === 'x' && one(T2('watermill', 0, 0, 1.3), env(null, (x, y) => x < -0.45)).axis === null && one(T2('watermill', 0, 0, 1.3), env((x, y) => x > 0.45)).axis === null, 'water mill: flowing water under the wheel, never north or west');
const mill = T2('windmill', 0, 0, 0.98), near = { id: 'h', type: 'house', box: [1.2, 0, 3, 2], height: 3 };
ok(S.conflicts([mill, near]).length === 1 && S.conflicts([mill, Object.assign({}, near, { height: 1.6 })]).length === 0 && S.conflicts([mill, Object.assign({}, near, { box: [1.2, -2, 3, 0.5] })]).length === 0, 'windmill: room for the sails');
const store = T2('warehouse', 0, 0, 2), crate = { id: 'c', type: 'house', at: [0, 2.8], box: [-3, 1.6, 3, 4] };
ok(one(T2('farm', 0, 12, 1.5), env()).problems.includes('on_road') && S.inspect([store, crate, Object.assign({}, crate, { id: 'd', box: [1.6, -3, 4, 3] })], env())[0].problems.length > 0 && one(store, env()).axis === 'x' && one(T2('station', 0, 0, 1.5), Object.assign(env(), { rail: () => false })).problems.includes('rail_does_not_meet_both_ends'), 'roads, doors, the cart strip and the station track are checked');
const list = [['original', 0]], more = []; for (const b of ['alpine', 'lowland', 'arid']) { let n = 0; for (let s = 1; n < 30 && s < 800; s++) if (K.country(b, s).ok) { (n < 10 ? list : more).push([b, s]); n++; } }
const all = list.concat(more);
let pick;
if (process.argv[2]) { const [a, b] = process.argv[2].split(':').map(Number); pick = all.slice(a, b); }
else pick = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/k127.json'), 'utf8'));
for (const [biome, seed] of pick) { const c = K.country(biome, seed), W = root.EFWidened.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FP }), g = W.region(biome), id = biome + ' ' + seed;
  if (g.failed) { ok(false, id, g.failed); continue; }
  const pairs = S.conflicts(g.sites.map(s => S.footprint(s, FP, catalog)).filter(Boolean)), has = k => g.sites.some(s => s.kind === k);
  ok(!pairs.length && has('wood') && has('stone'), id + ': ' + g.sites.length + ' pieces of land apart, wood and stone there', { pairs, wood: has('wood'), stone: has('stone') });
  // against the village drawings: roads and doors must hold; a hut without water under its front is reported and stays as it is
  const G = W.wide.ground, env = { water: (x, y) => { const k = G.idx(x, y); return k >= 0 && G.wet[k] ? G.lakeAt(x, y) < 1 ? 'still' : 'flowing' : null; }, roadDist: W.land.site.roadDist };
  const bad = S.inspect(g.sites.map(s => S.footprint(s, FP, catalog)).filter(Boolean), env).filter(r => r.problems.length), hard = bad.filter(r => r.problems.join() !== 'water_not_under_the_drawing');
  for (const r of bad) if (!hard.includes(r)) console.log('REPORT ' + id + ': ' + r.id + ' does not suit the drawing of the ' + r.type);
  ok(!hard.length, id + ': off the roads, doors free', hard); }
// geographical ids for exploration: same country, same ids; they do not depend on the size of the frame; every piece of land has its area
{ const Geo = require('../../world-expansion/src/geography.js'), c = K.country('alpine', 1), make = factor => { const W = root.EFWidened.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FP, factor }); return { W, g: W.region('alpine') }; };
  const a = make(2), b = make(3), x = Geo.areas(a.W.wide.ground, a.g.sites), y = Geo.areas(a.W.wide.ground, a.g.sites), z = Geo.areas(b.W.wide.ground, b.g.sites), ids = new Set(z.areas.map(q => q.id)), by = new Map(x.areas.map(q => [q.id, q]));
  ok(JSON.stringify(x) === JSON.stringify(y) && by.size === x.areas.length && x.areas.every(q => ids.has(q.id) && q.links.every(l => by.get(l).links.includes(q.id))) && x.home === z.home && a.g.sites.filter(s => s.at).every(s => by.get(Geo.of(s.at)).parcels.includes(s.id)), 'geography: ' + x.areas.length + ' areas, ids stable across frames, every piece of land in one'); }
console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
