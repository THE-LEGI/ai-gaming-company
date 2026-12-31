// Endless Factory - economy: facilities. One batch per line; a batch lies in the facility (wip) until its product has room.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), L = req('EFEcoLedger', './ledger.js'), St = req('EFEcoStores', './stores.js'), here = id => 'at.' + id;
  const nature = (C, r) => C.RESOURCES[r].kind === 'nature';
  // lines: from the level, plus what finished projects add. The same key never counts twice.
  function lines(S, C, f) { const d = C.FACILITIES[f.def], seen = {}; for (const id in S.projects) { const p = S.projects[id]; if (p.status === 'done') for (const e of C.BLUEPRINTS[p.type].effects) if (e.type === 'lines' && e.def === f.def) seen[e.key] = Math.max(seen[e.key] || 0, e.lines); } let n = d.lines * (1 + f.level); for (const k in seen) n += seen[k]; return n; }
  function add(S, C, id, def, at, owner) { const d = C.FACILITIES[def], acc = {}; let cap = 0; for (const r in d.limits) { acc[r] = d.limits[r]; cap += d.limits[r] * St.bulk(C, r); }
    S.facilities[id] = { id, def, name: d.name, at, level: 0, paused: false, closing: false, owner: owner || null, wip: {}, run: null, status: 'no_input' }; S.stores[here(id)] = St.make({ id: here(id), name: d.name, kind: 'local', at, capacity: cap, limits: acc, owner: owner || null });
    if (C.RECIPES[d.recipe].in.timber && !S.stands[at]) { S.stands[at] = { qty: {}, most: C.STAND.most, every: C.STAND.every }; L.post(S, 'start', 'timber', C.STAND.timber, 'in:start', 'nature:' + at); } }
  function start(S, C, f, r) { const s = here(f.id); let k = lines(S, C, f), why = null; for (const q in r.in) { const have = nature(C, q) ? S.stands[f.at].qty[q] || 0 : St.available(S, s, q); if (have < k * r.in[q]) { k = Math.floor(have / r.in[q]); why = 'no_input'; } } if (k <= 0) return why;
    for (const q in r.out) { const n = Math.floor(St.room(S, C, s, q) / r.out[q]); if (n < k) k = n; } if (k <= 0) return 'no_room';
    for (const q in r.in) L.post(S, 'process', q, k * r.in[q], nature(C, q) ? 'nature:' + f.at : 'store:' + s, 'wip:' + f.id); f.run = { k, left: r.seconds }; return 'working'; }
  // hands out as many finished batches as have room; the rest stays, nothing is lost
  function finish(S, C, f, r, name) { const s = here(f.id); let j = f.run.k; for (const q in r.out) j = Math.min(j, Math.floor(St.room(S, C, s, q) / r.out[q])); if (j <= 0) return false; for (const q in r.in) L.post(S, 'used', q, j * r.in[q], 'wip:' + f.id, 'out:used'); for (const q in r.out) L.post(S, 'made', q, j * r.out[q], 'in:made', 'store:' + s); S.runs[name] = (S.runs[name] || 0) + j; f.run.k -= j; if (!f.run.k) f.run = null; return !f.run; }
  function tick(S, C, emit) { for (const id in S.stands) { const q = S.stands[id]; if (S.t % q.every === 0 && (q.qty.timber || 0) < q.most) L.post(S, 'growth', 'timber', 1, 'in:growth', 'nature:' + id); }
    for (const id in S.facilities) { const f = S.facilities[id], name = C.FACILITIES[f.def].recipe, r = C.RECIPES[name], was = f.status;
      const go = C.extension && !f.closing ? C.extension.pace(S, C, f) : 1;        // steps of work in this second; -1: nobody works here
      if (f.paused && !f.closing) f.status = 'paused'; else if (go < 0) f.status = 'no_workers'; else { let free = !f.run; if (f.run) { f.run.left = Math.max(0, f.run.left - go); f.status = 'working'; if (!f.run.left) { free = finish(S, C, f, r, name); if (!free) f.status = 'no_room'; } } if (free) f.status = f.closing ? 'closing' : start(S, C, f, r); }
      if (f.status !== was) emit('facility', { facility: id, status: f.status, was }); } }
  // most it can make per minute when nothing is missing
  function rate(S, C, f) { const r = C.RECIPES[C.FACILITIES[f.def].recipe], n = lines(S, C, f), o = {}; for (const q in r.out) o[q] = n * r.out[q] * 60 / r.seconds; for (const q in r.in) if (!nature(C, q)) o[q] = (o[q] || 0) - n * r.in[q] * 60 / r.seconds; return o; }
  const cost = (C, f) => { const u = C.FACILITIES[f.def].upgrade; return f.level >= u.max ? null : u.money * Math.pow(u.growth, f.level); };
  const makes = (C, f) => Object.keys(C.RECIPES[C.FACILITIES[f.def].recipe].out), takes = (C, f) => Object.keys(C.RECIPES[C.FACILITIES[f.def].recipe].in).filter(q => !nature(C, q));
  const api = { here, lines, add, tick, rate, cost, makes, takes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEcoProduction = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
