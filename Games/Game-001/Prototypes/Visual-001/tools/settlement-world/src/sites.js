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
  function find(o) { const g = o.ground, R = o.resources, reserved = (o.reserved || []).map(b => b.slice()), out = [], TY = Fo.table(o.footprints);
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
        return { at: q.at, box: [q.at[0] - w / 2, q.at[1] - depth / 2, q.at[0] + w / 2, q.at[1] + depth / 2], road: way ? way.length : 20, variant: q.variant, ground: q.ground, bridges: bridge ? bridge.needs.bridges.length || 1 : 0 }; }
      return null; };
    const take = (method, most, span) => { const how = HOW[method], list = R.deposits.filter(d => d.method === (how.from || method)).map(d => ({ d, far: Math.min(...d.cells.map(o.far)) })).filter(x => x.far < Infinity).sort((a, b) => a.far - b.far || a.d.cells[0] - b.d.cells[0]).slice(0, how.type === 'quarry' || method === 'well_forest' || method === 'well_farm' ? 1e9 : TRIES); let n = 0;
      for (const { d } of list) { if (n >= most) break; const s = spot(Object.assign({}, d, { method }), how, span); if (!s) continue; n++; reserved.push(s.ground || s.box);
        // the site is the part of the deposit this works draws on, not the whole forest or mountain
        const own = new Set(d.cells.filter(c => Math.hypot(R.centre(c)[0] - s.at[0], R.centre(c)[1] - s.at[1]) <= REACH)); g.each(s.box[0] + 1e-6, s.box[1] + 1e-6, s.box[2] - 1e-6, s.box[3] - 1e-6, k => own.add(R.of(k)));
        // where the water comes from: the nearest water that stays, or a well at the shallowest place of the planted ground
        const welled = method === 'well_forest' || method === 'well_farm';
        const wells = welled ? [...own].map(c => R.wellAt(c)).filter(Boolean).sort((a, b) => a.depth - b.depth) : [];
        if (welled && !wells.length) { n--; reserved.pop(); continue; }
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
  const api = { HOW, MOST, find };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFWorldSites = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
