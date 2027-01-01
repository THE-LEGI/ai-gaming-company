// ALPHA 12 W3: areas, neighbours and ways of twelve countries.  node geography.cjs [exploration folder to try them in]
'use strict'
const path = require('path'), { regionOf } = require('../../../alpha10/tests/kit.cjs'), G = require('../src/geography.js')
const Ex = process.argv[2] ? require(path.resolve(process.argv[2], 'index.js')) : null
let fails = 0; const ok = (good, what, more) => { if (!good) fails++; console.log((good ? 'PASS ' : 'FAIL ') + what + (good || more === undefined ? '' : ' ' + JSON.stringify(more))) }
for (const [b, s] of [['original', 0], ['alpine', 1], ['alpine', 2], ['alpine', 6], ['alpine', 21], ['lowland', 1], ['lowland', 2], ['lowland', 27], ['arid', 1], ['arid', 2], ['arid', 12], ['arid', 26]]) {
  const w = regionOf(b, s), parcels = w.region.sites.filter(q => q.at), m = G.areas(w.ground, parcels), by = new Map(m.areas.map(a => [a.id, a])), again = G.areas(w.ground, parcels), reach = m.areas.filter(a => a.distance !== null)
  const oneSided = m.areas.filter(a => a.links.some(l => !by.get(l) || !by.get(l).links.includes(a.id))), owned = parcels.filter(p => p.owned).map(p => G.of(p.at))
  ok(JSON.stringify(m) === JSON.stringify(again) && !oneSided.length && by.get(m.home).distance === 1 && owned.every(q => m.owned.includes(q) && m.start.includes(q)) && reach.length >= m.areas.length * 0.85,          // land across water without a crossing stays out of reach (alpine 2: 204 of 227)

    b + ' ' + s + ': ' + reach.length + ' of ' + m.areas.length + ' areas reachable, farthest ' + Math.max(...reach.map(a => a.distance)) + ' links, ' + m.areas.filter(a => a.detour).length + ' passes', { oneSided: oneSided.length, owned })
  if (Ex) { let good = true, why = ''; try { const e = Ex.create('t', m, {}); good = e.targets().length > 0 } catch (x) { good = false; why = x.message } ok(good, b + ' ' + s + ': exploration takes the map and has somewhere to go', why) }
}
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0)
