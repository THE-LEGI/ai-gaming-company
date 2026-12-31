// Players for the reference runs. They look at the game every `every` seconds and do only what the buttons of the game offer.
//   upgrade: highest level they buy for forestry and sawmill, with money the next step does not need; spend: also with that. wait: seconds before the first action.
const PLAYERS = { ruhig: { every: 45, wait: 90, upgrade: false }, normal: { every: 20, wait: 45, upgrade: 1 }, schnell: { every: 5, wait: 5, upgrade: 2 }, verschwender: { every: 5, wait: 5, upgrade: 5, spend: true }, zuschauer: { every: 90, wait: 180, upgrade: false } };
// money the coming step will cost; the game shows it
const next = (E, e) => { const l = E.progression.CHAPTERS.flatMap(c => c.steps), i = l.indexOf(E.progression.now(e).step); return i + 1 < l.length ? e.catalog.BLUEPRINTS[l[i + 1]].needs.money || 0 : 0; };
function look(E, e, P) { const n = E.progression.now(e), S = e.state(); if (!n.step) return true; let id = n.project; if (!id) { const r = e.run('plan', { type: n.step }); if (!r.ok) return false; id = r.project; } const p = S.projects[id];
  if (p.status === 'paused') e.run('resume', { project: id }); if (p.status === 'blueprint') e.run('begin', { project: id }); if (!p.auto) e.run('auto', { project: id, on: true });
  if (P.upgrade && p.status === 'active') for (const f of ['forestry', 'sawmill']) { const v = e.view().facilities.find(x => x.def === f); if (v && v.level < P.upgrade && v.upgrade !== null && e.view().money >= v.upgrade + (P.spend ? 0 : next(E, e))) e.run('upgrade', { id: v.id }); }
  return false; }
// returns the second in which each step was finished, and the first steel
function play(E, e, P, limit, each) { const at = {}, waits = {}; let steel = null, idle = 0; const off = e.on(x => { if (x.type === 'completed') at[x.blueprint] = x.t; });
  for (let i = 0; i < limit && steel === null; i++) { if (i >= P.wait && (i - P.wait) % P.every === 0) look(E, e, P); e.advance(1); if (each) each(e); const n = E.progression.now(e), p = n.project && e.state().projects[n.project]; const w = !p ? 'plan' : p.status === 'blueprint' ? 'money' : p.waits || 'work'; waits[w] = (waits[w] || 0) + 1; if (w === 'plan') idle++; const S = e.state(); if ((S.flow['in:made'] || {}).steel || e.core && e.core.state().company.steelMade > 0) steel = S.t; }
  off(); return { steel, at, waits }; }
module.exports = { PLAYERS, look, play };
