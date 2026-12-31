// Endless Factory - economy: journeys. A load is taken out of its store when it leaves and is nowhere else until its delivery is confirmed.
// provider: { quote(S, C, from, to, res) -> { capacity, seconds, back } }; the simple one below counts straight distances. A later one with real
// roads and vehicles only has to answer the same question, always with the same answer for the same state.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), L = req('EFEcoLedger', './ledger.js'), St = req('EFEcoStores', './stores.js');
  const spot = (C, at) => typeof at === 'string' ? C.PLACES[at] || [0, 0] : [at.x, at.y], place = (S, to) => S.stores[to] ? S.stores[to].at : to;
  // What finished projects add to journeys. Worked out anew from the projects that stand, so a demolished one takes its bonus with it, and one key counts once.
  function bonus(S, C, a, b) { const by = {}; for (const id in S.projects) { const p = S.projects[id]; if (p.status === 'done') for (const e of C.BLUEPRINTS[p.type].effects) if (e.type === 'transport' && (e.on === 'all' || e.on === a || e.on === b)) by[e.key] = e; } const o = { speed: 0, capacity: 0, slots: 0 }; for (const k in by) for (const q in o) o[q] += by[k][q] || 0; return o; }
  const tech = (S, C, k) => (S.tech[k] || 0) * (C.IMPROVEMENTS[k] ? C.IMPROVEMENTS[k].step : 0);
  const owned = (S, C) => C.TRANSPORT.slots + tech(S, C, 'vehicles') + bonus(S, C).slots, slots = (S, C) => C.extension ? C.extension.slots(S, C, owned(S, C)) : owned(S, C);        // slots: those that have a driver
  // improvements the player can buy: vehicles, their load, loading and unloading, room in the yard
  const price = (S, C, k) => { const q = C.IMPROVEMENTS[k]; return S.tech[k] >= q.max ? null : Math.round(q.money * Math.pow(q.growth, S.tech[k])); };
  const value = (S, C, k, more) => { const l = more ? C.IMPROVEMENTS[k].step : 0; return k === 'vehicles' ? owned(S, C) + l : k === 'load' ? C.TRANSPORT.capacity + tech(S, C, k) + l : k === 'handling' ? C.TRANSPORT.handling - tech(S, C, k) - l : (S.stores.yard ? S.stores.yard.capacity : 0) + l; };
  function improve(S, C, k) { S.tech[k]++; if (k === 'yard' && S.stores.yard) S.stores.yard.capacity += C.IMPROVEMENTS.yard.step; }
  const list = (S, C) => Object.keys(C.IMPROVEMENTS).map(k => { const cost = price(S, C, k); return { id: k, name: C.IMPROVEMENTS[k].name, purpose: C.IMPROVEMENTS[k].purpose, unit: C.IMPROVEMENTS[k].unit, level: S.tech[k], cost, now: value(S, C, k), next: cost === null ? null : value(S, C, k, true) }; });
  const simple = { quote(S, C, from, to, res) { const a = place(S, from), b = place(S, to), p = spot(C, a), q = spot(C, b), u = bonus(S, C, a, b), d = Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1])), s = Math.max(2, Math.ceil(d * 1000 / (C.TRANSPORT.speed * (100 + u.speed))) + C.TRANSPORT.handling - tech(S, C, 'handling')); return { capacity: Math.max(1, Math.floor((C.TRANSPORT.capacity + tech(S, C, 'load') + u.capacity) / ((C.RESOURCES[res] || {}).load || 1))), seconds: s, back: s }; } };
  const free = (S, C) => S.blocked ? 0 : slots(S, C) - Object.keys(S.ships).length;
  function depart(S, C, X, o) { const q = X.provider.quote(S, C, o.from, o.to, o.res), id = 's' + (++S.ids); S.ships[id] = { id, res: o.res, n: o.n, from: o.from, to: o.to, kind: o.kind, cargo: {}, state: 'out', left: q.seconds, total: q.seconds, back: q.back, held: false }; L.post(S, 'depart', o.res, o.n, 'store:' + o.from, 'ship:' + id); X.emit('departed', { shipment: id, res: o.res, n: o.n, from: o.from, to: o.to, kind: o.kind }); return id; }
  // another place for a load that cannot be unloaded where it should: a store with room; else the market, if the player lets goods be sold
  function elsewhere(S, C, X, s) { for (const id in S.stores) { const q = S.stores[id]; if (id !== s.to && q.kind === 'central' && q.open && !q.closing && St.room(S, C, id, s.res) >= s.cargo[s.res]) return id; }
    if (S.alloc.mode !== 'auto' && !S.alloc.overflow.includes('sell')) return null; return X.core && C.RESOURCES[s.res].core ? 'core' : C.RESOURCES[s.res].price ? 'market' : null; }
  function arrive(S, C, X, s) { const n = s.cargo[s.res], from = 'ship:' + s.id; let ok = true;
    if (s.to === 'market') { L.post(S, 'sold', s.res, n, from, 'out:sold'); X.earn(n * C.RESOURCES[s.res].price, 'sale'); }
    else if (s.to === 'core') { L.post(S, 'handed_back', s.res, n, from, 'out:core'); X.core.give(s.res, n); }
    else if (s.to === 'contract' && S.contract && S.contract.res === s.res) { L.post(S, 'contract', s.res, n, from, 'out:contract'); S.contract.delivered += n; if (S.contract.delivered >= S.contract.need) { const c = S.contract; S.contract = null; X.earn(c.reward, 'contract'); X.emit('contract_done', c); } }
    else if (St.fits(S, C, s.to, s.res, n)) { L.post(S, 'arrive', s.res, n, from, 'store:' + s.to); const t = S.stores[s.to]; if (!t.since[s.res]) t.since[s.res] = S.t; }
    else ok = false;
    if (ok) { X.emit('arrived', { shipment: s.id, res: s.res, n, to: s.to, kind: s.kind }); s.state = 'back'; s.left = s.back; return; }
    const to = elsewhere(S, C, X, s); if (s.state !== 'waits') X.emit('no_room', { shipment: s.id, to: s.to }); s.state = 'waits';
    if (to) { const q = X.provider.quote(S, C, s.to, to, s.res); s.to = to; s.kind = S.stores[to] ? 'store' : 'sell'; s.state = 'out'; s.left = s.total = q.seconds; s.back = q.back; X.emit('diverted', { shipment: s.id, to }); } }
  function tick(S, C, X) { if (S.blocked) return; for (const id of Object.keys(S.ships)) { const s = S.ships[id]; if (s.held) continue; if (s.state !== 'waits' && s.left > 0) s.left--; if (s.left > 0) continue; if (s.state === 'back') { delete S.ships[id]; X.emit('returned', { shipment: id }); } else arrive(S, C, X, s); } }
  const api = { simple, bonus, owned, slots, price, improve, list, free, depart, tick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEcoTransport = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
