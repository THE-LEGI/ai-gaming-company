// Endless Factory - early trade: what a country does not have is bought, what it has too much of is sold. It lives INSIDE the economy as an extension:
// the same purse, stores, seconds, books and save. Selling is the economy's own selling (a vehicle drives to the market); new here is buying.
// An order is paid when it is placed, travels for TRADE.seconds (not while the roads are closed) and is unloaded into a central store; what does not
// fit waits outside and loses nothing. Buying is dearer than selling, so buying to sell again always loses money.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), L = req('EFEcoLedger', '../../economy/src/ledger.js'), St = req('EFEcoStores', '../../economy/src/stores.js'), Pr = req('EFEcoProduction', '../../economy/src/production.js'), Pj = req('EFEcoProjects', '../../economy/src/projects.js');
  // EXPERIMENTAL figures. buy: price of one unit; the sale price is the resource's own (logs 2, wood 3, stone 4)
  const TRADE = { goods: { logs: { buy: 5 }, wood: { buy: 7 }, stone: { buy: 9 } }, load: 10, trucks: 2, seconds: 45, refund: 80, history: 100, least: 5, enough: 80 };
  const ID = 'trade', SCHEMA = 2, own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
  // which plot of a country a blueprint needs
  const NEEDS = { forestry: 'wood', quarry: 'stone', farm: 'farm', grain_field: 'farm', fishing_hut: 'fish' };
  // land: the two fixed answers of a 10E.1 game; region: the sites of the country and what has been done with each (settlement-world/src/region.js)
  const fresh = () => ({ schema: SCHEMA, land: null, region: null, auto: true, keep: 0, ids: 0, orders: [], history: [], bought: 0, spent: 0, sold: {} });
  const of = S => S.ext[ID];
  const note = (S, T, e) => { T.history.push(Object.assign({ t: S.t }, e)); if (T.history.length > TRADE.history) T.history.shift(); };
  const untouched = S => S.t === 0 && Object.values(S.projects).every(p => p.status === 'done') && !Object.keys(S.ships).length && !of(S).orders.length;       // a village begins with its homes
  // ---- the start of a country without wood: a quarry stands where the forestry would, so that there is something to sell from the first minute
  function settle(S, C, land) { if (!land.wood) { for (const id in S.facilities) if (S.facilities[id].def === 'forestry') { const at = S.facilities[id].at; for (const r in (S.stands[at] || { qty: {} }).qty) L.post(S, 'no_forest', r, S.stands[at].qty[r], 'nature:' + at, 'out:waste'); delete S.stands[at]; delete S.stores[Pr.here(id)]; delete S.facilities[id];
        for (const k in S.ext) { const w = S.ext[k].work; if (w) for (const q of ['staff', 'fixed', 'priority', 'credit']) delete w[q][id]; } }
      if (!S.facilities.quarry) Pr.add(S, C, 'quarry', 'quarry', 'quarry'); }
    of(S).land = { wood: land.wood, stone: land.stone }; }
  // ---- the start in a region, and growing out of it
  function lay(S, C, T, region) { T.region = { world: region.world, industry: region.industry, food: region.food, sites: region.sites.map(s => ({ id: s.id, kind: s.kind, discovered: s.discovered, accessible: s.accessible, owned: s.owned, access: s.access, price: s.price })) }; }
  function drop(S, C, id) { const at = S.facilities[id].at; if (S.stands[at]) { for (const r in S.stands[at].qty) L.post(S, 'no_forest', r, S.stands[at].qty[r], 'nature:' + at, 'out:waste'); delete S.stands[at]; } delete S.stores[Pr.here(id)]; delete S.facilities[id]; for (const k in S.ext) { const w = S.ext[k].work; if (w) for (const q of ['staff', 'fixed', 'priority', 'credit']) delete w[q][id]; } }
  const sound = r => !!r && typeof r.world === 'string' && (r.industry === 'wood' || r.industry === 'stone') && [null, 'farm', 'fish'].includes(r.food) && Array.isArray(r.sites) && r.sites.length <= 40 && r.sites.every(s => typeof s.id === 'string' && ['wood', 'stone', 'farm', 'fish', 'home'].includes(s.kind) && [s.discovered, s.accessible, s.owned].every(v => typeof v === 'boolean') && int(s.access, 0, 1e6) && int(s.price, 0, 1e6)) && r.sites.some(s => s.owned && s.kind === r.industry);
  const elsewhere = (S, r) => !!S.world && S.world.id !== r.world.replace(/^world:/, '') && S.world.id !== r.world;
  // ---- buying
  const money = X => X.money(), pending = (T, r) => T.orders.reduce((n, o) => n + (o.res === r ? o.n : 0), 0);
  function order(S, C, X, res, n, by) { const T = of(S), cost = n * TRADE.goods[res].buy; if (!X.pay(cost)) return null; const o = { id: 'o' + (++T.ids), res, n, paid: cost, left: TRADE.seconds, total: TRADE.seconds }; T.orders.push(o); T.bought += n; T.spent += cost; note(S, T, { what: 'order', order: o.id, res, n, money: -cost, by }); X.emit('import_ordered', { order: o.id, res, n, cost }); return o; }
  // unloads what has arrived; a store that is full leaves the rest waiting
  function unload(S, C, X) { const T = of(S); for (const o of T.orders.slice()) { if (o.left > 0) { if (!S.blocked) o.left--; if (o.left > 0) continue; }
      let best = null, room = 0; for (const id in S.stores) { const s = S.stores[id]; if (s.kind !== 'central' || !s.open || s.closing) continue; const n = St.room(S, C, id, o.res); if (n > room) { room = n; best = id; } }
      if (!best) continue; const n = Math.min(o.n, room); L.post(S, 'import', o.res, n, 'in:import', 'store:' + best); const s = S.stores[best]; if (!s.since[o.res]) s.since[o.res] = S.t; o.n -= n; note(S, T, { what: 'arrived', order: o.id, res: o.res, n }); X.emit('import_arrived', { order: o.id, res: o.res, n }); if (!o.n) T.orders.splice(T.orders.indexOf(o), 1); } }
  // what the building sites under way still lack, over what is in store or coming
  function lacking(S, r) { let n = 0; for (const p of Pj.order(S)) if (p.auto && p.status === 'active' && r in p.needs) n += Pj.missing(S, p, r); if (!n) return 0; for (const id in S.stores) { const s = S.stores[id]; if (s.kind === 'central' || s.kind === 'local') n -= St.available(S, id, r) + St.incoming(S, id, r); } return Math.max(0, n - pending(of(S), r)); }
  // ---- what is there, as the country has it and as the player has made it
  const owns = (T, kind) => T.region ? T.region.sites.filter(s => s.kind === kind && s.owned).length : T.land && T.land[kind] !== false ? 1e9 : 0;
  // a works that stands and can work now: not paused, not being taken down, somebody there
  const running = (S, def) => Object.values(S.facilities).filter(f => f.def === def && !f.closing && !f.paused && f.status !== 'no_workers');
  const local = (S, res) => res === 'stone' ? running(S, 'quarry').length > 0 : res === 'logs' ? running(S, 'forestry').length > 0 : running(S, 'forestry').length > 0 && running(S, 'sawmill').length > 0;
  // what the automatic trade would buy now: only what no running works of the player makes. Logs are sawn here if there is a sawmill, which is cheaper.
  function wants(S, C) { const T = of(S), out = {}; if (!T.land && !T.region) return out;
    let logs = local(S, 'logs') ? 0 : lacking(S, 'logs'); const wood = local(S, 'wood') ? 0 : lacking(S, 'wood');
    if (wood && !local(S, 'logs') && running(S, 'sawmill').length) { let there = pending(T, 'logs'); for (const id in S.stores) { const s = S.stores[id]; if (s.kind === 'central' || s.kind === 'local') there += St.available(S, id, 'logs') + St.incoming(S, id, 'logs'); } for (const id in S.facilities) there += S.facilities[id].wip.logs || 0; logs += Math.max(0, Math.ceil(wood / 2) - there); } else if (wood) out.wood = wood;
    if (logs) out.logs = logs;
    if (!local(S, 'stone')) { const n = lacking(S, 'stone'); if (n) out.stone = n; }
    return out; }
  // why something that is missing is not on its way
  function blocked(S, C, money_) { const T = of(S), out = [], w = wants(S, C); if (S.blocked && T.orders.length) out.push({ res: null, code: 'roads_closed' }); for (const o of T.orders) if (o.left <= 0) out.push({ res: o.res, code: 'store_full' });
    for (const res of Object.keys(TRADE.goods)) { if (!lacking(S, res)) continue; if (local(S, res)) { out.push({ res, code: 'own_production' }); continue; } if (!w[res]) continue; const need = Math.min(w[res], TRADE.least) * TRADE.goods[res].buy; out.push({ res, code: !T.auto ? 'auto_off' : T.orders.length >= TRADE.trucks ? 'no_truck' : money_ < need ? 'no_money' : money_ - T.keep < need ? 'reserve' : 'next_second' }); }
    return out; }
  // per good: the six questions, kept apart
  function supply(S, C) { const T = of(S), out = {}; const stock = r => Object.values(S.stores).reduce((n, s) => n + (s.kind === 'site' ? 0 : s.qty[r] || 0), 0);
    for (const [res, kind, def] of [['logs', 'wood', 'forestry'], ['wood', 'wood', 'sawmill'], ['stone', 'stone', 'quarry']]) { const list = T.region ? T.region.sites.filter(s => s.kind === kind) : [], works = running(S, def);
      out[res] = { exists: T.region ? list.length : null, discovered: T.region ? list.filter(s => s.discovered).length : null, accessible: T.region ? list.filter(s => s.accessible).length : null, owned: T.region ? list.filter(s => s.owned).length : null, works: works.length, perMinute: local(S, res) ? Math.round(works.reduce((n, f) => n + (Pr.rate(S, C, f)[res] || 0), 0) * 10) / 10 : 0, stock: stock(res), coming: pending(T, res) }; }
    return out; }
  // how many works of a geographic kind the player has or is building
  const standing = (S, type, but) => Object.values(S.facilities).filter(f => f.def === type && !f.owner && !f.closing).length + Object.values(S.projects).filter(p => p.type === type && p.id !== but && !Pj.ENDED.includes(p.status) && (but === undefined || p.status !== 'blueprint')).length;
  function deal(S, C, X) { const T = of(S); if (!T.auto || S.blocked) return; const w = wants(S, C); for (const r of ['logs', 'wood', 'stone']) { if (!w[r] || T.orders.length >= TRADE.trucks) continue; const n = Math.min(TRADE.load, w[r], Math.floor(Math.max(0, money(X) - T.keep) / TRADE.goods[r].buy)); if (n >= Math.min(w[r], TRADE.least)) order(S, C, X, r, n, 'auto'); } }
  // sales are booked by the economy; here they enter the trade history
  function sales(S, C) { const T = of(S), f = S.flow['out:sold'] || {}; for (const r in f) { const n = f[r] - (T.sold[r] || 0); if (n > 0) { T.sold[r] = f[r]; const last = T.history[T.history.length - 1], worth = n * C.RESOURCES[r].price; if (last && last.what === 'sold' && last.res === r && S.t - last.t < 60) { last.n += n; last.money += worth; } else note(S, T, { what: 'sold', res: r, n, money: worth }); } } }
  // ---- commands
  const COMMANDS = {
    // which of the two the country has; only before anything has happened. neither: there is nothing to start from, and it says so
    trade_land(S, C, X, a, no, yes) { if (typeof a.wood !== 'boolean' || typeof a.stone !== 'boolean') return no('bad_land'); const T = of(S); if (T.region) return no('land_fixed'); if (T.land) return T.land.wood === a.wood && T.land.stone === a.stone ? yes() : no('land_fixed'); if (!untouched(S)) return no('land_fixed'); if (!a.wood && !a.stone) return no('no_start'); settle(S, C, a); return yes(); },
    region_found(S, C, X, a, no, yes) { const T = of(S), r = a.region; if (!sound(r)) return no('bad_region'); if (T.region || T.land || !untouched(S)) return no('land_fixed'); if (elsewhere(S, r)) return no('other_world');
      if (r.industry === 'stone') settle(S, C, { wood: false, stone: true }); T.land = null; lay(S, C, T, r);
      if (S.facilities.farm && r.food !== 'farm') { drop(S, C, 'farm'); if (r.food === 'fish') Pr.add(S, C, 'fishing_hut', 'fishing_hut', 'lake'); } return yes(); },
    // an older game joins a region: nothing is removed; if what stands there has no site to stand on, it is refused and nothing changes
    region_attach(S, C, X, a, no, yes) { const T = of(S), r = a.region; if (!sound(r)) return no('bad_region'); if (T.region) return no('land_fixed'); if (elsewhere(S, r)) return no('other_world');
      const sites = r.sites.map(s => Object.assign({}, s)); for (const type in NEEDS) { if (type === 'grain_field') continue; let n = standing(S, type); const kind = NEEDS[type], free = sites.filter(s => s.kind === kind); if (n > free.length) return no('ambiguous', { kind, standing: n, sites: free.length }); for (const s of free) { if (n <= 0) break; s.discovered = s.accessible = s.owned = true; n--; } }
      lay(S, C, T, Object.assign({}, r, { sites })); T.land = null; return yes(); },
    region_discover(S, C, X, a, no, yes) { const s = of(S).region && of(S).region.sites.find(s => s.id === a.site); if (!s) return no('unknown_site'); s.discovered = true; return yes(); },
    region_access(S, C, X, a, no, yes) { const T = of(S), s = T.region && T.region.sites.find(s => s.id === a.site); if (!s) return no('unknown_site'); if (!s.discovered) return no('not_discovered'); if (s.accessible) return yes({ cost: 0 }); if (!X.pay(s.access)) return no('no_money', { cost: s.access }); s.accessible = true; note(S, T, { what: 'way', res: 'money', n: 0, money: -s.access }); return yes({ cost: s.access }); },
    region_acquire(S, C, X, a, no, yes) { const T = of(S), s = T.region && T.region.sites.find(s => s.id === a.site); if (!s) return no('unknown_site'); if (!s.accessible) return no('not_accessible'); if (s.owned) return yes({ cost: 0 }); if (!X.pay(s.price)) return no('no_money', { cost: s.price }); s.owned = true; note(S, T, { what: 'land', res: 'money', n: 0, money: -s.price }); return yes({ cost: s.price }); },
    import(S, C, X, a, no, yes) { const T = of(S); if (!own(TRADE.goods, a.res)) return no('not_traded'); if (!int(a.n, 1, TRADE.load)) return no('bad_amount', { most: TRADE.load }); if (T.orders.length >= TRADE.trucks) return no('no_truck'); const o = order(S, C, X, a.res, a.n, 'hand'); return o ? yes({ order: o.id, cost: o.paid, seconds: o.total }) : no('no_money', { cost: a.n * TRADE.goods[a.res].buy }); },
    cancel_import(S, C, X, a, no, yes) { const T = of(S), o = T.orders.find(o => o.id === a.order); if (!o) return no('unknown'); if (o.left <= 0) return no('arrived'); const back = Math.floor(o.paid * TRADE.refund / 100); if (back) X.earn(back, 'trade_refund'); T.orders.splice(T.orders.indexOf(o), 1); T.bought -= o.n; T.spent -= back; note(S, T, { what: 'cancelled', order: o.id, res: o.res, n: o.n, money: back }); return yes({ money: back }); },
    trade_set(S, C, X, a, no, yes) { const T = of(S); if (a.keep !== undefined && !int(a.keep, 0, 1e9)) return no('bad_amount'); if (a.auto !== undefined) T.auto = !!a.auto; if (a.keep !== undefined) T.keep = a.keep; return yes(); }
  };
  // ---- the extension, around another one (settlements) or alone
  function extension(inner) { const i = inner || { pace: () => 1, pace100: () => 100, crew: () => true, slots: (S, C, n) => n, shares: () => null, urgent: () => false, commands: {} };
    const ids = (inner ? [inner.id] : []).concat(ID), schemas = Object.assign({ [ID]: SCHEMA }, inner ? { [inner.id]: inner.schema } : {}), commands = {};
    for (const k in i.commands) commands[k] = i.commands[k]; for (const k in COMMANDS) commands[k] = COMMANDS[k];
    return { id: ID, schema: SCHEMA, ids, schemas, commands, upgrade, has: S => ids.every(k => S.ext[k]), 
      adopt(S, C, core) { if (inner && !S.ext[inner.id]) inner.adopt(S, C, core); if (!S.ext[ID]) { S.ext[ID] = fresh(); Object.assign(S.ext[ID].sold, S.flow['out:sold'] || {}); } },        // an older save: nothing is removed or added to its land
      before(S, C, X, name, a) { const q = inner && inner.before ? inner.before(S, C, X, name, a) : null; if (q && q.error) return q; const args = q ? q.args : a, T = of(S); if (name === 'plan' || name === 'begin') { const p = name === 'begin' && S.projects[args.project], type = name === 'plan' ? args.type : p && p.type;
        // a works that lives off the land needs a free site of its kind that is the player's
        if (own(NEEDS, type) && T.region && standing(S, type, p ? p.id : undefined) >= owns(T, NEEDS[type])) return { error: 'no_site', more: { lacks: NEEDS[type] } };
        if (own(NEEDS, type) && T.land && T.land[NEEDS[type]] === false) return { error: 'not_in_this_land', more: { lacks: NEEDS[type] } }; } return q; },
      after(S, C, X, name, a, r) { if (inner && inner.after) inner.after(S, C, X, name, a, r); },
      tick(S, C, X) { if (inner) inner.tick(S, C, X); const T = of(S); unload(S, C, X);
        // the stone step is done for a country that cannot break stone (bought) or already does (its start), as soon as the bridge stands
        const bought = T.region ? !owns(T, 'stone') || T.region.industry === 'stone' : T.land && (!T.land.stone || !T.land.wood);
        if (bought && Pj.finished(S, 'bridge_wood') && !S.given.includes('quarry')) S.given.push('quarry');
        deal(S, C, X); sales(S, C); },
      pace: i.pace, pace100: i.pace100, crew: i.crew, slots: i.slots, urgent: i.urgent,
      // saving up for a delivery: goods nobody here waits for are sold, not stored
      shares(S, C, res, want) { const own_ = i.shares(S, C, res, want); if (own_) return own_; const T = of(S); if (!T.auto || !C.RESOURCES[res].price || want.build.n || want.process.n || want.contract.n) return null; const w = wants(S, C); let cost = 0; for (const r in w) cost += Math.min(TRADE.load, w[r]) * TRADE.goods[r].buy; const have = S.purse.money || 0; return cost && !w[res] && !S.connected && have < cost + T.keep + TRADE.enough ? { sell: 100 } : null; },
      check(S, C, is) { const out = inner && S.ext[inner.id] ? inner.check(S, C, is) : [], T = of(S); if (!T) return out; const res = r => own(TRADE.goods, r);
        const site = x => is.shape({ id: is.text, kind: is.one(['wood', 'stone', 'farm', 'fish', 'home']), discovered: is.bool, accessible: is.bool, owned: is.bool, access: is.count, price: is.count })(x) && (!x.owned || x.accessible) && (!x.accessible || x.discovered);
        const ok = is.shape({ schema: v => v === SCHEMA, region: is.maybe(is.shape({ world: is.text, industry: is.one(['wood', 'stone']), food: is.maybe(is.one(['farm', 'fish'])), sites: is.list(site, 40) })), land: is.maybe(is.shape({ wood: is.bool, stone: is.bool })), auto: is.bool, keep: is.count, ids: is.count, bought: is.count, spent: is.count, sold: is.map(is.count, r => own(C.RESOURCES, r)),
          orders: is.list(o => is.shape({ id: is.text, res, n: v => int(v, 1, TRADE.load), paid: is.count, left: is.count, total: is.count })(o), TRADE.trucks), history: is.list(e => !!e && is.count(e.t) && is.text(e.what) && own(C.RESOURCES, e.res) && is.count(e.n), TRADE.history) })(T);
        if (!ok) return out.concat('trade: a wrong value'); if (new Set(T.orders.map(o => o.id)).size !== T.orders.length || T.orders.some(o => +o.id.slice(1) > T.ids)) out.push('trade: an order twice'); return out; } }; }
  // a 10E.1 save: the trade part gets the empty place for a region. Anything else is left as it is and then refused by check().
  function upgrade(s) { const T = s && s.ext && s.ext[ID]; if (T && T.schema === 1 && !('region' in T)) { T.schema = SCHEMA; T.region = null; } return s; }
  // for a screen: prices, what is on the way, what has happened
  function view(S, C, funds) { const T = of(S); if (!T) return null; return { land: T.land, auto: T.auto, keep: T.keep, goods: Object.keys(TRADE.goods).map(r => ({ res: r, name: C.RESOURCES[r].name, buy: TRADE.goods[r].buy, sell: C.RESOURCES[r].price, local: local(S, r), missing: lacking(S, r) })), load: TRADE.load, trucks: TRADE.trucks, bought: T.bought, spent: T.spent, orders: T.orders.map(o => Object.assign({}, o)), wants: wants(S, C), blocked: blocked(S, C, funds === undefined ? S.purse.money || 0 : funds), supply: supply(S, C), region: T.region && JSON.parse(JSON.stringify(T.region)), history: T.history.map(e => Object.assign({}, e)) }; }
  const api = { ID, SCHEMA, TRADE, NEEDS, extension, view, wants, upgrade };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFTradeCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
