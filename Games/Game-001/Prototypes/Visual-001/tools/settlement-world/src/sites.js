// Endless Factory - settlements in the real country: from deposits (resources.js) to sites a works can really stand on. The deposit comes first; only
// then is it asked whether the building of its extraction method has room and a road. Spaces are kept apart from each other and from what is reserved.
//   find({ ground, found, resources, footprints, catalog, Place, far(cell), reserved })  -> [{ id, kind, method, develop, seconds, cells, far, road, bridges, at, box }]
(function (root) {
  'use strict';
  const Fo = root.EFWorldFootprints || require('./footprints.js');
  const LEVEL = { cost: 150, seconds: 4 * 3600, spans: [0.6, 1.2] }, WIDE = 8, SIDE = 3, GAP = 0.3, MOST = 2, TRIES = 14, REACH = 8;                                   // tiles around a deposit that are searched; sites per material
  // method -> the building, and what of the usual rules the method does without (a pit needs no rock to be seen, a planted forest no trees yet)
  const HOW = { forestry: { kind: 'wood', type: 'forestry', waive: [] }, quarry: { kind: 'stone', type: 'quarry', waive: [] }, pit: { kind: 'stone', type: 'quarry', waive: ['no_stone'] }, irrigated_forest: { kind: 'wood', type: 'forestry', waive: ['no_trees'] }, well_forest: { kind: 'wood', type: 'forestry', waive: ['no_trees'] }, well_farm: { kind: 'farm', type: 'farm', waive: [], key: 'field', role: 'agricultural', from: 'well_forest' } };
  const hits = (a, b) => a[0] < b[2] + GAP && a[2] > b[0] - GAP && a[1] < b[3] + GAP && a[3] > b[1] - GAP;
  // ---- integrity: the ground one piece of land takes (plot, quarry ground, vehicle lanes) and the way to it must not meet that of another.
  // thing: { id, box, ground?, lanes?, path? } as P.list() and find() know them
  const solid = t => [t.box].concat(t.ground ? [t.ground] : [], t.lanes || []), cross = (a, b) => a[0] < b[2] - 0.05 && b[0] < a[2] - 0.05 && a[1] < b[3] - 0.05 && b[1] < a[3] - 0.05;
  const through = (pts, box) => (pts || []).some((p, i) => { if (!i) return false; const q = pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.2)); for (let j = 0; j <= n; j++) { const x = q[0] + (p[0] - q[0]) * j / n, y = q[1] + (p[1] - q[1]) * j / n; if (x > box[0] && x < box[2] && y > box[1] && y < box[3]) return true; } return false; });
  // ---- what the village drawings need from a place (village-art 1e821f1, PLACEMENT.json); footprints are unchanged. Local [a, b] from the middle:
  // axis 'x' is world (x + a, y + b), axis 'y' is mirrored (x + b, y + a). step: where one walks on outside the door's edge (no entry: no rule).
  // water: the area it must cover and the line up to which the ground must reach. cart: ground where a cart stands.
  const ART = { timber_house: { step: [-0.52, 1.3] }, house: { step: [-0.14, 1.79] }, brick_house: { step: [0.44, 1.79] }, apartment: { step: [-0.06, 1.7] }, farm: { step: [-0.35, 1.6] }, bakery: { step: [-0.72, 1.5] },
    watermill: { step: [-0.72, 1.6], water: 'flowing', cover: [0.5, -1.3, 1.3, 1.3], land: [0.4, -1.3, 0.4, 1.3] }, fishing_hut: { step: [-1.3, 0.32], water: 'still', cover: [-0.34, 0.24, 0.8, 1], land: [-1, 0.15, 1, 0.15] },
    garden: { step: [0, 1.8] }, granary: { step: [-0.1, 1.5] }, tower: { step: [0, 1.2] }, windmill: { step: [1.28, 0.04], sails: { area: [-1.77, 0.86, 1.77, 0.98], from: 1.68 } },
    warehouse: { step: [2.3, 0.74], cart: [-2, 1.5, 2, 2.4] }, station: { step: [3.3, 0.26], rail: [[-3, 0.92], [3, 0.92]] } };          // the cart strip's depth 0.9 is assumed
  const put = (t, axis, a, b) => axis === 'y' ? [t.at[0] + b, t.at[1] + a] : [t.at[0] + a, t.at[1] + b];
  const area = (t, axis, r) => { const p = put(t, axis, r[0], r[1]), q = put(t, axis, r[2], r[3]); return [p[0], p[1], q[0], q[1]]; };
  // env: { water(x, y) -> 'still' | 'flowing' | null, roadDist(x, y), rail?(x, y) }. Reports what does not suit a place; nothing is moved.
  function inspect(things, env) { const inside = (r, x, y) => x > r[0] && x < r[2] && y > r[1] && y < r[3], all = [0, 0.5, 1], grid = r => all.flatMap(p => all.map(q => [r[0] + (r[2] - r[0]) * p, r[1] + (r[3] - r[1]) * q])), out = [];
    for (const t of things) { const art = ART[t.type] || {}, b = t.box, free = (x, y) => !things.some(o => o !== t && inside(o.ground || o.box, x, y));
      const tried = ['x', 'y'].map(axis => { const problems = [];
        if (art.water && !(grid(area(t, axis, art.cover)).every(p => env.water(...p) === art.water) && grid(area(t, axis, art.land)).every(p => !env.water(...p)))) problems.push('water_not_under_the_drawing');
        if (art.step) { const p = put(t, axis, ...art.step); if (env.water(...p) || !free(...p)) problems.push('entrance_blocked'); }
        if (art.cart && !grid(area(t, axis, art.cart)).every(p => !env.water(...p) && free(...p))) problems.push('cart_strip_blocked');
        if (art.rail && env.rail && !art.rail.every(p => env.rail(...put(t, axis, ...p)))) problems.push('rail_does_not_meet_both_ends');
        return { axis, problems }; }).sort((a, b) => a.problems.length - b.problems.length)[0];
      const problems = tried.problems.slice();
      if (grid([b[0] + 0.05, b[1] + 0.05, b[2] - 0.05, b[3] - 0.05]).some(p => env.roadDist(...p) <= 0)) problems.push('on_road');          // touching a road with an edge is fine
      out.push({ id: t.id, type: t.type, axis: problems.length ? null : tried.axis, problems }); }
    return out; }
  // the footprints of land as a saved game or a region knows it (kind, at, variant, method), for checking what is already there
  function footprint(s, footprints, catalog) { const type = { wood: 'forestry', stone: 'quarry', farm: 'farm', fish: 'fishing_hut' }[s.kind]; if (!type || !s.at) return null; const TY = Fo.table(footprints), b = Fo.size(type, catalog, 'x', TY).box, box = [s.at[0] - (b[2] - b[0]) / 2, s.at[1] - (b[3] - b[1]) / 2, s.at[0] + (b[2] - b[0]) / 2, s.at[1] + (b[3] - b[1]) / 2];
    const v = type === 'quarry' && footprints && footprints.quarryVariants && footprints.quarryVariants.find(q => q.variant === (s.variant || (s.method === 'quarry' ? 'hill' : 'pit'))); return { id: s.id, type, at: s.at, box, ground: v ? [box[0] + v.ground[0], box[1] + v.ground[1], box[0] + v.ground[2], box[1] + v.ground[3]] : null }; }
  // plot or quarry ground on another's, or a lane over another's building; two lanes may share their ground
  const ground = t => t.ground || t.box, onto = (a, b) => (a.lanes || []).some(l => cross(l, b.box));
  const swept = (a, b) => a.type === 'windmill' && !(b.height <= ART.windmill.sails.from) && cross(area(a, a.axis, ART.windmill.sails.area), b.box);
  function conflicts(things) { const out = []; for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) { const a = things[i], b = things[j]; if (cross(ground(a), ground(b)) || onto(a, b) || onto(b, a) || swept(a, b) || swept(b, a)) out.push([a.id, b.id]); } return out; }
  function find(o) { const g = o.ground, R = o.resources, reserved = (o.reserved || []).map(b => b.slice()), out = [], TY = Fo.table(o.footprints), paths = [];
    // what stands already and will be land of the region keeps its ground, its lanes and its way
    const keep = t => { for (const b of solid(t)) reserved.push(b); if (t.path) paths.push(t.path); };
    for (const b of o.standing || []) keep({ box: b.box, ground: b.ground, lanes: b.lanes, path: b.connection && b.connection.pts });
    const plan = type => { const b = Fo.size(type, o.catalog, 'x', TY).box; return [b[2] - b[0], b[3] - b[1]]; };
    // a plot that exists only for the question: the ground around the deposit, meant for this works
    const trial = (d, role, key, side) => { const xs = d.cells.map(c => R.centre(c)[0]), ys = d.cells.map(c => R.centre(c)[1]), e = R.cell / 2 + (side || SIDE), box = [Math.min(...xs) - e, Math.min(...ys) - e, Math.max(...xs) + e, Math.max(...ys) + e], owner = new Uint8Array(g.N);
      g.each(Math.max(box[0], g.x0), Math.max(box[1], g.y0), Math.min(box[2], g.x0 + g.nx * 0.5 - 0.01), Math.min(box[3], g.y0 + g.ny * 0.5 - 0.01), k => { owner[k] = 200; });
      const plot = { id: 'dep', role: role || 'forestry', key: key || (role === 'quarry' ? 'quarry' : 'forest'), number: 200, state: 'placed', polygon: [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]], resources: [], constraints: [], buildings: [] };
      return { box, P: o.Place.create(g, Object.assign({}, o.found, { owner, plots: o.found.plots.filter(p => p.role === 'fishing').map(p => Object.assign({}, p, { number: null })).concat(plot) }), { catalog: o.catalog, footprints: o.footprints }) }; };
    // a works on a deposit that shows stands at it: its stone under or beside the building, its trees close by. A pit or a new forest is made on the spot.
    const NEAR = { quarry: { field: g.stone, reach: 2, least: 1 }, forestry: { field: g.wood, reach: 3, least: 6 } };
    // planting needs ground that takes it: little solid rock or loose stone under and around the works
    const tillable = b => { let hard = 0, all = 0; g.each(Math.max(b[0] - 2, g.x0), Math.max(b[1] - 2, g.y0), Math.min(b[2] + 2, g.x0 + g.nx * 0.5 - 0.01), Math.min(b[3] + 2, g.y0 + g.ny * 0.5 - 0.01), k => { all++; if (g.stone[k] || g.gravel[k]) hard++; }); return hard < all * 0.25; };
    const at_the = (method, b) => { if (method === 'irrigated_forest' || method === 'well_forest' || method === 'well_farm') return tillable(b); const n = NEAR[method]; if (!n) return true; let count = 0; g.each(Math.max(b[0] - n.reach, g.x0), Math.max(b[1] - n.reach, g.y0), Math.min(b[2] + n.reach, g.x0 + g.nx * 0.5 - 0.01), Math.min(b[3] + n.reach, g.y0 + g.ny * 0.5 - 0.01), k => { if (n.field[k]) count++; }); return count >= n.least; };
    // both variants need the ground around the plot's front flat; where the part they share is not, neither fits (a cheap first look)
    const level = (b, span) => { let lo = 1e9, hi = -1e9; for (let x = b[0] - 1.9; x <= b[0] + 6.2; x += 0.9) for (let y = b[1] - 0.3; y <= b[1] + 5.2; y += 0.9) { const z = g.height(x, y); if (z < lo) lo = z; if (z > hi) hi = z; if (hi - lo > (span || 0.2) + 0.001) return false; } return true; };
    const spot = (d, how, span) => { const { box, P } = trial(d, how.role || how.type, how.key, how.type === 'quarry' ? WIDE : SIDE), [w, depth] = plan(how.type), at = [];
      for (let y = Math.ceil(box[1] * 2) / 2; y <= box[3]; y += 0.5) for (let x = Math.ceil(box[0] * 2) / 2; x <= box[2]; x += 0.5) at.push([x, y]);
      at.sort((a, b) => Math.hypot(a[0] - 9.5, a[1] - 6) - Math.hypot(b[0] - 9.5, b[1] - 6) || a[1] - b[1] || a[0] - b[0]);          // nearest to the works first
      let checked = 0; for (const [x, y] of at) { const b = [x - w / 2, y - depth / 2, x + w / 2, y + depth / 2]; if (reserved.some(r => hits(b, r)) || (how.type === 'quarry' && !level(b, span)) || !at_the(d.method, b) || !P.may(how.type, x, y)) continue; if (++checked > (how.type === 'quarry' ? 2500 : d.method === 'well_forest' || d.method === 'well_farm' ? 600 : 150)) return null;
        const q = P.check(how.type, x, y, { axis: 'x', variants: d.method === 'pit' ? ['pit'] : undefined, level: span }); const bad = q.conflicts.filter(c => !how.waive.includes(c.code) && !(c.code === 'no_road' && c.needs)); if (bad.length) continue;
        if (q.lanes && q.lanes.some(l => reserved.some(r => hits(l, r))) || q.ground && reserved.some(r => hits(q.ground, r))) continue;
        if (q.variant === 'pit' && R.depth(R.of(g.idx(q.at[0], q.at[1]))) <= 2) continue;          // ground water above the floor (1.9 m)
        const bridge = q.conflicts.find(c => c.code === 'no_road'), way = q.connection; if (!way && !bridge) continue;
        if (paths.some(p => through(p, q.ground || b)) || way && reserved.some(r => through(way.pts, r))) continue;
        return { at: q.at, box: [q.at[0] - w / 2, q.at[1] - depth / 2, q.at[0] + w / 2, q.at[1] + depth / 2], road: way ? way.length : 20, variant: q.variant, ground: q.ground, bridges: bridge ? bridge.needs.bridges.length || 1 : 0, lanes: q.lanes || null, path: way ? way.pts : null }; }
      return null; };
    const take = (method, most, span) => { const how = HOW[method], list = R.deposits.filter(d => d.method === (how.from || method)).map(d => ({ d, far: Math.min(...d.cells.map(o.far)) })).filter(x => x.far < Infinity).sort((a, b) => a.far - b.far || a.d.cells[0] - b.d.cells[0]).slice(0, how.type === 'quarry' || method === 'well_forest' || method === 'well_farm' ? 1e9 : TRIES); let n = 0;
      for (const { d } of list) { if (n >= most) break; const s = spot(Object.assign({}, d, { method }), how, span); if (!s) continue; n++; const mark = [reserved.length, paths.length]; keep({ box: s.box, ground: s.ground, lanes: s.lanes, path: s.path });
        // the site is the part of the deposit this works draws on, not the whole forest or mountain
        const own = new Set(d.cells.filter(c => Math.hypot(R.centre(c)[0] - s.at[0], R.centre(c)[1] - s.at[1]) <= REACH)); g.each(s.box[0] + 1e-6, s.box[1] + 1e-6, s.box[2] - 1e-6, s.box[3] - 1e-6, k => own.add(R.of(k)));
        // where the water comes from: the nearest water that stays, or a well at the shallowest place of the planted ground
        const welled = method === 'well_forest' || method === 'well_farm';
        const wells = welled ? [...own].map(c => R.wellAt(c)).filter(Boolean).sort((a, b) => a.depth - b.depth) : [];
        if (welled && !wells.length) { n--; reserved.length = mark[0]; paths.length = mark[1]; continue; }
        const water = welled ? wells[0] : method === 'irrigated_forest' ? { source: 'surface' } : null;
        out.push({ id: method === 'well_farm' ? 'farmwell:' + d.cells[0] : d.id, kind: how.kind, method, develop: method === 'well_farm' ? 0 : d.develop, seconds: method === 'well_farm' ? 0 : d.seconds, cells: [...own].sort((a, b) => a - b), far: o.far(R.of(g.idx(s.at[0], s.at[1]))), road: Math.round(s.road * 10) / 10, bridges: s.bridges, at: s.at, box: s.box.map(v => Math.round(v * 100) / 100), water, variant: s.variant || null, ground: s.ground || null }); if (span) Object.assign(out[out.length - 1], { levelled: true, develop: out[out.length - 1].develop + LEVEL.cost, seconds: (out[out.length - 1].seconds || 0) + LEVEL.seconds }); }
      return n; };
    // a village whose country offers neither a watered field nor fishing gets a farm at a well of its own
    if (o.food) take('well_farm', 1);
    // what is there first; a method that has to be prepared only where nature offers no site of that material
    if (!take('quarry', MOST)) take('pit', 1);
    // No level ground anywhere for either quarry variant: the ground is levelled first, at a price (LEVEL, experimental). Never the old wall.
    if (!out.some(s => s.kind === 'stone')) for (const span of LEVEL.spans) { take('pit', 1, span); if (!out.some(s => s.kind === 'stone')) take('quarry', 1, span); if (out.some(s => s.kind === 'stone')) break; }
    if (!take('forestry', MOST) && !take('irrigated_forest', 1)) take('well_forest', 1);      // no wood by nature or by standing water: the deep well
    return out; }
  const api = { HOW, MOST, ART, find, conflicts, inspect, footprint, through };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFWorldSites = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
