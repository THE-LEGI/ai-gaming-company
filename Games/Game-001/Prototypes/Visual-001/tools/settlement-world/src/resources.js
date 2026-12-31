// Endless Factory - settlements in the real country: what the land holds, decided from the ground alone, before any building is chosen. Same country,
// same deposits. Nothing is drawn or added to the country.
//   find(ground)  -> { cell, nx, ny, of(k), deposits: [{ id, kind, method, cells, amount, exposed, develop, seconds }] }
//   forest  woodland that stands there            -> forestry
//   rock    bare or steep stony ground            -> quarry
//   underground  stone below flat dry ground; every country has some, it is data, not a thing one can see   -> deep pit (dug first)
//   irrigable    bare flat ground by water that does not run dry                                             -> irrigated forest (planted first)
//   water   lakes and, where it does not run dry, the river        soil   drawn farmland and flat land by water        iron   the works
//   groundwater  flat ground in reach of a well (shallow or deep)  -> forest behind a deep well (well first, then planted)
// Water, kept apart: 'surface' stays all year, 'seasonal' is a bed that is dry most of the year, 'groundwater' and 'deep' lie below, 'none'.
// Ground, kept apart: 'rock' solid and showing, 'gravel' loose stones, 'sand', 'clay' (banks), 'soil'; stone below the ground is its own deposit.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, Gr = root.EFWorldGround || require('./ground.js'), IS = Gr.IS;
  const CELL = 8;                                                                    // squares of 0.5 tiles: cells of 4 x 4 tiles, the region's grid
  // EXPERIMENTAL: least size of a deposit, what developing it costs and takes
  const LEAST = { forest: { cell: 3, all: 24 }, rock: { cell: 6, all: 12 } };
  const DEVELOP = { underground: { cost: 150, seconds: 30 * 60 }, irrigable: { cost: 120, seconds: 72 * 3600 } };
  const WATER_REACH = 10;
  // EXPERIMENTAL: depth of the groundwater in metres: deeper on high ground and far from any bed, deeper in dry country, plus the country's own unevenness
  const DEPTH = { base: 4, height: 8, away: 0.6, awayMost: 30, dry: 8, uneven: 12, shallow: 20, deep: 60 };
  const WELL = { groundwater: { cost: 80, seconds: 3600 }, deep: { cost: 160, seconds: 4 * 3600 } };
  const PLANT = { cost: 120, seconds: 72 * 3600 };
  const geology = (g, k) => g.stone[k] ? 'rock' : g.gravel[k] || g.dry && g.surf[k] === 's' ? 'gravel' : g.surf[k] === 's' ? 'clay' : g.dry && g.surf[k] === 'd' ? 'sand' : 'soil';
  const surface = (g, k) => { const [x, y] = g.mid(k); return !!g.wet[k] && (g.lakeAt(x, y) < 1 || !g.dry && Math.abs(y - g.riverAt(x)) < g.riverHalf(x)); };                                                            // tiles from water that can still be led onto the ground
  function hash(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; }
  function find(g) {
    const nx = Math.ceil(g.nx / CELL), ny = Math.ceil(g.ny / CELL), of = k => Math.floor(Math.floor(k / g.nx) / CELL) * nx + Math.floor(k % g.nx / CELL), M = nx * ny;
    const n = new Uint16Array(M), trees = new Uint32Array(M), rock = new Uint16Array(M), flat = new Uint16Array(M), farm = new Uint16Array(M), wet = new Uint16Array(M), water = new Uint16Array(M), hard = new Uint16Array(M), h = new Float32Array(M);
    for (let k = 0; k < g.N; k++) { const c = of(k), code = g.code[k], [x, y] = g.mid(k); n[c]++; trees[c] += g.wood[k]; if (g.stone[k]) rock[c]++; if (code === IS.FIELD) farm[c]++; if (g.wet[k]) wet[c]++; if (code === IS.FREE && !g.wet[k] && g.lie[k] <= Gr.LAY.house) flat[c]++;
      if (surface(g, k)) water[c]++; if (g.gravel[k] || g.stone[k]) hard[c]++; h[c] += Math.max(0, g.height(x, y)); }
    const centre = c => [g.x0 + (c % nx + 0.5) * CELL * Gr.STEP, g.y0 + (Math.floor(c / nx) + 0.5) * CELL * Gr.STEP];
    // how deep the water lies under each cell, from the country's name and its ground; nothing is drawn and no building is asked
    const beds = [...Array(M).keys()].filter(c => wet[c] > 0).map(centre), depth = new Float32Array(M), under = c => water[c] > 0 ? 'surface' : wet[c] > 0 ? 'seasonal' : depth[c] <= DEPTH.shallow ? 'groundwater' : depth[c] <= DEPTH.deep ? 'deep' : 'none';
    for (let c = 0; c < M; c++) { const p = centre(c), away = beds.reduce((m, q) => Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1])), DEPTH.awayMost); depth[c] = Math.max(1, DEPTH.base + DEPTH.height * h[c] / (n[c] || 1) + DEPTH.away * away + (g.dry ? DEPTH.dry : 0) + DEPTH.uneven * (hash(g.world + '/water/' + c) % 1000 / 1000 - 0.5)); }
    const tapped = c => depth[c] <= DEPTH.deep && water[c] === 0 && wet[c] === 0;
    // cells that touch, of one kind, are one deposit; its id is its kind and its first cell
    const joined = test => { const seen = new Uint8Array(M), out = []; for (let s = 0; s < M; s++) { if (seen[s] || !test(s)) continue; const set = [s]; seen[s] = 1; for (let i = 0; i < set.length; i++) { const c = set[i], x = c % nx; for (const q of [x > 0 ? c - 1 : -1, x < nx - 1 ? c + 1 : -1, c - nx, c + nx]) if (q >= 0 && q < M && !seen[q] && test(q)) { seen[q] = 1; set.push(q); } } out.push(set.sort((a, b) => a - b)); } return out; };
    const deposits = [], add = (kind, method, cells, amount, exposed) => deposits.push({ id: kind + ':' + cells[0], kind, method, cells, amount: Math.round(amount), exposed, develop: method === 'well_forest' ? PLANT.cost : DEVELOP[kind] ? DEVELOP[kind].cost : 0, seconds: method === 'well_forest' ? PLANT.seconds : DEVELOP[kind] ? DEVELOP[kind].seconds : 0 });
    for (const [kind, method, field, seen] of [['forest', 'forestry', trees, true], ['rock', 'quarry', rock, true]]) for (const set of joined(c => field[c] >= LEAST[kind].cell)) { const sum = set.reduce((s, c) => s + field[c], 0); if (sum >= LEAST[kind].all) add(kind, method, set, sum, seen); }
    // stone below the ground: the flat dry cells in an order fixed by the country; three places, apart from each other
    const ground = [...Array(M).keys()].filter(c => flat[c] >= n[c] * 0.6 && !wet[c]).sort((a, b) => hash(g.world + '/under/' + a) - hash(g.world + '/under/' + b) || a - b), taken = [];
    for (const c of ground) { if (taken.length >= 60) break; if (taken.some(q => Math.hypot(q % nx - c % nx, Math.floor(q / nx) - Math.floor(c / nx)) < 3)) continue; taken.push(c); const cells = [c, c + 1, c + nx, c + nx + 1].filter(q => q < M && (q % nx >= c % nx) && ground.includes(q)).sort((a, b) => a - b); add('underground', 'pit', cells, cells.length * 100, false); }
    const wc = [...Array(M).keys()].filter(c => water[c] > 0).map(centre), near = c => { const p = centre(c); return wc.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) <= WATER_REACH); };
    for (const set of joined(c => flat[c] >= n[c] * 0.6 && trees[c] < LEAST.forest.cell && !farm[c] && near(c))) add('irrigable', 'irrigated_forest', set, set.length * CELL * CELL * Gr.STEP * Gr.STEP, true);
    for (const set of joined(c => water[c] > 0)) add('water', 'fishing', set, set.reduce((s, c) => s + water[c], 0) * Gr.STEP * Gr.STEP, true);
    for (const set of joined(c => farm[c] > 0 || flat[c] >= n[c] * 0.8 && near(c))) add('soil', 'farm', set, set.reduce((s, c) => s + farm[c] + flat[c], 0) * Gr.STEP * Gr.STEP, true);
    for (const set of joined(c => tapped(c) && flat[c] >= n[c] * 0.6 && hard[c] < n[c] * 0.25 && trees[c] < LEAST.forest.cell && !farm[c])) add('groundwater', 'well_forest', set, set.length * CELL * CELL * Gr.STEP * Gr.STEP, false);
    // what a place can be watered from: standing water in reach, else a well where the water is not too deep, else nothing
    const still = [...Array(M).keys()].filter(c => water[c] > 0).map(centre);
    const wellAt = c => c >= 0 && c < M && tapped(c) ? Object.assign({ source: 'well', depth: Math.round(depth[c]), at: centre(c) }, WELL[under(c)]) : null;
    const supply = (x, y) => still.some(q => Math.hypot(x - q[0], y - q[1]) <= WATER_REACH) ? { source: 'surface' } : wellAt(of(g.idx(x, y)));
    const works = g.works[0]; add('iron', 'ironworks', [of(g.idx(works.reduce((s, p) => s + p[0], 0) / works.length, works.reduce((s, p) => s + p[1], 0) / works.length))], 1, true);
    return { cell: CELL * Gr.STEP, nx, ny, of, centre, deposits, trees, rock, depth: c => Math.round(depth[c]), water: under, wellAt, supply };
  }
  const api = { CELL, LEAST, DEVELOP, WATER_REACH, DEPTH, WELL, PLANT, geology, surface, hash, find };
  if (node) module.exports = api; else root.EFWorldResources = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
