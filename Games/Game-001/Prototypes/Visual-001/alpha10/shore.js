// ALPHA 11D.1: where a fishing hut or a water mill stands and which of its parts are where. The land rules of 10G.3
// (tools/settlement-world, SHORE and shoreCheck) say which parts may reach into water. A new fishing hut needs water (ALPHA 12 I4):
// without a lake shore near it takes the nearest bank that one of its drawings fits (BANKS, village art G5.1), up to REACH tiles away.
// Where there is none, and for a water mill without its shore, the building is a dry stand-in: nothing in the water. A place that is
// already kept is never changed.
//   EF11Shore.place(type, near, { ground, things, sites, gr, owner? }) -> { x, y, axis: 'x' | 'y' | 'dry' }
//   EF11Shore.parts(type, at, axis, sites) -> { hut: [x0, y0, x1, y1], deck: rect | null, wheel: rect | null }
(function (root) {
  'use strict'
  const TYPES = ['fishing_hut', 'watermill'], RADIUS = 8
  // local [a0, b0, a1, b1]: the jetty from the shore into the water
  const JETTY = [-0.02, -0.3, 0.3, 0.85]
  // the three banks a fishing hut can be drawn on, as tools/village-art has them (HUTS; tests/shore.check.cjs keeps them equal)
  const HUT_DRY = [[-1, -1, 1, -0.3], [-0.92, -0.3, 0.34, 0]], HUT_WALK = [[-0.06, -0.08], [-0.06, 0.04], [-1, 0.04]]
  const LANDING = [[-0.5, 0.66, 0.8, 1]]
  const BANKS = { lake: { needs: 'still', wet: [[-0.34, 0.24, 0.8, 1]], dry: HUT_DRY, walk: HUT_WALK }, short: { needs: 'still', wet: LANDING, dry: HUT_DRY, walk: HUT_WALK }, river: { needs: 'flowing', wet: LANDING, dry: HUT_DRY, walk: HUT_WALK } }
  const REACH = 40, STEP = 0.4
  const points = r => { const out = [], nx = Math.max(1, Math.ceil((r[2] - r[0]) / 0.25)), ny = Math.max(1, Math.ceil((r[3] - r[1]) / 0.25)); for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) out.push([r[0] + (r[2] - r[0]) * i / nx, r[1] + (r[3] - r[1]) * j / ny]); return out }
  function fits(bank, x, y, axis, water, ground) {
    const put = p => axis === 'y' ? [x + p[1], y + p[0]] : [x + p[0], y + p[1]]
    if (!bank.wet.every(r => points(r).every(p => water(...put(p)) === bank.needs))) return false
    if (bank.dry.some(r => points(r).some(p => { const q = put(p); return water(...q) || ground(...q) }))) return false
    const w = bank.walk
    return !w.some((p, i) => i && [0, 0.25, 0.5, 0.75, 1].some(k => water(...put([w[i - 1][0] + (p[0] - w[i - 1][0]) * k, w[i - 1][1] + (p[1] - w[i - 1][1]) * k]))))
  }
  // the bank nearest to `near` that `accept` takes, or null
  function nearestBank(near, env, accept) {
    const n = Math.round(REACH / STEP), list = []
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) list.push([i * i + j * j, i, j])
    list.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
    for (const [, i, j] of list) {
      const x = Math.round((near[0] + i * STEP) * 100) / 100, y = Math.round((near[1] + j * STEP) * 100) / 100
      // only where the water of a landing would lie, on one side or the other
      if (!env.water(x + 0.15, y + 0.86) && !env.water(x + 0.86, y + 0.15)) continue
      for (const k in BANKS) for (const axis of ['x', 'y']) if (fits(BANKS[k], x, y, axis, env.water, env.ground) && accept({ at: [x, y], box: [x - 1, y - 1, x + 1, y + 1] })) return { x, y, axis }
    }
    return null
  }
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
    if (r) return { x: r.at[0], y: r.at[1], axis: r.axis }
    const clear = q => own(q) && !e.things.some(t => t.box[0] < q.box[2] && t.box[2] > q.box[0] && t.box[1] < q.box[3] && t.box[3] > q.box[1])
    return type === 'fishing_hut' && nearestBank(near, e, clear) || { x: near[0], y: near[1], axis: 'dry' }
  }
  function parts(type, at, axis, S) {
    const s = S.SHORE[type]
    if (axis === 'dry') return { hut: [at[0] - 0.8, at[1] - 0.5, at[0] + 0.8, at[1] + 0.5], deck: null, wheel: null }
    const put = (a, b) => axis === 'y' ? [at[0] + b, at[1] + a] : [at[0] + a, at[1] + b]
    const rect = r => { const p = put(r[0], r[1]), q = put(r[2], r[3]); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])] }
    return { hut: rect(s.dry[0]), deck: type === 'fishing_hut' ? rect(JETTY) : null, wheel: type === 'watermill' ? rect(s.clear[0]) : null }
  }
  // Can a new fishing hut near this building have water? (region.patch.json: then its fishing land stays)
  const reaches = (q, wide, sites, gr) => q.type === 'fishing_hut' && ['x', 'y'].includes(place('fishing_hut', [(q.box[0] + q.box[2]) / 2, (q.box[1] + q.box[3]) / 2], { ground: wide.ground, things: [], sites, gr, owner: wide.found.owner }).axis)
  const api = { TYPES, BANKS, place, parts, reaches }
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EF11Shore = api
})(typeof globalThis !== 'undefined' ? globalThis : this);
