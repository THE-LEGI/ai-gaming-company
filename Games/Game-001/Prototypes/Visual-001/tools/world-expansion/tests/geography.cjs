// ALPHA 12 W3: areas, neighbours and ways of twelve countries.  node geography.cjs [exploration folder to try them in]
'use strict'
const path = require('path'), { regionOf } = require('../../../alpha10/tests/kit.cjs'), G = require('../src/geography.js')
const Ex = process.argv[2] ? require(path.resolve(process.argv[2], 'index.js')) : null
let fails = 0; const ok = (good, what, more) => { if (!good) fails++; console.log((good ? 'PASS ' : 'FAIL ') + what + (good || more === undefined ? '' : ' ' + JSON.stringify(more))) }
// wet ground on a made-up flat field: one dry square at the middle (height 1), water squares at the given offsets (in squares of 0.5 tiles) and heights
const damp = (...water) => { const nx = 11, N = nx * nx, mid = k => [(k % nx) * 0.5, Math.floor(k / nx) * 0.5], high = new Map(water.map(([dx, dy, h]) => [(5 + dy) * nx + 5 + dx, h === undefined ? 1 : h]))
  const g = { dry: false, nx, ny: nx, N, mid, code: new Array(N).fill(0), wet: Array.from({ length: N }, (_, k) => +high.has(k)), solid: new Array(N).fill(0), lie: new Array(N).fill(0), height: (x, y) => { const k = y * 2 * nx + x * 2; return high.has(k) ? high.get(k) : 1 } }
  return G.damp(g, 5 * nx + 5) }
ok(damp([3, 0]) && damp([0, -3]) && damp([2, 2]), 'wetlands: water up to 1.5 tiles away makes ground damp')
ok(!damp([3, 1]) && !damp([2, 3]) && !damp([3, 3]) && !damp([-3, -3]), 'wetlands: water farther than 1.5 tiles in a straight line does not', [[3, 1], [2, 3], [3, 3], [-3, -3]].filter(q => damp(q)))
ok(damp([-1, -2, 0], [2, 0]) && damp([-3, 0, 0], [0, 3]), 'wetlands: water that lies too deep does not hide suitable water found later')
ok(!damp([1, 0, 0], [0, 1, 0]), 'wetlands: ground high above all water near it stays dry')
for (const [b, s] of [['original', 0], ['alpine', 1], ['alpine', 2], ['alpine', 6], ['alpine', 21], ['lowland', 1], ['lowland', 2], ['lowland', 27], ['arid', 1], ['arid', 2], ['arid', 12], ['arid', 26]]) {
  const w = regionOf(b, s), parcels = w.region.sites.filter(q => q.at), m = G.areas(w.ground, parcels), by = new Map(m.areas.map(a => [a.id, a])), again = G.areas(w.ground, parcels), reach = m.areas.filter(a => a.distance !== null)
  const oneSided = m.areas.filter(a => a.links.some(l => !by.get(l) || !by.get(l).links.includes(a.id))), owned = parcels.filter(p => p.owned).map(p => G.of(p.at))
  ok(JSON.stringify(m) === JSON.stringify(again) && !oneSided.length && by.get(m.home).distance === 1 && owned.every(q => m.owned.includes(q) && m.start.includes(q)) && reach.length >= m.areas.length * 0.5,          // what no way and no shore leads to stays out of reach

    b + ' ' + s + ': ' + reach.length + ' of ' + m.areas.length + ' areas reachable, farthest ' + Math.max(...reach.map(a => a.distance)) + ' links, ' + m.areas.filter(a => a.detour).length + ' passes', { oneSided: oneSided.length, owned })
  const Gr = require('../../settlement-world/src/ground.js'), g = w.ground, land = reach.filter(a => a.id !== m.home && a.terrain !== 'water'), tried = land.filter((a, i) => i % 9 === 0)
  const bad = tried.filter(a => { const r = G.route(g, a.id, a.needs); return !r || r.some((p, i) => { const k = g.idx(p[0], p[1]); return !G.passes(g, k, a.needs) || i && Math.abs(Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) - 0.5) > 1e-6 }) })
  ok(tried.length > 5 && !bad.length, b + ' ' + s + ': the way into ' + tried.length + ' areas holds step by step with its gear', bad.map(a => a.id).slice(0, 5))
  const count = n => reach.filter(a => a.needs.join() === n).length; console.log('     without gear ' + count('') + ', rope ' + count('rope') + ', boat ' + count('boat') + ', both ' + count('rope,boat') + ', never ' + (m.areas.length - reach.length) + '; forest ' + m.areas.filter(a => a.terrain === 'forest').length)
  ok(!m.areas.some(a => a.reach === 'fault'), b + ' ' + s + ': no area is cut off by the generator'); ok(b !== 'arid' || !m.areas.some(a => a.terrain === 'marsh'), b + ' ' + s + ': no marsh in dry country')
  if (Ex) { let good = true, why = ''; try { const e = Ex.create('t', m, {}); good = e.targets().length > 0 } catch (x) { good = false; why = x.message } ok(good, b + ' ' + s + ': exploration takes the map and has somewhere to go', why) }
}
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0)
