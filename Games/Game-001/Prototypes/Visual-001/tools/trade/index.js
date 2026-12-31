// Endless Factory - early trade: the front door. make() is that of the settlements (or of the plain economy with settlement: false), with trade inside.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), Eco = req('EFEconomy', '../economy/src/economy.js'), Cat = req('EFEcoCatalog', '../economy/src/catalog.js'), Save = req('EFEcoSave', '../economy/src/save.js'), Sim = req('EFSettlements', '../settlements'), Core = req('EFTradeCore', './src/trade.js');
  const around = base => Object.assign({}, base, { extension: Core.extension(base.extension) });
  const catalog = around(Sim.catalog), plain = around(Cat);
  // o: as for the economy; land: { wood, stone } which of the two the country has (from its plots), for a new game
  function make(o) { o = o || {}; const C = o.settlement === false ? plain : catalog, e = Eco.make(Object.assign({}, o, { catalog: C }));
    if (o.land && !e.state().ext.trade.land && e.state().t === 0) { const r = e.run('trade_land', o.land); if (!r.ok) throw new Error('trade: this country cannot be started (' + r.error + ')'); }
    if (o.region && !e.state().ext.trade.region && e.state().t === 0) { const r = e.run('region_found', { region: o.region }); if (!r.ok) throw new Error('trade: this region cannot be started (' + r.error + ')'); }
    e.trade = () => Core.view(e.state(), C, e.view().money); if (o.settlement !== false) { const x = { money: () => e.view().money, core: o.core || null }; e.settlement = () => Sim.view(e.state(), C, x); } else e.settlement = () => null; return e; }
  // A 10E.1 save, brought over only when asked. Nothing is written without approved === true; the original is kept at key + '.before-10E2' first.
  // region: null keeps the game as it is (fixed land); a region descriptor joins it, and is refused if what stands has no site.
  function migrate(storage, key, region, approved, o) { const no = (reason, more) => Object.assign({ ok: false, reason }, more), old = storage.getItem(key); if (old === null || old === undefined) return no('no_save');
    const r = api.read(old, o); if (!r.ok) return no(r.reason, { problems: r.problems }); const e = make(Object.assign({}, o, { state: r.state })); if (region) { const a = e.run('region_attach', { region }); if (!a.ok) return no(a.error, a); }
    const text = api.write(e.state(), r.revision + 1); if (!api.read(text, o).ok) return no('result_does_not_load'); if (approved !== true) return { ok: false, reason: 'not_approved', region: e.trade().region };
    const keep = key + '.before-10E2'; try { const there = storage.getItem(keep); if (there === null || there === undefined) storage.setItem(keep, old); if (storage.getItem(keep) !== old) return no('original_not_kept'); } catch (x) { return no('original_not_kept'); }
    try { storage.setItem(key, text); if (storage.getItem(key) !== text) throw new Error('not written'); } catch (x) { try { storage.setItem(key, old); } catch (y) { /* the copy aside holds the original */ } return no('not_written'); }
    return { ok: true, kept: keep }; }
  // what a country has, from the measured supply of world-expansion: land in the old picture or in the new land around it counts, a mere plan does not
  const landOf = supply => ({ wood: ['core', 'expansion'].includes(supply.goods.wood.source), stone: ['core', 'expansion'].includes(supply.goods.stone.source) });
  const api = { catalog, plain, make, migrate, landOf, TRADE: Core.TRADE, read: (text, o) => Save.read(text, o && o.settlement === false ? plain : catalog), write: (state, rev) => Save.write(state, rev), keeper: (storage, name) => Save.keeper(storage, name, catalog) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFTrade = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
