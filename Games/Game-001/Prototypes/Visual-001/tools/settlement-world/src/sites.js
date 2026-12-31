// Endless Factory - settlements in the real country: from deposits (resources.js) to sites a works can really stand on. The deposit comes first; only
// then is it asked whether the building of its extraction method has room and a road. Spaces are kept apart from each other and from what is reserved.
//   find({ ground, found, resources, footprints, catalog, Place, far(cell), reserved })  -> [{ id, kind, method, develop, seconds, cells, far, road, bridges, at, box }]
(function (root) {
  'use strict';
  const SIDE = 3, GAP = 0.3, MOST = 2, TRIES = 14, REACH = 8;                                   // tiles around a deposit that are searched; sites per material
  // method -> the building, and what of the usual rules the method does without (a pit needs no rock to be seen, a planted forest no trees yet)
  const HOW = { forestry: { kind: 'wood', type: 'forestry', waive: [] }, quarry: { kind: 'stone', type: 'quarry', waive: [] }, pit: { kind: 'stone', type: 'quarry', waive: ['no_stone'] }, irrigated_forest: { kind: 'wood', type: 'forestry', waive: ['no_trees'] } };
  const hits = (a, b) => a[0] < b[2] + GAP && a[2] > b[0] - GAP && a[1] < b[3] + GAP && a[3] > b[1] - GAP;
  function find(o) { const g = o.ground, R = o.resources, reserved = (o.reserved || []).map(b => b.slice()), out = [], FP = o.footprints.buildings;
    // a plot that exists only for the question: the ground around the deposit, meant for this works
    const trial = (d, role) => { const xs = d.cells.map(c => R.centre(c)[0]), ys = d.cells.map(c => R.centre(c)[1]), e = R.cell / 2 + SIDE, box = [Math.min(...xs) - e, Math.min(...ys) - e, Math.max(...xs) + e, Math.max(...ys) + e], owner = new Uint8Array(g.N);
      g.each(Math.max(box[0], g.x0), Math.max(box[1], g.y0), Math.min(box[2], g.x0 + g.nx * 0.5 - 0.01), Math.min(box[3], g.y0 + g.ny * 0.5 - 0.01), k => { owner[k] = 200; });
      const plot = { id: 'dep', role, key: role === 'quarry' ? 'quarry' : 'forest', number: 200, state: 'placed', polygon: [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]], resources: [], constraints: [], buildings: [] };
      return { box, P: o.Place.create(g, Object.assign({}, o.found, { owner, plots: o.found.plots.filter(p => p.role === 'fishing').map(p => Object.assign({}, p, { number: null })).concat(plot) }), { catalog: o.catalog, footprints: o.footprints }) }; };
    // a works on a deposit that shows stands at it: its stone under or beside the building, its trees close by. A pit or a new forest is made on the spot.
    const NEAR = { quarry: { field: g.stone, reach: 2, least: 1 }, forestry: { field: g.wood, reach: 3, least: 6 } };
    const at_the = (method, b) => { const n = NEAR[method]; if (!n) return true; let count = 0; g.each(Math.max(b[0] - n.reach, g.x0), Math.max(b[1] - n.reach, g.y0), Math.min(b[2] + n.reach, g.x0 + g.nx * 0.5 - 0.01), Math.min(b[3] + n.reach, g.y0 + g.ny * 0.5 - 0.01), k => { if (n.field[k]) count++; }); return count >= n.least; };
    const spot = (d, how) => { const { box, P } = trial(d, how.type), [w, depth] = [FP[how.type].footprint.w, FP[how.type].footprint.d], at = [];
      for (let y = Math.ceil(box[1] * 2) / 2; y <= box[3]; y += 0.5) for (let x = Math.ceil(box[0] * 2) / 2; x <= box[2]; x += 0.5) at.push([x, y]);
      at.sort((a, b) => Math.hypot(a[0] - 9.5, a[1] - 6) - Math.hypot(b[0] - 9.5, b[1] - 6) || a[1] - b[1] || a[0] - b[0]);          // nearest to the works first
      let checked = 0; for (const [x, y] of at) { const b = [x - w / 2, y - depth / 2, x + w / 2, y + depth / 2]; if (reserved.some(r => hits(b, r)) || !at_the(d.method, b) || !P.may(how.type, x, y)) continue; if (++checked > 150) return null;
        const q = P.check(how.type, x, y, { axis: 'x' }); const bad = q.conflicts.filter(c => !how.waive.includes(c.code) && !(c.code === 'no_road' && c.needs)); if (bad.length) continue;
        if (q.lanes && q.lanes.some(l => reserved.some(r => hits(l, r)))) continue;
        const bridge = q.conflicts.find(c => c.code === 'no_road'), way = q.connection; if (!way && !bridge) continue;
        return { at: q.at, box: [q.at[0] - w / 2, q.at[1] - depth / 2, q.at[0] + w / 2, q.at[1] + depth / 2], road: way ? way.length : 20, bridges: bridge ? bridge.needs.bridges.length || 1 : 0 }; }
      return null; };
    const take = (method, most) => { const how = HOW[method], list = R.deposits.filter(d => d.method === method).map(d => ({ d, far: Math.min(...d.cells.map(o.far)) })).filter(x => x.far < Infinity).sort((a, b) => a.far - b.far || a.d.cells[0] - b.d.cells[0]).slice(0, TRIES); let n = 0;
      for (const { d } of list) { if (n >= most) break; const s = spot(d, how); if (!s) continue; n++; reserved.push(s.box);
        // the site is the part of the deposit this works draws on, not the whole forest or mountain
        const own = new Set(d.cells.filter(c => Math.hypot(R.centre(c)[0] - s.at[0], R.centre(c)[1] - s.at[1]) <= REACH)); g.each(s.box[0] + 1e-6, s.box[1] + 1e-6, s.box[2] - 1e-6, s.box[3] - 1e-6, k => own.add(R.of(k)));
        out.push({ id: d.id, kind: how.kind, method, develop: d.develop, seconds: d.seconds, cells: [...own].sort((a, b) => a - b), far: o.far(R.of(g.idx(s.at[0], s.at[1]))), road: Math.round(s.road * 10) / 10, bridges: s.bridges, at: s.at, box: s.box.map(v => Math.round(v * 100) / 100) }); }
      return n; };
    // what is there first; a method that has to be prepared only where nature offers no site of that material
    if (!take('quarry', MOST)) take('pit', 1);
    if (!take('forestry', MOST)) take('irrigated_forest', 1);
    return out; }
  const api = { HOW, MOST, find };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFWorldSites = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
