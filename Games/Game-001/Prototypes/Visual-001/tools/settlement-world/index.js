// Endless Factory - settlements in the real country: the one entry. See README.md, API.md and INTEGRATION.md.
//   const W = EFSettlementWorld.open({ site, record, areas, catalog, owned })
//   W.plots   W.plot(id)   W.place (check, add, spots, road, save, load ...)   W.join(view)   W.at(x, y)   W.report()   W.sites(id)   W.extension(role)
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, req = (n, f) => root[n] || require(f);
  const Ground = req('EFWorldGround', './src/ground.js'), Route = req('EFWorldRoute', './src/route.js'), Footprints = req('EFWorldFootprints', './src/footprints.js'), Plots = req('EFWorldPlots', './src/plots.js'), Place = req('EFWorldPlace', './src/place.js'), Capacity = req('EFWorldCapacity', './src/capacity.js'), Text = req('EFWorldText', './src/text.js');
  // the works each plot is there for: without a place for it a patch is not taken
  const MAIN = { settlement: ['sawmill', 'timber_house', 'timber_house'], fishing: ['fishing_hut'], quarry: ['quarry'], railway: ['station'], agricultural: ['farm'], forestry: ['forestry'], residential: ['house', 'house'] };
  function open(o) { const g = Ground.read(o), try_ = (gr, role, pseudo) => Place.create(gr, pseudo, { catalog: o.catalog }).spots('try', MAIN[role], { any: true }).length === MAIN[role].length, fits = (role, pseudo) => try_(g, role, pseudo);
    const found = Plots.find(g, { fits, region: o.region }), place = Place.create(g, found, { catalog: o.catalog, owned: o.owned }), plot = place.plot;
    // Places for buildings are worked out when somebody asks: it takes longer than everything else.
    const kept = {}, sites = id => { const p = plot(id); if (!p || !p.number) return []; if (kept[p.id]) return kept[p.id]; const trial = Place.create(g, found, { catalog: o.catalog }), list = trial.spots(p.id), left = list.map(q => q.type), lack = MAIN[p.role].some(t => { const i = left.indexOf(t); if (i < 0) return true; left.splice(i, 1); return false; });
      // the nicest places one after the other can leave no room for what the plot is there for: then those come first, closer together
      const main = MAIN[p.role]; return kept[p.id] = lack ? trial.spots(p.id, main.concat(trial.wishes(p).filter(t => !main.includes(t))), { any: main.length }) : list; };
    const at = (x, y) => { const k = g.idx(x, y); if (k < 0) return { plot: null, ground: 'outside' }; const n = found.owner[k], p = n ? found.plots.find(q => q.number === n) : null; return { plot: p ? p.id : null, ground: Ground.WHY[g.code[k]] }; };
    // What the village knows of a plot (EFSettlements view().plots) beside what the country knows of it. Nothing is stored here: who owns what stays in the save of the village.
    function join(view) { const w = view.region.world; if (w && w !== g.world) return { ok: false, reason: 'other_world', plots: [] }; return { ok: true, plots: found.plots.map(p => { const v = p.key ? view.plots.find(q => q.key === p.key) || null : null; return { id: p.id, plot: p, village: v, owned: !!v && v.owned, state: v ? v.owned ? 'owned' : v.free ? 'free' : 'locked' : 'candidate' }; }) }; }
    return { world: g.world, identity: g.identity, ground: g, plots: found.plots, found, plot, place, sites, at, join, report: () => Capacity.measure(g, found, sites), extension: role => { const p = found.plots.find(q => q.role === role); return p && p.state === 'unavailable' ? Capacity.extension(o, found, role, try_) : null; } }; }
  const api = { VERSION: 1, open, MAIN, Ground, Route, Footprints, Plots, Place, Capacity, Text }; if (node) module.exports = api; else root.EFSettlementWorld = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
