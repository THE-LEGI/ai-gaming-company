// Endless Factory - economy: the way to steel, and whether it can still be reached. Reads only.
(function (root) {
  'use strict';
  const req = (n, f) => root[n] || require(f), Pj = req('EFEcoProjects', './projects.js');
  const CHAPTERS = [{ id: 1, name: 'Holz', steps: ['sawmill', 'bridge_wood'] }, { id: 2, name: 'Stein', steps: ['quarry', 'road_stone'] }, { id: 3, name: 'Stahl', steps: ['iron_mine'] }];
  const now = eco => { const S = eco.state(), C = eco.catalog; for (const c of CHAPTERS) for (const s of c.steps) if (!Pj.finished(S, s)) { const p = Object.values(S.projects).find(p => p.type === s && !Pj.ENDED.includes(p.status)); return { chapter: c.id, name: c.name, step: s, title: C.BLUEPRINTS[s].name, project: p ? p.id : null, status: p ? p.status : 'open' }; } return { chapter: 3, name: 'Stahl', step: null, title: 'Stahl wird hergestellt', project: null, status: 'done' }; };
  // What can still be made and built, whatever the player has done. Counts facilities that are paused (they can be started again), not those being taken down.
  function reachable(eco) { const S = eco.state(), C = eco.catalog, can = new Set(['timber']), built = new Set(S.given), machines = new Set(Object.values(S.facilities).filter(f => !f.closing).map(f => f.def)); for (const p of Object.values(S.projects)) if (p.status === 'done') built.add(p.type); if (eco.core && Pj.finished(S, 'iron_mine')) can.add('steel').add('money').add('ore');
    for (let more = true; more;) { more = false; const add = (set, v) => { if (!set.has(v)) { set.add(v); more = true; } };
      for (const m of machines) { const r = C.RECIPES[C.FACILITIES[m].recipe]; if (Object.keys(r.in).every(q => can.has(q))) for (const q in r.out) add(can, q); }
      for (const q of can) if (C.RESOURCES[q].price) add(can, 'money');
      for (const k in C.BLUEPRINTS) { const b = C.BLUEPRINTS[k]; if (!built.has(k) && b.requires.every(q => built.has(q)) && Object.keys(b.needs).every(q => can.has(q))) { add(built, k); for (const e of b.effects) if (e.type === 'facility') add(machines, e.def); } } }
    return { resources: [...can].sort(), blueprints: [...built].sort(), steel: built.has('iron_mine') }; }
  const api = { CHAPTERS, now, reachable };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEcoProgression = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
