// ALPHA 10G: the one game. GameCore keeps money, ore and steel; the economy of Alpha 10E.4 keeps everything else and owns the clock.
// No screen and no pictures here: ui.js shows it, world10.js draws what items() tells.
//   alphaGame(G, s, libs): s is the GameCore state object of the page, libs { Trade, Adapter, World }
function alphaGame(G, s, libs) {
  const { Trade, Adapter, World, Water } = libs
  // the generator's two classes of ground water: a priced well by its price, a well that came with the village by its depth in metres
  const deep = w => w.cost ? w.cost >= Water.WELL.deep.cost : w.depth > Water.DEPTH.shallow
  const LEVEL_SHARE = 0.3       // picture only: of one preparation time, levelling comes first and takes this part, then the digging
  const WORKS = ['forestry', 'sawmill', 'quarry', 'farm', 'fishing_hut'], LINES = ['bridge_wood', 'road_stone', 'rail', 'rail_bridge', 'iron_mine']
  const MODE = { working: 'running', no_input: 'shortage', no_room: 'blocked', paused: 'paused', no_workers: 'idle' }
  let eco = null, adapter = null, record = null, places = {}, revision = 0
  const state = () => eco && eco.state()
  const view = () => eco.view()

  function make(o) {
    adapter = Adapter.make(G, s)
    eco = Trade.make(Object.assign({ core: adapter }, o))
  }
  // which country: the record of the generator, null for the hand-made one
  const country = () => record
  const worldOf = rec => (World.identity(rec) || World.ORIGINAL).id

  // a new game in a new country
  function start(o) {
    record = o.record || null; places = {}; revision = 0
    make({ start: 'fresh', now: o.now })
    must(eco.run('world', { record }), 'world')
    const region = Object.assign({}, o.region, { world: worldOf(record) })
    must(eco.run('region_found', o.first === undefined ? { region } : { region, first: o.first && region.industry === 'wood' && region.food === 'farm' }), 'region')
    eco.seen(o.now)
  }
  // a game from before (Alpha 09A): everything of GameCore stays; the early works are added. What already stands gets a site of its own.
  function adopt(o) {
    record = o.record || null; places = {}; revision = 0
    make({ start: 'works', now: o.now })
    must(eco.run('world', { record }), 'world')
    const region = JSON.parse(JSON.stringify(o.region)); region.world = worldOf(record)
    for (const kind of ['wood', 'stone', 'farm']) {
      const of = region.sites.filter(q => q.kind === kind)
      if (of.length && !of.some(q => !q.develop)) Object.assign(of[0], { develop: 0, seconds: 0 })       // it stands already: nothing to prepare
    }
    const r = eco.run('region_attach', { region })
    eco.seen(o.now)
    return r.ok ? { ok: true } : { ok: false, reason: r.error }       // without sites the game stays as it was: fixed land, nothing moved
  }
  const must = (r, what) => { if (!r.ok) throw new Error('alpha10: ' + what + ' refused: ' + r.error) }

  // ---- the save: { economy: record of the economy, g10: { world, places } } inside the text of the game
  const save = () => ({ economy: JSON.parse(Trade.write(state(), ++revision)), g10: { schema: 1, world: record, places } })
  function load(raw) {
    if (!raw || !raw.economy) return { ok: false, reason: 'none' }
    const r = Trade.read(JSON.stringify(raw.economy))
    if (!r.ok) return { ok: false, reason: r.reason, problems: r.problems }
    const g10 = raw.g10 || {}
    record = g10.world || null; revision = r.revision || 0
    places = {}; for (const k in g10.places || {}) { const p = g10.places[k]; if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) places[k] = ['hill', 'pit'].includes(p[2]) ? [p[0], p[1], p[2]] : [p[0], p[1]] }
    make({ state: r.state })
    return { ok: true }
  }

  const GROUND = { wood: 'forestry', stone: 'quarry', farm: 'farm', fish: 'fishing_hut' }
  const reserves = () => { const E = state() && state().ext.settlements; return (E && E.region.parcels || []).filter(p => p.at && GROUND[p.kind]).map(p => ({ type: GROUND[p.kind], at: p.at.slice(), variant: p.kind === 'stone' ? p.variant || (p.method === 'quarry' ? 'hill' : 'pit') : undefined, levelled: !!p.levelled })) }

  // ---- what stands where, for the picture. spot(type, standing) finds a place for a village building that has none yet.
  function items(spot) {
    const S = state(), E = S.ext.settlements, parcels = E && E.region.parcels || [], V = view(), out = [], shown = new Set()
    const C = eco.catalog, projects = Object.fromEntries(V.projects.map(p => [p.id, p]))
    const parcelOf = (type, id) => parcels.find(p => p.works[type] === id)
    const place = (key, type, parcel, at) => {
      if (!places[key]) {
        const a = parcel && parcel.at || (at && typeof at === 'object' ? [at.x, at.y] : null)
        if (a) places[key] = [a[0], a[1]]
        else if (spot) { const q = spot(type, out); if (q) places[key] = q.variant ? [q.x, q.y, q.variant] : [q.x, q.y] }
      }
      return places[key] || null
    }
    // what has its place already (kept, or given by the land) comes first, so that a building that still needs one is never set onto it
    const later = [], push = (key, type, parcel, at, extra) => {
      if (!places[key] && !(parcel && parcel.at) && !(at && typeof at === 'object')) later.push([key, type, parcel, at, extra])
      else put(key, type, parcel, at, extra)
    }
    const put = (key, type, parcel, at, extra) => {
      const where = place(key, type, parcel, at); if (!where) return
      // a quarry is always one of the two real ones: what its ground was found to be, what its spot was checked for, else dug into level ground
      const ground = type === 'quarry' ? parcel && parcel.variant || where[2] || (parcel && parcel.method === 'quarry' ? 'hill' : 'pit') : undefined
      out.push(Object.assign({ key, type, at: [where[0], where[1]], variant: ground, levelled: !!(parcel && parcel.levelled), parcel: parcel && parcel.id, given: !!(parcel && parcel.at) }, extra))
    }
    const working = f => {
      const here = 'at.' + f.id, store = S.stores[here], def = C.FACILITIES[f.def], recipe = def && C.RECIPES[def.recipe]
      const fill = side => { if (!store || !recipe) return 0; const keys = Object.keys(recipe[side]).filter(r => def.limits[r]); return keys.length ? Math.min(1, keys.reduce((a, r) => a + (store.qty[r] || 0) / def.limits[r], 0) / keys.length) : 0 }
      const ships = Object.values(S.ships), stand = f.def === 'forestry' && S.stands[S.facilities[f.id].at]
      return { view: 'works', facility: f.id, mode: MODE[f.status] || 'idle', input: fill('in'), output: fill('out'), level: f.level, collect: ships.some(q => q.from === here), deliver: ships.some(q => q.to === here), stand: stand ? Math.min(1, (stand.qty.timber || 0) / C.STAND.most) : 1 }
    }
    // buildings of projects
    for (const p of V.projects) {
      if (p.status === 'gone' || LINES.includes(p.type)) continue
      const made = V.facilities.find(f => S.facilities[f.id].owner === p.id && WORKS.includes(f.def))
      const parcel = parcelOf(p.type, made ? made.id : p.id) || parcelOf(p.type, p.id)
      const at = S.projects[p.id].at
      if (p.status === 'done') { if (made) shown.add(made.id); push(p.id, p.type, parcel, at, made ? working(made) : { view: 'works', project: p.id }) }
      else push(p.id, p.type, parcel, at, { view: p.status === 'blueprint' ? 'plan' : 'site', project: p.id, progress: S.projects[p.id].work ? Math.min(1, S.projects[p.id].done / S.projects[p.id].work) : 0 })
    }
    // works that were there from the start
    for (const f of V.facilities) if (WORKS.includes(f.def) && !shown.has(f.id) && !S.facilities[f.id].owner) push(f.id, f.def, parcelOf(f.def, f.id), null, working(f))
    // wells, pits being dug, ground being levelled, planted forests
    for (const p of parcels) {
      const w = p.water
      if (w && w.source === 'well' && w.readyAt !== null) {
        const key = 'well:' + p.id
        if (!places[key] && spot) { const q = spot('well', out, { near: w.at.slice(), cls: deep(w) ? 'deep' : 'groundwater', reserve: reserves() }); if (q) places[key] = [q.x, q.y] }
        if (places[key]) out.push({ key, type: 'garden', view: 'well', at: [places[key][0], places[key][1]], depth: deep(w) ? 'deep' : 'shallow', progress: S.t >= w.readyAt ? 1 : Math.max(0, 1 - (w.readyAt - S.t) / (w.seconds || 1)) })
      }
      if (!p.develop || p.readyAt === null || !p.at) continue
      const done = Math.max(0, Math.min(1, 1 - (p.readyAt - S.t) / (p.seconds || 1)))
      if (p.kind === 'wood' && !Object.keys(p.works).length) out.push({ key: 'forest:' + p.id, type: 'forestry', view: 'forest', at: p.at.slice(), hours: Math.floor((S.t - (p.readyAt - p.seconds)) / 3600), irrigated: true, harvested: 0 })
      else if (p.kind === 'stone' && done < 1) {
        // digging is for a pit, levelling for uneven ground; a pit on uneven ground needs both, one after the other
        const pit = p.variant ? p.variant === 'pit' : p.method === 'pit', level = !!p.levelled && (!pit || done < LEVEL_SHARE)
        const item = { key: 'earth:' + p.id, type: 'quarry', at: p.at.slice(), variant: pit ? 'pit' : 'hill', levelled: !!p.levelled }
        if (level) out.push(Object.assign(item, { view: 'earth', work: 'level', progress: pit ? done / LEVEL_SHARE : done }))
        else if (pit) out.push(Object.assign(item, { view: 'earth', work: 'excavate', progress: p.levelled ? (done - LEVEL_SHARE) / (1 - LEVEL_SHARE) : done }))
        else out.push(Object.assign(item, { view: 'site', progress: done }))
      }
    }
    for (const q of later.splice(0)) put(...q)
    return out
  }
  const finished = type => !!eco && view().blueprints.some(b => b.type === type && b.finished)

  return {
    start, adopt, load, save, items, finished, country,
    get eco() { return eco }, get places() { return places },
    ready: () => !!eco,
    steelworks: () => finished('iron_mine'),
    advance: dt => eco.advance(dt), seen: now => eco.seen(now), absence: now => eco.absence(now),
    run: (name, args, id) => eco.run(name, args, id),
    view: () => eco && view(), trade: () => eco && eco.trade(), settlement: () => eco && eco.settlement(), parcels: () => { const E = state() && state().ext.settlements; return E && E.region.parcels || [] },
    deep, reserves,
    state, drop: () => { eco = null; adapter = null; record = null; places = {} }
  }
}
if (typeof module !== 'undefined') module.exports = alphaGame
