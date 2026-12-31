// Endless Factory - settlements: the one register of land. Where a game has a region, every piece of land that can be owned or worked is a parcel
// with a stable id, taken from the country (settlement-world/src/region.js). The village plots of land.js (Nordwald, Steinhang ...) are only the names
// the economy uses for kinds of parcels; E.region.owned is their index and is written by grant() alone.
//   a parcel: { id, kind, method, discovered, accessible, owned, access, price, develop, seconds, readyAt, at: [x, y] | null, works: { type: id } }
// Kept apart: exists (it is in the list), discovered, accessible (a way leads there), owned, allowed to build (owned, ready, not protected),
// resource (kind and method), prepared (readyAt), used (works: one of each type) and running (the facility).
// Games without a region, and the village plots that have no place in the country (ironworks hill, rail valley), stay as before: location 'legacy'.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), Pj = req('EFEcoProjects', '../../economy/src/projects.js');
  const KEY = { home: 'home', wood: 'forest', stone: 'quarry', farm: 'field', fish: 'lake' }, KINDS = Object.keys(KEY);
  const WORKS = { forestry: 'wood', quarry: 'stone', farm: 'farm', grain_field: 'farm', fishing_hut: 'fish' };
  const METHODS = ['land', 'forestry', 'quarry', 'pit', 'irrigated_forest', 'well_forest', 'well_farm', 'farm', 'fish'];
  const water = w => !w ? null : w.source === 'surface' ? { source: 'surface' } : { source: 'well', depth: w.depth, at: w.at.slice(0, 2), cost: w.cost, seconds: w.seconds, readyAt: w.built ? 0 : null };
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const has = E => !!E && Array.isArray(E.region.parcels), list = E => has(E) ? E.region.parcels : [];
  const get = (E, id) => list(E).find(p => p.id === id) || null;
  const kindOf = key => KINDS.find(k => KEY[k] === key) || null;
  const watered = (p, t) => !p.water || p.water.source === 'surface' || p.water.readyAt !== null && t >= p.water.readyAt;
  const usable = (p, t) => p.owned && !p.legacy && watered(p, t) && (!p.develop || p.readyAt !== null && t >= p.readyAt);
  function grant(E, p, t) { p.discovered = p.accessible = p.owned = true; const k = KEY[p.kind]; if (!own(E.region.owned, k)) E.region.owned[k] = t; }
  // sites of a region become parcels; what is owned there is granted
  function lay(E, sites, t) { E.region.parcels = sites.map(s => ({ id: s.id, kind: s.kind, method: s.method || (s.kind === 'home' ? 'land' : s.kind === 'wood' ? 'forestry' : s.kind === 'stone' ? 'quarry' : s.kind), discovered: !!s.discovered, accessible: !!s.accessible, owned: false, access: s.access, price: s.price, develop: s.develop || 0, seconds: s.seconds || 0, readyAt: null, at: s.at ? s.at.slice(0, 2) : null, works: {} }));
    sites.forEach((s, i) => { if (s.water) E.region.parcels[i].water = water(s.water); if (s.variant) E.region.parcels[i].variant = s.variant; if (s.levelled) E.region.parcels[i].levelled = true; });
    sites.forEach((s, i) => { if (s.owned) grant(E, E.region.parcels[i], t); }); if (!own(E.region.owned, 'home')) E.region.owned.home = t; }
  // the works of one type the player has or is building: facilities that no project made, and projects. draft: also those only planned
  function works(S, type, draft) { return Object.values(S.facilities).filter(f => f.def === type && !f.project && !f.owner && !f.closing).map(f => f.id).concat(Object.values(S.projects).filter(p => p.type === type && !Pj.ENDED.includes(p.status) && (draft || p.status !== 'blueprint')).map(p => p.id)); }
  // links follow the works: what is gone leaves its parcel, what has none takes the first free usable one of its kind. Links that hold stay.
  function sync(S, E) { if (!has(E)) return; for (const type in WORKS) { const all = works(S, type), linked = new Set(); for (const p of E.region.parcels) if (p.works[type]) { if (all.includes(p.works[type]) && !linked.has(p.works[type])) linked.add(p.works[type]); else delete p.works[type]; }
    for (const id of all) if (!linked.has(id)) { const p = E.region.parcels.find(p => p.kind === WORKS[type] && usable(p, S.t) && !p.works[type]); if (p) p.works[type] = id; } } }
  const free = (S, E, type, except) => list(E).filter(p => p.kind === WORKS[type] && usable(p, S.t)).length - works(S, type, false).filter(id => id !== except).length;
  // what must be true at any time; returns sentences
  function audit(S, E) { const out = []; if (!has(E)) return out; const ids = new Set(), used = new Set(); for (const p of E.region.parcels) { if (ids.has(p.id)) out.push('parcel twice: ' + p.id); ids.add(p.id); if (p.owned && !p.accessible) out.push('owned without a way: ' + p.id); if (p.accessible && !p.discovered) out.push('a way to unseen land: ' + p.id);
      for (const type in p.works) { const id = p.works[type]; if (WORKS[type] !== p.kind) out.push('wrong land: ' + id); if (!usable(p, S.t)) out.push('works on land that cannot be used: ' + id); if (used.has(id)) out.push('one works on two parcels: ' + id); used.add(id); } }
    for (const type in WORKS) for (const id of works(S, type)) if (!used.has(id)) out.push('works without a place: ' + type + ' ' + id);
    for (const k of KINDS) { const owns = E.region.parcels.some(p => p.kind === k && p.owned); if (k !== 'home' && owns !== own(E.region.owned, KEY[k])) out.push('register and plot disagree: ' + KEY[k]); }
    return out; }
  const api = { KEY, KINDS, WORKS, METHODS, has, list, get, kindOf, watered, usable, grant, lay, works, sync, free, audit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFSetParcels = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
