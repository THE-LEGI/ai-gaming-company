// Endless Factory - settlements in the real country (ALPHA 10D.1). Reads the ground of the country that the game draws. No generator: it is given the
// finished `site` (EFSite of the hand-made country, or EFProcGenAdapter of a generated one; both have the same shape) and only asks it questions.
//   EFWorldGround.read({ site, record, areas, catalog })    areas: EFProcGen.factory().factory.areas, catalog: EFProcGenCatalog. Nothing given is changed.
//   widen: [left, top, right, bottom] in design pixels: the picture as if it showed that much more (only for the study of an extension, capacity.js)
// Units: tiles of the game (1 tile = 2 m), height in the same unit. The raster has squares of half a tile. Everything is a pure function of the country.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), World = req('EFEcoWorld', '../../economy/src/world.js'), STEP = 0.5, ZX = 73.485 / 60;
  // what a square is. FREE and FIELD are the only ones that can be used; FIELD (fields, orchard, pasture that are drawn there) for farmland only.
  const IS = { FREE: 0, OUT: 1, WORKS: 2, WATER: 3, ROAD: 4, PATH: 5, BUILDING: 6, LANDMARK: 7, STEEP: 8, FIELD: 9 };
  const WHY = ['free', 'outside', 'works', 'water', 'road', 'path', 'building', 'landmark', 'steep', 'field'];
  // the lay of the land: most height difference within a tile and a half. A house also needs less than FLOOR over its whole footprint, the rule by which
  // world/land.js puts its own houses. farm: about 18 in 100, rail before earthworks about 12 in 100.
  const FLOOR = 0.55, LAY = { house: 0.45, farm: 0.3, rail: 0.2, walk: 0.75, cart: 0.45, steep: 0.6 };
  const MARK = { windmill: 1, lookout: 1, church: 1, cabin: 1, oak: 1, deer: 1, fallenTree: 1, campfire: 1, well: 1, jetty: 1 }, HARD = { windmill: 1, lookout: 1, church: 1, cabin: 1, well: 1 }, SKY = { birds: 1 }, SMALL = { sheep: 1, haybale: 1, scarecrow: 1, birch: 1, bush: 1, duck: 1, rowboat: 1, fisher: 1 };
  const hyp = Math.hypot, inPoly = (p, x, y) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) o = !o; } return o; };
  const distSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0; return hyp(x - a[0] - dx * t, y - a[1] - dy * t); };
  const distLine = (x, y, p) => { let d = 1e9; for (let i = 1; i < p.length; i++) d = Math.min(d, distSeg(x, y, p[i - 1], p[i])); return d; }, near = (p, x, y, m) => inPoly(p, x, y) || m > 0 && distLine(x, y, p.concat([p[0]])) < m;

  function read(o) { const site = o.site, land = site && site.land; if (!land || !o.areas || !o.catalog) throw new Error('EFWorldGround: site with land, areas and catalog are needed'); const id = World.identity(o.record || null); if (!id) throw new Error('EFWorldGround: this is not the record of a country');
    const plan = land.plan || null; if (plan && (id.kind !== 'generated' || plan.seed !== id.seed || plan.metadata.biome !== id.biome || plan.metadata.generator !== id.generator) || !plan && id.kind !== 'original') throw new Error('EFWorldGround: site and record are not the same country');
    const x0 = site.bounds.x[0], y0 = site.bounds.y[0], nx = Math.round((site.bounds.x[1] - x0) / STEP), ny = Math.round((site.bounds.y[1] - y0) / STEP), N = nx * ny, T = o.catalog.T;
    const code = new Uint8Array(N), way = new Uint8Array(N), deck = new Uint8Array(N), wet = new Uint8Array(N), seen = new Uint8Array(N), H = new Float32Array((nx + 1) * (ny + 1)), lie = new Float32Array(N), high = new Uint8Array(N), stone = new Uint8Array(N), gravel = new Uint8Array(N), surf = new Array(N).fill(''), wood = new Uint8Array(N), solid = new Uint8Array(N);
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = site.height(x0 + i * STEP, y0 + j * STEP);
    const idx = (x, y) => { const i = Math.floor((x - x0) / STEP), j = Math.floor((y - y0) / STEP); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; }, mid = k => [x0 + (k % nx + 0.5) * STEP, y0 + (Math.floor(k / nx) + 0.5) * STEP];
    const each = (ax, ay, bx, by, f) => { const i0 = Math.max(0, Math.floor((ax - x0) / STEP)), i1 = Math.min(nx - 1, Math.floor((bx - x0) / STEP)), j0 = Math.max(0, Math.floor((ay - y0) / STEP)), j1 = Math.min(ny - 1, Math.floor((by - y0) / STEP)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * nx + i, x0 + (i + 0.5) * STEP, y0 + (j + 0.5) * STEP); };
    const put = (k, c) => { if (code[k] === IS.FREE || code[k] === IS.FIELD || c === IS.WORKS) code[k] = c; }, around = (p, m, f) => { const xs = p.map(q => q[0]), ys = p.map(q => q[1]); each(Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m, f); };
    const line = (pts, w, f) => { for (let i = 1; i < pts.length; i++) around([pts[i - 1], pts[i]], w, (k, x, y) => { if (distSeg(x, y, pts[i - 1], pts[i]) <= w) f(k, x, y); }); };
    const G = STEP / 2 + 0.05;       // a square counts as touched when its middle is this near: half a square and a little
    // ---- the works first: nothing else may claim its ground. Areas of the contract, and what the site plan itself knows of machines, carriers and routes.
    const worksPoly = o.areas.map(a => a.poly).concat([site.yard]); for (const p of worksPoly) around(p, 0.4, (k, x, y) => { if (near(p, x, y, G + 0.1)) code[k] = IS.WORKS; });
    each(-12, -4, 30, 16, (k, x, y) => { if (site.inTruckSweep(x, y, G) || site.inCraneZone(x, y)) code[k] = IS.WORKS; });
    for (const s of site.solids()) each(s[1] - 0.6, s[2] - 0.6, s[3] + 0.6, s[4] + 0.6, (k, x, y) => { if (x > s[1] - 0.45 && x < s[3] + 0.45 && y > s[2] - 0.45 && y < s[4] + 0.45) code[k] = IS.WORKS; });
    for (const p of site.posts()) each(p[1] - 0.4, p[2] - 0.4, p[1] + 0.4, p[2] + 0.4, k => { code[k] = IS.WORKS; });
    for (const e of site.edges) line([site.nodes[e[0]], site.nodes[e[1]]], 0.35, k => { code[k] = IS.WORKS; });
    // ---- roads, paths and their bridges, before the water: a bridge is a way
    for (const r of site.roads) line(r.pts, r.w / 2 + G, (k, x, y) => { put(k, IS.ROAD); if (r.id === 'bay' || r.id === 'service') return; if (distLine(x, y, r.pts) <= r.w / 2 + 0.1) way[k] = 2; });
    for (const r of land.paths) line(r.pts, r.w / 2 + G, k => { put(k, IS.PATH); if (!way[k]) way[k] = 1; });
    each(x0, site.bridge.b[1] - 1, site.bounds.x[1], site.bridge.a[1] + 1, (k, x, y) => { if (site.onBridge(x, y)) { deck[k] = 1; if (code[k] === IS.FREE) code[k] = IS.ROAD; } if (site.inRamp(x, y, G) && code[k] === IS.FREE) code[k] = IS.ROAD; });
    for (const b of land.objects) if (b.type === 'footbridge') line([b.a, b.b], b.w / 2 + G, k => { deck[k] = 1; put(k, IS.PATH); way[k] = way[k] || 1; });
    // ---- water. dry: a bed that carries water only at times
    const wetAt = (x, y, m) => site.inRiver(x, y, m) || land.inWater(x, y, m); for (let k = 0; k < N; k++) { const [x, y] = mid(k); if (wetAt(x, y, 0)) wet[k] = 1; if (wetAt(x, y, G)) { put(k, IS.WATER); if (!deck[k] && way[k] && wet[k]) way[k] = 0; } }
    // ---- what stands there
    const things = []; for (const b of land.objects) { if (SKY[b.type] || b.type === 'footbridge') continue; const t = T[b.type]; if (b.type === 'fence' || b.type === 'jetty') { line(b.pts || [b.a, b.b], 0.15 + G, k => put(k, b.type === 'jetty' ? IS.LANDMARK : IS.FIELD)); continue; } if (!t || t.afloat) continue;
      const q = b.type === 'boulders' || t.box ? o.catalog.box(b) : [b.x - 0.3, b.y - 0.3, b.x + 0.3, b.y + 0.3], m = MARK[b.type] ? 0.6 : SMALL[b.type] ? 0 : 0.35, c = MARK[b.type] ? IS.LANDMARK : SMALL[b.type] ? IS.FIELD : IS.BUILDING; if (!SMALL[b.type]) things.push({ type: b.type, id: b.id || b.type + '@' + b.x + ',' + b.y, box: q }); each(q[0] - m, q[1] - m, q[2] + m, q[3] + m, (k, x, y) => { if (b.type === 'boulders') stone[k] = 1; put(k, c); }); if (HARD[b.type]) each(q[0] - 0.3, q[1] - 0.3, q[2] + 0.3, q[3] + 0.3, (k, x, y) => { solid[k] = x > q[0] - 0.05 && x < q[2] + 0.05 && y > q[1] - 0.05 && y < q[3] + 0.05 ? 2 : 1; }); }
    if (plan) for (const d of plan.discoveries) each(d.x - d.radius, d.y - d.radius, d.x + d.radius, d.y + d.radius, (k, x, y) => { if (hyp(x - d.x, y - d.y) < Math.min(d.radius, 2.4)) put(k, IS.LANDMARK); });
    for (const p of site.props.powerPoles) each(p[0] - 0.3, p[1] - 0.3, p[0] + 0.3, p[1] + 0.3, k => put(k, IS.BUILDING));
    for (const f of site.fields) { const c = Math.cos(f.a), s = Math.sin(f.a), p = [[0, 0], [f.w, 0], [f.w, f.d], [0, f.d]].map(q => [f.x + q[0] * c - q[1] * s, f.y + q[0] * s + q[1] * c]); around(p, 0.3, (k, x, y) => { if (code[k] === IS.FREE && near(p, x, y, G)) code[k] = IS.FIELD; }); }
    if (plan) for (const f of plan.vegetation.orchards) each(f.x - 0.2, f.y - 0.2, f.x + f.w + 0.2, f.y + f.d + 0.2, k => { if (code[k] === IS.FREE) code[k] = IS.FIELD; }); else for (let k = 0; k < N; k++) if (code[k] === IS.FREE) { const [x, y] = mid(k); if (land.blocked(x, y, 0)) code[k] = IS.FIELD; }       // the hand-made country names its clearing, pasture and orchard only this way
    // ---- the lay of the land, what can be seen, what the ground is made of
    const cover = plan ? plan.terrain.cover : null; for (let k = 0; k < N; k++) { const i = k % nx, j = Math.floor(k / nx), [x, y] = mid(k), h = (a, b) => H[Math.min(ny, Math.max(0, j + b)) * (nx + 1) + Math.min(nx, Math.max(0, i + a))]; let lo = 1e9, hi = -1e9; for (const p of [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1], [-1, 1], [1, -1]]) { const z = h(p[0], p[1]); lo = Math.min(lo, z); hi = Math.max(hi, z); } lie[k] = hi - lo;
      const X = (x - y) * 60, Y = (x + y) * 30 - site.height(x, y) * 73.485, R = land.RECT, W = o.widen || [0, 0, 0, 0]; if (X > R.x0 + 45 - W[0] && X < R.x1 - 45 + W[2] && Y > R.y0 + 45 - W[1] && Y < R.y1 - 45 + W[3]) seen[k] = 1; else if (code[k] === IS.FREE || code[k] === IS.FIELD) code[k] = IS.OUT;
      const row = cover && cover[Math.round(y - plan.terrain.y0)], cv = row && row[Math.round(x - plan.terrain.x0)]; surf[k] = cv || ''; if (cv ? cv === 'r' && lie[k] > LAY.house : lie[k] > LAY.steep && site.height(x, y) > 0.5) stone[k] = 1; else if (cv === 'r') gravel[k] = 1;       // solid rock shows on a slope; flat 'rock' ground is loose stone       // beyond the old country (world-expansion) the slope says it
      if (code[k] === IS.FREE && lie[k] > LAY.steep) code[k] = IS.STEEP; }
    for (const t of site.trees) { const k = idx(t.x, t.y); if (k >= 0) wood[k] = Math.min(255, wood[k] + 1); }
    // Something of height h in front of the works would cover it (the picture is seen from one side). hides: the first height in tiles that does.
    const hides = (x, y, h) => { for (let d = 0.2; d <= h * ZX + 0.01; d += 0.2) for (const p of site.keepVisible) if (inPoly(p, x - d, y - d)) return true; return false; }; each(-2, -2, 34, 24, (k, x, y) => { if (hides(x, y, 2.6)) high[k] = 1; });
    const g = { identity: id, world: id.id, STEP, x0, y0, nx, ny, N, code, way, deck, wet, seen, lie, high, stone, gravel, surf, wood, solid, idx, mid, each, hides, height: site.height, riverAt: site.river.c, riverHalf: site.river.half, dry: !!site.river.seasonalBed, things, trees: site.trees, bounds: site.bounds, rect: land.RECT, works: worksPoly, plan: null };
    // ---- still water, by country: where one can fish. A bed that is dry most of the year is none.
    // the height at the middle of a square is asked for again and again by the quarry search: kept once asked (x, y are that middle)
    const heights = new Float64Array(N).fill(NaN); g.heightAt = (k, x, y) => { let v = heights[k]; if (v !== v) heights[k] = v = site.height(x, y); return v; };
    g.inWater = (x, y) => wetAt(x, y, 0);          // the water itself, not its squares
    g.still = plan ? plan.water.lakes.filter(l => l.kind !== 'pan').map(l => [l.x, l.y]) : [land.lake.c]; g.lakeAt = (x, y) => land.lake.q(x, y); g.network = network(g); g.fields = {}; return g; }

  // the ways one can get to from the main road without wading: 1 a footpath, 2 a road
  function network(g) { const net = new Uint8Array(g.N), k0 = g.idx(-8, 12.35), q = [k0]; if (!g.way[k0]) throw new Error('EFWorldGround: the main road is missing'); net[k0] = 1; while (q.length) { const k = q.pop(), i = k % g.nx; for (const d of [-1, 1, -g.nx, g.nx, -g.nx - 1, -g.nx + 1, g.nx - 1, g.nx + 1]) { const n = k + d; if (n < 0 || n >= g.N || Math.abs(n % g.nx - i) > 1 || net[n]) continue; if (walkable(g, n)) { net[n] = 1; q.push(n); } } } for (let k = 0; k < g.N; k++) net[k] = net[k] ? g.way[k] : 0; return net; }
  const walkable = (g, k) => g.way[k] > 0 || !g.solid[k] && (g.code[k] === IS.FREE || g.code[k] === IS.FIELD || g.code[k] === IS.STEEP || g.code[k] === IS.LANDMARK) && !g.wet[k] && g.lie[k] <= LAY.walk;
  // What levelling the ground under a box would take (Alpha 12), for drawings of plots and foundations. Data only: no plot moves, no height changes.
  // floor: the middle height of the ground under it; cut: earth above that; fill: how far a foundation has to reach down. World height units.
  function groundwork(g, box) { const h = []; const nx = Math.max(2, Math.ceil((box[2] - box[0]) / STEP)), ny = Math.max(2, Math.ceil((box[3] - box[1]) / STEP));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) h.push(g.height(box[0] + (box[2] - box[0]) * i / nx, box[1] + (box[3] - box[1]) * j / ny));
    h.sort((a, b) => a - b); const low = h[0], high = h[h.length - 1], floor = h[h.length >> 1]; return { floor, low, high, cut: high - floor, fill: floor - low }; }
  // Which of the placed things stand on ground that falls further than their foundations reach, and what a drawing of the levelling needs (Alpha 12).
  // things: [{ id, box }] as the plot search lists them. fall: highest minus lowest; level: more than REACH, draw it; floor: where to seat it;
  // cut, fill; skirt: the levelled area, a slope twice as wide as the step; edge 'wall' instead where a slope would run into water, a way or a neighbour.
  const REACH = 0.3;
  function pads(g, things) { return things.map(t => { const w = groundwork(g, t.box), fall = w.high - w.low, level = fall > REACH, m = level ? Math.max(0.5, 2 * Math.max(w.cut, w.fill)) : 0, skirt = [t.box[0] - m, t.box[1] - m, t.box[2] + m, t.box[3] + m], against = [];
      if (level) { let wet = false, way = false; g.each(Math.max(skirt[0], g.x0), Math.max(skirt[1], g.y0), Math.min(skirt[2], g.x0 + g.nx * STEP - 0.01), Math.min(skirt[3], g.y0 + g.ny * STEP - 0.01), (k, x, y) => { if (x > t.box[0] && x < t.box[2] && y > t.box[1] && y < t.box[3]) return; if (g.wet[k]) wet = true; if (g.way[k]) way = true; });
        if (wet) against.push('water'); if (way) against.push('way'); if (things.some(o => o !== t && o.box[0] < skirt[2] && o.box[2] > skirt[0] && o.box[1] < skirt[3] && o.box[3] > skirt[1])) against.push('neighbour'); }
      return { id: t.id, fall, level, floor: w.floor, cut: w.cut, fill: w.fill, box: t.box, skirt, edge: !level ? null : against.length ? 'wall' : 'slope', against }; }); }
  const api = { read, IS, WHY, LAY, FLOOR, STEP, walkable, pads, REACH, groundwork, inPoly, distSeg, distLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFWorldGround = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
