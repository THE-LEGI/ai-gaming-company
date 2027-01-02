// ALPHA 12 W5: the absent are missing from their household's workers exactly once, and come back.   node absence.cjs
'use strict'
const path = require('path'), V = path.join(__dirname, '../../..'), { fresh } = require(V + '/alpha10/tests/kit.cjs'), { stages, T0 } = require(V + '/alpha10/tests/stages.cjs')
const Ex = require('..'), Id = require('../../identity'), Su = require('../src/supplies.js'), Pe = require('../../settlements/src/people.js')
let pass = 0, all = 0; const t = (name, good, more) => { all++; if (good) pass++; else console.log('FAILED', name, JSON.stringify(more)) }
const eq = (name, a, b) => t(name, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b })
const [saved] = stages('alpine', 6, [7200])
const load = json => { const f = fresh(T0), r = f.game.load(json); if (!r.ok) throw new Error('load ' + JSON.stringify(r)); return f }
const f = load(JSON.parse(saved.text)), E = f.game.eco, town = e => e.state().ext.settlements.towns.t1, work = e => Pe.workforce(town(e)), busy = e => Object.values(e.state().ext.settlements.work.staff).reduce((a, b) => a + b, 0)
const first = town(E).households.find(h => h.workers >= 2), people = Id.create('w')
people.populate([{ key: first.id, size: 2, workers: 2, home: 'h' }])
const MAP = { areas: [{ id: 'h', x: 0, y: 0, terrain: 'meadow' }, { id: 't', x: 1, y: 0, terrain: 'meadow' }, { id: 'u', x: 0, y: 1, terrain: 'meadow' }], start: ['h'], home: 'h' }
const game = Ex.create('w', MAP, { people }), who = people.ids(), su = Su.make({ game, economy: E }), all0 = work(E), files = () => JSON.stringify(E.state()).includes('"away"')
eq('nobody away: the save is as before', files(), false)
t('one leaves: one worker less', su.start('t', [who[0]], { food: 1 }, 0).ok && work(E) === all0 - 1 && busy(E) <= work(E), { all0, now: work(E) })
su.sync(); su.sync(); su.advance(1)
eq('asked again: still one less', work(E), all0 - 1)
E.advance(30); eq('and it stays so while the village works', [work(E), E.audit()], [all0 - 1, []])
// save, load, reconnect
const kept = [JSON.parse(JSON.stringify(f.game.save())), game.save(), su.save()], g = load(kept[0]), again = Ex.load(kept[1], people)
const su2 = Su.make({ game: again.game, economy: g.game.eco, data: kept[2] })
eq('after loading: one less, not two', work(g.game.eco), all0 - 1)
su2.advance(30 * 86400)
eq('away for long (offline): back once the party is home', [work(g.game.eco), again.game.away()], [all0, []])
// recall
const g2 = load(JSON.parse(saved.text)), game2 = Ex.create('w', MAP, { people }), su3 = Su.make({ game: game2, economy: g2.game.eco }); su3.start('t', [who[0]], { food: 1 }, 0); game2.recall(game2.data.expeditions[0].id, 60); su3.advance(86400)
eq('called home early: back', work(g2.game.eco), all0)
// children
const kids = Id.create('k'); kids.populate([{ key: 'a', size: 2, workers: 2, home: 'h' }]); const hh = kids.data.households[kids.view(kids.ids()[0]).household].id; kids.addResident({ household: hh, age: 7 })
const [p1, p2, child] = kids.ids(), game3 = Ex.create('k', MAP, { people: kids }), plan = ids => game3.plan('t', ids, { food: 9 }, 0)
eq('both parents may not leave a child', [plan([p1, p2]).error, plan([p1]).ok, plan([child]).error], ['child_alone', true, 'not_of_age'])
game3.start('t', [p1], { food: 9 }, 0); eq('nor the second after the first', game3.plan('u', [p2], { food: 9 }, 0).error, 'child_alone')
// eating, the free way home, leftovers, reuse, time away
const g4 = load(JSON.parse(saved.text)), E4 = g4.game.eco, game4 = Ex.create('w', MAP, { people }), su4 = Su.make({ game: game4, economy: E4 }), eats = () => Pe.food(E4.state(), E4.catalog, town(E4)).eats, eats0 = eats()
su4.start('t', [who[0]], { food: 2 }, 0); eq('the absent do not eat at home', [Math.round((eats0 - eats()) * 100) / 100, Pe.present(town(E4)), Pe.people(town(E4))], [60 / 240, Pe.people(town(E4)) - 1, Pe.people(town(E4))])
const money4 = E4.state().purse.money || 0; eq('the way home costs nothing', [su4.recall(game4.data.expeditions[0].id, 60).ok, E4.state().purse.money || 0], [true, money4]); su4.advance(86400); eq('and everybody eats at home again', [eats(), work(E4)], [eats0, all0])
const kept4 = JSON.stringify(g4.game.save())
function away(pieces) { const h = load(JSON.parse(kept4)), e = h.game.eco, game = Ex.create('w', MAP, { people }), su = Su.make({ game, economy: e }), t0 = e.state().lastSeen, food = () => JSON.stringify(e.state().stores)
  su.start('t', [who[0]], { food: 2 }, 0); const back = game.data.expeditions[0], o = su.offline(0, 8 * 3600, t0 + 8 * 3600e3); let r = null, n = 0, atHome = null; while (!(r = o.step(pieces))) n++
  return { r, n, workers: work(e), expeditionHome: game.data.expeditions.every(x => x.phase === 'done'), state: JSON.stringify([e.state().stores, e.state().ext.settlements.towns.t1, e.state().purse, r.counted]), audit: e.audit() } }
const once = away(undefined), sliced = away(600)
eq('time away: the party is home, nobody is missing, the books add up', [once.expeditionHome, once.workers, once.audit], [true, all0, []])
t('in pieces of ten minutes the same result', sliced.n > 5 && sliced.state === once.state, { n: sliced.n })
// closed half way through a catch-up: nothing lost, nothing twice
{ const hours = 8 * 3600e3, whole = load(JSON.parse(kept4)), now = whole.game.eco.state().lastSeen + hours, a = whole.game.eco.absence(now)
  const half = load(JSON.parse(kept4)), c = half.game.eco.catching(now); for (let i = 0; i < 5; i++) c.step(600); half.game.eco.seen(now)
  const resumed = load(JSON.parse(JSON.stringify(half.game.save()))), b = resumed.game.eco.absence(now)
  eq('saved half way: the rest is counted once', [a.counted, 3000 + b.counted, resumed.game.eco.state().lastSeen === now], [7200, 7200, true])
  const busy = load(JSON.parse(kept4)).game.eco, d = busy.catching(now); d.step(60); const mid = busy.busy(); while (!d.stepFor(5)); eq('busy only until it is done', [mid, busy.busy(), d.progress()], [true, false, 1]) }
console.log('absence: ' + pass + '/' + all); process.exit(pass === all ? 0 : 1)
