// Endless Factory - settlements: what helps most right now. Only reads. coming(), remedy() and blocked() give the facts of the state for the view, list()
// puts everything that could be recommended into one order. No German here (text.js), and no rule of the game depends on it: every button stays free.
//   1 food and recovery   2 something has stopped completely   3 workers   4 homes   5 a better works   6 new land   7 only a remark
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), eco = f => '../../economy/src/' + f + '.js', Co = req('EFSetContent', './content.js'), Land = req('EFSetLand', './land.js'), Pj = req('EFEcoProjects', eco('projects')), Pr = req('EFEcoProduction', eco('production')), T = req('EFEcoTransport', eco('transport')), Ins = req('EFEcoInsight', eco('insight'));
  const feeds = (C, f) => !Pr.takes(C, f).length && Pr.makes(C, f).some(r => C.RESOURCES[r].food), facility = (C, type) => C.BLUEPRINTS[type].effects.filter(e => e.type === 'facility');
  // portions per minute of a new works of this kind. What needs something else first (bakery) counts nothing: it feeds nobody by itself.
  const portions = (S, C, type) => facility(C, type).filter(e => feeds(C, e)).reduce((n, e) => { const q = Pr.rate(S, C, { def: e.def, level: 0 }); for (const r in q) n += Math.max(0, q[r]) * (C.RESOURCES[r].food || 0); return n; }, 0);
  // what is under construction (not what is only planned or paused) and will help by itself. waits: it cannot go on without material
  function coming(S, C) { const open = Object.values(S.projects).filter(p => p.status === 'active'), h = open.filter(p => Land.homes(C, p)), f = open.filter(p => portions(S, C, p.type)); return { homes: h.length > 0, places: h.reduce((n, p) => n + Land.homes(C, p).capacity, 0), food: f.length > 0, portions: f.reduce((n, p) => n + portions(S, C, p.type), 0), name: f.length ? f[0].name : null }; }
  // the nearest way to more food: what costs nothing first. act null: possible later, with the reason
  function remedy(S, C, E, X) { const l = Object.values(S.facilities).filter(f => !f.closing && feeds(C, f)), stopped = l.find(f => f.paused), site = Object.values(S.projects).find(p => p.status === 'paused' && portions(S, C, p.type)), few = l.find(f => E.work.fixed[f.id] !== undefined && E.work.fixed[f.id] < (Co.WORKERS[f.def] || 0) + Math.floor((f.level + 1) / 2));
    if (stopped) return { act: 'facility', id: stopped.id, name: stopped.name }; if (site) return { act: 'resume', id: site.id, name: site.name }; if (few) return { act: 'work', id: few.id, name: few.name };
    const up = l.filter(f => Pr.cost(C, f) !== null).sort((a, b) => Pr.cost(C, a) - Pr.cost(C, b))[0], cost = up ? Pr.cost(C, up) : 0; if (up && cost <= X.money()) return { act: 'upgrade', id: up.id, name: up.name, cost };
    for (const type of ['garden', 'fishing_hut', 'farm']) if (Pj.unlocked(S, C, type) && Land.choose(S, E, type, true)) return { act: 'planbegin', type, name: C.BLUEPRINTS[type].name };
    if (!Pj.unlocked(S, C, 'garden')) { const r = C.BLUEPRINTS.garden.requires.find(r => !Pj.finished(S, r)); return { act: null, why: 'locked', type: r, name: C.BLUEPRINTS[r].name }; } return up ? { act: null, why: 'money', name: up.name, missing: Math.ceil(cost - X.money()) } : { act: null, why: 'no_area' }; }
  // what stands still completely and does not start again by itself: closed roads, or a building site whose material nobody makes any more
  function blocked(S, C) { if (S.blocked) return { code: 'roads' }; for (const p of Object.values(S.projects)) if (p.status === 'active' && p.waits === 'material') for (const r in p.needs) if (r !== 'money' && Pj.missing(S, p, r) > 0) { const q = Ins.lack(S, C, r).find(x => ['paused', 'no_maker', 'share'].includes(x.code)); if (q) return { code: q.code, res: q.res, resName: C.RESOURCES[q.res].name, facility: q.facility || null, name: q.facility ? S.facilities[q.facility].name : null, project: p.name }; } return null; }
  // goods wait for a vehicle at least half of the time, and one more can be paid
  const lift = (S, C, X) => { const c = T.price(S, C, 'vehicles'); return c !== null && c <= X.money() && Ins.traffic(S).waiting >= 50 ? { cost: c } : null; };
  const crafts = v => v.jobs.filter(j => j.id !== 'construction' && j.staff < j.need).sort((a, b) => a.staff / a.need - b.staff / b.need);
  // v: settlement view. step: the blueprint of the next goal (economy/progression.js), or null. The first entry is the recommendation.
  //   { id, level, state, do }   do: { act, ... } for a button, null when nothing has to be done or can be done
  function list(v, step) { const out = [], add = (level, id, state, act, more) => out.push(Object.assign({ level, id, state, do: act || null }, more)), no = v.growth.stops, f = v.food, enough = f.makes >= f.eats - 1e-9, soon = f.makes + v.coming.portions >= f.eats - 1e-9;
    const grows = !v.paused && (v.limit === null || v.people < v.limit), food = v.remedy && v.remedy.act ? v.remedy : null, house = { act: 'planbegin', type: 'timber_house' }, more = Math.floor((f.makes + v.coming.portions) * f.minutes + 1e-9) > v.people, short = crafts(v);
    // 1
    const cure = enough ? 'back' : soon ? 'soon' : 'act'; if (v.emergency) add(1, 'hungry', cure, cure === 'act' && food); else if (!enough) add(1, 'food', cure, cure === 'act' && food); else if (v.loss > 0) add(1, 'recover', 'back');
    // 2
    if (v.blocked) add(2, 'blocked', v.blocked.code, v.blocked.code === 'roads' ? { act: 'roads' } : v.blocked.code === 'paused' ? { act: 'facility', id: v.blocked.facility } : null);
    // what keeps newcomers away, for 3 and 4: a home is no help while there is nothing to eat for whoever moves in
    const bring = (level, id) => { if (v.growth.ok) return id === 'work' && add(level, id, 'arriving'); if (no.includes('food') || no.includes('reserve')) return more ? add(level, id, 'soonfood') : add(level, id, 'food', food); if (no.includes('shelter') || no.includes('homes')) return v.coming.homes ? add(level, id, 'soonhome') : add(level, id, 'home', house); return id === 'work' && add(level, id, 'stop', null, { stop: no[0] }); };
    // 3, 4
    if (short.length && grows) bring(3, 'work'); else if (short.length) add(7, 'work', v.paused ? 'paused' : 'limit');
    if (v.sheltered) add(4, 'shelter', v.coming.homes ? 'soonhome' : 'home', v.coming.homes ? null : house); else if (grows && !short.length && 'homes' in v.topics) bring(4, 'grow');
    // 5, 6
    if (v.lift) add(5, 'transport', 'act', { act: 'improve', id: 'vehicles' }, { cost: v.lift.cost }); if (grows && no.includes('jobs')) add(5, 'jobs', 'stop');
    const l = step && Co.LAND[step], p = l && v.plots.find(p => !p.owned && Land.PLOTS[p.key].kinds[0] === l[0]); if (p && p.access.ok) add(6, 'land', p.needs.ok ? 'free' : 'needs', { act: 'show', plot: p.key }, { plot: p.key });
    // urgent things come first even when only waiting helps; below that, something one can do comes before something one can only wait for
    const rank = e => e.level <= 2 ? e.level : e.do ? e.level : e.level + 10; return out.sort((a, b) => rank(a) - rank(b)); }
  const api = { coming, remedy, blocked, lift, portions, crafts, list };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFSetAdvice = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
