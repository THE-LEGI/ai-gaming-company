// ALPHA 12: contradictions in generated countries, and how much ground has to be levelled.   node logic.cjs [per biome, default 5] [from:to]
'use strict'
const fs = require('fs'), path = require('path'), T = path.join(__dirname, '../..'), K = require(T + '/settlement-world/tests/kit.cjs'), Gr = require(T + '/settlement-world/src/ground.js'), Si = require(T + '/settlement-world/src/sites.js')
const root = { EFSettlementWorld: K.load().X, EFWorldRegion: require(T + '/settlement-world/src/region.js'), EFWorldResources: require(T + '/settlement-world/src/resources.js'), EFWorldSites: Si }
for (const f of ['src/expand', 'src/supply', 'index']) new Function('globalThis', 'module', 'require', fs.readFileSync(T + '/world-expansion/' + f + '.js', 'utf8'))(root, undefined)
const Geo = require(T + '/world-expansion/src/geography.js'), catalog = K.game().Catalog, FP = JSON.parse(fs.readFileSync(T + '/early-industry/footprints.json', 'utf8'))
const per = +process.argv[2] || 5, list = [['original', 0]]; for (const b of ['alpine', 'lowland', 'arid']) { let n = 0; for (let s = 1; n < per && s < 800; s++) if (K.country(b, s).ok) { list.push([b, s]); n++ } }
const [from, to] = (process.argv[3] || '0:' + list.length).split(':').map(Number), bad = {}, sum = { countries: 0, things: 0, level: 0, wall: 0, deepest: 0, fishLand: 0, noFood: 0, marshCountries: 0, leastMovement: 1 }
for (const [b, s] of list.slice(from, to)) {
  const c = K.country(b, s), W = root.EFWidened.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FP }), g = W.wide.ground, things = W.showcase(W.wide), region = W.region(b), note = (what, id) => (bad[what] = bad[what] || []).push(b + ' ' + s + ' ' + id)
  const over = (p, q) => p[0] < q[2] - 0.05 && q[0] < p[2] - 0.05 && p[1] < q[3] - 0.05 && q[1] < p[3] - 0.05
  things.forEach((t, i) => { for (const u of things.slice(i + 1)) if (over(t.box, u.box)) note('buildings on each other', t.id + '/' + u.id); if (!Si.SHORE[t.type] && g.inWater((t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2)) note('building in water', t.id); if (!t.connection && !(t.access && t.access.ok !== false)) note('building without a way', t.id) })
  for (const q of region.sites.filter(q => q.at)) { const k = g.idx(q.at[0], q.at[1]); if (k < 0 || g.code[k] === Gr.IS.OUT) note('land outside the country', q.id); if (q.kind !== 'fish' && g.inWater(q.at[0], q.at[1])) note('land in water', q.id)
    if (q.kind === 'fish') { sum.fishLand++; const env = { water: Si.waterOf(g) }; if (!['x', 'y'].some(a => Si.shoreCheck('fishing_hut', q.at, a, env).ok)) note('new fishing land without water', q.id) } }
  // whole ground plans, not only their middles
  const squares = box => { const out = []; g.each(box[0] + 0.05, box[1] + 0.05, box[2] - 0.05, box[3] - 0.05, (k, x, y) => { if (x > box[0] && x < box[2] && y > box[1] && y < box[3]) out.push(k) }); return out }
  const reach = Geo.walk(g), far = Geo.walk(g, ['rope', 'boat'])
  for (const t of things) { const sq = squares(t.box); if (t.box[0] < g.x0 || t.box[1] < g.y0 || t.box[2] > g.x0 + g.nx * g.STEP || t.box[3] > g.y0 + g.ny * g.STEP || sq.some(k => g.code[k] === Gr.IS.OUT)) note('ground plan outside the country', t.id)
    if (!Si.SHORE[t.type] && sq.some(k => g.wet[k])) note('ground plan in water', t.id); if (sq.some(k => g.way[k] && g.code[k] === Gr.IS.ROAD)) note('ground plan on the road', t.id)
    if (t.access && t.access.ok === false) note('no access', t.id)
    const pts = t.connection && t.connection.pts; if (pts) for (const p of pts) { const k = g.idx(p[0], p[1]); if (k < 0) { note('way leaves the country', t.id); break } if (g.wet[k] && !g.deck[k] && !Si.SHORE[t.type]) { note('way through water', t.id); break }
        if (things.some(u => u !== t && p[0] > u.box[0] + 0.25 && p[0] < u.box[2] - 0.25 && p[1] > u.box[1] + 0.25 && p[1] < u.box[3] - 0.25)) { note('way through a building', t.id); break } } }
  // bridges lead somewhere one can walk; resource land can be got to; how much of the open ground hangs together
  let deck = 0, crossed = 0, open = 0, joined = 0; for (let k = 0; k < g.N; k++) { if (g.deck[k]) { deck++; if (reach.from[k] >= 0) crossed++ } if (Gr.walkable(g, k)) { open++; if (reach.from[k] >= 0) joined++ } }
  if (deck && !crossed) note('bridge nobody reaches', deck); sum.leastMovement = Math.min(sum.leastMovement, +(joined / open).toFixed(3))
  for (const q of region.sites.filter(q => q.at)) if (!squares([q.at[0] - 3, q.at[1] - 3, q.at[0] + 3, q.at[1] + 3]).some(k => far.from[k] >= 0)) note('resource land out of reach', q.id)
  const map = Geo.areas(g, region.sites), areas = map.areas; sum.edgeScenery = (sum.edgeScenery || 0) + map.scenery.length; if (areas.some(a => a.terrain === 'marsh')) sum.marshCountries++; sum.marshAreas = (sum.marshAreas || 0) + areas.filter(a => a.terrain === 'marsh').length; for (const a of areas) { sum[a.reach] = (sum[a.reach] || 0) + 1; if (a.reach === 'fault') note('area cut off by the generator', a.id) }
  const pads = Gr.pads(g, things); sum.deepest = +Math.max(sum.deepest, ...pads.map(p => Math.max(p.cut, p.fill))).toFixed(2); sum.countries++; sum.things += pads.length; sum.level += pads.filter(p => p.level).length; sum.wall += pads.filter(p => p.edge === 'wall').length; if (!region.food) sum.noFood++
}
console.log(JSON.stringify({ sum, bad: Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, { n: v.length, first: v.slice(0, 5) }])) }))
process.exit(Object.keys(bad).length ? 1 : 0)
