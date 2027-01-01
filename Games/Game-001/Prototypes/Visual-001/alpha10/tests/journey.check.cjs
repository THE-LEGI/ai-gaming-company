// Alpha 10G.1: whole player journeys on the joined game, in Node. node tests/journey.check.cjs
// New world to first steel and on, Normal and Cozy, the four kinds of start; saving in the middle; time away; attempts to get something for nothing;
// starts with nothing in the till. Only what the game offers is pressed (the reference players of 10E).
'use strict'
const path = require('path'), { regionOf, ok, done, fresh } = require('./kit.cjs'), T = path.join(__dirname, '../../tools')
const old = require(T + '/economy/tests/player.cjs'), SP = require(T + '/settlements/tests/player.cjs')
const api = { progression: require(T + '/economy/src/progression.js'), insight: require(T + '/economy/src/insight.js'), content: require(T + '/settlements/src/content.js'), land: require(T + '/settlements/src/land.js') }
const copy = v => JSON.parse(JSON.stringify(v)), min = t => Math.round(t / 6) / 10
const WORLDS = [['original', 0], ['alpine', 2], ['arid', 2], ['arid', 12]]          // wood/farm, wood/fish, stone/farm, stone/fish
const T0 = 1800000000000

const begin = (biome, seed) => {
  const w = regionOf(biome, seed), f = fresh(T0), first = w.region.industry === 'wood' && w.region.food === 'farm'
  f.game.start({ record: w.record, region: w.region, first, now: T0 })
  return Object.assign(f, { w, start: w.region.industry + '/' + w.region.food, name: biome + ' ' + seed })
}
// what may never happen, looked at every half minute of play
function watch(f, found) {
  const S = f.game.state(), t = S.t
  const note = (what, more) => { if (!found.has(what)) found.set(what, { t, more }) }
  if (!(f.s.money >= 0) || !Number.isFinite(f.s.money)) note('money below nothing', f.s.money)
  for (const k in S.stores) for (const r in S.stores[k].qty) { const n = S.stores[k].qty[r]; if (!(n >= 0) || !Number.isInteger(n)) note('stock ' + k + '/' + r, n) }
  const audit = f.game.eco.audit(); if (audit.length) note('the books', audit.slice(0, 3))
  const v = f.game.settlement(); if (v.employed > v.workforce) note('more at work than there are', [v.employed, v.workforce])
  if (f.game.trade() && f.game.state().ext.trade.orders.length > 2) note('more trucks than two')
}
// plays with a reference player until `until` says so or the time is over
function play(f, player, limit, until, found) {
  const eco = f.game.eco
  for (let i = 0; i < limit; i++) {
    const t = eco.state().t
    if (until && until(f)) return t
    if (t >= player.wait && (t - player.wait) % player.every === 0) { old.look(api, eco, player); SP.care(api, eco, player) }
    eco.advance(1)
    if (found && i % 30 === 0) watch(f, found)
  }
  return until ? null : eco.state().t
}
const steel = f => f.game.steelworks() && (f.s.steel > 0 || f.s.totalEarned > 0)
const village = f => { const v = f.game.settlement(); return { people: v.people, work: v.employed + '/' + v.workforce, food: v.food.feeds, emergency: v.emergency } }

// 1. the whole way, in both ways of playing
const report = []
for (const [biome, seed] of WORLDS) for (const mode of ['normal', 'cozy']) {
  const f = begin(biome, seed), P = Object.assign({}, SP.PLAYERS.geschickt, { cozy: mode === 'cozy' }), found = new Map()
  const id = f.name + ' (' + f.start + ', ' + mode + ')'
  const t = play(f, P, 3 * 3600, steel, found)
  ok(id + ': reaches the first steel within three hours', t !== null, village(f))
  const at = { steel: f.s.steel, money: f.s.money, earned: f.s.totalEarned }
  play(f, P, 3600, null, found)
  ok(id + ': an hour later the works still produces', f.s.totalEarned > at.earned, [at, { steel: f.s.steel, money: f.s.money, earned: f.s.totalEarned }])
  ok(id + ': nothing impossible on the way (money, stocks, books, workers, trucks)', !found.size, [...found])
  const v = village(f)
  ok(id + ': the village is fed at the end', !v.emergency && v.food >= v.people, v)
  report.push(Object.assign({ world: id, 'steel after min': t === null ? null : min(t) }, v))
}
console.table(report)

