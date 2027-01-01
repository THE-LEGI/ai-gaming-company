// ALPHA 10G.1: world logic on the built page. Saved games of real countries at several stages of the reference player are loaded, and what stands
// in the picture is checked against the ground: water, roads, slopes, trees, village houses, masts, other buildings.   Needs: python3 build.py
//   node tests/logic.browser.cjs [folder for pictures]      WORLDS="arid:5,alpine:6" STAGES="600,2400" to narrow it
'use strict'
const path = require('path'), { chromium } = require('playwright'), { open } = require('./page.cjs'), { stages, T0 } = require('./stages.cjs')
const SHOTS = process.argv[2] || null
const WORLDS = (process.env.WORLDS || 'original:0,alpine:6,alpine:11,alpine:3,lowland:2,lowland:9,lowland:4,arid:5,arid:1,arid:12').split(',').map(w => [w.split(':')[0], +w.split(':')[1]])
const STAGES = (process.env.STAGES || '300,1500,7200').split(',').map(Number)
let failed = 0
const ok = (cond, what, more) => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + what + (more === undefined ? '' : ' ' + JSON.stringify(more))) }

// runs inside the world page
const look = w => {
  const W = w.EF10World, S = W.land(), L = S.land || {}, items = W.items(), bad = [], notes = { slope: 0, items: items.length, land: [] }
  const FP = w.EF10_FOOTPRINTS
  const rect = it => W.rect(it), over = (a, b, m = 0) => a[0] < b[2] - m && b[0] < a[2] - m && a[1] < b[3] - m && b[1] < a[3] - m
  const inside = (r, x, y, m = 0) => x > r[0] - m && x < r[2] + m && y > r[1] - m && y < r[3] + m
  const grid = (r, n = 4) => { const out = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) out.push([r[0] + (r[2] - r[0]) * i / n, r[1] + (r[3] - r[1]) * j / n]); return out }
  const wet = (x, y) => !!(L.inWater && L.inWater(x, y, 0))
  const parcel = it => !!it.given
  const drawn = W.state().objects.length
  if (drawn !== items.length) bad.push(['not_drawn', items.length - drawn])
  const mine = new Set(L.objects.filter(o => o.efKey).map(o => o.efKey))
  for (const it of items) {
    const r = rect(it), key = it.key, b = S.bounds
    if (!mine.has(key)) bad.push(['missing', key])
    if (r[0] < b.x[0] || r[2] > b.x[1] || r[1] < b.y[0] || r[3] > b.y[1]) bad.push(['outside', key])
    if (it.type !== 'watermill' && it.type !== 'fishing_hut' && grid(r).some(([x, y]) => wet(x, y))) bad.push(['in_water', key, it.type])
    if (grid(r).some(([x, y]) => S.roadDist(x, y) <= 0)) bad.push(['on_road', key, it.type])
    const z = grid(r).map(([x, y]) => S.height(x, y)), span = Math.max(...z) - Math.min(...z)
    notes.slope = Math.max(notes.slope, +span.toFixed(2))
    if (span > 0.45 && it.view !== 'plan' && it.view !== 'forest') bad.push(['slope', key, it.type, +span.toFixed(2)])
    // two places given by the land itself can be too close: that is the region generator's (K-127), listed apart and not hidden
    const clash = (o, what) => (parcel(it) && parcel(o) ? notes.land : bad).push([what, key, o.key])
    for (const o of items) if (o.key > key && over(r, rect(o), 0.05)) clash(o, 'overlap')
    for (const t of S.trees || []) if (inside(r, t.x, t.y, 0.2)) bad.push(['tree_in', key, it.type])
    for (const o of L.objects) if (!o.efKey && o.x !== undefined && /house|barn|cabin|church|windmill|tower|chapel|mill|well|tractor|van|boulders|sheep|haybale|scarecrow/.test(o.type) && inside(r, o.x, o.y, 0.1)) bad.push(['village_in', key, it.type, o.type])
    for (const p of (S.props && S.props.powerPoles) || []) { const x = p.x === undefined ? p[0] : p.x, y = p.y === undefined ? p[1] : p.y; if (inside(r, x, y, 0.2)) bad.push(['mast_in', key, it.type]) }
    if (it.type === 'quarry' && it.variant) { const v = FP.quarryVariants.find(q => q.variant === it.variant)
      const g = [r[0] + v.ground[0], r[1] + v.ground[1], r[0] + v.ground[2], r[1] + v.ground[3]]
      if (grid(g, 6).some(([x, y]) => wet(x, y) || S.roadDist(x, y) <= 0)) bad.push(['quarry_ground', key])
      for (const o of items) if (o.key !== key && over(g, rect(o), 0.05)) clash(o, 'quarry_overlap') }
  }
  // the houses of the country itself: dry and beside the road, not on it
  for (const o of L.objects) if (!o.efKey && /^(house|barn|cabin|church)$/.test(o.type)) { if (wet(o.x, o.y)) bad.push(['village_wet', o.id || o.type]); if (S.roadDist(o.x, o.y) <= 0) bad.push(['village_on_road', o.id || o.type]) }
  // what is built next gets a free place too: twelve more village buildings, one after the other
  const standing = items.slice(), grounds = list => list.filter(i => i.type === 'quarry' && i.variant).map(i => { const r = rect(i), v = FP.quarryVariants.find(q => q.variant === i.variant); return [r[0] + v.ground[0], r[1] + v.ground[1], r[0] + v.ground[2], r[1] + v.ground[3]] })
  let placed = 0
  for (const type of ['timber_house', 'warehouse', 'bakery', 'timber_house', 'granary', 'brick_house', 'timber_house', 'windmill', 'house', 'warehouse', 'apartment', 'timber_house']) {
    const q = W.spot(type, standing); if (!q) continue
    const it = { key: 'next' + placed++, type, at: [q.x, q.y], view: 'works' }, r = rect(it)
    if (grid(r).some(([x, y]) => wet(x, y) && type !== 'watermill')) bad.push(['next_in_water', type, it.at])
    if (grid(r).some(([x, y]) => S.roadDist(x, y) <= 0)) bad.push(['next_on_road', type, it.at])
    for (const o of standing) if (over(r, rect(o), 0.05)) bad.push(['next_overlap', type, o.key])
    if (grounds(standing).some(g => over(r, g, 0.05))) bad.push(['next_in_quarry', type, it.at])
    standing.push(it)
  }
  notes.placed = placed
  // nothing that moves drives or walks through a building: the van's way out and back, half a van wide, stays clear of all of them
  const van = S.land && S.land.van, lanes = van ? [van.pts, van.back] : []
  for (const pts of lanes) for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 20; k++) {
    const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 20, y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 20
    for (const o of standing) { const r = rect(o); if (over([x - 0.3, y - 0.3, x + 0.3, y + 0.3], r, 0.02) && !bad.some(b => b[0] === 'van_through' && b[1] === o.key)) bad.push(['van_through', o.key, o.type]) }
  }
  notes.lanes = lanes.length
  return { bad, notes, kinds: [...new Set(items.map(i => i.view + ':' + i.type))] }
}

