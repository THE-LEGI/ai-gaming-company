// What a country has for the way to the first steel, and what it has to get from outside. Only what is really there counts as there.
//   source: 'works' (the mine of the game), 'core' (old picture), 'expansion' (new land around it: needs exploring and buying), 'import' (nowhere: a later trade, PLANNED),
//   'none' (homes only: no plot holds the sawmill; land cannot be traded, so the planned way round is to import sawn wood)
(function (root) {
  'use strict';
  // goods of the early chain and the plot that gives them. Food can come from fields or from the water.
  const GOODS = { iron: ['iron'], wood: ['forestry'], stone: ['quarry'], homes: ['settlement'], food: ['agricultural', 'fishing'] };
  const has = p => p.state === 'placed' || p.state === 'small' || p.state === 'existing';
  function measure(core, wide) { const goods = {}, offers = [];
    for (const g of Object.keys(GOODS)) { const roles = GOODS[g], here = core.plots.find(p => roles.includes(p.role) && has(p)), there = wide.plots.find(p => roles.includes(p.role) && has(p));
      goods[g] = g === 'iron' ? { source: 'works', plot: here.id, resource: core.world + '/res:iron:works' } : here ? { source: 'core', plot: here.id, resource: core.world + '/res:' + g + ':' + here.id } : there ? { source: 'expansion', plot: there.id, resource: core.world + '/res:' + g + ':' + there.id } : { source: 'import', plot: null, resource: null };
      // the interface a later economy has to fill; nothing is traded today
      if (g === 'homes' && goods[g].source === 'import') goods[g].source = 'none';
      if (goods[g].source === 'import' || goods[g].source === 'none') offers.push({ good: goods[g].source === 'none' ? 'sawn_wood' : g, via: 'road:main', status: 'planned', perMinute: null, price: null }); }
    const count = s => Object.values(goods).filter(v => v.source === s).length, level = count('import') || count('none') ? 'trade' : count('expansion') ? 'expansion' : 'local';
    return { world: core.world, goods, level, imports: offers, steel: { route: level, needs: Object.keys(goods).filter(g => goods[g].source !== 'works' && goods[g].source !== 'core').map(g => ({ good: g, source: goods[g].source })), available: level !== 'trade' } }; }
  // what the new land is prepared for, beyond the plots: protected nature, the ways onward, places for later
  function areas(land, wide) { const count = land.chunks.map(([i, j]) => ({ i, j, n: land.chunk(i, j).trees.length })).filter(c => c.n).sort((a, b) => b.n - a.n || a.i - b.i || a.j - b.j), protect = count.slice(0, Math.min(2, count.length)).map(c => ({ id: land.world + '/protected:' + c.i + ':' + c.j, kind: 'nature', chunk: land.chunk(c.i, c.j).id, box: land.chunk(c.i, c.j).box, trees: c.n }));
    const corridors = land.ways.map((w, n) => ({ id: land.world + '/corridor:' + w.id + ':' + n, kind: 'road', width: w.w, from: w.a.slice(0, 2), to: w.b.slice(0, 2) })), rail = wide.plots.find(p => p.role === 'railway' && p.line);
    if (rail) corridors.push({ id: land.world + '/corridor:rail', kind: 'rail', width: 3, from: rail.line.from, to: rail.line.to });
    const parcels = wide.plots.map(p => ({ id: p.id, key: p.key, role: p.role, state: p.state, expansion: !!p.expansion, needs: p.expansion ? ['explored', 'road', 'money'] : [],
      // five questions that stay apart (exploration comes later and answers them; null: nobody decides it yet). The id stays when the answers change.
      land: { exists: true, discovered: p.expansion ? null : true, accessible: null, owned: null, permitted: null } }));
    return { protected: protect, corridors, parcels, futureDeposits: { idScheme: land.world + '/res:iron:<chunk i>:<chunk j>', built: [] } }; }
  const api = { measure, areas, GOODS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFWorldSupply = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
