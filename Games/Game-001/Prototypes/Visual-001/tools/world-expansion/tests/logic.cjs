// ALPHA 12: contradictions in generated countries, and how much ground has to be levelled.   node logic.cjs [per biome, default 5] [from:to]
'use strict'
const fs = require('fs'), path = require('path'), T = path.join(__dirname, '../..'), K = require(T + '/settlement-world/tests/kit.cjs'), Gr = require(T + '/settlement-world/src/ground.js'), Si = require(T + '/settlement-world/src/sites.js')
const root = { EFSettlementWorld: K.load().X, EFWorldRegion: require(T + '/settlement-world/src/region.js'), EFWorldResources: require(T + '/settlement-world/src/resources.js'), EFWorldSites: Si }
for (const f of ['src/expand', 'src/supply', 'index']) new Function('globalThis', 'module', 'require', fs.readFileSync(T + '/world-expansion/' + f + '.js', 'utf8'))(root, undefined)
const catalog = K.game().Catalog, FP = JSON.parse(fs.readFileSync(T + '/early-industry/footprints.json', 'utf8'))
const per = +process.argv[2] || 5, list = [['original', 0]]; for (const b of ['alpine', 'lowland', 'arid']) { let n = 0; for (let s = 1; n < per && s < 800; s++) if (K.country(b, s).ok) { list.push([b, s]); n++ } }
const [from, to] = (process.argv[3] || '0:' + list.length).split(':').map(Number), bad = {}, sum = { countries: 0, things: 0, level: 0, wall: 0, fishLand: 0, noFood: 0 }
for (const [b, s] of list.slice(from, to)) {
  const c = K.country(b, s), W = root.EFWidened.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FP }), g = W.wide.ground, things = W.showcase(W.wide), region = W.region(b), note = (what, id) => (bad[what] = bad[what] || []).push(b + ' ' + s + ' ' + id)
  const over = (p, q) => p[0] < q[2] - 0.05 && q[0] < p[2] - 0.05 && p[1] < q[3] - 0.05 && q[1] < p[3] - 0.05
  things.forEach((t, i) => { for (const u of things.slice(i + 1)) if (over(t.box, u.box)) note('buildings on each other', t.id + '/' + u.id); if (!Si.SHORE[t.type] && g.inWater((t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2)) note('building in water', t.id); if (!t.connection && !(t.access && t.access.ok !== false)) note('building without a way', t.id) })
  for (const q of region.sites.filter(q => q.at)) { const k = g.idx(q.at[0], q.at[1]); if (k < 0 || g.code[k] === Gr.IS.OUT) note('land outside the country', q.id); if (q.kind !== 'fish' && g.inWater(q.at[0], q.at[1])) note('land in water', q.id)
    if (q.kind === 'fish') { sum.fishLand++; const env = { water: Si.waterOf(g) }; if (!['x', 'y'].some(a => Si.shoreCheck('fishing_hut', q.at, a, env).ok)) note('new fishing land without water', q.id) } }
  const pads = Gr.pads(g, things); sum.countries++; sum.things += pads.length; sum.level += pads.filter(p => p.level).length; sum.wall += pads.filter(p => p.edge === 'wall').length; if (!region.food) sum.noFood++
}
console.log(JSON.stringify({ sum, bad: Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, { n: v.length, first: v.slice(0, 5) }])) }))
process.exit(Object.keys(bad).length ? 1 : 0)
