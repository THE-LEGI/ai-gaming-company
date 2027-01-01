// ALPHA 10G.2 / 12 W3: stable geographical areas of a country with their real neighbours, for expeditions. Pure data, not loaded by the game page yet.
//   areas(ground, parcels) -> { home, start: [ids], owned: [ids], areas: [{ id, x, y, terrain, distance, links, detour, parcels: [ids] }] }
// links: neighbours one can really get to: on foot across the common edge (a way, or open ground), or by boat where one side is water.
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
    const foot = new Set(), cross = (k, q, key) => { if (g.code[q] === Gr.IS.OUT || !Gr.walkable(g, k) || !Gr.walkable(g, q)) return; const other = of(g.mid(q)); if (other !== key) foot.add(key + '|' + other).add(other + '|' + key); };
    for (let k = 0; k < g.N; k++) { if (g.code[k] === Gr.IS.OUT) continue;          // beyond the frame: no land
      const [x, y] = g.mid(k), [i, j] = at(x, y), key = id(i, j); let a = sum.get(key); if (!a) sum.set(key, a = { x: i, y: j, n: 0, wet: 0, wood: 0, steep: 0, h: 0, way: 0 }); a.n++; if (g.way[k]) a.way++; if (k % g.nx < g.nx - 1) cross(k, k + 1, key); if (k + g.nx < g.N) cross(k, k + g.nx, key); if (g.wet[k]) a.wet++; if (g.wood[k]) a.wood++; if (g.lie[k] > Gr.LAY.steep) a.steep++; a.h += Math.max(0, g.height(x, y)); }
    // what covers most decides; no marsh: the ground does not tell it
    const terrain = a => a.wet > a.n * 0.5 ? 'water' : a.steep > a.n * 0.35 && a.h / a.n > 1.5 ? 'mountain' : a.steep > a.n * 0.15 ? 'hills' : a.wood > a.n * 0.3 ? 'forest' : g.dry ? 'dry' : 'meadow';
    const home = of(WORKS), kind = new Map([...sum].map(([key, a]) => [key, terrain(a)]));
    const out = [...sum].map(([key, a]) => ({ id: key, x: a.x, y: a.y, terrain: kind.get(key), distance: null,
      links: [id(a.x - 1, a.y), id(a.x + 1, a.y), id(a.x, a.y - 1), id(a.x, a.y + 1)].filter(q => sum.has(q) && (foot.has(key + '|' + q) || kind.get(key) === 'water' || kind.get(q) === 'water')),
      detour: kind.get(key) === 'mountain' && a.way ? { avoids: ['rope'], factor: 1.5 } : null, parcels: [] }));
    const index = new Map(out.map(a => [a.id, a]));
    index.get(home).distance = 1; for (const q = [home]; q.length;) { const a = index.get(q.shift()); for (const l of a.links) { const b = index.get(l); if (b.distance === null) { b.distance = a.id === home ? 1 : a.distance + 1; q.push(l); } } }
    for (const p of parcels || []) { if (!p.at) continue; const a = index.get(of(p.at)); if (a) a.parcels.push(p.id); }
    const k = known(parcels), start = [...new Set([home].concat(k.accessible, k.owned).filter(q => index.has(q)))];
    return { size: SIZE, home, start, owned: k.owned.filter(q => index.has(q)), areas: out };
  }
  function known(parcels) { const owned = new Set([of(WORKS)]), accessible = new Set(); for (const p of parcels || []) if (p.at) { if (p.owned) owned.add(of(p.at)); else if (p.accessible) accessible.add(of(p.at)); } return { owned: [...owned], accessible: [...accessible].filter(q => !owned.has(q)) }; }
  const api = { SIZE, of, areas, known };
  if (node) module.exports = api; else root.EFWorldGeography = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
