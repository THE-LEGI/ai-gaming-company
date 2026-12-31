// The footprint comparison for the four countries of the review: provisional sizes, real sizes, real sizes with the land around. node compat.cjs [report.json]
'use strict';
const fs = require('fs'), path = require('path'), K = require('../../settlement-world/tests/kit.cjs'), B = require('../preview/build.cjs');
const root = { EFSettlementWorld: K.load().X };
for (const f of ['../src/expand', '../src/supply', '../index']) new Function('globalThis', 'module', 'require', fs.readFileSync(path.join(__dirname, f + '.js'), 'utf8'))(root, undefined);
const FP = B.footprints(), catalog = K.game().Catalog, lack = W => W.plots.filter(p => p.state === 'unavailable').map(p => p.role), out = [];
for (const [biome, seed] of [['original', 0], ['alpine', 6], ['lowland', 2], ['arid', 5]]) { const c = K.country(biome, seed), o = { site: c.site, record: c.record, areas: K.areas(), catalog };
  const prov = root.EFSettlementWorld.open(o), X = root.EFWidened.widen(Object.assign({ footprints: FP }, o)), room = W => { const r = W.report(); return r; };
  out.push({ country: biome + ' ' + seed, provisional: lack(prov), real: lack(X.core), wide: lack(X.wide), capacity: { core: room(X.core), wide: room(X.wide) } }); }
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
for (const r of out) console.log(r.country, '| provisional:', r.provisional.join(','), '| real:', r.real.join(','), '| wide:', r.wide.join(','), '\n', JSON.stringify(r.capacity.core).slice(0, 500), '\n', JSON.stringify(r.capacity.wide).slice(0, 500));
