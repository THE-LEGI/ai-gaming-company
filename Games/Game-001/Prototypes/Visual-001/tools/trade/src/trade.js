// Endless Factory - early trade: what a country does not have is bought, what it has too much of is sold. It lives INSIDE the economy as an extension:
// the same purse, stores, seconds, books and save. Selling is the economy's own selling (a vehicle drives to the market); new here is buying.
// An order is paid when it is placed, travels for TRADE.seconds (not while the roads are closed) and is unloaded into a central store; what does not
// fit waits outside and loses nothing. Buying is dearer than selling, so buying to sell again always loses money.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), L = req('EFEcoLedger', '../../economy/src/ledger.js'), St = req('EFEcoStores', '../../economy/src/stores.js'), Pr = req('EFEcoProduction', '../../economy/src/production.js'), Pj = req('EFEcoProjects', '../../economy/src/projects.js');
  // EXPERIMENTAL figures. buy: price of one unit; the sale price is the resource's own (logs 2, wood 3, stone 4)
  const TRADE = { goods: { logs: { buy: 5 }, wood: { buy: 7 }, stone: { buy: 9 } }, load: 10, trucks: 2, seconds: 45, refund: 80, history: 100, least: 5, enough: 80 };
  const ID = 'trade', SCHEMA = 1, own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
  // which plot of a country a blueprint needs
  const NEEDS = { forestry: 'wood', quarry: 'stone' };
  const fresh = () => ({ schema: SCHEMA, land: null, auto: true, keep: 0, ids: 0, orders: [], history: [], bought: 0, spent: 0, sold: {} });
  const of = S => S.ext[ID];
  const note = (S, T, e) => { T.history.push(Object.assign({ t: S.t }, e)); if (T.history.length > TRADE.history) T.history.shift(); };
  const untouched = S => S.t === 0 && Object.values(S.projects).every(p => p.status === 'done') && !Object.keys(S.ships).length && !of(S).orders.length;       // a village begins with its homes
  // ---- the start of a country without wood: a quarry stands where the forestry would, so that there is something to sell from the first minute
  function settle(S, C, land) { if (!land.wood) { for (const id in S.facilities) if (S.facilities[id].def === 'forestry') { const at = S.facilities[id].at; for (const r in (S.stands[at] || { qty: {} }).qty) L.post(S, 'no_forest', r, S.stands[at].qty[r], 'nature:' + at, 'out:waste'); delete S.stands[at]; delete S.stores[Pr.here(id)]; delete S.facilities[id];
        for (const k in S.ext) { const w = S.ext[k].work; if (w) for (const q of ['staff', 'fixed', 'priority', 'credit']) delete w[q][id]; } }
      if (!S.facilities.quarry) Pr.add(S, C, 'quarry', 'quarry', 'quarry'); }
    of(S).land = { wood: land.wood, stone: land.stone }; }
  // ---- buying
  const money = X => X.money(), pending = (T, r) => T.orders.reduce((n, o) => n + (o.res === r ? o.n : 0), 0);
  function order(S, C, X, res, n, by) { const T = of(S), cost = n * TRADE.goods[res].buy; if (!X.pay(cost)) return null; const o = { id: 'o' + (++T.ids), res, n, paid: cost, left: TRADE.seconds, total: TRADE.seconds }; T.orders.push(o); T.bought += n; T.spent += cost; note(S, T, { what: 'order', order: o.id, res, n, money: -cost, by }); X.emit('import_ordered', { order: o.id, res, n, cost }); return o; }
  // unloads what has arrived; a store that is full leaves the rest waiting
  function unload(S, C, X) { const T = of(S); for (const o of T.orders.slice()) { if (o.left > 0) { if (!S.blocked) o.left--; if (o.left > 0) continue; }
      let best = null, room = 0; for (const id in S.stores) { const s = S.stores[id]; if (s.kind !== 'central' || !s.open || s.closing) continue; const n = St.room(S, C, id, o.res); if (n > room) { room = n; best = id; } }
      if (!best) continue; const n = Math.min(o.n, room); L.post(S, 'import', o.res, n, 'in:import', 'store:' + best); const s = S.stores[best]; if (!s.since[o.res]) s.since[o.res] = S.t; o.n -= n; note(S, T, { what: 'arrived', order: o.id, res: o.res, n }); X.emit('import_arrived', { order: o.id, res: o.res, n }); if (!o.n) T.orders.splice(T.orders.indexOf(o), 1); } }
  // what the building sites under way still lack, over what is in store or coming
  function lacking(S, r) { let n = 0; for (const p of Pj.order(S)) if (p.auto && p.status === 'active' && r in p.needs) n += Pj.missing(S, p, r); if (!n) return 0; for (const id in S.stores) { const s = S.stores[id]; if (s.kind === 'central' || s.kind === 'local') n -= St.available(S, id, r) + St.incoming(S, id, r); } return Math.max(0, n - pending(of(S), r)); }
  // what the automatic trade would buy now: only what the country cannot make. Logs are sawn here if there is a sawmill, which is cheaper than sawn wood.
  function wants(S, C) { const T = of(S), out = {}; if (!T.land) return out;
    if (!T.land.wood) { const saw = Object.values(S.facilities).some(f => f.def === 'sawmill' && !f.closing && !f.paused); let logs = lacking(S, 'logs'); const wood = lacking(S, 'wood');
      if (saw && wood) { let there = pending(T, 'logs'); for (const id in S.stores) { const s = S.stores[id]; if (s.kind === 'central' || s.kind === 'local') there += St.available(S, id, 'logs') + St.incoming(S, id, 'logs'); } for (const id in S.facilities) there += S.facilities[id].wip.logs || 0; logs += Math.max(0, Math.ceil(wood / 2) - there); } else if (wood) out.wood = wood;
      if (logs) out.logs = logs; }
    if (!T.land.stone) { const n = lacking(S, 'stone'); if (n) out.stone = n; }
    return out; }
  function deal(S, C, X) { const T = of(S); if (!T.auto) return; const w = wants(S, C); for (const r of ['logs', 'wood', 'stone']) { if (!w[r] || T.orders.length >= TRADE.trucks) continue; const n = Math.min(TRADE.load, w[r], Math.floor(Math.max(0, money(X) - T.keep) / TRADE.goods[r].buy)); if (n >= Math.min(w[r], TRADE.least)) order(S, C, X, r, n, 'auto'); } }
  // sales are booked by the economy; here they enter the trade history
  function sales(S, C) { const T = of(S), f = S.flow['out:sold'] || {}; for (const r in f) { const n = f[r] - (T.sold[r] || 0); if (n > 0) { T.sold[r] = f[r]; const last = T.history[T.history.length - 1], worth = n * C.RESOURCES[r].price; if (last && last.what === 'sold' && last.res === r && S.t - last.t < 60) { last.n += n; last.money += worth; } else note(S, T, { what: 'sold', res: r, n, money: worth }); } } }
  // ---- commands
  const COMMANDS = {
    // which of the two the country has; only before anything has happened. neither: there is nothing to start from, and it says so
    trade_land(S, C, X, a, no, yes) { if (typeof a.wood !== 'boolean' || typeof a.stone !== 'boolean') return no('bad_land'); const T = of(S); if (T.land) return T.land.wood === a.wood && T.land.stone === a.stone ? yes() : no('land_fixed'); if (!untouched(S)) return no('land_fixed'); if (!a.wood && !a.stone) return no('no_start'); settle(S, C, a); return yes(); },
    import(S, C, X, a, no, yes) { const T = of(S); if (!own(TRADE.goods, a.res)) return no('not_traded'); if (!int(a.n, 1, TRADE.load)) return no('bad_amount', { most: TRADE.load }); if (T.orders.length >= TRADE.trucks) return no('no_truck'); const o = order(S, C, X, a.res, a.n, 'hand'); return o ? yes({ order: o.id, cost: o.paid, seconds: o.total }) : no('no_money', { cost: a.n * TRADE.goods[a.res].buy }); },
    cancel_import(S, C, X, a, no, yes) { const T = of(S), o = T.orders.find(o => o.id === a.order); if (!o) return no('unknown'); if (o.left <= 0) return no('arrived'); const back = Math.floor(o.paid * TRADE.refund / 100); if (back) X.earn(back, 'trade_refund'); T.orders.splice(T.orders.indexOf(o), 1); T.bought -= o.n; T.spent -= back; note(S, T, { what: 'cancelled', order: o.id, res: o.res, n: o.n, money: back }); return yes({ money: back }); },
    trade_set(S, C, X, a, no, yes) { const T = of(S); if (a.keep !== undefined && !int(a.keep, 0, 1e9)) return no('bad_amount'); if (a.auto !== undefined) T.auto = !!a.auto; if (a.keep !== undefined) T.keep = a.keep; return yes(); }
  };
  // ---- the extension, around another one (settlements) or alone
  function extension(inner) { const i = inner || { pace: () => 1, pace100: () => 100, crew: () => true, slots: (S, C, n) => n, shares: () => null, urgent: () => false, commands: {} };
    const ids = (inner ? [inner.id] : []).concat(ID), schemas = Object.assign({ [ID]: SCHEMA }, inner ? { [inner.id]: inner.schema } : {}), commands = {};
    for (const k in i.commands) commands[k] = i.commands[k]; for (const k in COMMANDS) commands[k] = COMMANDS[k];
    return { id: ID, schema: SCHEMA, ids, schemas, commands, has: S => ids.every(k => S.ext[k]), 
      adopt(S, C, core) { if (inner && !S.ext[inner.id]) inner.adopt(S, C, core); if (!S.ext[ID]) { S.ext[ID] = fresh(); Object.assign(S.ext[ID].sold, S.flow['out:sold'] || {}); } },        // an older save: nothing is removed or added to its land
      before(S, C, X, name, a) { const q = inner && inner.before ? inner.before(S, C, X, name, a) : null; if (q && q.error) return q; const args = q ? q.args : a, T = of(S); if (T.land && (name === 'plan' || name === 'begin')) { const type = name === 'plan' ? args.type : S.projects[args.project] && S.projects[args.project].type; if (own(NEEDS, type) && !T.land[NEEDS[type]]) return { error: 'not_in_this_land', more: { lacks: NEEDS[type] } }; } return q; },
      after(S, C, X, name, a, r) { if (inner && inner.after) inner.after(S, C, X, name, a, r); },
      tick(S, C, X) { if (inner) inner.tick(S, C, X); const T = of(S); unload(S, C, X);
        // the stone step is done for a country that cannot break stone (bought) or already does (its start), as soon as the bridge stands
        if (T.land && (!T.land.stone || !T.land.wood) && Pj.finished(S, 'bridge_wood') && !S.given.includes('quarry')) S.given.push('quarry');
        deal(S, C, X); sales(S, C); },
      pace: i.pace, pace100: i.pace100, crew: i.crew, slots: i.slots, urgent: i.urgent,
      // saving up for a delivery: goods nobody here waits for are sold, not stored
      shares(S, C, res, want) { const own_ = i.shares(S, C, res, want); if (own_) return own_; const T = of(S); if (!T.auto || !C.RESOURCES[res].price || want.build.n || want.process.n || want.contract.n) return null; const w = wants(S, C); let cost = 0; for (const r in w) cost += Math.min(TRADE.load, w[r]) * TRADE.goods[r].buy; const have = S.purse.money || 0; return cost && !w[res] && !S.connected && have < cost + T.keep + TRADE.enough ? { sell: 100 } : null; },
      check(S, C, is) { const out = inner && S.ext[inner.id] ? inner.check(S, C, is) : [], T = of(S); if (!T) return out; const res = r => own(TRADE.goods, r);
        const ok = is.shape({ schema: v => v === SCHEMA, land: is.maybe(is.shape({ wood: is.bool, stone: is.bool })), auto: is.bool, keep: is.count, ids: is.count, bought: is.count, spent: is.count, sold: is.map(is.count, r => own(C.RESOURCES, r)),
          orders: is.list(o => is.shape({ id: is.text, res, n: v => int(v, 1, TRADE.load), paid: is.count, left: is.count, total: is.count })(o), TRADE.trucks), history: is.list(e => !!e && is.count(e.t) && is.text(e.what) && own(C.RESOURCES, e.res) && is.count(e.n), TRADE.history) })(T);
        if (!ok) return out.concat('trade: a wrong value'); if (new Set(T.orders.map(o => o.id)).size !== T.orders.length || T.orders.some(o => +o.id.slice(1) > T.ids)) out.push('trade: an order twice'); return out; } }; }
  // for a screen: prices, what is on the way, what has happened
  function view(S, C) { const T = of(S); if (!T) return null; return { land: T.land, auto: T.auto, keep: T.keep, goods: Object.keys(TRADE.goods).map(r => ({ res: r, name: C.RESOURCES[r].name, buy: TRADE.goods[r].buy, sell: C.RESOURCES[r].price, local: !T.land || T.land[r === 'stone' ? 'stone' : 'wood'] })), load: TRADE.load, trucks: TRADE.trucks, bought: T.bought, spent: T.spent, orders: T.orders.map(o => Object.assign({}, o)), wants: wants(S, C), history: T.history.map(e => Object.assign({}, e)) }; }
  const api = { ID, SCHEMA, TRADE, NEEDS, extension, view, wants };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFTradeCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
