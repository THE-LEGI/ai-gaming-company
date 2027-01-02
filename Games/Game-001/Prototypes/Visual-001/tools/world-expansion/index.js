// Endless Factory - the widened country: the one entry. See README.md and API.md.
//   const X = EFWidened.widen({ site, record, areas, catalog, footprints, factor })
//   X.core  the settlement world of the old picture    X.wide  the same country with the land around it    X.land  the expansion (chunks, site for the renderer)
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, req = (n, f) => root[n] || require(f);
  const Expand = req('EFWorldExpansion', './src/expand.js'), Supply = req('EFWorldSupply', './src/supply.js'),  Settle = req('EFSettlementWorld', '../settlement-world/index.js');
  function widen(o) {
    const core = Settle.open(o), land = Expand.expand(o.site, { world: core.world, factor: o.factor }), R = land.core.rect;
    const outer = (x, y) => { const X = (x - y) * 60, Y = (x + y) * 30; return X < R.x0 || X > R.x1 || Y < R.y0 || Y > R.y1; };
    const wide = Settle.open(Object.assign({}, o, { site: land.site, keep: core, outer }));
    // an example of what stands on each plot: the works the plot is there for, free of each other. Only for looking at; nothing is saved.
    // the scarcest first (a quarry has few places, a house many): the first works of every plot, then what else belongs to it
    function showcase(W) { const P = Settle.Place.create(W.ground, W.found, { catalog: o.catalog, footprints: o.footprints }), rank = { quarry: 0, forestry: 1, settlement: 2 }, list = W.plots.filter(p => p.number && Settle.MAIN[p.role]).sort((a, b) => (a.role in rank ? rank[a.role] : 3) - (b.role in rank ? rank[b.role] : 3)); let n = 0; const bridged = [];
      const put = (p, types) => P.spots(p.id, types, { any: true }).forEach(q => { const id = p.id + '.' + n++; if (q.bridges.length) { const r = P.addRoad(id + '.road', q.entrance, undefined, { kind: 'cart', bridge: true }); if (r.valid) bridged.push({ plot: p.id, building: id, bridges: r.bridges, pts: r.pts }); } P.add(id, q.type, q.at[0], q.at[1], { axis: q.axis }); });       // beyond water the road with its bridge comes first
      // a half-tile search for the places the coarse one steps over: the first good place for a type on the land the test allows
      const scan = (type, id, allowed) => { const g = W.ground, step = Settle.Ground.STEP; for (let y = g.y0; y < g.y0 + g.ny * step; y += 0.5) for (let x = g.x0; x < g.x0 + g.nx * step; x += 0.5) { if (!allowed(W.found.owner[g.idx(x, y)]) || !P.may(type, x, y)) continue; const q = P.check(type, x, y, { axis: 'x' }); if (q.valid && !q.snapped && P.add(id, type, x, y, { axis: 'x' }).valid) return true; } return false; };
      // without a sawmill nothing of the way to steel is built: if no settlement land has room for one, it is built first, on other land that neither the
      // forestry nor the quarry needs
      if (!list.some(p => p.role === 'settlement' && P.spots(p.id, ['sawmill'], { any: true }).length)) { const needed = new Set(list.filter(p => p.role === 'quarry' || p.role === 'forestry').map(p => p.number)); if (scan('sawmill', 'country.0', o => !needed.has(o))) n = 1; }
      for (const p of list) put(p, Settle.MAIN[p.role].slice(0, 1)); for (const p of list) if (Settle.MAIN[p.role].length > 1) put(p, Settle.MAIN[p.role].slice(1));
      const has = p => P.list().some(b => b.type === Settle.MAIN[p.role][0] && W.found.owner[W.ground.idx(b.at[0], b.at[1])] === p.number);
      for (const p of list) if (!has(p) && scan(Settle.MAIN[p.role][0], p.id + '.' + n, o => o === p.number)) n++;
      const out = P.list(); out.bridged = bridged; for (const q of out) if (q.art) q.access = P.access(q.id); out.missing = list.filter(p => !has(p)).map(p => p.id); return out; }
    // where a new game starts: see settlement-world/src/region.js
    const region = (biome, o2) => { const rules = (o2 && o2.rules) || 2;          /* rules 1: as worlds were made before Alpha 12 */
      const Reg = req('EFWorldRegion', '../settlement-world/src/region.js'), Sites = req('EFWorldSites', '../settlement-world/src/sites.js'), g = wide.ground, shown = showcase(wide), resources = req('EFWorldResources', '../settlement-world/src/resources.js').find(g);
      const b = Sites.settle({ ground: g, found: wide.found, buildings: shown, standing: Reg.built({ ground: g, found: wide.found, buildings: shown, supply: resources.supply }) });
      // a new fishing hut needs its water (Alpha 12): one that stayed dry is scenery, not land to start with or to build on. Saved games keep their parcels.
      const wet = rules < 2 ? b : b.filter(q => !(Sites.SHORE[q.type] && q.shore === false));
      const C = Reg.cells(g), F = Reg.spread(C, C.of(g.idx(Reg.WORKS[0], Reg.WORKS[1])));
      const sites = Sites.find({ ground: g, found: wide.found, resources, footprints: o.footprints, catalog: o.catalog, Place: Settle.Place, far: c => F.d[c], food: g.dry && !wet.some(q => q.type === 'fishing_hut' || q.type === 'farm' && resources.supply(q.at[0], q.at[1])), reserved: b.filter(q => q.type === 'sawmill').map(q => q.box), standing: Reg.built({ ground: g, found: wide.found, buildings: b, supply: resources.supply }).map(t => t.b) });
      return Object.assign({ rules }, Reg.find({ ground: g, found: wide.found, buildings: wet, bridged: b.bridged, sites, biome, old: land.inCore, supply: resources.supply }), { resources: resources.deposits.map(d => ({ id: d.id, kind: d.kind, method: d.method, amount: d.amount, exposed: d.exposed, at: resources.centre(d.cells[0]) })) }); };
    return { core, wide, land, showcase, region, supply: () => Supply.measure(core, wide), areas: () => Supply.areas(land, wide) };
  }
  const api = { VERSION: 1, widen, Expand, Supply }; if (node) module.exports = api; else root.EFWidened = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
