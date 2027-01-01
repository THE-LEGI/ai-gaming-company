// Every country, one by one: the region a game starts in (only its owned sites count), and a village player to the first steel inside it.
// node countries.cjs report.json [from:to]   (several parts may run beside each other; merge: node countries.cjs report.json --merge a.json b.json ...)
// The 31 countries of Alpha 10E (the original and ten per biome) come first, then ten further seeds per biome.
const fs = require('fs'), path = require('path'), WE = path.join(__dirname, '../../world-expansion/'), K = require('../../settlement-world/tests/kit.cjs');
const Pa = require('../../settlements/src/parcels.js'), Core = require('../src/trade.js'), { prove } = require('./prove.cjs'), Tr = require('..'), SP = require('../../settlements/tests/player.cjs'), api = { progression: require('../../economy/src/progression.js'), insight: require('../../economy/src/insight.js'), land: require('../../settlements/src/land.js'), content: require('../../settlements/src/content.js') };
const out = process.argv[2] || require('path').join(__dirname, 'countries-report.json');
// after the first steel: open the way to the missing material, buy the land, build the works and see that buying it stops
function grow(e) { const have = e.trade().region, other = have.industry === 'wood' ? 'stone' : 'wood', s = have.sites.filter(s => s.kind === other && !s.owned).sort((a, b) => a.develop - b.develop)[0], type = other === 'stone' ? 'quarry' : 'forestry', res = other === 'stone' ? 'stone' : 'logs', t0 = e.state().t; if (!s) return { result: 'no_playable_route' };
  let step = 'discover', why = null, id = null; for (let i = 0; i < 7200; i++) {
    if (step === 'discover') { const r = e.run('region_discover', { site: s.id }); if (r.ok) step = 'access'; else why = r.error; }
    if (step === 'access') { const r = e.run('region_access', { site: s.id }); if (r.ok) step = 'acquire'; else why = r.error; }
    if (step === 'acquire') { const r = e.run('region_acquire', { site: s.id }); if (r.ok) step = s.water && s.water.source === 'well' && s.water.readyAt === null ? 'well' : s.develop ? 'develop' : 'build'; else why = r.error; }
    if (step === 'well') { const r = e.run('region_well', { site: s.id }); if (r.ok) { step = s.develop ? 'develop' : 'build'; if (r.seconds) e.advance(r.seconds); } else why = r.error; }
    if (step === 'develop') { const r = e.run('region_develop', { site: s.id }); if (r.ok) { step = 'build'; if (r.seconds) e.advance(r.seconds); } else why = r.error; }
    if (step === 'build') { const p = e.run('plan', { type }); if (p.ok) { const b = e.run('begin', { project: p.project }); if (b.ok) { id = p.project; step = 'wait'; } else { why = b.error; if (b.error === 'no_land') e.run('claim', { plot: b.plot }); e.run('cancel', { project: p.project }); } } else why = p.error; }
    if (step === 'wait' && e.state().projects[id].status === 'done') break; e.advance(1); }
  if (step !== 'wait' || e.state().projects[id].status !== 'done') return { result: 'stuck', step, why };
  e.advance(600); const n = (e.state().flow['in:import'] || {})[res] || 0; e.advance(600); const more = ((e.state().flow['in:import'] || {})[res] || 0) - n, a = e.audit();
  a.push(...Pa.audit(e.state(), e.state().ext.settlements)); const out = { method: s.method, bought_after: more, minutes: Math.round((e.state().t - t0 - 1200) / 6) / 10 };
  if (a.length || more) return Object.assign(out, { result: a.length ? 'books_wrong' : 'still_imports' });
  const p = prove(e), bad = e.audit().concat(Pa.audit(e.state(), e.state().ext.settlements));          // extraction, storage, use, no purchase: see prove.cjs
  return Object.assign(out, { result: bad.length ? 'books_wrong' : p.ok ? 'independent' : 'not_independent', proof: p.ok ? p.rounds.map(q => [q.logs, q.wood, q.stone]) : p }); }
