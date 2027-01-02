// ALPHA 11D.1: a fishing hut and a water mill stand on a shore that suits them, else as a dry stand-in. node tests/shore.check.cjs
'use strict'
const { regionOf, ok, done, fresh } = require('./kit.cjs')
const S = require('../../tools/settlement-world/src/sites.js'), Gr = require('../../tools/settlement-world/src/ground.js'), Shore = require('../shore.js')

const samples = r => { const out = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) out.push([r[0] + (r[2] - r[0]) * i / 6, r[1] + (r[3] - r[1]) * j / 6]); return out }
globalThis.EFRegionalKit = { hull: q => q }; globalThis.EFEIScale = require('../../tools/early-industry/src/scale-spec.js'); globalThis.EFEIFigure = require('../../tools/early-industry/src/figure.js'); globalThis.EFEIKit = require('../../tools/early-industry/src/kit.js')
const Art = require('../../tools/village-art/src/village.js'); require('../../tools/village-art/src/food.js')
// the banks a new hut may take are exactly those the drawings have (village art G5.1)
ok('the placement knows the same banks as the drawings', ['lake', 'short', 'river'].every(k => ['wet', 'dry', 'walk', 'needs'].every(f => JSON.stringify(Shore.BANKS[k][f]) === JSON.stringify(Art.HUTS[k][f]))), Shore.BANKS)
// the water a drawing at this place would stand on, or null
const bank = (r, water) => { const got = Art.fit(Art.object('fishing_hut', { id: 'probe', x: r.x, y: r.y }), { water }); return got && got.shore !== 'store' ? got.shore : null }

// A new fishing hut needs water (owner, 2027-01-02). alpine 1: the fishing ground itself is a shore; alpine 6: a lake shore a few steps away;
// alpine 4 and lowland 1: no lake shore the rules accept near, but a bank with a short landing; lowland 16: water only farther out;
// arid 2: no bank on free land anywhere, the one exception: a net store at its ground
for (const [biome, seed, kind] of [['alpine', 1, 'here'], ['alpine', 6, 'moved'], ['alpine', 4, 'bank'], ['lowland', 1, 'bank'], ['lowland', 16, 'far'], ['arid', 2, 'none']]) {
  const name = biome + ' ' + seed, w = regionOf(biome, seed), water = S.waterOf(w.ground)
  // land for fishing only where a new hut can have its water (owner, 2027-01-02; claude2's rule together with the shore placement of the game)
  const fish = w.region.sites.find(p => p.kind === 'fish')
  ok(name + (kind === 'none' ? ': with no water to reach there is no fishing land' : ': the new game has its fishing land'), kind === 'none' ? !fish : !!fish, fish)
  const near = fish ? fish.at : w.huts[0]
  const r = Shore.place('fishing_hut', near, { ground: w.ground, things: [], sites: S, gr: Gr, owner: w.found.owner }), parts = Shore.parts('fishing_hut', [r.x, r.y], r.axis, S)
  ok(name + ': the hut never stands in water', !samples(parts.hut).some(p => water(...p)), [near, r, parts.hut])
  const away = Math.hypot(r.x - near[0], r.y - near[1])
  if (kind === 'none') ok(name + ': with no water to reach it stays at its ground, without jetty', r.axis === 'dry' && away === 0 && !parts.deck, [r, parts])
  else {
    ok(name + ': it has water beside it, and its drawing fits there', (r.axis === 'x' || r.axis === 'y') && !!bank(r, water), [near, r, bank(r, water)])
    if (kind === 'here') ok(name + ': where the ground suits, it stays', away === 0, [near, r])
    if (kind === 'moved' || kind === 'bank') ok(name + ': else it moves only a short way', away > 0 && away <= 8 * Math.SQRT2, [near, r, away])
    if (kind === 'far') ok(name + ': where no water is near, it goes to the nearest there is', away > 8 && away <= 40 * Math.SQRT2, [near, r, away])
  }
}

// the game asks for a shore only for a place that is not yet taken; a kept place is never moved
{
  const w = regionOf('arid', 12), { game } = fresh(1800000000000), asked = []
  const answer = (type, standing, about) => { if (about && about.shore) { asked.push([type, about.near, about.reserve]); return { x: 7, y: 9, axis: 'y' } } return { x: 20, y: 30 } }
  game.start({ record: w.record, region: w.region, first: true, now: 1800000000000 })
  const hut = game.items(answer).find(i => i.type === 'fishing_hut')
  ok('a new hut is placed on the shore it was told, facing as told', !!hut && asked.length === 1 && hut.at[0] === 7 && hut.at[1] === 9 && hut.axis === 'y', [asked, hut])
  ok('ground kept for works to come is named with the question', asked.length === 1 && Array.isArray(asked[0][2]) && asked[0][2].length > 0, asked[0])
  asked.length = 0
  const again = game.items(answer).find(i => i.type === 'fishing_hut')
  ok('its place is kept and not asked for again', asked.length === 0 && again.at[0] === 7 && again.axis === 'y', [asked, again])
  for (const k in game.places) if (game.places[k][2] === 'y') game.places[k] = [game.places[k][0], game.places[k][1]]          // a game saved before
  const old = game.items(answer).find(i => i.type === 'fishing_hut')
  ok('a hut of an older save stays where it was, drawn as before', asked.length === 0 && old.at[0] === 7 && old.at[1] === 9 && old.axis === undefined, [asked, old])
}
done()
