// ALPHA 12 W5.1: ground under the parcels.   node groundwork.cjs
'use strict'
const { regionOf } = require('../../../alpha10/tests/kit.cjs'), Gr = require('../src/ground.js')
let fails = 0; const ok = (good, what, more) => { if (!good) fails++; console.log((good ? 'PASS ' : 'FAIL ') + what + (good || more === undefined ? '' : ' ' + JSON.stringify(more))) }
for (const [b, s] of [['original', 0], ['alpine', 6], ['lowland', 2], ['arid', 1]]) {
  const w = regionOf(b, s), g = w.ground, placed = w.region.sites.filter(q => q.at), all = placed.map(q => Gr.groundwork(g, [q.at[0] - 1, q.at[1] - 1, q.at[0] + 1, q.at[1] + 1]))          // two by two around the place
  ok(placed.length > 3 && all.every(a => a.low <= a.floor && a.floor <= a.high && a.cut >= 0 && a.fill >= 0), b + ' ' + s + ': ' + placed.length + ' parcels, most cut ' + Math.max(...all.map(a => a.cut)).toFixed(2) + ', most fill ' + Math.max(...all.map(a => a.fill)).toFixed(2))
}
process.exit(fails ? 1 : 0)
