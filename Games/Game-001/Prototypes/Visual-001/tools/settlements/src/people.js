// Endless Factory - settlements: households, homes, work, food, satisfaction, newcomers. All worked out from the state; no chance, no clock of its own.
// Nobody ever dies or leaves. Shortages cost speed, never people.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), Co = req('EFSetContent', './content.js'), Land = req('EFSetLand', './land.js'), eco = f => '../../economy/src/' + f + '.js', L = req('EFEcoLedger', eco('ledger')), St = req('EFEcoStores', eco('stores')), Pj = req('EFEcoProjects', eco('projects')), Pr = req('EFEcoProduction', eco('production')), T = req('EFEcoTransport', eco('transport'));
  const P = Co.PEOPLE, SHELL = ['transport', 'storage', 'construction'];
  const people = V => V.households.reduce((n, h) => n + h.size, 0), workforce = V => V.households.reduce((n, h) => n + h.workers - Math.min(h.away || 0, h.workers), 0) /* away: on an expedition (Alpha 12) */, present = V => V.households.reduce((n, h) => n + h.size - (h.away || 0), 0) /* who eats at home */, sheltered = V => V.households.reduce((n, h) => n + (h.home ? 0 : h.size), 0);
  const homes = (S, C) => Object.values(S.projects).filter(p => p.status === 'done' && Land.homes(C, p)).map(p => { const e = Land.homes(C, p); return { id: p.id, no: p.no, name: p.name, type: p.type, capacity: e.capacity, quality: e.quality }; });
  const living = V => { const o = {}; for (const h of V.households) if (h.home) o[h.home] = (o[h.home] || 0) + h.size; return o; };
  // Gives every household a home it fits in whole. Who has one keeps it; only when somebody would be left over is everything arranged anew.
  function settle(S, C, V) { const H = homes(S, C), cap = {}; for (const h of H) cap[h.id] = h.capacity; const fill = list => { const free = Object.assign({}, cap), out = {}; for (const h of list) if (h.home && free[h.home] >= h.size) { free[h.home] -= h.size; out[h.id] = h.home; } for (const h of list) if (!out[h.id]) { const q = H.filter(x => free[x.id] >= h.size).sort((a, b) => free[a.id] - free[b.id] || a.no - b.no)[0]; if (q) { free[q.id] -= h.size; out[h.id] = q.id; } } return out; };
    let out = fill(V.households); if (Object.keys(out).length < V.households.length) { const again = fill(V.households.slice().sort((a, b) => b.size - a.size || a.no - b.no).map(h => ({ id: h.id, size: h.size, home: null }))); if (Object.keys(again).length > Object.keys(out).length) out = again; } for (const h of V.households) h.home = out[h.id] || null; }
  // places left in the fullest free home, for newcomers
  function free(S, C, V) { const l = living(V), g = homes(S, C).map(h => h.capacity - (l[h.id] || 0)); return { most: Math.max(0, ...g), all: g.reduce((a, b) => a + b, 0) }; }
  const capacity = (S, C) => homes(S, C).reduce((n, h) => n + h.capacity, 0);
  // ---- work
  function jobs(S, C) { const E = S.ext.settlements, out = []; for (const id in S.facilities) { const f = S.facilities[id]; if (f.closing) continue; out.push({ id, def: f.def, name: f.name, need: f.paused ? 0 : (Co.WORKERS[f.def] || 0) + Math.floor((f.level + 1) / 2), base: Co.ORDER[f.def] || 3 }); }
    out.push({ id: 'transport', def: 'transport', name: 'Transport', need: 1 + Math.floor((T.owned(S, C) - 1) / P.vehicles), base: Co.ORDER.transport }, { id: 'storage', def: 'storage', name: 'Lager', need: Math.min(3, Object.values(S.stores).filter(s => s.kind === 'central' && s.def !== 'pantry').length), base: Co.ORDER.storage }, { id: 'construction', def: 'construction', name: 'Bautrupp', need: Object.values(S.projects).some(p => p.status === 'active' || p.status === 'demolishing') ? 1 : 0, base: Co.ORDER.construction });
    for (const j of out) j.priority = E.work.priority[j.id] || j.base; return out; }
  // Who works where: first what the player has fixed, then round by round by priority: one worker for every place of work before any gets a second.
  // Everybody is given away once, because every step takes from the same number.
  function allocate(S, C) { const E = S.ext.settlements, V = E.towns.t1, list = jobs(S, C), staff = {}; let left = workforce(V); for (const j of list) { const fix = E.work.fixed[j.id]; staff[j.id] = fix === undefined ? 0 : Math.min(fix, j.need, left); left -= staff[j.id]; }
    const auto = list.filter(j => E.work.fixed[j.id] === undefined).map((j, i) => ({ j, i })).sort((a, b) => b.j.priority - a.j.priority || a.i - b.i).map(q => q.j); for (let more = true; more && left > 0;) { more = false; for (const j of auto) if (left > 0 && staff[j.id] < j.need) { staff[j.id]++; left--; more = true; } } for (const k in staff) if (!staff[k]) delete staff[k]; E.work.staff = staff; }
  // What a part of the workers gets done, in percent: the first hands matter most. Half of them do 75 percent, all of them 100, nobody 0.
  const done = (have, need) => need ? 100 - Math.ceil(100 * (need - Math.min(have, need)) * (need - Math.min(have, need)) / (need * need)) : 0;
  // percent of the full speed that good or bad supply gives everybody
  const spirit = V => 100 - Math.floor(V.hunger * P.loss / P.hungry) + (V.satisfaction >= 85 ? 5 : V.satisfaction < 40 ? -5 : 0);
  const pace = (S, id, need) => Math.floor(done(S.ext.settlements.work.staff[id] || 0, need) * spirit(S.ext.settlements.towns.t1) / 100);
  const needOf = f => f.paused ? 0 : (Co.WORKERS[f.def] || 0) + Math.floor((f.level + 1) / 2);
  const paceOf = (S, f) => f.paused ? 0 : pace(S, f.id, needOf(f));
  // ---- food. A portion is what one person eats in P.portion seconds.
  const edible = C => Object.keys(C.RESOURCES).filter(r => C.RESOURCES[r].food), stock = (S, C) => edible(C).reduce((n, r) => n + C.RESOURCES[r].food * Object.keys(S.stores).reduce((m, id) => m + (S.stores[id].kind === 'central' ? St.available(S, id, r) : 0), 0), 0);
  // portions per minute with the workers of this moment; what is made from something else only as far as that is made
  function making(S, C) { const by = {}, rate = {}; for (const id in S.facilities) { const f = S.facilities[id]; if (f.closing || !Co.FOODS.some(r => Pr.makes(C, f).includes(r))) continue; const p = paceOf(S, f) / 100, q = Pr.rate(S, C, f); for (const r in q) { const k = q[r] > 0 ? 'out' : 'in'; rate[r] = rate[r] || { out: 0, in: 0 }; rate[r][k] += Math.abs(q[r]) * p; } }
    const flour = rate.flour ? Math.min(rate.flour.out, rate.grain ? rate.grain.out : 0) : 0; for (const r of edible(C)) if (rate[r]) by[r] = (r === 'bread' ? Math.min(rate[r].out, flour) : rate[r].out) * C.RESOURCES[r].food; return { by, all: Object.values(by).reduce((a, b) => a + b, 0) }; }
  function food(S, C, V) { const m = making(S, C), n = present(V), have = stock(S, C), eats = n * 60 / P.portion, kinds = Object.keys(V.menu).filter(r => S.t - V.menu[r] < P.menu); return { stock: have, minutes: P.portion / 60, makes: m.all, by: m.by, eats, surplus: m.all - eats, feeds: Math.floor(m.all * P.portion / 60 + 1e-9), lasts: n ? Math.floor(have * P.portion / n) : 0, kinds, short: V.short, sellable: Math.max(0, m.all - eats) }; }
  // Meals. The food that was eaten longest ago comes first, so that everything there is gets onto the table. If there is nothing, people look after
  // themselves (berries, neighbours): nothing is made, stored or sold by that, and it costs speed.
  function eat(S, C, V, X) { V.need += present(V); while (V.need >= P.portion) { let best = null; for (const r of edible(C)) for (const id in S.stores) if (S.stores[id].kind === 'central' && St.available(S, id, r) > 0 && (!best || (V.menu[r] || 0) < (V.menu[best.r] || 0))) best = { r, id }; if (!best) { if (!V.short) X.emit('food_short', { town: V.id }); V.short = true; V.helped++; V.need -= P.portion; continue; } L.post(S, 'eaten', best.r, 1, 'store:' + best.id, 'out:eaten'); V.need -= P.portion * C.RESOURCES[best.r].food; V.menu[best.r] = S.t; if (V.short) { V.short = false; X.emit('food_back', { town: V.id }); } }
    if (V.short) { if (!X.away) V.hunger = Math.min(P.hungry, V.hunger + 1); } else V.hunger = Math.max(0, V.hunger - 2); }
  // ---- satisfaction: a sum of named parts; every part can be shown. Later systems (nature, noise, schools …) are further entries here.
  const FACTORS = [
    ['base', () => 10], ['food', (S, C, V, f) => V.short ? 0 : f.lasts < P.reserve ? 15 : 30, 30], ['variety', (S, C, V, f) => Math.min(10, 5 * Math.max(0, f.kinds.length - 1)), 10],
    ['homes', (S, C, V) => { const q = {}; for (const h of homes(S, C)) q[h.id] = h.quality; let n = 0; for (const h of V.households) n += h.size * (h.home ? q[h.home] || 0 : 0); return Math.min(25, Math.round(n * 0.3 / Math.max(1, people(V)))); }, 25],
    ['shelter', (S, C, V) => -Math.ceil(20 * sheltered(V) / Math.max(1, people(V))), 0],
    ['services', (S) => (S.blocked ? 0 : 8) + (S.ext.settlements.work.staff.transport ? 4 : 0) + (S.ext.settlements.work.staff.storage ? 3 : 0), 15], ['roads', S => Pj.finished(S, 'road_stone') ? 10 : 0, 10]
  ];
  function mood(S, C, V) { const f = food(S, C, V), parts = FACTORS.map(([id, g, most]) => ({ id, points: g(S, C, V, f), most: most || 0 })); return { target: Math.max(0, Math.min(100, parts.reduce((n, p) => n + p.points, 0))), parts }; }
  // ---- newcomers
  function growth(S, C, V) { const E = S.ext.settlements, n = people(V), w = workforce(V), busy = Object.values(E.work.staff).reduce((a, b) => a + b, 0), f = food(S, C, V), room = free(S, C, V), want = P.sizes[V.came % P.sizes.length], limit = V.limit === null ? Infinity : V.limit - n, size = Math.min(want, room.most, Math.max(0, limit)), stops = [];
    if (V.paused) stops.push('paused'); if (limit <= 0) stops.push('limit'); if (sheltered(V)) stops.push('shelter'); else if (room.most < 1) stops.push('homes'); if (V.short || f.lasts < P.reserve) stops.push('reserve'); if (f.feeds < n + Math.max(1, size)) stops.push('food'); if (w - busy > P.idle && (w - busy) * 100 > w * P.idleShare) stops.push('jobs'); if (V.satisfaction < P.pull[0]) stops.push('mood'); if (S.blocked) stops.push('roads');
    const speed = Math.max(P.pull[0], Math.min(P.pull[1], V.satisfaction)); return { ok: !stops.length, stops, size, next: stops.length ? null : Math.ceil((P.arrive - V.pull) / speed), speed, open: Math.max(0, jobs(S, C).reduce((a, j) => a + j.need, 0) - busy) }; }
  function arrive(S, C, V, X) { const g = growth(S, C, V); if (!g.ok) return; V.pull += g.speed; if (V.pull < P.arrive) return; V.pull = 0; V.came++; const id = 'h' + (++S.ext.settlements.ids); V.households.push({ id, no: S.ext.settlements.ids, size: g.size, workers: P.workers[g.size], home: null, since: S.t }); settle(S, C, V); X.emit('arrived_people', { town: V.id, household: id, size: g.size }); }
  const api = { SHELL, people, present, workforce, sheltered, homes, living, done, settle, free, capacity, jobs, allocate, spirit, pace, paceOf, needOf, edible, stock, making, food, eat, mood, FACTORS, growth, arrive };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFSetPeople = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
