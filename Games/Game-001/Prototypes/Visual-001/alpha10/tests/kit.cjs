// Test helper of Alpha 10G (not a suite): the rules in Node, and the start region of a real country.
'use strict'
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '..', f), T = at('../tools')
const G = require(at('../../../Development/web/game-core.js'))
const libs = { Identity: require(T + '/identity'), Clock: require(at('clock.js')), Trade: require(T + '/trade/index.js'), Adapter: require(T + '/economy/src/core-adapter.js'), World: require(T + '/economy/src/world.js'), Water: require(T + '/settlement-world/src/resources.js') }
const alphaGame = require(at('game.js'))
const made = new Map()
function regionOf(biome, seed) {
  const id = biome + '-' + seed
  if (!made.has(id)) {
    const K = require(T + '/settlement-world/tests/kit.cjs'), root = { EFSettlementWorld: K.load().X, EFWorldRegion: require(T + '/settlement-world/src/region.js'), EFWorldResources: require(T + '/settlement-world/src/resources.js'), EFWorldSites: require(T + '/settlement-world/src/sites.js') }
    for (const f of ['src/expand', 'src/supply', 'index']) new Function('globalThis', 'module', 'require', fs.readFileSync(T + '/world-expansion/' + f + '.js', 'utf8'))(root, undefined)
    const c = K.country(biome, seed), catalog = K.game().Catalog, FP = JSON.parse(fs.readFileSync(T + '/early-industry/footprints.json', 'utf8'))
    const W = root.EFWidened.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FP })
    made.set(id, { region: W.region(biome), record: c.record, ground: W.wide.ground, found: W.wide.found, footprints: FP, catalog })
  }
  return made.get(id)
}
let fails = 0
const ok = (name, good, more) => { console.log((good ? 'PASS ' : 'FAIL ') + name + (good || more === undefined ? '' : '  ' + JSON.stringify(more))); if (!good) fails++ }
const done = () => { console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0) }
const fresh = now => { const s = G.newState(now); return { s, game: alphaGame(G, s, libs) } }
const spot = () => { let n = 0; return () => ({ x: 20 + 8 * n++, y: 30 }) }
module.exports = { G, libs, alphaGame, regionOf, ok, done, fresh, spot }
