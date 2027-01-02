// ALPHA 10G.2 / 12 W3: stable geographical areas of a country with their real neighbours, for expeditions. Pure data, not loaded by the game page yet.
//   areas(ground, parcels) -> { home, start: [ids], owned: [ids], areas: [{ id, x, y, terrain, distance, links, needs, detour, parcels: [ids] }] }
// links: neighbours with a real way across the common edge. needs: gear without which one cannot get there ('rope', 'boat').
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
  // RULES 2 (Alpha 12): wetlands. A world made with rules 1 is read with rules 1; a saved exploration keeps the areas it was made with anyway.
  const RULES = 2, DAMP = 0.12;
  // wet ground: flat, open, with water at most NEAR tiles away in a straight line (middle to middle) that it hardly stands above. Never in dry country.
  const NEAR = 1.5;
  function damp(g, k) { if (g.dry || g.code[k] === Gr.IS.OUT || g.wet[k] || g.solid[k] || g.lie[k] > 0.15) return false; const i = k % g.nx, j = (k - i) / g.nx, r = Math.floor(NEAR / Gr.STEP);
    let here; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = i + dx, y = j + dy; if (x < 0 || y < 0 || x >= g.nx || y >= g.ny || Math.hypot(dx, dy) * Gr.STEP > NEAR || !g.wet[y * g.nx + x]) continue;
      if (here === undefined) here = g.height(...g.mid(k)); if (here - g.height(...g.mid(y * g.nx + x)) <= 0.25) return true; }          // one suitable water is enough; one too deep says nothing about the rest
    return false; }
  // where the reeds of a marsh area stand, for drawing: the middles of its wet squares
  function marsh(g, areaId) { const out = []; for (let k = 0; k < g.N; k++) if (of(g.mid(k)) === areaId && damp(g, k)) out.push(g.mid(k)); return out; }
  function areas(g, parcels, o) {
    const rules = (o && o.rules) || RULES;
    const sum = new Map();
    for (let k = 0; k < g.N; k++) { if (g.code[k] === Gr.IS.OUT) continue;          // beyond the frame: no land
      const [x, y] = g.mid(k), [i, j] = at(x, y), key = id(i, j); let a = sum.get(key); if (!a) sum.set(key, a = { x: i, y: j, n: 0, wet: 0, trees: 0, steep: 0, h: 0, way: 0 }); a.n++; if (g.way[k]) a.way++; if (g.wet[k]) a.wet++; a.trees += g.wood[k]; if (g.wood[k]) a.wood = (a.wood || 0) + 1; if (rules > 1 && damp(g, k)) a.damp = (a.damp || 0) + 1; if (g.lie[k] > Gr.LAY.steep) a.steep++; a.h += Math.max(0, g.height(x, y)); }
    // what covers most decides; marsh from rules 2 on
    const terrain = a => a.wet > a.n * 0.5 ? 'water' : a.steep > a.n * 0.35 && a.h / a.n > 1.5 ? 'mountain' : a.steep > a.n * 0.15 ? 'hills' : (a.damp || 0) >= DAMP * a.n ? 'marsh' : (rules > 1 ? a.trees >= FOREST * a.n / 256 : (a.wood || 0) > a.n * 0.3) ? 'forest' : g.dry ? 'dry' : 'meadow';
    const home = of(WORKS), kind = new Map([...sum].map(([key, a]) => [key, terrain(a)]));
    const out = [...sum].map(([key, a]) => ({ id: key, x: a.x, y: a.y, terrain: kind.get(key), distance: null,
      links: [id(a.x - 1, a.y), id(a.x + 1, a.y), id(a.x, a.y - 1), id(a.x, a.y + 1)],
      detour: kind.get(key) === 'mountain' && a.way ? { avoids: ['rope'], factor: 1.5 } : null, parcels: [] }));
    // A link is a real way over real squares (never through a building or rock that stands). needs: what it takes to get there at all, the cheapest that
    // does: nothing (a way or open ground), a rope (ground too steep to walk), a boat (water), both.
    const index = new Map(out.map(a => [a.id, a])), tiers = TIERS.map(gear => walk(g, gear)), need = new Map([[home, 0]]), pairs = new Set();
    for (let t = 0; t < TIERS.length; t++) for (let k = 0; k < g.N; k++) if (tiers[t].from[k] >= 0) { const key = of(g.mid(k)); if (index.has(key) && !need.has(key) && (g.wet[k] ? kind.get(key) === 'water' : true)) need.set(key, t); }
    for (let k = 0; k < g.N; k++) for (const q of [k % g.nx < g.nx - 1 ? k + 1 : -1, k + g.nx < g.N ? k + g.nx : -1]) { if (q < 0) continue; const a = of(g.mid(k)), b = of(g.mid(q)); if (a === b || !need.has(a) || !need.has(b)) continue;
      const w = tiers[UNION[need.get(a)][need.get(b)]]; if (w.from[k] >= 0 && w.from[q] >= 0) pairs.add(a + '|' + b).add(b + '|' + a); }
    for (const a of out) { a.links = a.links.filter(q => pairs.has(a.id + '|' + q)); a.needs = need.has(a.id) ? TIERS[need.get(a.id)].slice() : []; if (a.needs.includes('rope')) a.detour = null; }
    index.get(home).distance = 1; for (const q = [home]; q.length;) { const a = index.get(q.shift()); for (const l of a.links) { const b = index.get(l); if (b.distance === null) { b.distance = a.id === home ? 1 : a.distance + 1; q.push(l); } } }
    for (const p of parcels || []) { if (!p.at) continue; const a = index.get(of(p.at)); if (a) a.parcels.push(p.id); }
    const k = known(parcels), start = [...new Set([home].concat(k.accessible, k.owned).filter(q => index.has(q)))];
    // why an area stays out of reach: 'natural' (nothing to stand on), 'infrastructure' (a road, cut or bridge would do it), 'fault' (there is ground to
    // stand on and only the edge of the made country keeps one from it). 'equipment' marks what gear opens.
    const infra = walk(g, ['rope', 'boat', 'works']), stand = new Set(), built = new Set(); for (let k = 0; k < g.N; k++) { if (g.code[k] === Gr.IS.OUT) continue; if (Gr.walkable(g, k)) stand.add(of(g.mid(k))); if (infra.from[k] >= 0) built.add(of(g.mid(k))); }
    for (const a of out) a.reach = need.has(a.id) ? (a.needs.length ? 'equipment' : 'open') : built.has(a.id) ? 'infrastructure' : stand.has(a.id) ? 'fault' : 'natural';
    // A piece of land that only the edge of the made country cuts off, with no land anyone could own on it, is scenery, not a place to set out for.
    const scenery = rules > 1 ? out.filter(a => a.reach === 'fault' && !a.parcels.length).map(a => a.id) : [];
    return { rules, size: SIZE, home, start, owned: k.owned.filter(q => index.has(q)), areas: out.filter(a => !scenery.includes(a.id)), scenery };
  }
  const TIERS = [[], ['rope'], ['boat'], ['rope', 'boat']], UNION = [[0, 1, 2, 3], [1, 1, 3, 3], [2, 3, 2, 3], [3, 3, 3, 3]], FOREST = 24;          // FOREST: trees that make a forest deposit
  const CLIMB = new Set([Gr.IS.FREE, Gr.IS.FIELD, Gr.IS.STEEP, Gr.IS.LANDMARK]);
  const passes = (g, k, gear) => Gr.walkable(g, k)
    || !g.wet[k] && !g.solid[k] && (g.code[k] === Gr.IS.ROAD || g.code[k] === Gr.IS.PATH) && g.lie[k] <= Gr.LAY.walk          // the verge of a way one can see
    || gear.includes('works') && (g.code[k] === Gr.IS.STEEP || g.code[k] === Gr.IS.BUILDING && g.stone[k] > 0 || g.wet[k] > 0)          // what a road, a cut or a bridge could pass
    || gear.includes('boat') && g.wet[k] > 0 && !g.solid[k]
    || gear.includes('rope') && !g.wet[k] && !g.solid[k] && CLIMB.has(g.code[k]);
  // every square one can get to from the main road with this gear, and from where: from[k] -1 = not at all
  function walk(g, gear) { gear = gear || []; const from = new Int32Array(g.N).fill(-1), start = g.idx(-8, 12.35), q = [start]; from[start] = start;
    for (let h = 0; h < q.length; h++) { const k = q[h], i = k % g.nx; for (const n of [i ? k - 1 : -1, i < g.nx - 1 ? k + 1 : -1, k - g.nx, k + g.nx]) if (n >= 0 && n < g.N && from[n] < 0 && g.code[n] !== Gr.IS.OUT && passes(g, n, gear)) { from[n] = k; q.push(n); } }
    return { from, start }; }
  // the way a party takes into an area with the gear it needs (on the ground as it is now): [[x, y], ...] or null
  function route(g, areaId, needs) { const w = walk(g, needs); let end = -1;
    const order = [w.start]; for (let h = 0; h < order.length && end < 0; h++) { const k = order[h]; if (of(g.mid(k)) === areaId) end = k; else for (const n of [k - 1, k + 1, k - g.nx, k + g.nx]) if (w.from[n] === k && n !== w.start) order.push(n); }
    if (end < 0) return null; const out = []; for (let k = end; ; k = w.from[k]) { out.push(g.mid(k)); if (k === w.start) break; } return out.reverse(); }
  function known(parcels) { const owned = new Set([of(WORKS)]), accessible = new Set(); for (const p of parcels || []) if (p.at) { if (p.owned) owned.add(of(p.at)); else if (p.accessible) accessible.add(of(p.at)); } return { owned: [...owned], accessible: [...accessible].filter(q => !owned.has(q)) }; }
  const api = { SIZE, of, areas, known, walk, route, passes, damp, marsh, RULES };
  if (node) module.exports = api; else root.EFWorldGeography = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
