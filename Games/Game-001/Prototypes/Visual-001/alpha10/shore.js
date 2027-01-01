// ALPHA 11D.1: where a fishing hut or a water mill stands and which of its parts are where. The land rules of 10G.3
// (tools/settlement-world, SHORE and shoreCheck) say which parts may reach into water. Without a suiting shore the building is a dry
// stand-in: a hut alone, nothing in the water. A place that is already kept is never changed.
//   EF11Shore.place(type, near, { ground, things, sites, gr, owner? }) -> { x, y, axis: 'x' | 'y' | 'dry' }
//   EF11Shore.parts(type, at, axis, sites) -> { hut: [x0, y0, x1, y1], deck: rect | null, wheel: rect | null }
(function (root) {
  'use strict'
  const TYPES = ['fishing_hut', 'watermill'], RADIUS = 8
  // local [a0, b0, a1, b1]: the jetty from the shore into the water
  const JETTY = [-0.02, -0.3, 0.3, 0.85]
  function place(type, near, env) {
    const S = env.sites, g = env.ground, G = env.gr
    // the same ground rule as for the standing buildings of a new country: free ground or the bank, not too steep
    const free = (x, y) => { const k = g.idx(x, y); return k < 0 ? 'outside' : g.code[k] !== G.IS.FREE && !(g.code[k] === G.IS.WATER && !g.inWater(x, y)) ? 'ground' : g.lie[k] > G.LAY.house ? 'steep' : null }
    const e = { water: S.waterOf(g), things: env.things || [], height: g.height, ground: free }
    for (const axis of ['x', 'y']) if (S.shoreCheck(type, near, axis, e).ok) return { x: near[0], y: near[1], axis }
    // moved only onto its own plot or land of nobody
    const owner = env.owner, number = owner && owner[g.idx(near[0], near[1])]
    const own = r => !owner || [r.box[0], r.at[0], r.box[2]].every(x => [r.box[1], r.at[1], r.box[3]].every(y => { const n = owner[g.idx(x, y)]; return n === number || n === 0 }))
    const r = S.shoreFind(type, e, { from: near, radius: RADIUS, step: 0.2, accept: own })
    return r ? { x: r.at[0], y: r.at[1], axis: r.axis } : { x: near[0], y: near[1], axis: 'dry' }
  }
  function parts(type, at, axis, S) {
    const s = S.SHORE[type]
    if (axis === 'dry') return { hut: [at[0] - 0.8, at[1] - 0.5, at[0] + 0.8, at[1] + 0.5], deck: null, wheel: null }
    const put = (a, b) => axis === 'y' ? [at[0] + b, at[1] + a] : [at[0] + a, at[1] + b]
    const rect = r => { const p = put(r[0], r[1]), q = put(r[2], r[3]); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])] }
    return { hut: rect(s.dry[0]), deck: type === 'fishing_hut' ? rect(JETTY) : null, wheel: type === 'watermill' ? rect(s.clear[0]) : null }
  }
  const api = { TYPES, place, parts }
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EF11Shore = api
})(typeof globalThis !== 'undefined' ? globalThis : this);
