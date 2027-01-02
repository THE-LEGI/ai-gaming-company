// ALPHA 10G, inside the world page: the wide country of Alpha 10E and the player's buildings in it. Nothing here keeps money, goods or
// time of the game: the page around tells what stands where and in which state (items), this file finds places and draws.
//   item: { key, type, at: [x, y] (middle of the plot), variant, levelled, view: 'works' | 'site' | 'plan' | 'forest' | 'well' | 'earth',
//           progress 0..1, mode, input, output 0..1, collect, deliver, level, hours, harvested, irrigated, depth: 'shallow' | 'deep' }
(() => {
  'use strict'
  const W = window
  const identity = record => (W.EFEcoWorld.identity(record) || W.EFEcoWorld.ORIGINAL).id
  const footprints = () => W.EF10_FOOTPRINTS
  const EFFECTS = { forestry: 'forestry', sawmill: 'sawmill', quarry: 'quarry' }
  // ALPHA 12 I4: the buildings of the village have the drawings of tools/village-art (village10.js says which, or which substitute)
  // the water of the drawn land, for a building saved before places knew their shore: the river flows, the other water stands
  const drawnWater = site => (x, y) => site.inRiver && site.inRiver(x, y, 0) ? 'flowing' : site.land && site.land.inWater && site.land.inWater(x, y, 0) ? 'still' : null
  const onBank = (site, at, axis, shore) => !W.EFVillage.check(W.EFVillage.object('fishing_hut', { id: 'probe', x: at[0], y: at[1], axis, state: { shore } }), { water: drawnWater(site) }).length
  const drawing = (site, it) => W.EF11Village.of(it, { shore: (type, at, axis, variant) => variant ? onBank(site, at, axis, variant) : W.EFWorldSites.shoreCheck(type, at, axis, { water: drawnWater(site) }).ok })
  const OLD_WORKS = [-1, -1.5, 19.5, 11.8]      // the ground of the steelworks
  let items = [], shape = '', mine = [], cache = null, land = null, region = null, onPick = null, speed = 1

  // ---- sizes, read from the same tables the placement uses
  const size = type => { const TY = W.EFWorldFootprints.table(footprints()), f = TY[type]
    if (f && f.real) return [f.box[0], f.box[1], f.box[2]]
    const s = W.EFWorldFootprints.size(type, W.EF10_CATALOG, 'x', TY); return s ? [s.box[2] - s.box[0], s.box[3] - s.box[1], s.h] : [2.4, 2, 2] }
  // a building on a shore (10G.3) is as large as its hut, jetty and wheel together
  const shoreParts = it => W.EF11Shore.parts(it.type, it.at, it.axis, W.EFWorldSites)
  const bound = rects => rects.reduce((b, r) => r ? [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])] : b, [1e9, 1e9, -1e9, -1e9])
  const rect = it => { if (it.axis) { const p = shoreParts(it), h = it.axis === 'dry' && it.type !== 'fishing_hut' ? 0 : W.EFWorldSites.SHORE[it.type].size / 2
      return bound([p.hut, p.deck, p.wheel, h ? [it.at[0] - h, it.at[1] - h, it.at[0] + h, it.at[1] + h] : null]) }
    const [w, d] = it.view === 'well' ? [1.2, 1.2] : size(it.type); return [it.at[0] - w / 2, it.at[1] - d / 2, it.at[0] + w / 2, it.at[1] + d / 2] }
  // the ground a thing needs free: a quarry its whole variant ground, the drawn works their lanes before and behind
  const cleared = it => { const r = rect(it)
    if (it.type === 'quarry' && it.variant) { const v = footprints().quarryVariants.find(q => q.variant === it.variant); if (v) return [r[0] + v.ground[0] - 1.6, r[1] + v.ground[1], r[0] + v.ground[2] + 2.5, r[1] + v.ground[3]] }
    return EFFECTS[it.type] ? [r[0] - 1.6, r[1] - 0.2, r[2] + 2.5, r[3] + 0.3] : [r[0] - 0.4, r[1] - 0.4, r[2] + 0.4, r[3] + 0.4] }

  // ---- one object per item for the landscape
  const groundAt = (site, r) => { let z = 1e9; for (const x of [r[0], (r[0] + r[2]) / 2, r[2]]) for (const y of [r[1], (r[1] + r[3]) / 2, r[3]]) z = Math.min(z, site.height(x, y)); return Math.max(0, z) }
  let look = 'alpine'       // the clothes of the country: its biome, the hand-made country is the alpine one
  function object(site, it) {
    const r = rect(it), z = groundAt(site, r), region = look, id = it.key, box = { x: r[0], y: r[1], w: r[2] - r[0], d: r[3] - r[1], h: size(it.type)[2] }
    if (it.view === 'works' && EFFECTS[it.type]) return W.EFEI.object(it.type, { x: r[0], y: r[1], z, id, stage: stageOf(it), region, variant: it.variant || undefined, access: false })
    if (it.view === 'well') return W.EFEnvAssets.object(it.depth === 'deep' ? 'deepwell' : 'well', { id, x: it.at[0], y: it.at[1], z: groundAt(site, [it.at[0], it.at[1], it.at[0], it.at[1]]), region, state: { progress: it.progress } })
    if (it.view === 'forest') return W.EFEnvAssets.object('forest', { id, x: r[0], y: r[1], z, w: box.w, d: box.d, region, state: { hours: it.hours || 0, harvested: it.harvested || 0, irrigated: !!it.irrigated } })
    if (it.view === 'earth') return W.EFEnvAssets.object('earthwork', { id, x: r[0], y: r[1], z, w: box.w, d: box.d, region, state: { kind: it.work || 'level', progress: it.progress, active: it.progress < 1 } })
    const v = drawing(site, it)
    // the drawing seats itself on what is left of a slope (stone course, village art G5.1); more than that is levelled (levelled() below)
    if (v && v.draw) { const o = W.EFVillage.object(v.draw, { id, x: it.at[0], y: it.at[1], z, axis: v.axis, region, state: Object.assign(state(it), v.shore ? { shore: v.shore } : {}) }); W.EFVillage.seat(o, site.height); return o }
    if (it.axis || v) { const p = shoreParts(Object.assign({}, it, { axis: 'dry' })), b = { x: p.hut[0], y: p.hut[1], w: p.hut[2] - p.hut[0], d: p.hut[3] - p.hut[1] }, zz = groundAt(site, p.hut)
      if (it.view !== 'works') return { type: 'ef10_site', x: b.x, y: b.y, z: zz, id, ef: { w: b.w, d: b.d, h: 1.2, progress: it.view === 'plan' ? -1 : it.progress || 0 } }
      return { type: 'ef10_shore', x: b.x, y: b.y, z: zz, id, ef: { w: b.w, d: b.d, h: 1.6, progress: 1, hut: p.hut, deck: null, wheel: null } } }
    return { type: 'ef10_site', x: box.x, y: box.y, z, id, ef: { w: box.w, d: box.d, h: box.h, progress: it.view === 'plan' ? -1 : it.progress || 0 } }
  }
  const calm = () => !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const state = it => ({ occupied: it.occupied, active: !it.mode || it.mode === 'running', reducedMotion: calm() })
  const stageOf = it => Math.max(1, Math.min(3, 1 + Math.floor((it.level || 0) / 2)))

  // ---- what changes without building the view anew
  function update(o, it) {
    if (o.ei) { o.ei.mode = it.mode || 'running'; o.ei.stock = { input: it.input || 0, output: it.output || 0 }; o.ei.orders = { collect: !!it.collect, deliver: !!it.deliver }; o.ei.stand = it.stand === undefined ? 1 : it.stand }
    else if (o.env && o.type.startsWith('vl_')) Object.assign(o.env, state(it))
    else if (o.env) Object.assign(o.env, it.view === 'forest' ? { hours: it.hours || 0, harvested: it.harvested || 0 } : it.view === 'earth' ? { progress: it.progress, kind: it.work } : { progress: it.progress })
    else if (o.ef) o.ef.progress = it.view === 'plan' ? -1 : it.view === 'site' ? it.progress || 0 : 1
  }
  // which buildings stand how and where; the order in which the game tells them does not matter
  const shapeOf = list => list.map(i => [i.key, i.type, i.view, i.at.map(v => v.toFixed(1)).join(','), i.variant || '', i.axis || '', i.view === 'works' ? stageOf(i) : '', i.depth || ''].join(':')).sort().join(';')

  // ---- the wide country, with the buildings in it
  function widen(plan, record) {
    const world = identity(record)
    if (!cache || cache.plan !== plan || cache.world !== world) cache = { plan, world, land: W.EFWorldExpansion.expand(plan, { world, factor: 2 }) }
    return cache.land
  }
  // ---- the nature of the 10F studies: mixed ages with larger mature trees (vegetation B), undergrowth, no growth in fields or in the wire (audit
  // rules), more flower meadows by the works. A grown tree is held back where it would cover a building or the water.
  const MEADOWS = [[0.5, 15.5, 2.6, 1.6], [27.5, 20.5, 2.8, 1.7], [1.5, 21.5, 2.2, 1.4]]
  function grown(base, boxes) {
    const L = base.land || {}, keep = [OLD_WORKS, ...boxes]
    for (const q of L.objects || []) if (['house', 'church', 'barn', 'cabin', 'windmill'].includes(q.type)) keep.push([q.x - 1.2, q.y - 1.2, q.x + 1.2, q.y + 1.2])
    const water = (x, y) => !!(L.inWater && L.inWater(x, y, 0))
    const open = (x, y) => !(L.blocked && L.blocked(x, y)) && base.roadDist(x, y) > 0.5 && !water(x, y) && !W.VSVegetation.hidden(keep, x, y, 0.6) && !keep.some(k => x > k[0] && x < k[2] && y > k[1] && y < k[3])
    const v = W.VSVegetation.vary('B', { trees: base.trees, shrubs: base.shrubs || [], keep, free: open, height: base.height, water })
    const poles = (base.props && base.props.powerPoles) || [], allowed = list => W.VSRules.keepGreen(list, base.fields || [], poles, base.height)
    return { trees: allowed(v.trees), shrubs: allowed(v.shrubs) }
  }
  // levelled ground: one height over the whole ground of a quarry that was (or is being) set onto uneven land; nothing else changes
  const groundOf = it => { const v = it.type === 'quarry' && footprints().quarryVariants.find(q => q.variant === it.variant), r = rect(it)
    return v ? [r[0] + v.ground[0], r[1] + v.ground[1], r[0] + v.ground[2], r[1] + v.ground[3]] : r }
  // A building on a slope gets a pad (10G.1): one height under its footprint, so that no side of it hangs or is buried; a road keeps its own height.
  const span = (h, r) => { const z = [r[0], (r[0] + r[2]) / 2, r[2]].flatMap(x => [r[1], (r[1] + r[3]) / 2, r[3]].map(y => h(x, y))); return Math.max(...z) - Math.min(...z) }
  function levelled(base) {
    const pad = (b, road) => { const z = Math.max(0, base.height((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)); return [Math.floor(b[0]), Math.floor(b[1]), Math.ceil(b[2]), Math.ceil(b[3]), z, road] }
    const flat = items.filter(i => i.levelled).map(i => pad(groundOf(i), false))
    for (const i of items) if (!i.levelled && !i.axis && i.type !== 'quarry' && (i.view === 'works' || i.view === 'site' || i.view === 'plan') && span(base.height, rect(i)) > (W.EF11Village.TYPES.includes(i.type) ? 0.15 : 0.3)) flat.push(pad(rect(i), true))
    if (!flat.length) return base
    return Object.assign({}, base, { height: (x, y) => { const f = flat.find(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]); return f && !(f[5] && base.roadDist(x, y) <= 0) ? f[4] : base.height(x, y) } })
  }
  function site(plan, record) {
    look = ({ alpine: 'alpine', arid: 'arid', lowland: 'lowland' })[record && record.biome] || 'alpine'
    const X = widen(plan, record), base = levelled(X.site), boxes = items.map(cleared), free = (x, y, m) => !boxes.some(b => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m)
    mine = items.map(it => { const o = object(base, it); o.efKey = it.key; update(o, it); return o })
    const green = (W.efLocalCountry || ((slot, key, make) => make()))('green' + (items.length ? 1 : 0), JSON.stringify([identity(record), record, plan.seed, plan.biome.name, !!plan.regional,
      items.map((i, n) => JSON.stringify([boxes[n], i.type, i.view, i.variant, i.levelled, i.at])).sort()]), () => grown(base, boxes), v => Array.isArray(v.trees) && Array.isArray(v.shrubs)), out = Object.assign({}, base, { trees: green.trees.filter(t => free(t.x, t.y, 0.6)) }), all = Object.assign({}, base, { shrubs: green.shrubs })
    for (const k of ['shrubs', 'rocks', 'tufts', 'flowers']) if (Array.isArray(base[k])) out[k] = all[k].filter(t => free(t.x === undefined ? t[0] : t.x, t.y === undefined ? t[1] : t.y, 0.2))
    if (base.land) out.land = Object.assign({}, base.land, { objects: base.land.objects.filter(o => o.x === undefined || o.y === undefined || free(o.x, o.y, 0.1)).concat(mine) })
    if (base.land && base.land.meadows) out.land.meadows = base.land.meadows.concat(MEADOWS.filter(m => free(m[0], m[1], 1.5)))
    land = out
    return out
  }
  let builds = 0
  function rebuild() {
    const E = W.EFWorldPage
    if (!E || !E.R || !E.R.land) return
    builds++      // the whole ground is drawn anew: counted, so that a test can tell when it happens for nothing
    E.R.setSite(site(E.site, E.landscape && E.landscape.record)); E.cam.region = E.R.land.region(); E.R.setCam(E.cam.get(), E.cam.target()); E.still()
  }
  function set(list, pace) {
    speed = pace === undefined ? speed : pace
    if (!Array.isArray(list)) return
    items = list
    const next = shapeOf(items)
    if (next !== shape) { shape = next; rebuild(); return }
    const by = new Map(list.map(i => [i.key, i]))
    for (const o of mine) { const it = by.get(o.efKey); if (it) update(o, it) }
  }

  // ---- places. The region of the country (Alpha 10E.4) is worked out once for a new game; a later building gets a free spot once and keeps it.
  function settled() {
    const E = W.EFWorldPage, plan = E.site, record = E.landscape && E.landscape.record || null, world = identity(record)
    if (!region || region.world !== world) {
      const X = W.EFWidened.widen({ site: plan, record, areas: W.EFProcGen.factory().factory.areas, catalog: W.EF10_CATALOG, footprints: footprints(), factor: 2 })
      region = { world, X }
    }
    return region
  }
  // ALPHA 12 I5: fishing land stays where a new hut can get to water (shore.js, region.patch.json)
  W.EF10_REACHES = (q, wide, sites) => W.EF11Shore.reaches(q, wide, sites, W.EFWorldGround)
  function regionOf(biome) { const q = settled(); if (!q.region) q.region = q.X.region(biome); return q.region }
  // a free place for a building of the village: the plot it is meant for first, standing buildings of the player are kept, and so is the ground of
  // works that may still come (about.reserve). A well: alphaWellSpot, over ground water of its class (about.near, about.cls).
  const MANY = 12      // places looked at on one plot: the search sets them one beside the other, what is taken already is sorted out here
  function spot(type, standing, about) {
    // a fishing hut or a water mill: first the place as for any building (a fishing ground is given), then the shore next to it (10G.3)
    if (W.EF11Shore.TYPES.includes(type) && !(about && about.plain)) {
      const given = about && about.near, first = given ? { x: given[0], y: given[1] } : spot(type, standing, Object.assign({}, about, { plain: true }))
      if (!first) return null
      const things = (standing || []).map(r => ({ box: rect(r) }))
      return Object.assign({}, first, W.EF11Shore.place(type, [first.x, first.y], { ground: settled().X.wide.ground, things, sites: W.EFWorldSites, gr: W.EFWorldGround, owner: settled().X.wide.found.owner }))
    }
    const q = settled(), reserve = (about && about.reserve || []).map(r => cleared(Object.assign({ view: 'works' }, r))), taken = (standing || []).map(cleared)
    if (type === 'well') {
      if (!q.resources) q.resources = W.EFWorldResources.find(q.X.wide.ground)
      const at = alphaWellSpot({ ground: q.X.wide.ground, api: W.EFWorldGround, resources: q.resources, near: about.near, cls: about.cls, taken: [OLD_WORKS, ...taken, ...reserve] })
      return at && { x: at[0], y: at[1] }
    }
    const P = W.EFWorldPlace.create(q.X.wide.ground, q.X.wide.found, { catalog: W.EF10_CATALOG, footprints: footprints() })
    // a quarry is more than its building: its whole variant ground stays free of the village
    const grounds = (standing || []).filter(r => r.type === 'quarry' && r.variant).map(cleared)
    const built = (standing || []).map(rect), hits = (b, list, m) => list.some(r => b[0] < r[2] + m && b[2] > r[0] - m && b[1] < r[3] + m && b[3] > r[1] - m)
    const plots = q.X.wide.plots.filter(p => p.number).sort((a, b) => (/home|residential/.test(a.id) ? 0 : 1) - (/home|residential/.test(b.id) ? 0 : 1))
    // first clear of the kept ground; only if the country has no such place, clear of what stands
    for (const kept of [reserve, []]) for (const any of [false, true]) for (const p of plots) {
      let list = []; try { list = P.spots(p.id, Array(MANY).fill(type), { any: true, most: MANY }) } catch (e) { list = [] }
      for (const s of list) { if (s.bridges && s.bridges.length && !any) continue; const c = [s.at[0], s.at[1]], b = rect({ type, at: c }); if (!hits(b, built, 0.8) && !hits(b, grounds, 0) && !hits(b, kept, 0.2)) return { x: c[0], y: c[1], plot: p.id, variant: s.variant || undefined } }
    }
    return null
  }

  // ---- a finger on a building: the drawn outline of its box on the screen
  function pick(px, py) {
    const E = W.EFWorldPage
    let best = null, depth = -1e9                                    // R.P gives the canvas pixel of the camera as it is now, the same as a tap
    for (const it of items) {
      const r = rect(it), z = groundAt(land || E.site, r), h = Math.max(1, size(it.type)[2]), pts = []
      for (const x of [r[0], r[2]]) for (const y of [r[1], r[3]]) for (const q of [z, z + h]) { const p = E.R.P([x, y, q]); pts.push(p) }
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), d = r[0] + r[1] + r[2] + r[3]
      if (px >= Math.min(...xs) && px <= Math.max(...xs) && py >= Math.min(...ys) && py <= Math.max(...ys) && d > depth) { best = it.key; depth = d }
    }
    return best
  }
  // where a thing is on the screen, for tests and for "show me"
  function screenOf(key) { const E = W.EFWorldPage, it = items.find(i => i.key === key); return it ? E.R.P([it.at[0], it.at[1], groundAt(land || E.site, rect(it))]) : null }
  function goto(key) { const E = W.EFWorldPage, it = items.find(i => i.key === key); if (!it) return false; const c = E.cam.get(), p = E.R.P([it.at[0], it.at[1], groundAt(land || E.site, rect(it)) + 0.8])
    E.cam.animateTo({ z: E.cam.home, tx: E.cam.w / 2 - (p[0] - c.tx) / c.z * E.cam.home, ty: E.cam.h / 2 - (p[1] - c.ty) / c.z * E.cam.home }, 0.6); if (document.hidden) E.still(); return true }

  // the camera goes to a place of the country that has nothing of the player's on it
  function lookAt(at) { const E = W.EFWorldPage, c = E.cam.get(), p = E.R.P([at[0], at[1], groundAt(land || E.site, [at[0] - 0.5, at[1] - 0.5, at[0] + 0.5, at[1] + 0.5])])
    E.cam.animateTo({ z: E.cam.home, tx: E.cam.w / 2 - (p[0] - c.tx) / c.z * E.cam.home, ty: E.cam.h / 2 - (p[1] - c.ty) / c.z * E.cam.home }, 0.6); if (document.hidden) E.still(); return true }

  // ---- the drawn works run on the pace of the picture, not on the quantities of the game
  let last = 0
  function frame(now) {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now
    if (dt) for (const o of mine) { if (o.ei) W.EFEI.step(o, dt * speed); else if (o.env) o.env.t = (o.env.t || 0) + dt * speed }
    W.requestAnimationFrame(frame)
  }

  // ---- stand-in pictures: a building site, a look-out tower, a field. Simple solids at the real size.
  const face = (c, K, pts, rgb, n) => K.poly(c, pts, K.col(rgb, n))
  function solid(c, K, x0, y0, x1, y1, z0, z1, rgb) {
    face(c, K, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], rgb, [0, 1, 0])
    face(c, K, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], rgb, [1, 0, 0])
    face(c, K, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], rgb, K.NZ)
  }
  const ART = {
    // a hut on the bank; only its jetty or wheel reaches into the water
    ef10_shore: { box: o => [o.x, o.y, o.x + o.ef.w, o.y + o.ef.d, o.ef.h],
      draw(c, o, K) { const z = (o.z || 0) + 0.02, d = o.ef.deck
        if (d) { solid(c, K, d[0], d[1], d[2], d[3], z + 0.04, z + 0.12, [146, 112, 78]); for (const x of [d[0], d[2] - 0.06]) for (const y of [d[1], d[3] - 0.06]) solid(c, K, x, y, x + 0.06, y + 0.06, z - 0.2, z + 0.12, [100, 76, 54]) } },
      live(c, o, K) { const z = (o.z || 0) + 0.02, h = o.ef.hut, w = o.ef.wheel
        solid(c, K, h[0] + 0.05, h[1] + 0.05, h[2] - 0.05, h[3] - 0.05, z, z + 0.85, [162, 124, 86]); solid(c, K, h[0], h[1], h[2], h[3], z + 0.85, z + 1.0, [112, 74, 58])
        if (h[2] - h[0] >= h[3] - h[1]) solid(c, K, h[0], h[1] + (h[3] - h[1]) * 0.25, h[2], h[3] - (h[3] - h[1]) * 0.25, z + 1.0, z + 1.2, [126, 84, 64])
        else solid(c, K, h[0] + (h[2] - h[0]) * 0.25, h[1], h[2] - (h[2] - h[0]) * 0.25, h[3], z + 1.0, z + 1.2, [126, 84, 64])
        if (w) solid(c, K, w[0], w[1], w[2], w[3], z, z + 0.9, [96, 74, 56]) } },
    ef10_site: { box: o => [o.x, o.y, o.x + o.ef.w, o.y + o.ef.d, Math.max(1.2, o.ef.h)],
      draw(c, o, K) { const { w, d } = o.ef, z = (o.z || 0) + 0.02; face(c, K, [[o.x, o.y, z], [o.x + w, o.y, z], [o.x + w, o.y + d, z], [o.x, o.y + d, z]], [150, 124, 92], K.NZ) },
      live(c, o, K) { const { w, d, h, progress } = o.ef, z = (o.z || 0) + 0.03, x0 = o.x + w * 0.1, x1 = o.x + w * 0.9, y0 = o.y + d * 0.12, y1 = o.y + d * 0.85, post = [128, 92, 60]
        const stake = (x, y, t) => solid(c, K, x - 0.04, y - 0.04, x + 0.04, y + 0.04, z, z + t, post)
        if (progress < 0) { for (const x of [x0, x1]) for (const y of [y0, y1]) stake(x, y, 0.45); c.save(); c.strokeStyle = 'rgba(232,210,140,0.95)'; c.lineWidth = Math.max(1, K.sc * 3); c.beginPath(); [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].forEach((p, i) => { const q = K.P([p[0], p[1], z + 0.4]); c[i ? 'lineTo' : 'moveTo'](q[0], q[1]) }); c.stroke(); c.restore(); return }
        solid(c, K, x0, y0, x1, y1, z, z + 0.14, [132, 128, 120])                                                                          // the foundation
        const rise = Math.max(0, (progress - 0.3) / 0.55) * h * 0.72
        for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1]]) stake(x, y, Math.max(0.3, rise + 0.3))
        if (rise > 0.05) { solid(c, K, x0, y0, x1, y0 + 0.16, z + 0.14, z + 0.14 + rise, [176, 150, 112]); solid(c, K, x0, y0, x0 + 0.16, y1, z + 0.14, z + 0.14 + rise * 0.9, [164, 138, 102]) }
        if (progress > 0.85) solid(c, K, x0, y0, x1, y1, z + 0.14 + rise, z + 0.3 + rise, [150, 84, 62])
        stake(x1, y1, Math.max(0.3, rise * 0.7 + 0.3))
        for (let i = 0; i < 3; i++) solid(c, K, o.x + 0.1, o.y + d - 0.5 + i * 0.12, o.x + 0.9, o.y + d - 0.4 + i * 0.12, z, z + 0.1 + (1 - Math.min(1, progress)) * 0.2, [172, 128, 80])       // material
      } },
  }

  // ---- ALPHA 11D (K-131): the same two questions without holding up the screen. A worker runs the marked code blocks of this page (the country,
  // the rules of placing and this file) on a country built from the same record; the answers are plain data. Where a worker is not to be had or
  // does not answer, the page works it out itself, as before.
  const WAIT = 60000
  let worker = null, dead = false, seq = 0, worked = null, why = null       // why: what kept the worker from answering
  const open = new Map()
  function hire() {
    // one script: a page opened from a file has no address of its own, and its worker could not load further pieces
    const blocks = Array.from(W.document.querySelectorAll('script[data-ef="country"]'), s => s.textContent)
    if (blocks.length < 4) throw new Error('the country code is not marked')
    const w = new W.Worker(URL.createObjectURL(new Blob(['self.window=self;self.EF10_IN_WORKER=true;\n' + blocks.join('\n;\n')], { type: 'text/javascript' })))
    w.onmessage = e => { const job = open.get(e.data.id); if (!job) return; open.delete(e.data.id); clearTimeout(job.timer); if (e.data.error) { why = e.data.error; fail(job) } else { worked = 'worker'; job.done(e.data.value) } }
    w.onerror = e => { why = e.message || 'worker error'; quit() }
    return w
  }
  function quit() { dead = true; if (worker) worker.terminate(); worker = null; for (const job of open.values()) { clearTimeout(job.timer); fail(job) } open.clear() }
  function fail(job) { try { worked = 'page'; job.done(job.here()) } catch (e) { job.lost(e) } }
  // how this country is built, for the worker: the same options as the page's own start script
  function country() {
    const E = W.EFWorldPage, state = E.landscape, record = state && state.record || null
    return { record, art: !!(state && state.wantsArt), site: record ? { biome: 'alpine', seed: 1000, land: true } : { biome: E.ui.biome, seed: E.ui.seed, land: !!W.EFLandView } }
  }
  function ask(op, args, here) {
    return new Promise((done, lost) => {
      const job = { here, done, lost }
      if (!dead && W.Worker) {
        try {
          worker = worker || hire()
          const id = ++seq
          open.set(id, job); job.timer = setTimeout(() => { why = 'no answer'; quit() }, WAIT)
          worker.postMessage({ id, op, args, country: country() })
          return
        } catch (e) { open.clear(); dead = true; why = String(e && e.message || e) }
      }
      setTimeout(() => fail(job), 0)
    })
  }
  const regionOfLater = biome => ask('region', [biome], () => regionOf(biome))
  // ALPHA 12 I5: the areas of the one country for expeditions, from its ground (world-expansion/src/geography.js)
  function areas(parcels) { return W.EFWorldGeography.areas(settled().X.wide.ground, parcels) }
  const areasLater = parcels => ask('areas', [parcels], () => areas(parcels))
  function spotLater(type, standing, about) { const list = (standing || []).map(i => ({ type: i.type, view: i.view, at: i.at, variant: i.variant, axis: i.axis })); return ask('spot', [type, list, about || {}], () => spot(type, list, about)) }

  // inside the worker
  if (W.EF10_IN_WORKER) {
    let built = ''
    W.onmessage = e => {
      const { id, op, args, country: c } = e.data
      try {
        const key = JSON.stringify(c)
        if (key !== built) {
          const S = W.EFSim.create({ stages: [3, 3, 3], speed: 1, trucks: true, ore: true, stop: false, seed: 7, faults: {} })
          const L = W.EFLandscape.create({ base: W.EFSite.create(S.D, c.site) }), got = L.choose(c.record, c.art)
          W.EFWorldPage = { site: got.site, landscape: got.state }; region = null; built = key
        }
        W.postMessage({ id, value: op === 'region' ? regionOf(...args) : op === 'areas' ? areas(...args) : spot(...args) })
      } catch (err) { W.postMessage({ id, error: String(err && err.message || err) }) }
    }
  }

  function start(o) {
    onPick = o && o.onPick
    Object.assign(W.EFLandArt = W.EFLandArt || {}, ART)
    W.EFEI.register(); W.EFEnvAssets.register(); W.EFVillage.register()
    W.requestAnimationFrame(frame)
  }
  W.EF10World = { start, set, site, regionOf, spot, regionOfLater, spotLater, areasLater, look: lookAt, pick, screenOf, goto, rect, size, items: () => items, land: () => land || W.EFWorldPage.site,
    state: () => ({ items: items.length, objects: mine.map(o => o.type), drawn: mine.map(o => [o.efKey, o.type, o.axis || '', o.env && o.env.occupied !== undefined ? o.env.occupied : null, o.env && o.env.shore || '', !!(o.env && o.env.base)]), shape, builds, worked, why }) }
})()
