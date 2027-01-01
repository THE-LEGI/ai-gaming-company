// ALPHA 10G.2 / 12 W3: stable geographical areas of a country with their real neighbours, for expeditions. Pure data, not loaded by the game page yet.
//   areas(ground, parcels) -> { home, start: [ids], owned: [ids], areas: [{ id, x, y, terrain, distance, links, detour, parcels: [ids] }] }
// links: neighbours with a real way across the common edge (walked from the works: no building, no water), or by boat from a shore and over water.
// distance: links walked from home (null: no way at all). detour: a mountain that a road or path crosses needs no rope. Ownership and access come from
// the land register (parcels): known(parcels) says again after a purchase which areas must not be discovered anew.
// An area is a square of SIZE x SIZE tiles counted from the world's own origin, so its id does not change when the frame grows or when a piece of
// land is moved: 'g:<x>:<y>'. Ids are only unique inside one world (keep the world's id beside them).
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Gr = root.EFWorldGround || require('../../settlement-world/src/ground.js');
  const SIZE = 8, WORKS = [9.5, 6];
  const at = (x, y) => [Math.floor(x / SIZE), Math.floor(y / SIZE)], id = (x, y) => 'g:' + x + ':' + y;
  const of = p => id(...at(p[0], p[1]));
  function areas(g, parcels) {
    const sum = new Map();
    for (let k = 0; k < g.N; k++) { if (g.code[k] === Gr.IS.OUT) continue;          // beyond the frame: no land
      const [x, y] = g.mid(k), [i, j] = at(x, y), key = id(i, j); let a = sum.get(key); if (!a) sum.set(key, a = { x: i, y: j, n: 0, wet: 0, wood: 0, steep: 0, h: 0, way: 0 }); a.n++; if (g.way[k]) a.way++; if (g.wet[k]) a.wet++; if (g.wood[k]) a.wood++; if (g.lie[k] > Gr.LAY.steep) a.steep++; a.h += Math.max(0, g.height(x, y)); }
    // what covers most decides; no marsh: the ground does not tell it
    const terrain = a => a.wet > a.n * 0.5 ? 'water' : a.steep > a.n * 0.35 && a.h / a.n > 1.5 ? 'mountain' : a.steep > a.n * 0.15 ? 'hills' : a.wood > a.n * 0.3 ? 'forest' : g.dry ? 'dry' : 'meadow';
    const home = of(WORKS), kind = new Map([...sum].map(([key, a]) => [key, terrain(a)]));
    const out = [...sum].map(([key, a]) => ({ id: key, x: a.x, y: a.y, terrain: kind.get(key), distance: null,
      links: [id(a.x - 1, a.y), id(a.x + 1, a.y), id(a.x, a.y - 1), id(a.x, a.y + 1)],
      detour: kind.get(key) === 'mountain' && a.way ? { avoids: ['rope'], factor: 1.5 } : null, parcels: [] }));
    // A link is a real way: between squares one can walk to from the works without passing a building or water. Water is reached by boat from such a shore
    // and over water further on; one does not land where no way goes.
    const index = new Map(out.map(a => [a.id, a])), w = walk(g), pairs = new Set(), join = (a, b) => { if (a !== b && index.has(a) && index.has(b)) pairs.add(a + '|' + b).add(b + '|' + a); };
    const water = k => g.code[k] !== Gr.IS.OUT && g.wet[k] && !g.solid[k], sea = k => water(k) && kind.get(of(g.mid(k))) === 'water';
    for (let k = 0; k < g.N; k++) for (const q of [k % g.nx < g.nx - 1 ? k + 1 : -1, k + g.nx < g.N ? k + g.nx : -1]) { if (q < 0) continue; const a = of(g.mid(k)), b = of(g.mid(q)); if (a === b) continue;
      if (w.from[k] >= 0 && w.from[q] >= 0 || sea(k) && sea(q) || w.from[k] >= 0 && sea(q) || w.from[q] >= 0 && sea(k)) join(a, b); }
    for (const a of out) a.links = a.links.filter(q => pairs.has(a.id + '|' + q));
    index.get(home).distance = 1; for (const q = [home]; q.length;) { const a = index.get(q.shift()); for (const l of a.links) { const b = index.get(l); if (b.distance === null) { b.distance = a.id === home ? 1 : a.distance + 1; q.push(l); } } }
    for (const p of parcels || []) { if (!p.at) continue; const a = index.get(of(p.at)); if (a) a.parcels.push(p.id); }
    const k = known(parcels), start = [...new Set([home].concat(k.accessible, k.owned).filter(q => index.has(q)))];
    return { size: SIZE, home, start, owned: k.owned.filter(q => index.has(q)), areas: out };
  }
  // every square one can walk to from the main road, and from where: from[k] -1 = not at all
  function walk(g) { const from = new Int32Array(g.N).fill(-1), start = g.idx(-8, 12.35), q = [start]; from[start] = start;
    for (let h = 0; h < q.length; h++) { const k = q[h], i = k % g.nx; for (const n of [i ? k - 1 : -1, i < g.nx - 1 ? k + 1 : -1, k - g.nx, k + g.nx]) if (n >= 0 && n < g.N && from[n] < 0 && g.code[n] !== Gr.IS.OUT && Gr.walkable(g, n)) { from[n] = k; q.push(n); } }
    return { from, start }; }
  // the way a party walks into an area (on the ground as it is now, so buildings put up since count): [[x, y], ...] or null. For a water area: to the shore.
  function route(g, areaId) { const w = walk(g); let end = -1;
    const shore = k => [1, -1, g.nx, -g.nx].some(d => { const n = k + d; return n >= 0 && n < g.N && g.wet[n] && of(g.mid(n)) === areaId; });
    const order = [w.start]; for (let h = 0; h < order.length && end < 0; h++) { const k = order[h]; if (of(g.mid(k)) === areaId || shore(k)) end = k; else for (const n of [k - 1, k + 1, k - g.nx, k + g.nx]) if (w.from[n] === k && n !== w.start) order.push(n); }
    if (end < 0) return null; const out = []; for (let k = end; ; k = w.from[k]) { out.push(g.mid(k)); if (k === w.start) break; } return out.reverse(); }
  function known(parcels) { const owned = new Set([of(WORKS)]), accessible = new Set(); for (const p of parcels || []) if (p.at) { if (p.owned) owned.add(of(p.at)); else if (p.accessible) accessible.add(of(p.at)); } return { owned: [...owned], accessible: [...accessible].filter(q => !owned.has(q)) }; }
  const api = { SIZE, of, areas, known, walk, route };
  if (node) module.exports = api; else root.EFWorldGeography = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
