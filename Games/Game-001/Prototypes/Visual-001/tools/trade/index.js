// Endless Factory - early trade: the front door. make() is that of the settlements (or of the plain economy with settlement: false), with trade inside.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), Eco = req('EFEconomy', '../economy/src/economy.js'), Cat = req('EFEcoCatalog', '../economy/src/catalog.js'), Save = req('EFEcoSave', '../economy/src/save.js'), Sim = req('EFSettlements', '../settlements'), Core = req('EFTradeCore', './src/trade.js');
  const around = base => Object.assign({}, base, { extension: Core.extension(base.extension) });
  const catalog = around(Sim.catalog), plain = around(Cat);
  // o: as for the economy; land: { wood, stone } which of the two the country has (from its plots), for a new game
  function make(o) { o = o || {}; const C = o.settlement === false ? plain : catalog, e = Eco.make(Object.assign({}, o, { catalog: C }));
    if (o.land && !e.state().ext.trade.land && e.state().t === 0) { const r = e.run('trade_land', o.land); if (!r.ok) throw new Error('trade: this country cannot be started (' + r.error + ')'); }
    e.trade = () => Core.view(e.state(), C); if (o.settlement !== false) { const x = { money: () => e.view().money, core: o.core || null }; e.settlement = () => Sim.view(e.state(), C, x); } else e.settlement = () => null; return e; }
  // what a country has, from the measured supply of world-expansion: land in the old picture or in the new land around it counts, a mere plan does not
  const landOf = supply => ({ wood: ['core', 'expansion'].includes(supply.goods.wood.source), stone: ['core', 'expansion'].includes(supply.goods.stone.source) });
  const api = { catalog, plain, make, landOf, TRADE: Core.TRADE, read: (text, o) => Save.read(text, o && o.settlement === false ? plain : catalog), write: (state, rev) => Save.write(state, rev), keeper: (storage, name) => Save.keeper(storage, name, catalog) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFTrade = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
