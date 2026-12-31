// Endless Factory - economy: the books. The ONLY file that changes a quantity.
// Every unit is in exactly one place. post() takes it out of one and puts it into another, or refuses and changes nothing.
//   places:  store:<id>   wip:<facility>   ship:<shipment>   built:<project>   nature:<stand>   money
//   outside: in:start in:growth in:made in:sale in:refund in:core   |   out:used out:sold out:waste out:spent out:core out:contract
// Reserved goods are not another place: a reservation is a claim on units that lie in a store (stores.js), so nothing is counted twice.
(function (root) {
  'use strict';
  const MAX = 9e12, whole = n => Number.isSafeInteger(n) && n > 0;
  const pile = (S, place) => { const i = place.indexOf(':'), k = i < 0 ? place : place.slice(0, i), id = place.slice(i + 1);
    switch (k) { case 'money': return S.purse; case 'store': return S.stores[id] && S.stores[id].qty; case 'wip': return S.facilities[id] && S.facilities[id].wip; case 'ship': return S.ships[id] && S.ships[id].cargo; case 'built': return S.projects[id] && S.projects[id].built; case 'nature': return S.stands[id] && S.stands[id].qty; } return null; };
  const outside = p => p.startsWith('in:') || p.startsWith('out:');
  function post(S, kind, res, n, from, to) {
    if (!whole(n)) throw new Error('ledger: ' + kind + ' of ' + n + ' ' + res);
    const a = outside(from) ? null : pile(S, from), b = outside(to) ? null : pile(S, to);
    if (!outside(from) && !(a && (a[res] || 0) >= n)) throw new Error('ledger: ' + kind + ': ' + from + ' has no ' + n + ' ' + res);
    if (!outside(to) && !b) throw new Error('ledger: ' + kind + ': no place ' + to);
    if (b && (b[res] || 0) + n > MAX) throw new Error('ledger: too much ' + res);
    if (a) { a[res] -= n; if (!a[res]) delete a[res]; } else flow(S, from, res, n);
    if (b) b[res] = (b[res] || 0) + n; else flow(S, to, res, n);
    S.seq++; S.journal.push([S.seq, S.t, kind, res, n, from, to]); if (S.journal.length > S.keep) S.journal.splice(0, S.journal.length - S.keep);
    return S.seq;
  }
  const flow = (S, what, res, n) => { const f = S.flow[what] = S.flow[what] || {}; f[res] = (f[res] || 0) + n; };
  // Everything there is of a resource, by kind of place.
  function where(S, res) { const o = { stock: 0, processing: 0, transit: 0, site: 0, built: 0, nature: 0, purse: S.purse[res] || 0 };
    for (const id in S.stores) o[S.stores[id].kind === 'site' ? 'site' : 'stock'] += S.stores[id].qty[res] || 0; for (const id in S.facilities) o.processing += S.facilities[id].wip[res] || 0; for (const id in S.ships) o.transit += S.ships[id].cargo[res] || 0; for (const id in S.projects) o.built += S.projects[id].built[res] || 0; for (const id in S.stands) o.nature += S.stands[id].qty[res] || 0; return o; }
  // Checks the books. C: catalogue. Empty list = every unit is accounted for.
  function audit(S, C) { const out = [];
    for (const res in C.RESOURCES) { let have = 0, net = 0; const w = where(S, res); for (const k in w) have += w[k]; for (const f in S.flow) net += (f.startsWith('in:') ? 1 : -1) * (S.flow[f][res] || 0); if (have !== net) out.push(res + ': there are ' + have + ', the books say ' + net); }
    // conversions: what was made and used must be what the finished batches make and use
    const made = {}, used = {}; for (const r in S.runs) { const q = C.RECIPES[r]; if (!q) { out.push('unknown recipe ' + r); continue; } for (const k in q.out) made[k] = (made[k] || 0) + q.out[k] * S.runs[r]; for (const k in q.in) used[k] = (used[k] || 0) + q.in[k] * S.runs[r]; }
    for (const res in C.RESOURCES) { const m = (S.flow['in:made'] || {})[res] || 0, u = (S.flow['out:used'] || {})[res] || 0; if (m !== (made[res] || 0)) out.push(res + ': ' + m + ' made, the recipes give ' + (made[res] || 0)); if (u !== (used[res] || 0)) out.push(res + ': ' + u + ' used, the recipes need ' + (used[res] || 0)); }
    const piles = [['purse', S.purse], ...Object.entries(S.stores).map(([k, v]) => ['store ' + k, v.qty]), ...Object.entries(S.facilities).map(([k, v]) => ['wip ' + k, v.wip]), ...Object.entries(S.ships).map(([k, v]) => ['ship ' + k, v.cargo]), ...Object.entries(S.projects).map(([k, v]) => ['built ' + k, v.built]), ...Object.entries(S.stands).map(([k, v]) => ['stand ' + k, v.qty])];
    for (const [n, p] of piles) for (const r in p) if (!whole(p[r])) out.push(n + ': ' + p[r] + ' ' + r);
    // claims: never more than lies there, never more than the project needs
    const claims = {}; for (const id in S.projects) for (const c of S.projects[id].claims) { const k = c.store + '|' + c.res; claims[k] = (claims[k] || 0) + c.n; if (!whole(c.n)) out.push('claim of ' + id + ': ' + c.n); }
    for (const k in claims) { const [s, r] = k.split('|'); const q = S.stores[s] ? S.stores[s].qty[r] || 0 : 0; if (claims[k] > q) out.push(s + ': ' + claims[k] + ' ' + r + ' reserved, ' + q + ' there'); }
    for (const id in S.projects) { const p = S.projects[id], got = {}; const add = (r, n) => { got[r] = (got[r] || 0) + n; }; for (const r in p.built) add(r, p.built[r]); if (S.stores['site.' + id]) for (const r in S.stores['site.' + id].qty) add(r, S.stores['site.' + id].qty[r]); for (const c of p.claims) add(c.res, c.n); for (const k in S.ships) if (S.ships[k].to === 'site.' + id) add(S.ships[k].res, S.ships[k].cargo[S.ships[k].res] || 0); for (const r in got) if (got[r] > (p.needs[r] || 0)) out.push(id + ': ' + got[r] + ' ' + r + ' for a need of ' + (p.needs[r] || 0)); }
    return out; }
  const api = { MAX, post, pile, where, audit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEcoLedger = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
