// Endless Factory - the widened country: the one entry. See README.md and API.md.
//   const X = EFWidened.widen({ site, record, areas, catalog, footprints, factor })
//   X.core  the settlement world of the old picture    X.wide  the same country with the land around it    X.land  the expansion (chunks, site for the renderer)
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, req = (n, f) => root[n] || require(f);
  const Expand = req('EFWorldExpansion', './src/expand.js'), Supply = req('EFWorldSupply', './src/supply.js'), Settle = req('EFSettlementWorld', '../settlement-world/index.js');
  function widen(o) {
    const core = Settle.open(o), land = Expand.expand(o.site, { world: core.world, factor: o.factor }), R = land.core.rect;
    const outer = (x, y) => { const X = (x - y) * 60, Y = (x + y) * 30; return X < R.x0 || X > R.x1 || Y < R.y0 || Y > R.y1; };
    const wide = Settle.open(Object.assign({}, o, { site: land.site, keep: core, outer }));
    // an example of what stands on each plot: the works the plot is there for, free of each other. Only for looking at; nothing is saved.
    // the scarcest first (a quarry has few places, a house many): the first works of every plot, then what else belongs to it
    function showcase(W) { const P = Settle.Place.create(W.ground, W.found, { catalog: o.catalog, footprints: o.footprints }), rank = { quarry: 0, forestry: 1, settlement: 2 }, list = W.plots.filter(p => p.number && Settle.MAIN[p.role]).sort((a, b) => (a.role in rank ? rank[a.role] : 3) - (b.role in rank ? rank[b.role] : 3)); let n = 0; const bridged = [];
      const put = (p, types) => P.spots(p.id, types, { any: true }).forEach(q => { const id = p.id + '.' + n++; if (q.bridges.length) { const r = P.addRoad(id + '.road', q.entrance, undefined, { kind: 'cart', bridge: true }); if (r.valid) bridged.push({ plot: p.id, building: id, bridges: r.bridges }); } P.add(id, q.type, q.at[0], q.at[1], { axis: q.axis }); });       // beyond water the road with its bridge comes first
      for (const p of list) put(p, Settle.MAIN[p.role].slice(0, 1)); for (const p of list) if (Settle.MAIN[p.role].length > 1) put(p, Settle.MAIN[p.role].slice(1)); const out = P.list(); out.bridged = bridged; return out; }
    return { core, wide, land, showcase, supply: () => Supply.measure(core, wide), areas: () => Supply.areas(land, wide) };
  }
  const api = { VERSION: 1, widen, Expand, Supply }; if (node) module.exports = api; else root.EFWidened = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
