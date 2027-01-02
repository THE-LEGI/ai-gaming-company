// ALPHA 12 I5: expeditions in the one game - real residents, real stores, one clock, one save.   node expedition.check.cjs
'use strict'
const K = require('./kit.cjs'), { ok, done, regionOf, G, alphaGame, libs } = K
const T = require('path').join(__dirname, '../../tools')
const Geo = require(T + '/world-expansion/src/geography.js')
const all = Object.assign({}, libs, { Geography: Geo, Exploration: require(T + '/exploration/src/exploration.js'), Supplies: require(T + '/exploration/src/supplies.js') })
const t0 = Date.parse('2027-01-02T08:00:00Z'), H = 3600000
const w = regionOf('original', 0)
const copy = v => JSON.parse(JSON.stringify(v))
const away = g => g.state().ext.settlements.towns.t1.households.reduce((n, h) => n + (h.away || 0), 0)
const tick = (g, at) => g.seen(at)
const later = (g, from, to) => { for (let at = from; at <= to; at += 60000) { g.advance(60); g.seen(at) } return to }          // a game that stays open
function begin() {
  const s = G.newState(t0), game = alphaGame(G, s, all)
  game.start({ record: w.record, region: copy(w.region), now: t0 })
  return { s, game, X: game.explore }
}
const reload = (b, at) => { const text = JSON.stringify(b.game.save()), s = copy(b.s), game = alphaGame(G, s, all), got = game.load(JSON.parse(text)); return { s, game, X: game.explore, got, text } }
const map = g => Geo.areas(w.ground, g.parcels())
const near = (X, n) => X.targets().filter(a => !a.needs.length).slice(0, n || 1)

// ---- opening the map of the one country
const b = begin()
ok('no expedition state before the map is asked for', b.X && !b.X.ready() && b.game.save().g10.expeditions === undefined)
ok('the map of the country opens', b.X.open(map(b.game)).ok && b.X.ready(), b.X.problem())
ok('places next to home can be explored', near(b.X, 3).length === 3)
const who = b.X.residents()
ok('grown residents of the village can be chosen', who.length >= 2 && who.every(p => p.name && p.age >= 18 && p.age < 65), who)

// ---- ALPHA 12 I6: which areas are known (the fog lies over the others)
const early = begin()
const own = early.game.parcels().filter(p => p.at && (p.owned || p.accessible)).map(p => Geo.of(p.at)), works = Geo.of([9.5, 6])
ok('before any expedition the works and the player\'s land are known', early.game.knownAreas().includes(works) && own.every(id => early.game.knownAreas().includes(id)), early.game.knownAreas())
ok('the rest of the country is not', early.game.knownAreas().length < Geo.areas(w.ground, early.game.parcels()).areas.length / 4, early.game.knownAreas().length)

// ---- setting out: real people, the village works without them
const target = near(b.X)[0], two = [who[0].id, who[1].id]
const plan = b.X.plan(target.id, two, false)
ok('a plan says how long it takes', plan.ok && plan.travel > 0 && plan.food > 0, plan)
const sent = b.X.start(target.id, two, false)
ok('the party sets out', sent.ok, sent)
ok('two people are missing at work', away(b.game) === 2, away(b.game))
ok('they cannot be sent twice', !b.X.residents().some(p => two.includes(p.id)))

// ---- saved and loaded in the middle of the way
const m = reload(b)
ok('a save on the way loads', m.got.ok && m.X.ready() && !m.X.problem(), m.X.problem())
ok('the same party is still out', m.X.expeditions().length === 1 && m.X.expeditions()[0].party.join() === two.join() && away(m.game) === 2)
ok('loading changes nothing that is saved', JSON.stringify(m.game.save().g10.expeditions) === JSON.stringify(JSON.parse(m.text).g10.expeditions))

// ---- coming home while the game is open
let at = later(m.game, t0, t0 + 6 * H)
ok('the party is home again', m.X.expeditions().length === 0 && away(m.game) === 0, m.X.expeditions())
ok('a report tells what they found', m.X.reports().length === 1 && m.X.reports()[0].names.length === 2 && m.X.reports()[0].outcome === 'explored', m.X.reports())
ok('the village is told once', m.X.notices().length === 1 && m.X.notices()[0].type !== 'decision')
m.X.acknowledge(m.X.notices()[0].n)
ok('read news stay read after loading', reload(m).X.notices().length === 0)
ok('the explored place is open ground now', m.X.view(target.id).state === 'accessible', m.X.view(target.id))
ok('and it is known from then on, a place nobody went to is not', m.game.knownAreas().includes(target.id) && !m.game.knownAreas().includes(m.X.targets()[m.X.targets().length - 1].id), [target.id, m.game.knownAreas()])

