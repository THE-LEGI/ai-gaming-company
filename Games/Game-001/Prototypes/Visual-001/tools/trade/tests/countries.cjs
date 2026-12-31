// Every country, one by one: what its plots give, whether the buildings of the way really fit, and a village player to the first steel with that land.
// node countries.cjs report.json [from:to]   (several parts may run beside each other; merge: node countries.cjs report.json --merge a.json b.json ...)
// The 31 countries of Alpha 10E (the original and ten per biome) come first, then ten further seeds per biome.
const fs = require('fs'), path = require('path'), WE = path.join(__dirname, '../../world-expansion/'), K = require('../../settlement-world/tests/kit.cjs');
const Tr = require('..'), SP = require('../../settlements/tests/player.cjs'), api = { progression: require('../../economy/src/progression.js'), insight: require('../../economy/src/insight.js'), land: require('../../settlements/src/land.js'), content: require('../../settlements/src/content.js') };
const out = process.argv[2];
function summary(rows) { const sum = { total: rows.length, steel: rows.filter(r => r.steel).length, unplayable: rows.filter(r => !r.steel).map(r => ({ country: r.country, why: r.why })), routes: {}, onNewLand: rows.filter(r => r.steel && r.newLand.length).map(r => r.country) };
  for (const r of rows.filter(r => r.steel)) { const k = r.land.wood && r.land.stone ? 'local' : r.land.stone ? 'import wood' : 'import stone'; const q = sum.routes[k] = sum.routes[k] || { countries: 0, fastest: 1e9, slowest: 0 }; q.countries++; q.fastest = Math.min(q.fastest, r.minutes); q.slowest = Math.max(q.slowest, r.minutes); }
  const ms = rows.map(r => r.ms).sort((a, b) => a - b); sum.plotMs = { median: ms[Math.floor(ms.length / 2)], max: ms[ms.length - 1] }; return sum; }
const save = rows => { const s = summary(rows); fs.writeFileSync(out, JSON.stringify(Object.assign(s, { countries: rows }), null, 1)); console.log(JSON.stringify(Object.assign({}, s, { onNewLand: s.onNewLand.length }))); };
if (process.argv[3] === '--merge') { const all = process.argv.slice(4).flatMap(f => JSON.parse(fs.readFileSync(f)).countries); all.sort((a, b) => a.n - b.n); save(all); }
else {
  const X = K.load().X, root = { EFSettlementWorld: X }; for (const f of ['src/expand', 'src/supply', 'index']) new Function('globalThis', 'module', 'require', fs.readFileSync(WE + f + '.js', 'utf8'))(root, undefined);
  const catalog = K.game().Catalog, FP = require(WE + 'preview/build.cjs').footprints();
  const first = [['original', 0]], more = []; for (const b of ['alpine', 'lowland', 'arid']) { let n = 0; for (let s = 1; n < 20 && s < 200; s++) if (K.country(b, s).ok) { (n < 10 ? first : more).push([b, s]); n++; } }
  const list = first.concat(more), [from, to] = (process.argv[3] || '0:' + list.length).split(':').map(Number), rows = [];
  list.slice(from, to).forEach(([biome, seed], i) => { const c = K.country(biome, seed), t = Date.now(), W = root.EFWidened.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FP }), ms = Date.now() - t;
    const supply = W.supply(), built = W.showcase(W.wide), types = new Set(built.map(b => b.type)), land = Tr.landOf(supply);
    // only what really stands counts: without its building a resource is bought
    land.wood = land.wood && types.has('forestry'); land.stone = land.stone && types.has('quarry');
    const row = { n: from + i, country: biome + ' ' + seed, ms, land, newLand: ['wood', 'stone'].filter(g => land[g] && supply.goods[g].source === 'expansion'), sawmill: types.has('sawmill'), steel: false };
    if (!types.has('sawmill')) row.why = 'no place for a sawmill';
    else if (!land.wood && !land.stone) row.why = 'no place for a forestry and none for a quarry';
    else { const e = Tr.make({ start: 'fresh', now: 0, land }), r = SP.play(api, e, SP.PLAYERS.geschickt, 3 * 3600), a = e.audit(); row.steel = r.steel !== null && !a.length; row.minutes = Math.round(e.state().t / 6) / 10; row.bought = e.trade().bought; row.spent = e.trade().spent; if (!row.steel) row.why = a[0] || 'stuck at ' + api.progression.now(e).step; }
    rows.push(row); });
  save(rows);
}
