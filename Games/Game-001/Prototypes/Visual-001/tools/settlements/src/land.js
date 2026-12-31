// Endless Factory - settlements: plots, what they need and who owns them. Works on E (the part of the state that belongs to the settlements) and S.
// A plot is named by region and key ("r1.lake"). Position and shape on the schematic map are only for the preview; nothing here uses them.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), Co = req('EFSetContent', './content.js'), Pj = req('EFEcoProjects', '../../economy/src/projects.js'), Pa = req('EFSetParcels', './parcels.js');
  // core (optional, everywhere below): the adapter of a connected GameCore, which then owns steel
  // needs: { all: [] } / { any: [] } / { pay: money } / { people: n } / { built: blueprint } / { done: task } / { milestone: name }
  // links: neighbours. by: what must be built before one can get across. Being a neighbour of owned land over an open link is always needed.
  const PLOTS = {
    home:     { name: 'Heimat', kinds: ['build'], area: 12, place: null, natural: 'Dorfwiese', resources: ['Bauland'], use: 'Wohnen, Vorräte und Handwerk', needs: { all: [] } },
    forest:   { name: 'Nordwald', kinds: ['forest', 'build'], area: 10, place: 'plot_forest', natural: 'Mischwald', resources: ['Holz'], use: 'Zweiter Forstbetrieb, Aussichtsturm, Häuser am Wald', needs: { all: [{ pay: 25 }] } },
    field:    { name: 'Westfelder', kinds: ['field', 'build'], area: 14, place: 'plot_field', natural: 'Wiesen und Hecken', resources: ['Ackerboden'], use: 'Getreide, zweiter Hof, Windmühle', needs: { all: [{ people: 16 }, { pay: 20 }] } },
    lake:     { name: 'Waldsee', kinds: ['water', 'build'], area: 8, place: 'plot_lake', natural: 'See mit Schilf', resources: ['Fisch', 'Wasserkraft'], use: 'Fischerhütte, Wassermühle', needs: { all: [{ done: 'own_home' }, { done: 'harvest' }] } },
    quarry:   { name: 'Steinhang', kinds: ['rock', 'build'], area: 8, place: 'plot_quarry', natural: 'Felsen und Kräuterwiese', resources: ['Stein'], use: 'Steinbruch', needs: { all: [] } },
    mountain: { name: 'Eisenberg', kinds: ['ore'], area: 8, place: null, natural: 'Bergwald', resources: ['Eisenerz'], use: 'Bergwerk und Stahl', needs: { any: [{ people: 18 }, { pay: 60 }] } },
    rail:     { name: 'Bahntal', kinds: ['rail', 'build'], area: 12, place: 'plot_rail', natural: 'Weites Tal', resources: ['Ebenes Land'], use: 'Gleise, Bahnhof, Weg in die Region', needs: { all: [{ milestone: 'steel' }, { any: [{ people: 24 }, { pay: 150 }] }] } }
  };
  const LINKS = [{ a: 'home', b: 'forest', by: null }, { a: 'home', b: 'field', by: null }, { a: 'forest', b: 'lake', by: null }, { a: 'home', b: 'quarry', by: 'bridge_wood' }, { a: 'lake', b: 'quarry', by: null }, { a: 'home', b: 'mountain', by: 'road_stone' }, { a: 'quarry', b: 'mountain', by: 'road_stone' }, { a: 'mountain', b: 'rail', by: null }, { a: 'field', b: 'rail', by: 'road_stone' }];
  const TASKS = { own_home: { name: 'Ein eigenes Haus bauen', now: (S, C, E) => Math.min(1, Object.values(S.projects).filter(p => p.status === 'done' && homes(C, p) && !E.given.includes(p.id)).length), of: 1 }, harvest: { name: '60 Kisten Gemüse ernten', now: S => Math.min(60, (S.runs.grow || 0) + (S.runs.tend || 0)), of: 60 } };
  const homes = (C, p) => { const e = C.BLUEPRINTS[p.type].effects.find(e => e.type === 'housing'); return e || null; };
  // Steel that really came out of a furnace: with GameCore its own counter, else what the books say was made. Both only ever grow, so selling or using
  // steel changes nothing. Goods given at the start are not made. Once seen it is also noted for good (E.topics.steel, settlements.js).
  const steelMade = (S, core) => core ? core.made ? core.made('steel') : 0 : (S.flow['in:made'] || {}).steel || 0;
  const MILESTONES = { steel: { name: 'Stahl herstellen', test: (S, E, core) => Co.own(E.topics, 'steel') || steelMade(S, core) > 0 } };
  // Plots with an industrial works that moves heavy goods. by: what heavy transport there needs. Being allowed onto the land, buying it and running a
  // works there are different things; levels() keeps them apart. by is the same as what the blueprint of the works asks for (tests/corrections.cjs).
  const HEAVY = { quarry: { works: 'quarry', goods: 'Stein', by: 'bridge_wood' }, mountain: { works: 'iron_mine', goods: 'Erz', by: 'road_stone' }, rail: { works: 'rail', goods: 'Stahl', by: 'road_stone' } };
  const POLICIES = ['nature', 'rural', 'industrial', 'urban', 'individual'];
  const owned = (E, k) => Co.own(E.region.owned, k), across = (S, l) => !l.by || Pj.finished(S, l.by);
  // the open way from owned land, or the links that are still closed. around: land of nobody yet from where one could walk there already
  function way(S, E, k) { const l = LINKS.filter(q => (q.a === k || q.b === k) && owned(E, q.a === k ? q.b : q.a)), open = l.find(q => across(S, q)); return { ok: !!open, from: open ? (open.a === k ? open.b : open.a) : null, missing: open ? [] : [...new Set(l.map(q => q.by))], near: l.length > 0, around: open ? [] : LINKS.filter(q => (q.a === k || q.b === k) && across(S, q)).map(q => q.a === k ? q.b : q.a).filter(q => !owned(E, q)) }; }
  // { ok, cost, parts }: whether a requirement is met, and what has to be paid if it is used. any: the cheapest way that is open.
  function test(S, C, E, q, money, people, core) { const leaf = (type, have, need, more) => Object.assign({ type, have, need, ok: have >= need, cost: 0 }, more);
    if (q.pay) return leaf('pay', Math.floor(money), q.pay, { cost: q.pay }); if (q.people) return leaf('people', people, q.people); if (q.built) return leaf('built', Pj.finished(S, q.built) ? 1 : 0, 1, { what: q.built, name: C.BLUEPRINTS[q.built].name }); if (q.done) return leaf('task', TASKS[q.done].now(S, C, E), TASKS[q.done].of, { what: q.done, name: TASKS[q.done].name }); if (q.milestone) return leaf('milestone', MILESTONES[q.milestone].test(S, E, core) ? 1 : 0, 1, { what: q.milestone, name: MILESTONES[q.milestone].name });
    const parts = (q.all || q.any).map(p => test(S, C, E, p, money, people, core)); if (q.all) return { type: 'all', ok: parts.every(p => p.ok), cost: parts.reduce((n, p) => n + p.cost, 0), parts }; const good = parts.filter(p => p.ok).sort((a, b) => a.cost - b.cost)[0]; return { type: 'any', ok: !!good, cost: good ? good.cost : 0, parts }; }
  function used(S, E, k) { let n = 0; for (const id in E.place) { const p = S.projects[id]; if (p && E.place[id] === k && !Pj.ENDED.includes(p.status) && p.status !== 'blueprint') n += Co.LAND[p.type][1]; } return n; }
  const room = (S, E, k) => PLOTS[k].area - used(S, E, k), fits = (type, k) => { const l = Co.LAND[type]; return !!l && PLOTS[k].kinds.includes(l[0]); };
  // where something new would stand: owned land with room first, then owned land, then land one does not have yet (for planning ahead)
  function choose(S, E, type, auto) { const l = Co.LAND[type]; if (!l) return null; const ok = Object.keys(PLOTS).filter(k => fits(type, k)), mine = ok.filter(k => owned(E, k) && !(auto && E.region.protected.includes(k))); return mine.find(k => room(S, E, k) >= l[1]) || (auto ? null : ok.find(k => !owned(E, k) && PLOTS[k].kinds[0] === l[0]) || mine[0] || ok[0]); }
  // Six different things, from far to near. Worked out from the state every time, so a loaded save says the same.
  //   known: next to land one owns   foot: people can walk there   owned   build: something may be built (now: which kinds; a kind may need more first)
  //   heavy: carts with heavy goods can get there   works: the industrial works of this plot: none, planned, building, built
  function levels(S, C, E, k, w) { const mine = owned(E, k), h = HEAVY[k] || null, p = h && Object.values(S.projects).filter(p => p.type === h.works && !Pj.ENDED.includes(p.status))[0], all = Object.keys(C.BLUEPRINTS).filter(t => fits(t, k));
    return { known: mine || w.near, foot: mine || w.ok, owned: mine, build: { ok: mine, now: mine ? all.filter(t => Pj.unlocked(S, C, t)) : [] }, heavy: { needed: !!h, ok: !h || Pj.finished(S, h.by), by: h ? h.by : null, goods: h ? h.goods : null }, works: h ? { type: h.works, name: C.BLUEPRINTS[h.works].name, state: Pj.finished(S, h.works) ? 'built' : !p ? 'none' : p.status === 'blueprint' ? 'planned' : 'building' } : null }; }
  // with a region, a village plot of a kind that lives in the country is bought as one of its parcels: what it costs is that parcel's way and land,
  // and what else the plot asks for stays. undefined: this plot has no parcels (no region, the home plot, the ironworks hill, the rail valley).
  function offer(E, k) { const kind = Pa.kindOf(k); if (!Pa.has(E) || !kind || kind === 'home') return undefined; const cost = q => (q.accessible ? 0 : q.access) + q.price, q = Pa.list(E).filter(q => q.kind === kind && !q.owned && q.discovered).sort((a, b) => !!a.develop - !!b.develop || cost(a) - cost(b) || (a.id < b.id ? -1 : 1))[0]; return { parcel: q || null, cost: q ? cost(q) : 0, there: Pa.list(E).some(q => q.kind === kind) }; }
  const unpaid = q => q.all ? { all: q.all.filter(p => !p.pay).map(unpaid) } : q;
  function needs(S, C, E, k, money, people, core) { const o = offer(E, k); if (!o) return test(S, C, E, PLOTS[k].needs, money, people, core);
    const t = test(S, C, E, unpaid(PLOTS[k].needs), money, people, core); return { type: 'all', ok: t.ok && !!o.parcel, cost: o.parcel ? o.cost : 0, parts: (t.parts || [t]).concat({ type: 'parcel', ok: !!o.parcel, have: o.parcel ? 1 : 0, need: 1, cost: 0 }) }; }
  function facts(S, C, E, k, money, people, core) { const p = PLOTS[k], t = needs(S, C, E, k, money, people, core), w = offer(E, k) ? { ok: true, from: 'home', missing: [], near: true, around: [] } : way(S, E, k), mine = owned(E, k); return { id: E.region.id + '.' + k, key: k, name: p.name, owned: mine, since: mine ? E.region.owned[k] : null, area: p.area, used: used(S, E, k), resources: p.resources, natural: p.natural, use: p.use, protected: E.region.protected.includes(k), access: w, levels: levels(S, C, E, k, w), needs: t, price: t.ok ? t.cost : null, free: !mine && w.ok && t.ok, buildings: Object.keys(E.place).filter(id => E.place[id] === k && S.projects[id] && !Pj.ENDED.includes(S.projects[id].status)) }; }
  const api = { offer, PLOTS, LINKS, TASKS, MILESTONES, HEAVY, POLICIES, steelMade, levels, homes, owned, across, way, test, used, room, fits, choose, facts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFSetLand = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
