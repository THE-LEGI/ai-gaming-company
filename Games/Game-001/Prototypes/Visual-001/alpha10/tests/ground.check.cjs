// ALPHA 10G.1: wells (depth class of the generator, a real free place for each) and earthworks (levelling and digging told apart).
'use strict'
const path = require('path'), { regionOf, ok, done, fresh, libs } = require('./kit.cjs')
const T = path.join(__dirname, '../../tools'), R = require(T + '/settlement-world/src/resources.js'), G = require(T + '/settlement-world/src/ground.js')
const wellSpot = require('../wellspot.js')
const T0 = Date.UTC(2027, 0, 1), copy = o => JSON.parse(JSON.stringify(o))
const rectAt = (a, h) => [a[0] - h, a[1] - h, a[0] + h, a[1] + h], over = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

// ---- the depth class is the generator's: by what the well costs, and for a well that came with the village by its depth in metres
const classes = []
for (let seed = 1; seed <= 30; seed++) for (const s of regionOf('arid', seed).region.sites) if (s.water && s.water.source === 'well') classes.push({ seed, s, w: s.water })
const { game } = fresh(T0)
ok('depth: a priced well is deep exactly when it has the deep price', classes.filter(c => c.w.cost > 0).every(c => game.deep(c.w) === (c.w.cost === R.WELL.deep.cost)), classes.filter(c => c.w.cost > 0 && game.deep(c.w) !== (c.w.cost === R.WELL.deep.cost)).slice(0, 3).map(c => c.w))
ok('depth: a well that came with the village is deep when it lies below the shallow limit', classes.filter(c => !c.w.cost).every(c => game.deep(c.w) === c.w.depth > R.DEPTH.shallow))
ok('depth: both kinds occur', classes.some(c => game.deep(c.w)) && classes.some(c => !game.deep(c.w)))
{ const w = regionOf('arid', 1), f = fresh(T0); f.game.start({ record: w.record, region: w.region, first: false, now: T0 })
  const p = f.game.parcels().find(q => q.water && q.water.source === 'well' && q.water.readyAt !== null), asked = []
  const it = f.game.items((type, standing, about) => { if (type !== 'well') return null; asked.push(about); return { x: about.near[0] + 2, y: about.near[1] } }).find(i => i.key === 'well:' + p.id)
  ok('depth: the picture gets the deep well of the village as deep', it && it.depth === 'deep', it)
  ok('place: the well is asked for near its groundwater, with its class and the ground to keep free', asked.length === 1 && asked[0].cls === 'deep' && asked[0].near[0] === p.water.at[0] && asked[0].reserve.length > 0, asked)
  ok('place: the parcel and its water are unchanged', f.game.parcels().find(q => q.id === p.id).water.at.join() === p.water.at.join())
  const again = f.game.items(type => { if (type === 'well') throw new Error('asked twice'); return null }).find(i => i.key === 'well:' + p.id)
  ok('place: the place is kept, not asked again, and saved', again.at.join() === it.at.join() && f.game.save().g10.places['well:' + p.id].join() === it.at.join()) }

// ---- every well of every dry country gets a place: dry, free of roads and of the ground of works, over ground water of its own class
const bad = [], dist = []; let wells = 0, moved = 0
for (let seed = 1; seed <= 30; seed++) {
  const w = regionOf('arid', seed), found = R.find(w.ground), f = fresh(T0); f.game.start({ record: w.record, region: w.region, first: false, now: T0 })
  const reserve = f.game.reserves().map(r => rectAt(r.at, 1.6)), taken = reserve.slice()
  for (const s of w.region.sites) if (s.water && s.water.source === 'well') {
    wells++
    const cls = f.game.deep(s.water) ? 'deep' : 'groundwater', at = wellSpot({ ground: w.ground, api: G, resources: found, near: s.water.at, cls, taken })
    if (!at) { bad.push([seed, s.id, 'none']); continue }
    const box = rectAt(at, 0.6), k = w.ground.idx(at[0], at[1])
    if (taken.some(r => over(box, r)) || w.ground.wet[k] || w.ground.way[k] || found.water(found.of(k)) !== cls) bad.push([seed, s.id, at, found.water(found.of(k)), cls])
    const far = Math.hypot(at[0] - s.water.at[0], at[1] - s.water.at[1]); if (far > 0.01) moved++; dist.push(far)
    taken.push(box)
  }
}
ok('place: every well of 30 dry countries has a free, dry place over water of its class', bad.length === 0, bad.slice(0, 6))
dist.sort((a, b) => a - b); console.log('wells ' + wells + ', away from the tap point ' + moved + '; distance median ' + dist[dist.length >> 1].toFixed(1) + ', largest ' + dist[dist.length - 1].toFixed(1) + ' tiles')
ok('place: no well is more than 6 tiles from its tap point', dist[dist.length - 1] <= 6, dist.slice(-5))

// ---- earthworks: levelling, digging, and both one after the other
const show = (biome, seed, set) => { const w = regionOf(biome, seed), f = fresh(T0); f.game.start({ record: w.record, region: w.region, first: false, now: T0 })
  const p = f.game.parcels().find(q => q.kind === 'stone'); set(p, f.game.state().t)
  return f.game.items(() => null).find(i => i.key === 'earth:' + p.id) }
const at = (method, variant, levelled, share) => show('alpine', 1, (p, t) => { p.method = method; p.variant = variant; if (levelled) p.levelled = true; else delete p.levelled; p.develop = 150; p.seconds = 1000; p.readyAt = t + Math.round(1000 * (1 - share)) })
const dig = at('pit', 'pit', false, 0.5), level = at('quarry', 'hill', true, 0.5), first = at('pit', 'pit', true, 0.15), then = at('pit', 'pit', true, 0.65), hill = at('quarry', 'hill', false, 0.5)
ok('earth: a pit on flat ground is dug', dig && dig.work === 'excavate' && Math.abs(dig.progress - 0.5) < 0.01, dig)
ok('earth: a hill quarry on uneven ground is levelled, not dug', level && level.work === 'level' && Math.abs(level.progress - 0.5) < 0.01, level)
ok('earth: a pit on uneven ground is levelled first', first && first.work === 'level' && Math.abs(first.progress - 0.5) < 0.01, first)
ok('earth: and then dug, from the beginning of the digging', then && then.work === 'excavate' && Math.abs(then.progress - 0.5) < 0.01, then)
ok('earth: a hill quarry on level ground shows neither', !hill || hill.view === 'site', hill)
done()
