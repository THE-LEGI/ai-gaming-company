// Building progression (ALPHA 08A): from the number of owned machines to the look of a building. Pure rules without drawing, clock or
// simulation: the picture (shell.js), the page around it (icons, texts) and the checks all read the same lists.
//   stage   five milestones: 1, 20, 40, 60, 80 machines of that building. Every building develops on its own.
//   parts   single components with a purpose, a range of counts and a box in world tiles; they are listed in shell/<building>.parts.js
//   pace    one shared factor for the visible speed of the whole production chain (belts, ropes, wheels and goods stay in step)
// The speed level of the machines is something else and is not used here.
'use strict';
(function (root) {
  const MILESTONES = [1, 20, 40, 60, 80], IDS = ['mine', 'furnace', 'depot'];
  // painting layers of a building, from back to front. 'near' and 'roof' are what a cutaway takes away.
  const LAYERS = ['ground', 'far', 'near', 'roof', 'top', 'outside'];
  // names of the fixed building and its machinery that a part may stand on (their measures are in mech/design.js)
  const HOSTS = { mine: ['engine house', 'headframe', 'mine hopper', 'conveyor'], furnace: ['furnace house', 'furnace plinth', 'furnace roof', 'chimney', 'elevator frame', 'charging hopper'], depot: ['warehouse wall', 'warehouse roof', 'warehouse floor', 'crane runway'] };
  // the building line of a conversion rises inside this box; scaffold: where its poles stand [from, to] in world tiles
  const BOX = {
    mine: { min: [1.2, 2.2, 0], max: [5.3, 5.6, 5.2], scaffold: [] },
    furnace: { min: [7.9, 1.3, 0], max: [11.8, 4.7, 5.6], scaffold: [[[10.0, 4.92], [12.02, 4.92]], [[12.02, 4.92], [12.02, 1.3]]] },
    depot: { min: [12.4, 4.6, 0], max: [16.8, 9.3, 3.8], scaffold: [[[17.02, 9.3], [17.02, 4.6]]] }
  };
  const PARTS = { mine: [], furnace: [], depot: [] }, STAGES = {}, SHAPE = {};
  // called by shell/<building>.parts.js: the names of the five stages, the measures that change with the stage, the parts
  function define(id, d) { STAGES[id] = d.stages; SHAPE[id] = d.shape || [{}, {}, {}, {}, {}]; PARTS[id] = d.parts; }
  const num = c => (c = Math.floor(+c)) >= 1 ? c : 1;
  function stage(count) { count = num(count); let k = 0; MILESTONES.forEach((m, i) => { if (count >= m) k = i; }); return k; }
  const has = (p, count) => num(count) >= p.from && (p.until == null || num(count) < p.until), active = (id, count) => PARTS[id].filter(p => has(p, count));
  // everything that is drawn differently: the stage and the parts that are there
  const key = (id, count) => stage(count) + ':' + active(id, count).map(p => p.id).join();
  function one(id, count) { count = num(count); const s = stage(count), set = new Set(active(id, count).map(p => p.id)); return { id, count, stage: s, key: key(id, count), shape: (SHAPE[id] || [])[s] || {}, parts: active(id, count), has: name => set.has(name) }; }
  const look = counts => Object.fromEntries(IDS.map(id => [id, one(id, counts && counts[id])]));
  // the next count at which this building changes, with what comes (null after the last one)
  function next(id, count) { count = num(count); const at = Math.min(...MILESTONES.concat(PARTS[id].map(p => p.from)).filter(c => c > count)); if (!isFinite(at)) return null; const m = MILESTONES.includes(at), k = stage(at), news = PARTS[id].filter(p => p.from === at);
    return { count: at, milestone: m, stage: k, de: m ? STAGES[id][k].de : news.map(p => p.de).join(', '), en: m ? STAGES[id][k].en : news.map(p => p.en).join(', ') }; }
  // what changes between two counts: one message, however many milestones lie between them (null when nothing does)
  function change(id, a, b) { a = num(a); b = num(b); if (key(id, a) === key(id, b)) return null; const from = stage(a), to = stage(b), news = PARTS[id].filter(p => has(p, b) && !has(p, a)), m = to !== from;
    return { from, to, milestone: m, parts: news.map(p => p.id), de: m ? STAGES[id][to].de : news.map(p => p.de).join(', '), en: m ? STAGES[id][to].en : news.map(p => p.en).join(', '), what: m ? STAGES[id][to].what : null }; }
  // One factor for the whole chain, relative to the same state of Alpha 07: the ore passes all three buildings, so the least developed one
  // sets it. 1.08 at the start, +0.04 per stage, then +0.01 for every further ten machines up to the cap.
  const PACE = { stage: [1.08, 1.12, 1.16, 1.2, 1.24], per: 10, step: 0.01, cap: 1.28 };
  function pace(counts) { const c = Math.min(...IDS.map(id => num(counts && counts[id]))), s = stage(c); return s < 4 ? PACE.stage[s] : Math.min(PACE.cap, Math.round((PACE.stage[4] + PACE.step * Math.floor((c - MILESTONES[4]) / PACE.per)) * 100) / 100); }
  const api = { MILESTONES, IDS, LAYERS, HOSTS, BOX, PARTS, STAGES, SHAPE, PACE, define, stage, has, active, key, one, look, next, change, pace };
  root.EFProgress = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
