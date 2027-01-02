// ALPHA 12 I5: the expeditions (tools/exploration, 11B.1) inside the one game. Real residents (tools/identity), real stores and money (supplies.js),
// one clock (the world clock of clock.js) and one save. No screen: expeditionview.js shows it.
//   alphaExpeditions({ Exploration, Supplies, Geography, eco(), people(), now(), parcels() })     now(): whole seconds of the world clock
function alphaExpeditions(h) {
  let ex = null, su = null, kept = null, problem = null
  const drop = () => { ex = su = kept = problem = null }
  const at = () => Math.max(h.now(), ex.data.now)          // the expeditions' clock never goes back
  const none = { ok: false, error: 'not_ready' }
  const wrap = data => { su = h.Supplies.make({ game: ex, economy: h.eco(), data }) }
  // land that is the player's, or that a way leads to, needs no journey (the register of land decides, not the expeditions)
  function known() {
    for (const p of h.parcels()) {
      if (!p.at) continue
      const a = ex.data.areas[h.Geography.of(p.at)], state = p.owned ? 'owned' : p.accessible ? 'accessible' : null
      if (a && state && h.Exploration.STATES.indexOf(state) > h.Exploration.STATES.indexOf(a.state)) a.state = state
    }
  }
  // what a party brings back goes back into the stores without a tap
  function collect() { for (const e of ex.data.expeditions.slice()) if (e.phase === 'done' && e.owner === 'manual') su.collect(e.id) }
  const out = () => !!ex && ex.data.expeditions.length > 0

  // the map of the one country (world-expansion/src/geography.js), taken over once and then kept in the save
  function open(map, seed) {
    if (problem) return { ok: false, error: problem }
    if (ex) return { ok: true }
    if (!h.eco() || !h.people()) return none
    ex = h.Exploration.create(seed, map, { people: h.people() })
    known(); wrap(null)
    return { ok: true }
  }
  function load(raw) {
    drop()
    if (raw === undefined || raw === null) return
    const got = h.people() ? h.Exploration.load(raw.map, h.people()) : { ok: false, error: 'no_residents' }
    if (!got.ok) { kept = raw; problem = got.error; return }
    ex = got.game
    try { wrap(JSON.stringify(raw.supplies)) } catch (e) { ex = su = null; kept = raw; problem = 'damaged' }
  }
  const save = () => ex ? { schema: 1, map: JSON.parse(ex.save()), supplies: JSON.parse(su.save()) } : kept

  function advance() { if (!ex) return; known(); if (!out()) return; su.advance(at()); collect() }
  // time away: the village works short-handed until the second a party is home. null: nobody was out, count as without expeditions.
  function offline(realNow) {
    if (!out()) return null
    const c = su.offline(ex.data.now, at(), realNow); if (!c) return null
    const r = c.step(); collect()
    return r
  }

  // ---- what the screen shows
  const person = id => { const p = h.people().view(id); return { id, name: h.people().fullName(id), age: p.age } }
  function residents() {
    if (!ex) return []
    const gone = new Set(ex.away())
    return h.people().ids().filter(i => h.people().person(i).left === null && !gone.has(i)).map(person).filter(p => p.age >= 18 && p.age < 65)
  }
  // places one can set out to, the nearest first. What a journey there needs (land, way and season) is asked of the module for somebody who could go.
  function targets() {
    if (!ex) return []
    const now = at(), one = residents()
    let goer = null
    const needs = (a, id) => {
      for (const p of goer ? [goer] : one) { const q = ex.plan(id, [p.id], {}, now); if (q.ok) { goer = p; return q.needs } }
      return a.access.slice()          // nobody can go just now
    }
    const home = ex.data.areas[ex.data.home]
    return ex.targets().map(id => { const a = ex.data.areas[id]; return { id, x: a.x, y: a.y, terrain: a.terrain, distance: a.distance || Math.max(1, Math.abs(a.x - home.x) + Math.abs(a.y - home.y)), needs: needs(a, id) } })
      .sort((a, b) => a.distance - b.distance || (a.id < b.id ? -1 : 1))
  }
  const expeditions = () => !ex ? [] : ex.expeditions().map(e => { const q = ex.data.areas[e.area]; return Object.assign(e, { terrain: q.state === 'unknown' ? null : q.terrain, names: e.party.map(i => h.people().fullName(i)), since: Math.max(0, h.now() - e.left) }) })
  const reports = n => !ex ? [] : ex.data.history.slice(-(n || 5)).reverse().map(r => Object.assign({}, r, { names: r.party.map(i => h.people().fullName(i)), terrain: ex.data.areas[r.area].terrain }))

  // ---- what the player does
  const act = f => (...a) => ex ? f(...a) : none
  // withFood false: nothing from the stores, they gather on the way (longer)
  const plan = act((area, ids, withFood) => {
    const q = su.plan(area, ids, at()); if (!q.ok || withFood !== false) return q
    const bare = ex.plan(area, ids, { food: 0, items: q.items }, at())
    return Object.assign({}, q, { travel: bare.travel, search: bare.search, forage: bare.forage })
  })
  const start = act((area, ids, withFood) => su.start(area, ids, withFood === false ? { food: 0 } : undefined, at()))
  const buy = act(item => su.buy(item))
  const decide = act((id, choice) => { const r = su.decide(id, choice, at()); collect(); return r })
  const recall = act(id => su.recall(id, at()))
  const acknowledge = act(n => ex.acknowledge(n))

  // ALPHA 12 I6: the areas that are known - the works, land that is the player's or that a way leads to, and what expeditions have seen. The fog over the
  // picture (veil10.js) asks this; before the map is opened the register of land alone says it.
  function knownAreas() {
    const ids = new Set([h.Geography.of([9.5, 6])])
    for (const p of h.parcels()) if (p.at && (p.owned || p.accessible)) ids.add(h.Geography.of(p.at))
    if (ex) for (const a of Object.values(ex.data.areas)) if (a.state !== 'unknown') ids.add(a.id)
    return [...ids].sort()
  }

  return {
    knownAreas, drop, load, save, open, advance, offline, out, residents, targets, expeditions, reports, plan, start, buy, decide, recall, acknowledge,
    ready: () => !!ex, problem: () => problem,
    view: id => ex && ex.view(id), options: id => ex ? ex.options(id) : [], notices: () => ex ? ex.notices() : [],
    shelf: () => su ? su.shelf() : [], prices: () => h.Supplies.PRICES, home: () => ex && ex.data.areas[ex.data.home]
  }
}
if (typeof module !== 'undefined') module.exports = alphaExpeditions
