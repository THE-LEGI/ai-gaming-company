// Alpha 10G: one clock, one treasury, one save. node tests/game.check.cjs
'use strict'
const { G, regionOf, ok, done, fresh, spot } = require('./kit.cjs')
const T0 = 1800000000000
const copy = v => JSON.parse(JSON.stringify(v))

for (const [biome, seed] of [['original', 0], ['lowland', 1], ['alpine', 1], ['arid', 2]]) {
  const name = biome + ' ' + seed, w = regionOf(biome, seed), { s, game } = fresh(T0)
  game.start({ record: w.record, region: w.region, first: true, now: T0 })
  const first = game.items(spot())
  ok(name + ': a new game has a works that lives off the land and a farm or fishing hut', first.some(i => ['forestry', 'quarry'].includes(i.type) && i.view === 'works') && first.some(i => ['farm', 'fishing_hut'].includes(i.type)), first.map(i => i.type))
  ok(name + ': homes stand, no sawmill, no quarry beside wood by chance', first.filter(i => i.type === 'timber_house').length === 3 && !first.some(i => i.type === 'sawmill'), first.map(i => i.type))
  ok(name + ': the steelworks are closed', !game.steelworks())
  const core = copy(s)
  game.advance(600)
  ok(name + ': GameCore did not move while the old works is closed', s.ore === core.ore && s.steel === core.steel && s.money >= core.money, [s.ore, s.steel, s.money])
  ok(name + ': the books balance', game.eco.audit().length === 0, game.eco.audit())
  const places = copy(game.places), saved = game.save()
  game.items(spot())
  ok(name + ': places do not move', JSON.stringify(places) === JSON.stringify(game.places))
  const again = fresh(T0); Object.assign(again.s, copy(s))
  const r = again.game.load(copy(saved))
  ok(name + ': the save loads', r.ok, r)
  ok(name + ': the same buildings at the same places', r.ok && JSON.stringify(again.game.items(() => null).map(i => [i.key, i.at])) === JSON.stringify(game.items(() => null).map(i => [i.key, i.at])))
  ok(name + ': the same economy', r.ok && JSON.stringify(again.game.state()) === JSON.stringify(game.state()))
  // land without a way, not bought or not owned: nothing happens and nothing is paid
  const far = game.parcels().find(p => !p.owned && !p.legacy), cash = s.money
  const no = far ? [game.run('region_develop', { site: far.id }), !far.accessible ? game.run('region_acquire', { site: far.id }) : { ok: false, why: 'skip' }, game.run('region_well', { site: far.id })] : []
  ok(name + ': work on land without access or ownership is refused and costs nothing', !far || no.every(r => !r.ok) && s.money === cash, [far && far.id, no.map(r => r.why || r.ok)])
  // time away is counted once: the second look at the same moment adds nothing
  const t = game.state().t, a = game.absence(T0 + 3600000), t1 = game.state().t, b = game.absence(T0 + 3600000)
  ok(name + ': time away is counted once', a.counted === 3600 && t1 - t === 3600 && b.counted === 0 && game.state().t === t1, [a.counted, b.counted])
  const x = fresh(T0); x.game.load(Object.assign(copy(saved), { economy: Object.assign(copy(saved.economy), { sum: 'bad' }) }))
  ok(name + ': a damaged economy is refused, not repaired', !x.game.ready())
}

// a game of Alpha 09A: GameCore as it is, the early works added, the steelworks open
for (const [biome, seed] of [['original', 0], ['lowland', 1], ['arid', 2]]) {
  const name = 'older ' + biome + ' ' + seed, w = regionOf(biome, seed), { s, game } = fresh(T0)
  s.money = 123456; s.steel = 40; s.machines.mine.count = 7; s.totalEarned = 500000
  const before = copy(s), r = game.adopt({ record: w.record, region: w.region, now: T0 })
  ok(name + ': takes its place in the country', r.ok, r)
  ok(name + ': money, steel and machines unchanged', s.money === before.money && s.steel === before.steel && s.machines.mine.count === 7 && s.totalEarned === before.totalEarned, s.money)
  ok(name + ': the steelworks stay open', game.steelworks())
  const items = game.items(spot())
  ok(name + ': forestry, sawmill and quarry stand', ['forestry', 'sawmill', 'quarry'].every(t => items.some(i => i.type === t && i.view === 'works')), items.map(i => i.type + ':' + i.view))
  game.advance(60)
  ok(name + ': the old works makes steel again and the books balance', s.money > before.money && game.eco.audit().length === 0, [s.money - before.money, game.eco.audit()])
}
done()