;(async () => {
  const browser = await chromium.launch(), kinds = new Set(), all = []
  for (const [biome, seed] of WORLDS) {
    const saved = stages(biome, seed, STAGES)
    for (const s of saved) {
      const context = await browser.newContext({ viewport: { width: 412, height: 915 } })
      await context.addInitScript(([text, r]) => { if (self !== top) return; if (!localStorage.getItem('ef-alpha10-save')) localStorage.setItem('ef-alpha10-save', text); if (r) localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: r, art: true, quality: null })) }, [s.text, s.record])
      const t = await open({ browser, context, now: T0 }); await t.ready(); await t.pass(1, 1800)
      const r = await t.world(look), id = biome + ' ' + seed + ' after ' + s.t / 60 + ' min'
      r.kinds.forEach(k => kinds.add(k)); all.push(r.notes.slope)
      if (r.notes.land.length) console.log('KNOWN ' + id + ': two places of the land are too close (K-127) ' + JSON.stringify(r.notes.land))
      ok(!r.bad.length && !t.errors.length && r.notes.placed >= 8 && r.notes.lanes === 2, id + ': ' + r.notes.items + ' things stand right, ' + r.notes.placed + ' more find a place', r.bad.length || t.errors.length ? { bad: r.bad.slice(0, 8), n: r.bad.length, errors: t.errors.slice(0, 2) } : undefined)
      if (SHOTS) { await t.world(`w=>w.document.getElementById('zMinus').click()`); await t.pass(1, 1200); await t.page.screenshot({ path: path.join(SHOTS, biome + '-' + seed + '-' + s.t + '.png') }) }
      await context.close()
    }
  }
  console.log('kinds seen: ' + [...kinds].sort().join(', '))
  console.log('largest height span under a building: ' + Math.max(...all))
  await browser.close()
  console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0)
})()
