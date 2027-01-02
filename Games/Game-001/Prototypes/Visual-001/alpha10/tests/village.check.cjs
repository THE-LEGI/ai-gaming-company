// ALPHA 12 I4: every village building gets its drawing of tools/village-art at its place, else a documented substitute. node tests/village.check.cjs
'use strict'
const { ok, done } = require('./kit.cjs')
const V = require('../village10.js'), fs = require('fs'), path = require('path')
const manifest = require('../../tools/village-art/ASSET_MANIFEST.json')

const drawn = manifest.objects.map(a => a.artType.slice(3))
ok('all fifteen village buildings are known', V.TYPES.length === 15 && V.TYPES.every(t => drawn.includes(t)), [V.TYPES, drawn])

const item = (type, o) => Object.assign({ key: 'k', type, view: 'works', at: [4, 5] }, o)
const water = axes => ({ shore: (type, at, axis) => axes.includes(axis) })
for (const t of V.TYPES) if (!V.SHORE.includes(t)) { const r = V.of(item(t), water([])); ok(t + ': drawn by its own drawing', r && r.draw === t && r.axis === 'x', r) }
// the water mill: its drawing at running water, else the documented substitute
{
  const t = 'watermill'
  ok(t + ': on a shore it faces as its place says', V.of(item(t, { axis: 'y' }), water([])).axis === 'y' && V.of(item(t, { axis: 'y' }), water([])).draw === t)
  const dry = V.of(item(t, { axis: 'dry' }), water(['x', 'y']))
  ok(t + ': a dry place gets the documented substitute, nothing in the water', !dry.draw && dry.substitute === 'dry' && dry.why, dry)
  const old = V.of(item(t), water(['y']))
  ok(t + ': a building of an older save keeps its place and is drawn towards the water', old.draw === t && old.axis === 'y', old)
  ok(t + ': an older place without water gets the substitute', V.of(item(t), water([])).substitute === 'dry')
}
// the fishing hut (village art G5.1): the variant that the water at its place allows, never moved, never made water
{
  const t = 'fishing_hut', bank = (shore, axis) => ({ shore: (type, at, a, variant) => a === axis && (variant || 'lake') === shore })
  for (const [shore, axis] of [['lake', 'y'], ['short', 'x'], ['river', 'y']]) { const r = V.of(item(t), bank(shore, axis)); ok(t + ': ' + shore + ' water beside it: drawn so, turned to it', r.draw === t && r.shore === shore && r.axis === axis, r) }
  const kept = V.of(item(t, { axis: 'dry' }), bank('short', 'y'))
  ok(t + ': a place kept as dry gets the landing its water allows', kept.shore === 'short' && kept.axis === 'y', kept)
  const none = V.of(item(t), water([]))
  ok(t + ': without water it is a net store, no jetty and no boat', none.draw === t && none.shore === 'store', none)
  ok(t + ': a place the planner turned to its water keeps that side', V.of(item(t, { axis: 'y' }), water([])).axis === 'y' && V.of(item(t, { axis: 'y' }), water([])).shore === 'lake')
}
ok('a building site and other things are left alone', V.of(item('house', { view: 'site' }), water([])) === null && V.of(item('forestry'), water([])) === null && V.of(item('quarry'), water([])) === null)

// windows at night are lit where somebody lives: the game says so with each house
{
  const { regionOf, fresh } = require('./kit.cjs')
  const w = regionOf('alpine', 1), { game } = fresh(1800000000000)
  game.start({ record: w.record, region: w.region, first: true, now: 1800000000000 })
  const homes = new Set(game.households().map(h => h.home).filter(Boolean)), list = game.items(() => ({ x: 20, y: 30 }))
  const houses = list.filter(i => ['timber_house', 'house', 'brick_house', 'apartment'].includes(i.type) && i.view === 'works')
  ok('a house with a household is lit, an empty one is dark', houses.length > 0 && houses.every(i => i.occupied === (homes.has(i.key) ? 1 : 0)), [houses.map(i => [i.key, i.occupied]), [...homes]])
}

// the page is built with the drawings, in their load order, before the start
const build = fs.readFileSync(path.join(__dirname, '..', 'build.py'), 'utf8')
ok('the page takes the drawings of the village', build.includes('village-art') && build.includes('village10.js'))
done()
