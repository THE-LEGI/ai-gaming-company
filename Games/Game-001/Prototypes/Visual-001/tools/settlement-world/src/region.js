// Endless Factory - settlements in the real country: the region a game starts in. It grows from the works over the whole country (the old picture's
// border means nothing), follows the land (rivers, steep slopes and woods are dear to cross, roads cheap), takes in what a start needs and stops at
// about a quarter of the country. Seen is not owned. The same country always gives the same region.
//   find({ ground, found, buildings, bridged, biome })   buildings: placed examples (world-expansion showcase); a site exists only where one really stands
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), Gr = req('EFWorldGround', './ground.js'), Rt = req('EFWorldRoute', './route.js'), IS = Gr.IS;
  const CELL = 8, TARGET = 0.25, MOST = 0.3, WORKS = [9.5, 6], VERSION = 2;          // CELL: squares of 0.5 tiles
  // which building shows that a kind of land is there
  // wood and stone do not come from buildings: their sites come from the ground (resources.js, sites.js) and are given as o.sites
  const KIND = { farm: 'farm', fishing_hut: 'fish', sawmill: 'home' };
  // EXPERIMENTAL prices: making a way (per tile and per bridge) and buying the land
  const PRICE = { tile: 2, bridge: 40, land: { wood: 60, stone: 60, farm: 40, fish: 30, home: 40 } };
  const BEFORE = { quarry: 0, forestry: 0, pit: 1, irrigated_forest: 1, well_forest: 2, farm: 0, well_farm: 0 };
  function cells(g) { const nx = Math.ceil(g.nx / CELL), ny = Math.ceil(g.ny / CELL), of = k => Math.floor(Math.floor(k / g.nx) / CELL) * nx + Math.floor(k % g.nx / CELL), cost = new Float64Array(nx * ny), n = new Uint16Array(nx * ny);
    for (let k = 0; k < g.N; k++) { const c = of(k); n[c]++; cost[c] += g.way[k] ? 0.4 : g.wet[k] ? 6 : g.lie[k] > Gr.LAY.steep ? 3 : g.wood[k] ? 1.8 : 1; }
    for (let c = 0; c < cost.length; c++) cost[c] /= n[c] || 1; return { nx, ny, of, cost, n }; }
  // cheapest way from the works to every cell
  function spread(C, start) { const d = new Float64Array(C.cost.length).fill(Infinity), prev = new Int32Array(C.cost.length).fill(-1), done = new Uint8Array(C.cost.length), h = Rt.heap(); d[start] = 0; h.push(0, start);
    while (h.size) { const [v, c] = h.pop(); if (done[c]) continue; done[c] = 1; const i = c % C.nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = c + dj * C.nx + di; if (i + di < 0 || i + di >= C.nx || q < 0 || q >= d.length || done[q]) continue; const w = v + (C.cost[c] + C.cost[q]) / 2; if (w < d[q] - 1e-9) { d[q] = w; prev[q] = c; h.push(w, q); } } } return { d, prev }; }
  // which of the buildings that stand become land of the region: one per plot and kind. Asked before the other sites are searched, which keep off them.
  function built(o) { const g = o.ground, found = o.found, out = [], seen = new Set();
    for (const b of o.buildings) { const kind = KIND[b.type]; if (!kind) continue; const number = b.number !== undefined ? b.number : found.owner[g.idx(b.at[0], b.at[1])], plot = found.plots.find(p => p.number && p.number === number), id = (plot ? plot.id : 'country') + ':' + kind; if (seen.has(id)) continue;
      // in a dry country a field alone proves no water: a farm needs water that stays, or ground water for a well; without, it is no farm land
      let water = null; if (kind === 'farm' && g.dry && o.supply) { water = o.supply(b.at[0], b.at[1]); if (!water) continue; }
      seen.add(id); out.push({ b, kind, id, number, plot, water }); }
    return out; }
  function find(o) { const g = o.ground, found = o.found, C = cells(g), F = spread(C, C.of(g.idx(WORKS[0], WORKS[1]))), total = g.N, round = v => Math.round(v * 1000) / 1000;
    const crossed = new Map((o.bridged || []).map(b => [b.building, b.bridges.length]));
    // ---- the sites: land where the building of its kind really stands; its cells are those of the plot it stands on
    const sites = [], seen = new Set(), taken = built(o);
    for (const { b, kind, id, number, plot, water } of taken) { const own = new Set(), box = b.box; g.each(box[0], box[1], box[2], box[3], q => own.add(C.of(q))); if (number) for (let q = 0; q < g.N; q++) if (found.owner[q] === number) own.add(C.of(q));
      const near = [...own].sort((a, b) => F.d[a] - F.d[b] || a - b)[0];
      sites.push({ water, id, kind, method: kind === 'home' ? 'land' : kind, develop: 0, seconds: 0, at: b.at, box: b.box, building: b.id, plot: plot ? plot.id : null, number, cells: [...own], near, far: F.d[C.of(g.idx(b.at[0], b.at[1]))], road: Math.round(b.connection.length * 10) / 10, bridges: crossed.get(b.id) || 0 }); }
    for (const s of o.sites || []) sites.push(Object.assign({ number: 0, plot: null, near: s.cells.slice().sort((a, b) => F.d[a] - F.d[b] || a - b)[0] }, s));
    sites.sort((a, b) => (BEFORE[a.method] || 0) - (BEFORE[b.method] || 0) || a.far - b.far || (a.id < b.id ? -1 : 1));      // what nature offers before what must be prepared
    const first = kind => sites.find(s => s.kind === kind && !s.develop), fallback = [];       // a start needs no preparation
    // a stone village where no rock can be worked as it stands brings the excavation it has already dug, as a farm village brings its well
    if (!first('stone') && !first('wood')) { const dug = sites.find(s => s.kind === 'stone' && s.method === 'pit'); if (dug) Object.assign(dug, { develop: 0, seconds: 0 }); }
    const home = first('home'); if (!home) return { version: VERSION, world: g.world, failed: 'no_place_for_a_sawmill', sites: [] };
    // ---- the living: stone in dry country, wood elsewhere; the other one only where the first is not to be had near enough
    const order = o.biome === 'arid' ? ['stone', 'wood'] : ['wood', 'stone'], farm = first('farm'), fish = first('fish');       // a village starts with its farm; fishing only where no farm land is to be had
    const path = c => { const l = []; for (; c >= 0; c = F.prev[c]) l.push(c); return l; };
    const need = list => { const set = new Set(); for (const s of list) { for (const c of s.cells) set.add(c); for (const c of s.cells) for (const q of path(c)) set.add(q); } return set; };
    const size = set => { let n = 0; for (const c of set) n += C.n[c]; return n / total; };
    const food = farm && (!fish || size(need([home, farm])) <= MOST) ? farm : fish || null;
    const choices = order.map(first).filter(Boolean); if (!choices.length) return { version: VERSION, world: g.world, failed: 'no_wood_and_no_stone', sites: [] };
    let industry = choices.find(s => size(need([home, s].concat(food || []))) <= MOST);
    if (!industry) { industry = choices.slice().sort((a, b) => size(need([home, a].concat(food || []))) - size(need([home, b].concat(food || []))))[0]; fallback.push('start_region_above_' + MOST * 100 + '_percent'); }
    if (industry.kind !== order[0]) fallback.push('starts_with_' + industry.kind + '_instead_of_' + order[0]);
    if (!food) fallback.push('no_farm_or_fishing_water_gardens_only');
    const start = [home, industry].concat(food || []), set = need(start);
    // ---- something to grow into: at least one further site is in view
    const further = sites.find(s => !start.includes(s) && (s.kind === 'wood' || s.kind === 'stone') && s.kind !== industry.kind) || sites.find(s => !start.includes(s));
    if (further) { const more = need(start.concat(further)); if (size(more) <= MOST) for (const c of more) set.add(c); }
    // ---- round it off to about a quarter: the cheapest land next (every cell's way from the works is cheaper than the cell, so all stays joined)
    const rest = [...C.cost.keys()].filter(c => !set.has(c) && F.d[c] < Infinity).sort((a, b) => F.d[a] - F.d[b] || a - b);
    let n = 0; for (const c of set) n += C.n[c]; for (const c of rest) { if (n >= total * TARGET) break; set.add(c); n += C.n[c]; }
    const explored = [...set].sort((a, b) => a - b), inView = s => s.cells.filter(c => set.has(c)).length >= s.cells.length / 2;
    if (!sites.some(s => !start.includes(s) && inView(s))) fallback.push('no_further_site_in_view');
    let owned = 0; for (let q = 0; q < g.N; q++) if (found.owner[q] && start.some(s => s.number === found.owner[q])) owned++;
    for (const s of start) if (!s.number) g.each(s.box[0], s.box[1], s.box[2], s.box[3], () => { owned++; });
    return { version: VERSION, world: g.world, industry: industry.kind, food: food ? food.kind : null, explored: round(n / total), owned: round(owned / total), outsideOldPicture: round(o.old ? explored.reduce((m, c) => { const x = g.x0 + (c % C.nx * CELL + CELL / 2) * Gr.STEP, y = g.y0 + (Math.floor(c / C.nx) * CELL + CELL / 2) * Gr.STEP; return m + (o.old(x, y) ? 0 : C.n[c]); }, 0) / n : 0),
      fallback, grid: { nx: C.nx, ny: C.ny, cell: CELL * Gr.STEP, x0: g.x0, y0: g.y0 }, cells: explored,
      sites: sites.map(s => { const mine = start.includes(s); return { levelled: !!s.levelled, variant: s.variant || null, id: s.id, kind: s.kind, method: s.method, develop: s.develop, seconds: s.seconds, water: s.water ? Object.assign({}, s.water, mine && s.water.source === 'well' ? { cost: 0, seconds: 0, built: true } : null) : null, at: s.at, discovered: mine || inView(s), accessible: mine, owned: mine, road: s.road, bridges: s.bridges, access: Math.ceil(PRICE.tile * s.road) + PRICE.bridge * s.bridges, price: PRICE.land[s.kind], cells: s.cells }; }) }; }
  const api = { VERSION, CELL, TARGET, MOST, PRICE, KIND, cells, spread, WORKS, built, find };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFWorldRegion = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
