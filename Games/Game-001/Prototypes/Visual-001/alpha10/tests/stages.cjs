// Test helper (not a suite): saved games of a real country at several stages of the reference player, as the text the page stores.
'use strict'
const path = require('path'), { regionOf, fresh } = require('./kit.cjs'), T = path.join(__dirname, '../../tools')
const old = require(T + '/economy/tests/player.cjs'), SP = require(T + '/settlements/tests/player.cjs')
const api = { progression: require(T + '/economy/src/progression.js'), insight: require(T + '/economy/src/insight.js'), content: require(T + '/settlements/src/content.js'), land: require(T + '/settlements/src/land.js') }
const record = (biome, seed) => biome === 'original' ? null : { schema: 1, generator: 2, layout: 'alpha07/1', biome, seed }
const T0 = Date.parse('2027-05-21T10:00:00Z')
// the saves after each of the given seconds of play, oldest first
function stages(biome, seed, seconds, player = SP.PLAYERS.geschickt) {
  const w = regionOf(biome === 'original' ? 'original' : biome, biome === 'original' ? 0 : seed), f = fresh(T0)
  f.game.start({ record: record(biome, seed), region: w.region, first: w.region.industry === 'wood' && w.region.food === 'farm', now: T0 })
  const eco = f.game.eco, out = []
  let t = 0
  for (const until of seconds) {
    for (; t < until; t++) { if (t >= player.wait && (t - player.wait) % player.every === 0) { old.look(api, eco, player); SP.care(api, eco, player) } eco.advance(1) }
    const raw = JSON.parse(require(path.join(__dirname, '../../../../Development/web/game-core.js')).serialize(f.s)), keep = f.game.save()
    raw.alpha = { played: t, qty: 1 }; raw.economy = keep.economy; raw.g10 = keep.g10; raw.lastSeen = T0
    out.push({ t, text: JSON.stringify(raw), record: record(biome, seed), region: w.region })
  }
  return out
}
module.exports = { stages, record, T0 }
