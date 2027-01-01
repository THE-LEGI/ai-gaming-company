// Endless Factory - early trade: what a country does not have is bought, what it has too much of is sold. It lives INSIDE the economy as an extension:
// the same purse, stores, seconds, books and save. Selling is the economy's own selling (a vehicle drives to the market); new here is buying.
// An order is paid when it is placed, travels for TRADE.seconds (not while the roads are closed) and is unloaded into a central store; what does not
// fit waits outside and loses nothing. Buying is dearer than selling, so buying to sell again always loses money.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), L = req('EFEcoLedger', '../../economy/src/ledger.js'), St = req('EFEcoStores', '../../economy/src/stores.js'), Pr = req('EFEcoProduction', '../../economy/src/production.js'), Pj = req('EFEcoProjects', '../../economy/src/projects.js'), Pa = req('EFSetParcels', '../../settlements/src/parcels.js'), Di = req('EFEcoDistribution', '../../economy/src/distribution.js');
  // EXPERIMENTAL figures. buy: price of one unit; the sale price is the resource's own (logs 2, wood 3, stone 4)
  const TRADE = { goods: { logs: { buy: 5 }, wood: { buy: 7 }, stone: { buy: 9 } }, load: 10, trucks: 2, seconds: 45, refund: 80, history: 100, least: 5, enough: 80 };
  const ID = 'trade', SCHEMA = 3, own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
  // which plot of a country a blueprint needs
  const NEEDS = Pa.WORKS;
  // EXPERIMENTAL: the chance, in ten thousand, that a world after the first has such a works already
  const CHANCE = { sawmill: 700, quarry: 200 };
  function roll(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ h >>> 13) >>> 0) % 10000; }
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
  // ---- the start in a region, and growing out of it. The register of land is the settlements' (parcels.js); trade keeps only what kind of start it was.
  function drop(S, C, id) { const at = S.facilities[id].at; if (S.stands[at]) { for (const r in S.stands[at].qty) L.post(S, 'no_forest', r, S.stands[at].qty[r], 'nature:' + at, 'out:waste'); delete S.stands[at]; } delete S.stores[Pr.here(id)]; delete S.facilities[id]; for (const k in S.ext) { const w = S.ext[k].work; if (w) for (const q of ['staff', 'fixed', 'priority', 'credit']) delete w[q][id]; } }
  const sound = r => !!r && typeof r.world === 'string' && (r.industry === 'wood' || r.industry === 'stone') && [null, 'farm', 'fish'].includes(r.food) && Array.isArray(r.sites) && r.sites.length <= 80 && new Set(r.sites.map(s => s.id)).size === r.sites.length && r.sites.every(s => typeof s.id === 'string' && Pa.KINDS.includes(s.kind) && (s.method === undefined || Pa.METHODS.includes(s.method)) && [s.discovered, s.accessible, s.owned].every(v => typeof v === 'boolean') && (!s.owned || !s.develop) && (!s.variant || s.variant === 'hill' || s.variant === 'pit') && (!s.water || s.water.source === 'surface' || s.water.source === 'well' && Array.isArray(s.water.at) && s.water.at.length === 2 && s.water.at.every(Number.isFinite) && [s.water.depth, s.water.cost, s.water.seconds].every(v => int(v, 0, 1e7))) && [s.access, s.price, s.develop || 0, s.seconds || 0].every(v => int(v, 0, 1e7))) && r.sites.some(s => s.owned && s.kind === r.industry);
  const elsewhere = (S, r) => !!S.world && S.world.id !== r.world.replace(/^world:/, '') && S.world.id !== r.world;
  const lay = (S, r, origin) => { const E = S.ext.settlements; of(S).region = { world: r.world, industry: r.industry, food: r.food, origin }; Pa.lay(E, r.sites, S.t); Pa.sync(S, E); };
  // a new world: spring; the first one gets nothing by chance, later ones may have a works already. Rolled from the world's name, once, and kept.
  function chance(S, C, r, first) { const E = S.ext.settlements, origin = { season: 'spring', first: first === undefined ? null : first, bonus: { sawmill: 'none', quarry: 'none' } }; if (first !== false) return origin;
    if (roll(r.world + '/bonus/sawmill') < CHANCE.sawmill) { if (Pa.list(E).some(p => p.kind === 'home' && p.owned) && !S.facilities.sawmill) { Pr.add(S, C, 'sawmill', 'sawmill', 'sawmill'); S.given.push('sawmill'); origin.bonus.sawmill = 'granted'; } else origin.bonus.sawmill = S.facilities.sawmill ? 'already' : 'no_place'; }
    if (roll(r.world + '/bonus/quarry') < CHANCE.quarry) { const p = Pa.list(E).filter(p => p.kind === 'stone' && !p.develop && !p.owned)[0];
      if (r.industry === 'stone') origin.bonus.quarry = 'already'; else if (p && !S.facilities.quarry) { Pa.grant(E, p, S.t); Pr.add(S, C, 'quarry', 'quarry', 'quarry'); S.given.push('quarry'); origin.bonus.quarry = 'granted'; } else origin.bonus.quarry = 'no_place'; }
    Pa.sync(S, E); return origin; }
  const parcel = (S, id) => S.ext.settlements && of(S).region ? Pa.get(S.ext.settlements, id) : null;
  // a 10E.2 game kept its sites in the trade part: they move to the register, with what was seen, reached and bought. A village plot bought there that
  // has no site of its kind stays owned and is marked as a place without a location (legacy): nothing can be worked on it.
  function move(s) { const T = s.ext.trade, E = s.ext.settlements; if (!T.region) return true; if (!E || Pa.has(E) || !Array.isArray(T.region.sites)) return false;
    Pa.lay(E, T.region.sites, s.t); for (const key in E.region.owned) { const kind = Pa.kindOf(key); if (kind && kind !== 'home' && !E.region.parcels.some(p => p.kind === kind && p.owned)) E.region.parcels.push({ id: 'legacy:' + key, kind, method: kind === 'wood' ? 'forestry' : kind === 'stone' ? 'quarry' : kind, discovered: true, accessible: true, owned: true, access: 0, price: 0, develop: 0, seconds: 0, readyAt: null, at: null, works: {}, legacy: true }); }
    Pa.sync(s, E); delete T.region.sites; T.region.origin = { season: 'spring', first: null, bonus: { sawmill: 'none', quarry: 'none' } }; return true; }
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
  const owns = (S, kind) => { const E = S.ext.settlements; if (E && Pa.has(E)) return Pa.list(E).filter(p => p.kind === kind && Pa.usable(p, S.t)).length; const T = of(S); return T.land && T.land[kind] !== false ? 1e9 : 0; };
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
  function supply(S, C) { const T = of(S), E = S.ext.settlements, parcels = T.region && E ? Pa.list(E) : null, out = {}; const stock = r => Object.values(S.stores).reduce((n, s) => n + (s.kind === 'site' ? 0 : s.qty[r] || 0), 0);
    for (const [res, kind, def] of [['logs', 'wood', 'forestry'], ['wood', 'wood', 'sawmill'], ['stone', 'stone', 'quarry']]) { const list = parcels ? parcels.filter(s => s.kind === kind) : null, works = running(S, def), count = f => list ? list.filter(f).length : null;
      out[res] = { exists: list ? list.length : null, discovered: count(s => s.discovered), accessible: count(s => s.accessible), owned: count(s => s.owned), ready: count(s => Pa.usable(s, S.t)), works: works.length, perMinute: local(S, res) ? Math.round(works.reduce((n, f) => n + (Pr.rate(S, C, f)[res] || 0), 0) * 10) / 10 : 0, stock: stock(res), coming: pending(T, res) }; }
    return out; }
  function deal(S, C, X) { const T = of(S); if (!T.auto || S.blocked) return; const w = wants(S, C); for (const r of ['logs', 'wood', 'stone']) { if (!w[r] || T.orders.length >= TRADE.trucks) continue; const n = Math.min(TRADE.load, w[r], Math.floor(Math.max(0, money(X) - T.keep) / TRADE.goods[r].buy)); if (n >= Math.min(w[r], TRADE.least)) order(S, C, X, r, n, 'auto'); } }
  // sales are booked by the economy; here they enter the trade history
  function sales(S, C) { const T = of(S), f = S.flow['out:sold'] || {}; for (const r in f) { const n = f[r] - (T.sold[r] || 0); if (n > 0) { T.sold[r] = f[r]; const last = T.history[T.history.length - 1], worth = n * C.RESOURCES[r].price; if (last && last.what === 'sold' && last.res === r && S.t - last.t < 60) { last.n += n; last.money += worth; } else note(S, T, { what: 'sold', res: r, n, money: worth }); } } }
  // ---- commands
  const COMMANDS = {
    // which of the two the country has; only before anything has happened. neither: there is nothing to start from, and it says so
    trade_land(S, C, X, a, no, yes) { if (typeof a.wood !== 'boolean' || typeof a.stone !== 'boolean') return no('bad_land'); const T = of(S); if (T.region) return no('land_fixed'); if (T.land) return T.land.wood === a.wood && T.land.stone === a.stone ? yes() : no('land_fixed'); if (!untouched(S)) return no('land_fixed'); if (!a.wood && !a.stone) return no('no_start'); settle(S, C, a); return yes(); },
    region_found(S, C, X, a, no, yes) { const T = of(S), r = a.region; if (!sound(r) || !S.ext.settlements) return no('bad_region'); if (T.region || T.land || !untouched(S)) return no('land_fixed'); if (elsewhere(S, r)) return no('other_world');
      if (a.first === true && (r.industry !== 'wood' || r.food !== 'farm')) return no('not_a_first_world');
      if (r.industry === 'stone') { settle(S, C, { wood: false, stone: true }); T.land = null; }
      if (S.facilities.farm && r.food !== 'farm') { drop(S, C, 'farm'); if (r.food === 'fish') Pr.add(S, C, 'fishing_hut', 'fishing_hut', 'lake'); }
      lay(S, r, null); T.region.origin = chance(S, C, r, a.first); return yes(); },
    // an older game joins a region: nothing is removed; if what stands or is owned there has no site, it is refused and nothing changes
    region_attach(S, C, X, a, no, yes) { const T = of(S), r = a.region, E = S.ext.settlements; if (!sound(r) || !E) return no('bad_region'); if (T.region) return no('land_fixed'); if (elsewhere(S, r)) return no('other_world');
      const sites = r.sites.map(s => Object.assign({}, s, { owned: false, discovered: s.discovered, accessible: false })), give = s => { s.discovered = s.accessible = s.owned = true; if (s.water && s.water.source === 'well') s.water = Object.assign({}, s.water, { built: true, cost: 0, seconds: 0 }); };      // an old village brings its wells
      for (const s of sites) if (s.kind === 'home') give(s);
      for (const type in NEEDS) { const n = Pa.works(S, type, false).length, kind = NEEDS[type], there = sites.filter(s => s.kind === kind && !s.develop); if (n > there.length) return no('ambiguous', { kind, standing: n, sites: there.length }); for (const s of there.slice(0, n)) give(s); }
      for (const key in E.region.owned) { const kind = Pa.kindOf(key); if (!kind || kind === 'home' || sites.some(s => s.kind === kind && s.owned)) continue; const s = sites.find(s => s.kind === kind && !s.develop); if (!s) return no('ambiguous', { kind, standing: 0, sites: 0 }); give(s); }
      lay(S, Object.assign({}, r, { sites }), { season: 'spring', first: null, bonus: { sawmill: 'none', quarry: 'none' } }); T.land = null; return yes(); },
    region_discover(S, C, X, a, no, yes) { const p = parcel(S, a.site); if (!p) return no('unknown_site'); p.discovered = true; return yes(); },
    region_access(S, C, X, a, no, yes) { const T = of(S), p = parcel(S, a.site); if (!p) return no('unknown_site'); if (!p.discovered) return no('not_discovered'); if (p.accessible) return yes({ cost: 0 }); if (!X.pay(p.access)) return no('no_money', { cost: p.access }); p.accessible = true; note(S, T, { what: 'way', res: 'money', n: 0, money: -p.access }); return yes({ cost: p.access }); },
    region_acquire(S, C, X, a, no, yes) { const T = of(S), p = parcel(S, a.site); if (!p) return no('unknown_site'); if (!p.accessible) return no('not_accessible'); if (p.owned) return yes({ cost: 0 }); if (!X.pay(p.price)) return no('no_money', { cost: p.price }); Pa.grant(S.ext.settlements, p, S.t); Pa.sync(S, S.ext.settlements); note(S, T, { what: 'land', res: 'money', n: 0, money: -p.price }); return yes({ cost: p.price }); },
    // a well first where the water lies below: paid once, usable after its time
    region_well(S, C, X, a, no, yes) { const T = of(S), p = parcel(S, a.site); if (!p) return no('unknown_site'); if (!p.water || p.water.source !== 'well') return no('needs_no_well'); if (!p.owned || p.legacy) return no('not_owned'); if (p.water.readyAt !== null) return yes({ cost: 0 }); if (!X.pay(p.water.cost)) return no('no_money', { cost: p.water.cost }); p.water.readyAt = S.t + p.water.seconds; note(S, T, { what: 'well', res: 'money', n: 0, money: -p.water.cost }); return yes({ cost: p.water.cost, seconds: p.water.seconds }); },
    // dig a pit, or lead water onto the ground and plant: paid once, usable after its time (also time away)
    region_develop(S, C, X, a, no, yes) { const T = of(S), p = parcel(S, a.site); if (!p) return no('unknown_site'); if (!p.owned || p.legacy) return no('not_owned'); if (!p.develop || p.readyAt !== null) return yes({ cost: 0 }); if (!Pa.watered(p, S.t)) return no('no_water'); if (!X.pay(p.develop)) return no('no_money', { cost: p.develop }); p.readyAt = S.t + p.seconds; note(S, T, { what: p.method === 'pit' ? 'dug' : 'planted', res: 'money', n: 0, money: -p.develop }); return yes({ cost: p.develop, seconds: p.seconds }); },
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
      before(S, C, X, name, a) { const q = inner && inner.before ? inner.before(S, C, X, name, a) : null; if (q && q.error) return q; const args = q ? q.args : a, T = of(S); if (T.land && (name === 'plan' || name === 'begin')) { const p = name === 'begin' && S.projects[args.project], type = name === 'plan' ? args.type : p && p.type;
        if (own(NEEDS, type) && T.land[NEEDS[type]] === false) return { error: 'not_in_this_land', more: { lacks: NEEDS[type] } }; } return q; },
      after(S, C, X, name, a, r) { if (inner && inner.after) inner.after(S, C, X, name, a, r); },
      tick(S, C, X) { if (inner) inner.tick(S, C, X); const T = of(S); unload(S, C, X);
        // the stone step is done for a country that cannot break stone (bought) or already does (its start), as soon as the bridge stands
        const bought = T.region ? !owns(S, 'stone') || T.region.industry === 'stone' : T.land && (!T.land.stone || !T.land.wood);
        if (bought && Pj.finished(S, 'bridge_wood') && !S.given.includes('quarry')) S.given.push('quarry');
        deal(S, C, X); sales(S, C); },
      pace: i.pace, pace100: i.pace100, crew: i.crew, slots: i.slots, urgent: i.urgent,
      // saving up for a delivery: goods nobody here waits for are sold, not stored. Not what a site, a works, a contract or a plan of the player needs,
      // and never what GameCore keeps. The money is the game's own (X.money: GameCore's when connected).
      shares(S, C, res, want, X) { const own_ = i.shares(S, C, res, want); if (own_) return own_; const T = of(S), R = C.RESOURCES[res]; if (!T.auto || !R.price || R.core || want.build.n || want.process.n || want.contract.n || Di.planned(S, res)) return null; const w = wants(S, C); let cost = 0; for (const r in w) cost += Math.min(TRADE.load, w[r]) * TRADE.goods[r].buy; return cost && !w[res] && money(X) < cost + T.keep + TRADE.enough ? { sell: 100 } : null; },
      check(S, C, is) { const out = inner && S.ext[inner.id] ? inner.check(S, C, is) : [], T = of(S); if (!T) return out; const res = r => own(TRADE.goods, r);
        const ok = is.shape({ schema: v => v === SCHEMA, region: is.maybe(is.shape({ world: is.text, industry: is.one(['wood', 'stone']), food: is.maybe(is.one(['farm', 'fish'])), origin: is.shape({ season: is.one(['spring']), first: is.maybe(is.bool), bonus: is.shape({ sawmill: is.one(['none', 'granted', 'no_place', 'already']), quarry: is.one(['none', 'granted', 'no_place', 'already']) }) }) })), land: is.maybe(is.shape({ wood: is.bool, stone: is.bool })), auto: is.bool, keep: is.count, ids: is.count, bought: is.count, spent: is.count, sold: is.map(is.count, r => own(C.RESOURCES, r)),
          orders: is.list(o => is.shape({ id: is.text, res, n: v => int(v, 1, TRADE.load), paid: is.count, left: is.count, total: is.count })(o), TRADE.trucks), history: is.list(e => !!e && is.count(e.t) && is.text(e.what) && own(C.RESOURCES, e.res) && is.count(e.n), TRADE.history) })(T);
        if (!ok) return out.concat('trade: a wrong value'); if (new Set(T.orders.map(o => o.id)).size !== T.orders.length || T.orders.some(o => +o.id.slice(1) > T.ids)) out.push('trade: an order twice'); return out; } }; }
  // older saves: 10E.1 (1) gets the empty place for a region; 10E.2 (2) moves its sites into the register. What cannot be moved is left as it is,
  // which check() then refuses: the save is not loaded and nothing is written.
  function upgrade(s) { const T = s && s.ext && s.ext[ID]; if (!T) return s; if (T.schema === 1 && !('region' in T)) { T.schema = 2; T.region = null; } if (T.schema === 2 && move(s)) T.schema = SCHEMA; return s; }
  // for a screen: prices, what is on the way, what has happened
  function view(S, C, funds) { const T = of(S); if (!T) return null; return { land: T.land, auto: T.auto, keep: T.keep, goods: Object.keys(TRADE.goods).map(r => ({ res: r, name: C.RESOURCES[r].name, buy: TRADE.goods[r].buy, sell: C.RESOURCES[r].price, local: local(S, r), missing: lacking(S, r) })), load: TRADE.load, trucks: TRADE.trucks, bought: T.bought, spent: T.spent, orders: T.orders.map(o => Object.assign({}, o)), wants: wants(S, C), blocked: blocked(S, C, funds === undefined ? S.purse.money || 0 : funds), supply: supply(S, C), region: T.region && Object.assign(JSON.parse(JSON.stringify(T.region)), { sites: JSON.parse(JSON.stringify(Pa.list(S.ext.settlements || { region: {} }))).map(p => Object.assign(p, { ready: Pa.usable(p, S.t) })) }), history: T.history.map(e => Object.assign({}, e)) }; }
  const api = { ID, SCHEMA, TRADE, NEEDS, CHANCE, roll, extension, view, wants, upgrade };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFTradeCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
