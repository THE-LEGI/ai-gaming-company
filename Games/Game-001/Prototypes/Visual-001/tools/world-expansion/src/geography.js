// ALPHA 10G.2: stable geographical areas of a country, for later exploration. Pure data, not loaded by the game page yet.
//   areas(ground, parcels) -> { home, start: [ids], areas: [{ id, x, y, terrain, distance, links, parcels: [ids] }] }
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
    for (let k = 0; k < g.N; k++) { const [x, y] = g.mid(k), [i, j] = at(x, y), key = id(i, j); let a = sum.get(key); if (!a) sum.set(key, a = { x: i, y: j, n: 0, wet: 0, wood: 0, steep: 0, h: 0 }); a.n++; if (g.wet[k]) a.wet++; if (g.wood[k]) a.wood++; if (g.lie[k] > Gr.LAY.steep) a.steep++; a.h += Math.max(0, g.height(x, y)); }
    // what covers most decides; no marsh: the ground does not tell it
    const terrain = a => a.wet > a.n * 0.5 ? 'water' : a.steep > a.n * 0.35 && a.h / a.n > 1.5 ? 'mountain' : a.steep > a.n * 0.15 ? 'hills' : a.wood > a.n * 0.3 ? 'forest' : g.dry ? 'dry' : 'meadow';
    const home = of(WORKS), h = at(...WORKS), out = [...sum].map(([key, a]) => ({ id: key, x: a.x, y: a.y, terrain: terrain(a), distance: Math.max(1, Math.abs(a.x - h[0]) + Math.abs(a.y - h[1])), links: [id(a.x - 1, a.y), id(a.x + 1, a.y), id(a.x, a.y - 1), id(a.x, a.y + 1)].filter(q => sum.has(q)), parcels: [] }));
    const index = new Map(out.map(a => [a.id, a])), start = new Set([home]);
    for (const p of parcels || []) { if (!p.at) continue; const a = index.get(of(p.at)); if (!a) continue; a.parcels.push(p.id); if (p.owned || p.accessible) start.add(a.id); }
    return { size: SIZE, home, start: [...start], areas: out };
  }
  const api = { SIZE, of, areas };
  if (node) module.exports = api; else root.EFWorldGeography = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