// 2. saved in the middle and played on: the same game
for (const [biome, seed] of WORLDS) {
  const f = begin(biome, seed)
  play(f, SP.PLAYERS.geschickt, 900, null)
  const text = copy({ s: f.s, save: f.game.save() }), g = fresh(T0); Object.assign(g.s, copy(text.s))
  const r = g.game.load(copy(text.save))
  play(f, SP.PLAYERS.geschickt, 900, null); if (r.ok) play(g, SP.PLAYERS.geschickt, 900, null)
  ok(f.name + ': saved after 15 minutes and played on gives the same game', r.ok && JSON.stringify(g.game.state()) === JSON.stringify(f.game.state()) && g.s.money === f.s.money && g.s.steel === f.s.steel, [r, g.s.money, f.s.money])

  // 3. eight hours away, then the clock set back
  const before = { money: f.s.money, t: f.game.state().t }, a = f.game.absence(T0 + 8 * 3600000), after = { money: f.s.money, t: f.game.state().t, steel: f.s.steel }
  ok(f.name + ': eight hours away are counted once, the books balance', a.counted > 0 && a.counted <= 8 * 3600 && after.t - before.t === a.counted && !f.game.eco.audit().length && after.money >= 0, [a.counted, before, after, f.game.eco.audit()])
  const again = f.game.absence(T0 + 8 * 3600000), back = f.game.absence(T0 + 3600000), forth = f.game.absence(T0 + 8 * 3600000)
  ok(f.name + ': the same eight hours never count a second time, also with the clock set back', again.counted === 0 && back.counted === 0 && forth.counted === 0 && f.s.money === after.money && f.game.state().t === after.t, [again.counted, back.counted, forth.counted, f.s.money - after.money])
}

// 4. nothing for nothing: no time passes, so no command may add goods or money
const held = f => { const S = f.game.state(), sum = {}; for (const k in S.stores) for (const r in S.stores[k].qty) sum[r] = (sum[r] || 0) + S.stores[k].qty[r]; sum.money = f.s.money; sum['core.ore'] = f.s.ore; sum['core.steel'] = f.s.steel; return sum }
const more = (a, b) => Object.keys(b).filter(k => b[k] > (a[k] || 0))
for (const [biome, seed] of [['original', 0], ['arid', 2]]) {
  const f = begin(biome, seed); play(f, SP.PLAYERS.geschickt, 600, null)
  f.s.money += 5000          // money to try things with; not part of what is checked
  const eco = f.game.eco, run = (n, a, id) => eco.run(n, a, id)
  let h = held(f), ran = 0
  for (let i = 0; i < 30; i++) { const p = run('plan', { type: 'timber_house' }); if (!p.ok) break; const b = run('begin', { project: p.project }); run('reserve', { project: p.project }); run('release', { project: p.project }); if (b.ok) { run('pause', { project: p.project }); run('resume', { project: p.project }) } if (run('cancel', { project: p.project }).ok) ran++ }
  ok(f.name + ': planning, reserving, pausing and cancelling thirty times adds nothing', ran === 30 && !more(h, held(f)).length && !eco.audit().length, [ran, more(h, held(f)), h, held(f)])
  h = held(f); let orders = 0
  for (let i = 0; i < 20; i++) { const o = run('import', { res: 'logs', n: 10 }); if (!o.ok) break; orders++; run('cancel_import', { order: o.order }); run('cancel_import', { order: o.order }) }
  ok(f.name + ': ordering and cancelling costs money each time and brings no goods', orders === 20 && held(f).money === h.money - 20 * 10 && !more(h, held(f)).length, [orders, h.money - held(f).money, more(h, held(f))])
  h = held(f)
  const one = run('import', { res: 'wood', n: 10 }, 'same-id'), two = run('import', { res: 'wood', n: 10 }, 'same-id')
  ok(f.name + ': the same order sent twice is one order', one.ok && two.order === one.order && held(f).money === h.money - 70, [one, two, h.money - held(f).money])
  const view = eco.trade(), dear = view.goods.filter(g => !(g.sell < g.buy))
  ok(f.name + ': every traded good sells for less than it costs', view.goods.length === 3 && !dear.length, view.goods)
}

// 5. bad starts must not lock the game: no money at all, a slow player, one who spends everything at once
for (const [biome, seed] of WORLDS) {
  const f = begin(biome, seed); f.s.money = 0
  const t = play(f, SP.PLAYERS.passiv, 8 * 3600, steel)
  ok(f.name + ' (' + f.start + '): with an empty till and a player who looks every four minutes, steel still comes', t !== null, { money: f.s.money, village: village(f) })
  const g = begin(biome, seed), u = play(g, Object.assign({}, SP.PLAYERS.geschickt, { spend: true }), 8 * 3600, steel)
  ok(f.name + ' (' + f.start + '): spending all money at once does not lock the game', u !== null, { money: g.s.money, village: village(g) })
  console.log('  ' + f.name + ': slow with empty till ' + (t === null ? '-' : min(t)) + ' min, spender ' + (u === null ? '-' : min(u)) + ' min')
}
done()
