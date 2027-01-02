// ALPHA 12 W4: what a party carries comes out of the village's real stores and goes back there. The host saves economy, expeditions and this
// together. Every amount is moved exactly once. Prices are trial values (owner, W5.1); equipment is bought once,
// belongs to the village, is used again and does not wear.
(function (root) {
  const node = typeof module !== 'undefined' && module.exports, eco = f => '../../economy/src/' + f + '.js', L = root.EFEcoLedger || require(eco('ledger')), St = root.EFEcoStores || require(eco('stores'));
  const PRICES = { rope: 20, boots: 30, water_skins: 25, warm_clothes: 40, boat: 150 }, FUND = 60;
  const fail = (error, more) => Object.assign({ ok: false, error }, more), ok = more => Object.assign({ ok: true }, more);
  const empty = () => ({ schema: 1, shelf: [], lent: {}, cozy: [], keys: [], rest: 0 });          // rest: rations left over from opened units
  // o: { game: exploration, economy: the running economy with the settlements, data: what save() gave, or null }
  function make(o) {
    const game = o.game, E = o.economy, C = E.catalog, D = o.data ? JSON.parse(o.data) : empty(), S = () => E.state();
    const money = () => E.core ? E.core.money() : S().purse.money || 0;
    const pay = v => { if (money() < v) return false; if (E.core) return E.core.pay(v); L.post(S(), 'expedition', 'money', v, 'money', 'out:expedition'); return true; };
    const stores = () => Object.keys(S().stores).filter(id => S().stores[id].kind === 'central');
    const kinds = () => Object.keys(C.RESOURCES).filter(r => C.RESOURCES[r].food).sort((a, b) => C.RESOURCES[a].food - C.RESOURCES[b].food);          // the plainest first
    const portions = () => kinds().reduce((n, r) => n + C.RESOURCES[r].food * stores().reduce((m, id) => m + St.available(S(), id, r), 0), 0);
    const people = () => { const V = S().ext.settlements.towns.t1; return V.households.reduce((n, h) => n + h.size - (h.away || 0), 0); };
    // which units make up the rations, without taking them yet; the village keeps at least one meal for everybody
    function pick(rations) {
      const out = []; let got = Math.min(D.rest || 0, rations); const opened = got;
      for (const r of kinds()) for (const id of stores()) { const k = Math.min(St.available(S(), id, r), Math.ceil((rations - got) / C.RESOURCES[r].food)); if (k > 0) { out.push({ store: id, res: r, n: k }); got += k * C.RESOURCES[r].food; } }
      return got < rations || portions() - (got - opened) < people() ? null : { units: out, rations, opened, over: got - rations };
    }
    const take = p => { D.rest = (D.rest || 0) - (p.opened || 0) + (p.over || 0); for (const u of p.units) L.post(S(), 'expedition', u.res, u.n, 'store:' + u.store, 'out:expedition'); };
    // puts rations back as units of the kinds taken; what finds no room, or is only part of a unit, is kept for the next time
    function giveBack(units, rations) {
      const left = [];
      for (const u of units.slice().reverse()) { const size = C.RESOURCES[u.res].food, k = Math.min(u.n, Math.floor(rations / size)); if (!k) continue; let todo = k;
        for (const id of [u.store, ...stores()]) { const n = S().stores[id] ? Math.min(todo, St.room(S(), C, id, u.res)) : 0; if (n > 0) { L.post(S(), 'expedition_back', u.res, n, 'in:expedition', 'store:' + id); todo -= n; } }
        rations -= k * size; if (todo) left.push({ store: u.store, res: u.res, n: todo }); }
      D.rest = (D.rest || 0) + rations;          // less than a unit: kept, comes along next time
      return left;
    }
    // the village works without those who are away; call after anything that can send somebody out or bring them back, and after loading
    const sync = () => E.run('absence', { households: game.absent().households });
    function advance(now) { const r = game.advance(now); if (r.ok) sync(); return r; }
    // a free way home at any time before they have turned back
    function recall(id, now) { const r = game.recall(id, now); if (r.ok) sync(); return r; }
    // time away, booked in the right order: the village works short-handed until the second a party is home. from, to: the expeditions' clock (seconds)
    // at the last counted moment and now; realNow: as the economy's absence takes it (ms). Returns { step } like the economy's catching().
    function offline(from, to, realNow) {
      const next = () => { const due = game.data.expeditions.filter(e => e.phase !== 'done' && e.at <= to).map(e => e.at); return due.length ? Math.min(...due) : null; };
      const c = E.catching(realNow, () => { const t = next(); return t === null ? null : { at: Math.max(0, t - from), run: () => { advance(Math.max(game.data.now, t)); } }; });
      const end = r => { if (r) advance(Math.max(game.data.now, to)); return r; };
      return c && { step: most => end(c.step(most)), stepFor: (ms, clock) => end(c.stepFor(ms, clock)), progress: c.progress };
    }
    function buy(item, key) {
      if (!PRICES[item]) return fail('unknown_item'); if (key !== undefined && D.keys.includes(key)) return ok({ already: true });
      if (!game.useful().includes(item)) return fail('no_use');
      if (!pay(PRICES[item])) return fail('no_money', { cost: PRICES[item] }); D.shelf.push(item); if (key !== undefined) D.keys = D.keys.concat(String(key)).slice(-50); return ok({ cost: PRICES[item] });
    }
    // the items the journey asks for are taken from the shelf; what is not there is missing (the party turns back)
    const fitting = needs => needs.filter(i => D.shelf.includes(i)), remove = items => { for (const i of items) D.shelf.splice(D.shelf.indexOf(i), 1); };
    function plan(area, ids, now) { const q = game.plan(area, ids, { food: 0, items: [] }, now); if (!q.ok) return q; const items = fitting(q.needs), full = game.plan(area, ids, { food: q.food, items }, now); return ok(Object.assign({}, full, { items, buy: full.missing.map(i => ({ item: i, price: PRICES[i] })), stores: !!pick(full.food) })); }
    function start(area, ids, supplies, now) {
      const q = plan(area, ids, now); if (!q.ok) return q; const want = supplies && supplies.food !== undefined ? supplies.food : q.food, food = want ? pick(want) : { units: [], rations: 0 };
      if (!food) return fail('not_enough_food', { want });
      const r = game.start(area, ids, { food: food.rations, items: q.items }, now); if (!r.ok) return r;
      take(food); remove(q.items); D.lent[r.id] = food.units; sync(); return r;
    }
    function collect(id) { const r = game.collect(id); if (!r.ok) return r; D.shelf.push(...r.items); const rest = giveBack(D.lent[id] || [], r.food); delete D.lent[id]; D.cozy.push(...rest); sync(); return r; }
    function decide(id, choice, now) { if (choice === 'fund' && money() < FUND) return fail('no_money', { cost: FUND }); const r = game.decide(id, choice, now); if (r.ok) { if (r.money) pay(r.money); sync(); } return r; }
    // the deposit of the automatic Cozy journeys: taken once when given (order.key), everything unused returns when the order ends
    function cozyOrder(order, now) {
      if (order === null) { const r = game.cozyOrder(null, now); if (!r.ok) return r; D.shelf.push(...r.items); D.cozy = giveBack(D.cozy, r.food); sync(); return r; }
      const items = (order && order.items) || [], have = D.shelf.slice(); for (const i of items) { const k = have.indexOf(i); if (k < 0) return fail('not_in_stock', { item: i }); have.splice(k, 1); }
      const food = order.food ? pick(order.food) : { units: [], rations: 0 }; if (!food) return fail('not_enough_food', { want: order.food });
      const r = game.cozyOrder(Object.assign({}, order, { food: food.rations, items }), now); if (!r.ok || r.already) return r;
      take(food); remove(items); D.cozy.push(...food.units); sync(); return r;
    }
    sync();
    const offers = () => game.useful().filter(i => !D.shelf.includes(i)).map(i => ({ item: i, price: PRICES[i] }));          // what a shop may show
    return { PRICES, offers, advance, recall, offline, sync, buy, plan, start, collect, decide, cozyOrder, shelf: () => D.shelf.slice(), save: () => JSON.stringify(D) };
  }
  const api = { PRICES, make };
  if (node) module.exports = api; else root.EFExSupplies = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
