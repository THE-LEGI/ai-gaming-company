// Endless Factory - economy: room, reservations and commitments. Everything here is worked out from the state, nothing is kept twice.
(function (root) {
  'use strict';
  const bulk = (C, r) => C.RESOURCES[r].bulk || 1;
  // kind: local (beside a facility), central, site (construction), regional. limits: most units of each resource; null = 'each' percent of the capacity
  const make = (o) => Object.assign({ name: '', kind: 'central', def: null, at: null, capacity: 0, limits: null, each: 100, accepts: null, open: true, closing: false, owner: null, qty: {}, since: {} }, o);
  const accepts = (s, r) => s.limits ? r in s.limits : !s.accepts || s.accepts.includes(r);
  const limit = (C, s, r) => !accepts(s, r) ? 0 : s.limits ? s.limits[r] : Math.floor(s.capacity * s.each / 100 / bulk(C, r));
  function incoming(S, id, r) { let n = 0; for (const k in S.ships) { const q = S.ships[k]; if (q.to === id && (!r || q.res === r)) n += q.cargo[q.res] || 0; } return n; }
  function reserved(S, id, r) { let n = 0; for (const p in S.projects) for (const c of S.projects[p].claims) if (c.store === id && c.res === r) n += c.n; return n; }
  const available = (S, id, r) => Math.max(0, (S.stores[id].qty[r] || 0) - reserved(S, id, r));
  // room for further units: what is on the way already has its place
  function room(S, C, id, r) { const s = S.stores[id]; if (!s || !accepts(s, r)) return 0; let used = 0; for (const q in s.qty) used += s.qty[q] * bulk(C, q); for (const k in S.ships) { const q = S.ships[k]; if (q.to === id) used += (q.cargo[q.res] || 0) * bulk(C, q.res); }
    return Math.max(0, Math.min(limit(C, s, r) - (s.qty[r] || 0) - incoming(S, id, r), Math.floor((s.capacity - used) / bulk(C, r)))); }
  // room for a load that arrives: its own place is free by definition, unless the store was changed in the meantime
  function fits(S, C, id, r, n) { const s = S.stores[id]; if (!s || !accepts(s, r)) return false; let used = 0; for (const q in s.qty) used += s.qty[q] * bulk(C, q); return (s.qty[r] || 0) + n <= limit(C, s, r) && used + n * bulk(C, r) <= s.capacity; }
  function facts(S, C, id) { const s = S.stores[id], res = {}; let used = 0; for (const r in C.RESOURCES) { if (!accepts(s, r) || !C.RESOURCES[r].bulk) continue; const q = s.qty[r] || 0; used += q * bulk(C, r); let leaving = 0; for (const p in S.projects) if (S.projects[p].status === 'active') for (const c of S.projects[p].claims) if (c.store === id && c.res === r) leaving += c.n; res[r] = { there: q, reserved: reserved(S, id, r), available: available(S, id, r), incoming: incoming(S, id, r), outgoing: leaving, limit: limit(C, s, r), room: room(S, C, id, r) }; } return { id, name: s.name, kind: s.kind, capacity: s.capacity, used, free: s.capacity - used, open: s.open, closing: s.closing, res }; }
  const api = { make, accepts, limit, incoming, reserved, available, room, fits, facts, bulk };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEcoStores = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