// the lucky world of each country: whether what was rolled could really be placed
const lucky = what => { for (let i = 0; ; i++) if (Core.roll('w' + i + '/bonus/' + what) < Core.CHANCE[what]) return 'w' + i; };
function bonus(g) { const out = {}; for (const what of ['sawmill', 'quarry']) out[what] = Tr.make({ start: 'fresh', now: 0, region: Object.assign({}, g, { world: lucky(what) }), first: false }).trade().region.origin.bonus[what]; return out; }
function summary(rows) { const ok = rows.filter(r => r.steel), span = k => { const v = rows.filter(r => r[k] !== undefined).map(r => r[k]).sort((a, b) => a - b); return { least: v[0], median: v[v.length >> 1], most: v[v.length - 1] }; };
  const sum = { total: rows.length, steel: ok.length, unplayable: rows.filter(r => !r.steel).map(r => ({ country: r.country, why: r.why })), explored: span('explored'), owned: span('owned'), outsideOldPicture: span('outsideOldPicture'), routes: {}, fallback: rows.filter(r => r.fallback && r.fallback.length).map(r => ({ country: r.country, why: r.fallback })) };
  for (const r of ok) { const k = r.industry + ' / ' + (r.food || 'gardens') + ' / buys ' + (r.imports.join('+') || 'nothing'); const q = sum.routes[k] = sum.routes[k] || { countries: 0, fastest: 1e9, slowest: 0 }; q.countries++; q.fastest = Math.min(q.fastest, r.minutes); q.slowest = Math.max(q.slowest, r.minutes); }
  sum.expansion = {}; for (const r of ok) if (r.expansion) sum.expansion[r.expansion.result] = (sum.expansion[r.expansion.result] || 0) + 1; sum.independent = {}; for (const k of ['wood', 'stone']) for (const r of rows) if (r.routes) { const c = k + ':' + r.routes[k]; sum.independent[c] = (sum.independent[c] || 0) + 1; }
  sum.bonus = {}; for (const r of rows) if (r.bonus) for (const k in r.bonus) { const c = k + ':' + r.bonus[k]; sum.bonus[c] = (sum.bonus[c] || 0) + 1; }
  sum.rawRolls = {}; for (const k of ['sawmill', 'quarry']) { let n = 0; for (let i = 0; i < 100000; i++) n += Core.roll('raw' + i + '/bonus/' + k) < Core.CHANCE[k]; sum.rawRolls[k] = n / 1000; }
  sum.byBiome = {}; for (const r of rows) { const b = r.country.split(' ')[0], q = sum.byBiome[b] = sum.byBiome[b] || { countries: 0, steel: 0, independent: 0, wood: {}, stone: {}, food: {} }; q.countries++; q.steel += !!r.steel; q.independent += !!r.expansion && r.expansion.result === 'independent'; for (const k of ['wood', 'stone']) if (r.routes) q[k][r.routes[k]] = (q[k][r.routes[k]] || 0) + 1; q.food[r.food || 'none'] = (q.food[r.food || 'none'] || 0) + 1; }
  sum.permanentImport = rows.filter(r => r.expansion && r.expansion.result === 'no_playable_route').map(r => r.country); sum.booksOrRegisterWrong = rows.filter(r => r.expansion && r.expansion.result === 'books_wrong').map(r => r.country);
  sum.plotMs = span('ms'); sum.regionMs = span('regionMs'); return sum; }
const save = rows => { const s = summary(rows); fs.writeFileSync(out, JSON.stringify(Object.assign(s, { countries: rows }), null, 1)); console.log(JSON.stringify(Object.assign({}, s, { fallback: s.fallback.length }))); };
if (process.argv[3] === '--merge') { const all = process.argv.slice(4).flatMap(f => JSON.parse(fs.readFileSync(f)).countries); all.sort((a, b) => a.n - b.n); save(all); }
else {
  const X = K.load().X, root = { EFSettlementWorld: X }; for (const [n, f] of [['EFWorldRegion', 'region'], ['EFWorldResources', 'resources'], ['EFWorldSites', 'sites']]) root[n] = require('../../settlement-world/src/' + f + '.js'); for (const f of ['src/expand', 'src/supply', 'index']) new Function('globalThis', 'module', 'require', fs.readFileSync(WE + f + '.js', 'utf8'))(root, undefined);
  const catalog = K.game().Catalog, FP = require(WE + 'preview/build.cjs').footprints();
  const first = [['original', 0]], more = []; for (const b of ['alpine', 'lowland', 'arid']) { let n = 0; for (let s = 1; n < (+process.env.EF_PER || 30) && s < 800; s++) if (K.country(b, s).ok) { (n < 10 ? first : more).push([b, s]); n++; } }
  const list = first.concat(more), [from, to] = (process.argv[3] || '0:' + list.length).split(':').map(Number), rows = [];
  list.slice(from, to).forEach(([biome, seed], i) => { const c = K.country(biome, seed), t = Date.now(), W = root.EFWidened.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FP }), ms = Date.now() - t;
    const t2 = Date.now(), g = W.region(biome), row = { n: from + i, country: biome + ' ' + seed, ms, regionMs: Date.now() - t2, steel: false };
    if (g.failed) row.why = g.failed;
    else { Object.assign(row, { industry: g.industry, food: g.food, explored: g.explored, owned: g.owned, outsideOldPicture: g.outsideOldPicture, fallback: g.fallback, sites: g.sites.map(s => s.id + ' ' + s.method + (s.owned ? ' owned' : s.discovered ? ' seen' : ' hidden')), routes: Object.fromEntries(['wood', 'stone'].map(k => { const m = g.sites.filter(s => s.kind === k); return [k, !m.length ? 'future_only' : m.some(s => !s.develop) ? 'natural' : m[0].method]; })) });
      const e = Tr.make({ start: 'fresh', now: 0, region: g }); const r = SP.play(api, e, SP.PLAYERS.geschickt, 3 * 3600), a = e.audit().concat(Pa.audit(e.state(), e.state().ext.settlements)), v = e.trade(); row.steel = r.steel !== null && !a.length; row.minutes = Math.round(e.state().t / 6) / 10; row.bought = v.bought; row.spent = v.spent; row.imported = e.state().flow['in:import'] || {}; row.imports = Object.keys(row.imported).sort(); if (!row.steel) row.why = a[0] || 'stuck at ' + api.progression.now(e).step; else row.expansion = grow(e); row.bonus = bonus(g); row.water = g.sites.filter(s => s.water).map(s => s.kind + ':' + s.water.source + (s.owned ? ' owned' : '')); }
    rows.push(row); });
  save(rows);
}
