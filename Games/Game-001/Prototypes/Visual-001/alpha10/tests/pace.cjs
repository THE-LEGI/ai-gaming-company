// ALPHA 10G.1 measurement (not a suite): time to the first steel with the reference player of 10E (looks every 10 s), the joined game of 10G
// (GameCore behind the adapter) beside the economy of 10E alone, same countries.   node tests/pace.cjs
'use strict'
const path = require('path'), { regionOf, fresh } = require('./kit.cjs'), T = path.join(__dirname, '../../tools')
const Tr = require(T + '/trade'), SP = require(T + '/settlements/tests/player.cjs')
const api = { progression: require(T + '/economy/src/progression.js'), insight: require(T + '/economy/src/insight.js'), content: require(T + '/settlements/src/content.js'), land: require(T + '/settlements/src/land.js') }
const min = v => v === null || v === undefined ? null : Math.round(v / 6) / 10
const rows = []
for (const [biome, seeds] of [['original', [0]], ['alpine', [1, 3, 6, 7]], ['lowland', [1, 2, 4, 7]], ['arid', [1, 2, 5, 9]]]) for (const seed of seeds) {
  const w = regionOf(biome, seed), first = w.region.industry === 'wood' && w.region.food === 'farm'
  const alone = SP.play(api, Tr.make({ start: 'fresh', now: 0, region: Object.assign({}, w.region), first }), SP.PLAYERS.geschickt, 3 * 3600)
  const f = fresh(0); f.game.start({ record: w.record, region: w.region, first: true, now: 0 })
  const joined = SP.play(api, f.game.eco, SP.PLAYERS.geschickt, 3 * 3600)
  rows.push({ country: biome + ' ' + seed, start: w.region.industry + '/' + (w.region.food || 'gardens'), alone: min(alone.steel), joined: min(joined.steel), money: Math.round(f.s.money), audit: f.game.eco.audit().length })
}
console.table(rows)
const m = k => { const v = rows.map(r => r[k]).filter(x => x !== null).sort((a, b) => a - b); return v.length + '/' + rows.length + ' reach it; ' + v[0] + ' to ' + v[v.length - 1] + ' min, median ' + v[v.length >> 1] }
console.log('10E alone: ' + m('alone') + '\n10G joined: ' + m('joined'))
