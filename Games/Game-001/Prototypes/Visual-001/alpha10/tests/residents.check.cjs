// ALPHA 11D: residents and households in the one game, their save, the world clock beside the economy. node tests/residents.check.cjs
'use strict'
const { G, regionOf, ok, done, fresh, spot } = require('./kit.cjs')
const { stages, T0 } = require('./stages.cjs')
const copy = v => JSON.parse(JSON.stringify(v))
const MIN = 60000, HOUR = 3600000, REAL_DAY = 86400000

// every household of the village has exactly its people, and enough adults of working age; nothing in the registry contradicts itself
function consistent(game) {
  const R = game.residents(), homes = game.households(), bad = []
  for (const h of homes) {
    const m = h.members.map(id => R.view(id))
    if (m.length !== h.size) bad.push(h.id + ': ' + m.length + ' of ' + h.size)
    if (m.filter(p => p.age >= 18 && p.age < 65).length < h.workers) bad.push(h.id + ': workers')
    if (m.some(p => p.home !== h.home || p.left !== null)) bad.push(h.id + ': home')
  }
  if (homes.reduce((n, h) => n + h.size, 0) !== game.settlement().people) bad.push('people')
  return bad.concat(R.check())
}
const who = game => game.households().map(h => [h.id, h.home, h.members.map(id => { const p = game.residents().view(id); return [id, p.name, p.age, p.partner, p.parents, p.birthDate] })])

// ---- a new game
for (const [biome, seed] of [['original', 0], ['arid', 2]]) {
  const name = biome + ' ' + seed, w = regionOf(biome, seed), { s, game } = fresh(T0)
  game.start({ record: w.record, region: w.region, first: true, now: T0 }); game.items(spot())
  ok(name + ': every person of the new village is a resident with a name', consistent(game).length === 0 && game.residents().ids().length === game.settlement().people && game.residents().ids().every(i => /\S \S/.test(game.residents().view(i).name)), consistent(game))
  ok(name + ': the calendar begins in spring', game.calendar().season === 'spring' && game.calendar().day === 0, game.calendar())
  const saved = game.save()
  ok(name + ': residents and clock are kept in the save', typeof saved.g10.identity === 'string' && saved.g10.clock.founded === T0, Object.keys(saved.g10))
  const again = fresh(T0); Object.assign(again.s, copy(s))
  ok(name + ': after loading the same people live in the same households', again.game.load(copy(saved)).ok && (again.game.seen(T0), JSON.stringify(who(again.game)) === JSON.stringify(who(game))))
}

// ---- a village that grows: the reference player of the economy, looked at after one minute and after 2 hours
const [early, late] = stages('alpine', 6, [60, 7200])
const open = (stage, now, raw = JSON.parse(stage.text)) => {
  const f = fresh(now); Object.assign(f.s, JSON.parse(stage.text))
  const r = f.game.load({ economy: raw.economy, g10: raw.g10 }); return Object.assign(f, { r, raw })
}
const a = open(early, T0), b = open(late, T0)
a.game.seen(T0); b.game.seen(T0)
ok('a grown village is consistent: ' + a.game.settlement().people + ' and ' + b.game.settlement().people + ' people', consistent(a.game).length === 0 && consistent(b.game).length === 0 && b.game.settlement().people > a.game.settlement().people, [consistent(a.game), consistent(b.game)])
const first = JSON.stringify(who(a.game).flatMap(h => h[2]).map(p => [p[0], p[1]]))
const later = who(b.game).flatMap(h => h[2]).map(p => [p[0], p[1]])
ok('who lived there early still lives there later, under the same name', JSON.stringify(later.slice(0, a.game.residents().ids().length)) === first, [first, later.slice(0, 12)])
const text = JSON.parse(late.text)
ok('the save stays far below the limit of the store (' + late.text.length + ' characters)', late.text.length < 100000, late.text.length)
ok('a built place is remembered by those who were there', b.game.residents().ids().some(i => b.game.residents().memories(i).some(m => m.type === 'built')), b.game.residents().memories(b.game.residents().ids()[0]))

// ---- a save of Alpha 10G: no residents, no clock
const old = copy(text); delete old.g10.identity; delete old.g10.clock
const m = open(late, T0, old)
const economy = JSON.stringify(m.game.state())
m.game.seen(T0)
ok('a game from before gets residents for everybody, its economy is untouched', m.r.ok && consistent(m.game).length === 0 && JSON.stringify(m.game.state()) === economy, consistent(m.game))
ok('its calendar is as old as it was played', m.game.clock().founded === T0 - m.game.state().t * 1000 && m.game.calendar().season === 'spring', [m.game.clock(), m.game.state().t])
const m2 = open(late, T0 + HOUR, copy(Object.assign(copy(old), { g10: m.game.save().g10 }))); m2.game.seen(T0 + HOUR)
ok('and they are the same people the next time', JSON.stringify(who(m2.game)) === JSON.stringify(who(m.game)))

// ---- a part that cannot be read is kept as it is
const broken = copy(text); broken.g10.identity = '{"schema":2,'
const x = open(late, T0, broken); x.game.seen(T0); x.game.advance(60)
ok('unreadable residents are reported, kept word for word and never made anew', x.r.ok && x.game.residents() === null && x.game.residentsProblem() === 'damaged' && x.game.save().g10.identity === broken.g10.identity, [x.game.residentsProblem()])
const newer = copy(text); newer.g10.identity = '{"schema":9}'
const y = open(late, T0, newer); y.game.seen(T0)
ok('so are residents of a newer version', y.game.residentsProblem() === 'newer_save' && y.game.save().g10.identity === newer.g10.identity)

// ---- time away: the calendar follows real time, the economy keeps its limit, nobody ages
const o = open(late, T0); o.game.seen(T0)
const before = who(o.game), ids = o.game.residents().ids().length, day = o.game.calendar().day, t = o.game.state().t
const away = o.game.absence(T0 + 3 * REAL_DAY)
ok('three days away: ' + (o.game.calendar().day - day) + ' game days pass, the economy counts ' + away.counted / 3600 + ' h', o.game.calendar().day - day >= 23 && o.game.calendar().day - day <= 24 && away.counted <= 8 * 3600 && o.game.state().t - t === away.counted, [day, o.game.calendar().day, away])
const ages = w => w.flatMap(h => h[2]).map(p => [p[0], p[2]])
ok('nobody ages and nobody dies in three days or sixty', (o.game.absence(T0 + 60 * REAL_DAY), JSON.stringify(ages(who(o.game)).slice(0, ids)) === JSON.stringify(ages(before)) && consistent(o.game).length === 0 && !o.game.residents().rules().aging && !o.game.residents().rules().death), consistent(o.game))
ok('the books still balance', o.game.eco.audit().length === 0, o.game.eco.audit())
done()