// ---- coming home while the game was closed: the same rules, counted once
const c = begin(); c.X.open(map(c.game))
const party = c.X.residents().slice(0, 2).map(p => p.id)
c.X.start(near(c.X)[0].id, party, false)
const saved = reload(c)
const report = saved.game.absence(t0 + 10 * H)
ok('time away is counted as before', report && report.away > 35000 && report.counted > 0, report)
ok('the party came home while away', saved.X.expeditions().length === 0 && away(saved.game) === 0 && saved.X.reports().length === 1)
const again = reload(saved); again.game.absence(t0 + 10 * H)
ok('nothing is counted twice', again.X.reports().length === 1 && again.X.notices().length === saved.X.notices().length)

// ---- supplies out of the real stores
const d = begin(); d.X.open(map(d.game))
const L = require(T + '/economy/src/ledger.js')
L.post(d.game.state(), 'test', 'vegetables', 60, 'in:test', 'store:' + (d.game.state().stores.warehouse ? 'warehouse' : 'yard'))
const S = () => d.game.state(), veg = () => d.game.view().res.vegetables.stock, moved = way => ((S().flow[way + ':expedition'] || {}).vegetables) || 0
const before = veg(), ids = d.X.residents().slice(0, 2).map(p => p.id), goal = near(d.X)[0]
const need = d.X.plan(goal.id, ids, true)
ok('provisions are offered when the stores have them', need.ok && need.stores === true, need)
const went = d.X.start(goal.id, ids, true)
ok('they leave the stores on departure', went.ok && moved('out') > 0 && veg() === before - moved('out'), [before, veg(), moved('out')])
d.game.seen(t0 + 60000)
ok('a party can be called home', d.X.recall(went.id).ok)
later(d.game, t0 + 60000, t0 + H)
ok('what was not eaten comes back without being collected by hand', d.X.expeditions().length === 0 && moved('in') >= moved('out') - 1 && moved('in') > 0, [moved('out'), moved('in')])

// ---- equipment is bought with the money of the game
const e = begin(); e.X.open(map(e.game)); e.s.money = 500
const money = () => e.game.view().money
const had = money()
ok('equipment costs money and belongs to the village', e.X.buy('rope').ok && money() === had - 20 && e.X.shelf().includes('rope'), [had, money()])

// ---- a fright: the party waits for a word; money is taken once, and only when it is there
let k = null, waiting = null
for (let i = 0; !waiting; i++) {
  k = begin(); k.X.open(map(k.game))
  const places = k.X.targets().filter(a => !a.needs.length); if (i >= places.length) break
  if (!k.X.start(places[i].id, k.X.residents().slice(0, 2).map(p => p.id), false).ok || !k.game.save().g10.expeditions.map.expeditions[0].fright) continue          // the course is fixed on departure
  for (let at = t0 + 60000; at <= t0 + 12 * H && !waiting; at += 60000) { k.game.advance(60); k.game.seen(at); const e = k.X.expeditions()[0]; if (!e) break; if (e.phase === 'waiting') waiting = { id: e.id, at } }
}
ok('a frightened party waits and asks', !!waiting && k.X.notices().some(n => n.type === 'decision') && k.X.options(waiting.id).map(o => o.id).includes('fund'), waiting)
k.s.money = 10
ok('without the money it is not sent on', k.X.decide(waiting.id, 'fund').error === 'no_money' && k.game.view().money === 10)
k.s.money = 500
ok('with it the money is taken once', k.X.decide(waiting.id, 'fund').ok && k.game.view().money === 440 && !k.X.decide(waiting.id, 'fund').ok && k.game.view().money === 440, k.game.view().money)
later(k.game, waiting.at, waiting.at + 16 * H)
ok('and they come home', k.X.expeditions().length === 0 && away(k.game) === 0 && k.X.reports()[0].funded === 60, [k.X.expeditions(), away(k.game), k.X.reports()])

// ---- the list of places says all that a journey there needs (a mountain: rope and warm clothes)
const aw = regionOf('alpine', 6), as = G.newState(t0), ag = alphaGame(G, as, all)
ag.start({ record: aw.record, region: copy(aw.region), now: t0 }); ag.explore.open(Geo.areas(aw.ground, ag.parcels()))
const peaks = ag.explore.targets().filter(a => a.terrain === 'mountain')
ok('a mountain in the list asks for rope and warm clothes', peaks.length > 0 && peaks.every(a => a.needs.includes('rope') && a.needs.includes('warm_clothes')), peaks)

// ---- a save from before, and one that cannot be read
const f = begin(), old = f.game.save()
const g = alphaGame(G, copy(f.s), all); g.load(copy(old))
ok('a game from before loads and can open the map', !g.explore.ready() && g.explore.open(map(g)).ok)
const bad = copy(b.game.save()); bad.g10.expeditions.map.schema = 99
const h = alphaGame(G, copy(b.s), all); h.load(copy(bad))
ok('unreadable expeditions are kept word for word', h.explore.problem() === 'newer_save' && !h.explore.ready() && JSON.stringify(h.save().g10.expeditions) === JSON.stringify(bad.g10.expeditions), h.explore.problem())

// ---- a new game forgets the old journeys
f.game.start({ record: w.record, region: copy(w.region), now: t0 })
ok('a new game has no journeys', !f.game.explore.ready())
done()
