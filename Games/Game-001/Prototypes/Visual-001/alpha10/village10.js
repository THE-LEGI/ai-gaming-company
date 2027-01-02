// ALPHA 12 I4: which drawing of tools/village-art stands for a building of the game at its place, or which substitute, and why.
//   EF11Village.of(item, { shore(type, at, axis, variant) -> bool }) -> null (not a village building) | { draw, axis, shore? } | { substitute: 'dry', why }
// The fishing hut has a drawing for every water beside it (village art G5.1): lake, short, river, and the net store where there is none.
(function (root) {
  'use strict'
  const TYPES = ['timber_house', 'house', 'brick_house', 'apartment', 'farm', 'windmill', 'warehouse', 'granary', 'bakery', 'watermill', 'fishing_hut', 'station', 'tower', 'garden', 'grain_field']
  const SHORE = ['fishing_hut', 'watermill']
  const WHY = { watermill: 'no running water at the wheel: a house without wheel' }
  function hut(it, env) {
    const axes = it.axis === 'y' ? ['y', 'x'] : ['x', 'y']
    for (const shore of ['lake', 'short', 'river']) for (const axis of axes) if (env.shore(it.type, it.at, axis, shore)) return { draw: it.type, axis, shore }
    // a place the planner turned to its water keeps that side; else no water is within reach of it
    return it.axis === 'x' || it.axis === 'y' ? { draw: it.type, axis: it.axis, shore: 'lake' } : { draw: it.type, axis: 'x', shore: 'store' }
  }
  function of(it, env) {
    if (it.view !== 'works' || !TYPES.includes(it.type)) return null
    if (!SHORE.includes(it.type)) return { draw: it.type, axis: 'x' }
    if (it.type === 'fishing_hut') return hut(it, env)
    // a place of 10G.3 says which way the water lies; a building of an older save is looked at where it stands and is never moved
    const axis = it.axis || ['x', 'y'].find(a => env.shore(it.type, it.at, a))
    return axis === 'x' || axis === 'y' ? { draw: it.type, axis } : { substitute: 'dry', why: WHY[it.type] }
  }
  const api = { TYPES, SHORE, of }
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EF11Village = api
})(typeof globalThis !== 'undefined' ? globalThis : this);
