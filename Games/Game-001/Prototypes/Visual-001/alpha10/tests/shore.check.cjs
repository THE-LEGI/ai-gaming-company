// ALPHA 11D.1: a fishing hut and a water mill stand on a shore that suits them, else as a dry stand-in. node tests/shore.check.cjs
'use strict'
const { regionOf, ok, done, fresh } = require('./kit.cjs')
const S = require('../../tools/settlement-world/src/sites.js'), Gr = require('../../tools/settlement-world/src/ground.js'), Shore = require('../shore.js')

const samples = r => { const out = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) out.push([r[0] + (r[2] - r[0]) * i / 6, r[1] + (r[3] - r[1]) * j / 6]); return out }
// alpine 1: the fishing ground itself is a shore; alpine 6: the shore is a few steps away; alpine 4: the near shore belongs to a works and a
// landmark, so the rules refuse it; lowland 1: no still water near
for (const [biome, seed, kind] of [['alpine', 1, 'here'], ['alpine', 6, 'moved'], ['alpine', 4, 'dry'], ['lowland', 1, 'dry']]) {
  const name = biome + ' ' + seed, w = regionOf(biome, seed), water = S.waterOf(w.ground)
  const near = w.region.sites.find(p => p.kind === 'fish').at
  const r = Shore.place('fishing_hut', near, { ground: w.ground, things: [], sites: S, gr: Gr, owner: w.found.owner }), parts = Shore.parts('fishing_hut', [r.x, r.y], r.axis, S)
  ok(name + ': the hut never stands in water', !samples(parts.hut).some(p => water(...p)), [near, r, parts.hut])
  if (kind === 'dry') ok(name + ': without a suiting shore it is a dry stand-in at its ground, no jetty', r.axis === 'dry' && r.x === near[0] && r.y === near[1] && !parts.deck && !parts.wheel, [r, parts])
  else {
    const check = S.shoreCheck('fishing_hut', [r.x, r.y], r.axis, { water })
    ok(name + ': it stands on a shore that the land rules accept', (r.axis === 'x' || r.axis === 'y') && check.ok, [r, check.problems])
    const far = parts.deck && samples(parts.deck).filter(p => water(...p) === 'still').length
    ok(name + ': its jetty reaches into still water', far > 0, [parts.deck, far])
    if (kind === 'here') ok(name + ': where the ground suits, it stays', r.x === near[0] && r.y === near[1], [near, r])
    else ok(name + ': else it moves only a short way', Math.hypot(r.x - near[0], r.y - near[1]) > 0 && Math.hypot(r.x - near[0], r.y - near[1]) <= 8 * Math.SQRT2, [near, r])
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
