// Endless Factory - settlements: the assistant. It presses the same buttons as the player (X.run) and pays the same. It never buys land, never touches
// what the player has begun, and does one thing at a time. Every decision is written down with its reason (E.auto.log).
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), Co = req('EFSetContent', './content.js'), Land = req('EFSetLand', './land.js'), Pe = req('EFSetPeople', './people.js'), Pj = req('EFEcoProjects', '../../economy/src/projects.js'), St = req('EFEcoStores', '../../economy/src/stores.js'), Pr = req('EFEcoProduction', '../../economy/src/production.js');
  const A = Co.AUTO, mine = (S, E) => E.auto.projects.map(id => S.projects[id]).filter(p => p && Pj.OPEN.includes(p.status));
  function note(S, E, what, why, more) { const l = E.auto.log, q = l[l.length - 1]; if (q && q.what === what && q.why === why && (q.name || null) === ((more && more.name) || null)) { q.t = S.t; return; } l.push(Object.assign({ t: S.t, what, why, name: null }, more)); if (l.length > A.log) l.shift(); }
  // Money that belongs to the player's own plans, and the reserve set by the player, stay untouched.
  const purse = (S, E, X) => X.money() - E.auto.keep - Object.values(S.projects).reduce((n, p) => n + (p.status === 'blueprint' && !E.auto.projects.includes(p.id) ? p.cost : 0), 0);
  // Does a building site of the player still lack something p needs, with less in the stores than both need? Then p waits. If nobody else needs it, p may
  // begin and order it: goods only come to the yard when somebody asks for them.
  function spare(S, C, E, p) { for (const r in p.needs) { let n = 0, wanted = false; for (const id in S.stores) if (S.stores[id].kind === 'central') n += St.available(S, id, r); for (const q of Object.values(S.projects)) if (q.id !== p.id && q.status === 'active' && r in q.needs) { const m = Pj.missing(S, q, r); n -= m; if (m) wanted = true; } if (wanted && n < Pj.missing(S, p, r)) return r; } return null; }
  function tick(S, C, X) { const E = S.ext.settlements, V = E.towns.t1; if (!E.auto.on || S.t % A.every) return; const open = mine(S, E); E.auto.projects = open.map(p => p.id);
    for (const p of open) if (p.status === 'blueprint') { const r = spare(S, C, E, p); if (r) return note(S, E, 'wait_goods', 'keep_goods', { name: p.name, res: r }); if (p.cost && p.cost > purse(S, E, X)) return note(S, E, 'wait_money', 'keep_money', { name: p.name }); const q = X.run('begin', { project: p.id }); note(S, E, q.ok ? 'begin' : 'stuck', q.ok ? 'ready' : q.error, { name: p.name }); return; }
    if (open.length) return; const f = Pe.food(S, C, V), n = Pe.people(V), room = Pe.free(S, C, V), grow = !V.paused && (V.limit === null || n < V.limit);
    const plan = (types, why) => { let open = false; for (const type of types) { if (!Pj.unlocked(S, C, type)) continue; open = true; const k = Land.choose(S, E, type, true); if (!k) continue; const r = X.run('plan', { type, plot: k, priority: 1 }); if (r.ok) { E.auto.projects.push(r.project); note(S, E, 'plan', why, { name: S.projects[r.project].name }); return true; } } note(S, E, 'stuck', open ? 'no_land' : 'locked'); return false; };
    if (E.auto.food && (f.feeds < n + (grow ? 4 : 0) || V.short)) { const l = Object.values(S.facilities).filter(q => Pr.makes(C, q).some(r => C.RESOURCES[r].food) && !q.closing && Pr.cost(C, q) !== null).sort((a, b) => Pr.cost(C, a) - Pr.cost(C, b))[0]; if (l && Pr.cost(C, l) <= purse(S, E, X)) { const r = X.run('upgrade', { id: l.id }); if (r.ok) return note(S, E, 'upgrade', 'food', { name: l.name }); } if (plan(['garden', 'fishing_hut'], 'food')) return; }
    if (E.auto.homes && (Pe.sheltered(V) || grow && room.all < A.spare)) plan(['timber_house', 'house'], Pe.sheltered(V) ? 'shelter' : 'homes'); }
  const api = { tick, note, mine, spare, purse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFSetAuto = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
