// ALPHA 12 W4: supplies against the real economy.   node supplies.cjs
'use strict'
const path = require('path'), V = path.join(__dirname, '../../..'), { fresh, G } = require(V + '/alpha10/tests/kit.cjs'), { stages, T0 } = require(V + '/alpha10/tests/stages.cjs')
const Ex = require('..'), Id = require('../../identity'), Su = require('../src/supplies.js')
let pass = 0, all = 0; const t = (name, good, more) => { all++; if (good) pass++; else console.log('FAILED', name, JSON.stringify(more)) }
const eq = (name, a, b) => t(name, JSON.stringify(a) === JSON.stringify(b), { got: a, want: b })
const [saved] = stages('alpine', 6, [7200])
const L = require('../../economy/src/ledger.js'); let last = null
function village() { const f = last = fresh(T0); if (!f.game.load(JSON.parse(saved.text)).ok) throw new Error('save'); const E = f.game.eco; if (!E.core) L.post(E.state(), 'start', 'money', 200, 'in:start', 'money'); else E.core.earn(200, 'test'); return E }
const food = E => { const S = E.state(), o = {}; for (const id in S.stores) for (const r in S.stores[id].qty) if (E.catalog.RESOURCES[r].food && S.stores[id].qty[r]) o[r] = (o[r] || 0) + S.stores[id].qty[r]; return o }
const portions = E => Object.entries(food(E)).reduce((n, [r, k]) => n + k * E.catalog.RESOURCES[r].food, 0)
function world(terrain, E) { const people = Id.create('w'); people.populate([{ key: 'one', size: 6, workers: 6, home: 'h' }]); const game = Ex.create('w', { areas: [{ id: 'h', x: 0, y: 0, terrain: 'meadow' }, { id: 't', x: 1, y: 0, terrain }], start: ['h'], home: 'h' }, { people }); return { people, game, who: people.ids(), su: Su.make({ game, economy: E }) } }
const money = E => E.core ? E.core.money() : E.state().purse.money || 0
const home = (game, now) => { while (game.data.expeditions.some(e => e.phase !== 'done')) game.advance(now += 43200); return now }

let E = village(), w = world('marsh', E)
const before = { food: portions(E), money: money(E) }
t('the village has food and money to test with', before.food > 20 && before.money >= Su.PRICES.boots, before)
const q = w.su.plan('t', w.who.slice(0, 2), 0)
eq('what is missing can be bought, with its price', q.buy, [{ item: 'boots', price: 30 }])
eq('bought once: a repeated command takes no money', [w.su.buy('boots', 'k1').cost, w.su.buy('boots', 'k1').already, before.money - money(E), w.su.shelf()], [30, true, 30, ['boots']])
const s = w.su.start('t', w.who.slice(0, 2), {}, 0), taken = before.food - portions(E)
t('the rations leave the stores, once', s.ok && taken >= s.plan.food && taken < s.plan.food + 3 && w.su.shelf().length === 0, { s, taken })
eq('a second tap takes nothing', [w.su.start('t', w.who.slice(0, 2), {}, 0).ok, before.food - portions(E)], [false, taken])
eq('the books still add up', E.audit(), [])
home(w.game, 0); const id = w.game.data.history[0].id, got = w.su.collect(id)
t('leftovers and equipment come back once', got.ok && w.su.shelf().join() === 'boots' && w.su.collect(id).ok === false && portions(E) === before.food - taken + got.food, { got, now: portions(E), before: before.food, taken })
eq('the books still add up after the return', E.audit(), [])
const again = fresh(T0).game.load(JSON.parse(JSON.stringify(last.game.save())))
t('the game save with these bookings loads again', again.ok === true, again)

E = village(); w = world('meadow', E); const all0 = portions(E)
eq('no more food than the village can spare', [w.su.start('t', [w.who[0]], { food: 100000 }, 0).error, portions(E)], ['not_enough_food', all0])
eq('a deposit needs stock', w.su.cozyOrder({ party: [w.who[0]], food: 0, items: ['rope'] }, 0).error, 'not_in_stock')
w.game.setMode('cozy'); const r = w.su.cozyOrder({ key: 'c1', party: [w.who[0]], food: 6, items: [] }, 0), dep = all0 - portions(E); w.su.cozyOrder({ key: 'c1', party: [w.who[0]], food: 6, items: [] }, 0)
t('a deposit is taken once', r.ok && dep >= 6 && all0 - portions(E) === dep, { r, dep })
home(w.game, 0); w.su.cozyOrder(null, w.game.data.now); for (const e of w.game.data.expeditions.slice()) w.su.collect(e.id)
t('ending the order gives the rest back', all0 - portions(E) >= 0 && all0 - portions(E) < dep, { left: all0 - portions(E), dep })
eq('books', E.audit(), [])
const winter = world('forest', village()); let day = 0; const C = require('../../identity/src/calendar.js'); while (C.season(day) !== 'winter') day++
const at = day * C.MINUTES_PER_DAY * 60
eq('in winter the forest asks for warm clothes', [winter.game.needed(0), winter.game.needed(at)], [[], ['warm_clothes']])
// equipment comes back also when they turn back, and is used again without wear
const u = world('marsh', village()); u.su.buy('boots'); for (let i = 0; i < 3; i++) { const t0 = i * 10 * 86400, r = u.su.start('t', [u.who[0]], { food: 1 }, t0); if (!r.ok) break; u.su.recall(r.id, t0 + 60); u.su.advance(t0 + 86400); u.su.collect(r.id) }
eq('three journeys with one pair of boots', u.su.shelf(), ['boots'])
console.log('supplies: ' + pass + '/' + all); process.exit(pass === all ? 0 : 1)
