// Endless Factory - renewable forest, as data only (nothing in the game uses it yet except the waiting time of an irrigated forest). Time is real
// seconds; everything is worked out from what was planted and cut, so time away and time online give the same.
//   stand({ id, capacity, mature, suitability, managed, protected, at }) -> stand
//   state(stand, t)   -> { mature, young, cut, density }          cut: cleared, nothing has come up yet
//   harvest(stand, n, t) -> { taken, stand }                      never from a protected stand, never more than is mature
(function (root) {
  'use strict';
  const HOURS = 72, VISUAL = 2 * HOURS, NATURAL_DELAY = 48 * 3600;                   // EXPERIMENTAL: to timber; to full looks; before a cleared patch seeds itself
  const need = s => HOURS * 3600 / s.suitability;
  function stand(o) { const capacity = Math.max(0, Math.floor(o.capacity)), suitability = Math.min(1, Math.max(0.1, o.suitability === undefined ? 1 : o.suitability)), mature = Math.min(capacity, Math.floor(o.mature || 0));
    const s = { id: o.id, capacity, suitability, managed: o.managed !== false, protected: !!o.protected, cohorts: [] }; if (mature) s.cohorts.push({ n: mature, at: (o.at || 0) - need(s) }); if (o.young) s.cohorts.push({ n: Math.min(capacity - mature, Math.floor(o.young)), at: o.at || 0 }); return s; }
  function state(s, t) { let mature = 0, young = 0, cut = 0; for (const c of s.cohorts) { if (t >= c.at + need(s)) mature += c.n; else if (t >= c.at) young += c.n; else cut += c.n; } return { mature, young, cut, density: s.capacity ? (mature + young) / s.capacity : 0 }; }
  function harvest(s, n, t) { if (s.protected) return { taken: 0, stand: s, why: 'protected' }; let left = Math.min(Math.max(0, Math.floor(n)), state(s, t).mature); const taken = left, cohorts = [];
    for (const c of s.cohorts.slice().sort((a, b) => a.at - b.at)) { const k = t >= c.at + need(s) ? Math.min(c.n, left) : 0; left -= k; if (c.n - k) cohorts.push({ n: c.n - k, at: c.at }); }
    if (taken) { const at = s.managed ? t : t + NATURAL_DELAY, last = cohorts.find(c => c.at === at); if (last) last.n += taken; else cohorts.push({ n: taken, at }); }
    return { taken, stand: Object.assign({}, s, { cohorts }) }; }
  // how far a planting is, for whoever draws it: hours since it was planted -> name. Timber at HOURS, the full picture at VISUAL.
  const STAGES = [['planted', 0], ['sapling', 8], ['young', 36], ['mature', HOURS], ['full', VISUAL]];
  const stage = hours => STAGES.filter(x => hours >= x[1]).pop()[0];
  const api = { HOURS, VISUAL, NATURAL_DELAY, STAGES, stage, stand, state, harvest };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFWorldForest = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
