// ALPHA 12 I4: which drawing of tools/village-art stands for a building of the game at its place, or which substitute, and why.
//   EF11Village.of(item, { shore(type, at, axis) -> bool }) -> null (not a village building) | { draw, axis } | { substitute: 'dry', why }
(function (root) {
  'use strict'
  const TYPES = ['timber_house', 'house', 'brick_house', 'apartment', 'farm', 'windmill', 'warehouse', 'granary', 'bakery', 'watermill', 'fishing_hut', 'station', 'tower', 'garden', 'grain_field']
  const SHORE = ['fishing_hut', 'watermill']
  const WHY = { fishing_hut: 'no still water in front: a hut without jetty, not the fishing hut with its jetty on land', watermill: 'no running water at the wheel: a house without wheel' }
  function of(it, env) {
    if (it.view !== 'works' || !TYPES.includes(it.type)) return null
    if (!SHORE.includes(it.type)) return { draw: it.type, axis: 'x' }
    // a place of 10G.3 says which way the water lies; a building of an older save is looked at where it stands and is never moved
    const axis = it.axis || ['x', 'y'].find(a => env.shore(it.type, it.at, a))
    return axis === 'x' || axis === 'y' ? { draw: it.type, axis } : { substitute: 'dry', why: WHY[it.type] }
  }
  const api = { TYPES, SHORE, of }
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EF11Village = api
})(typeof globalThis !== 'undefined' ? globalThis : this);
