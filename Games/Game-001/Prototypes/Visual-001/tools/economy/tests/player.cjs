// Reference players. All play the same game by the same rules and press only what the game offers. They differ in how often they look and what they
// care about, and in nothing else.
//   every, wait: seconds between two looks, seconds before the first one
//   invest: which purchase they like. null: none. 'cheapest'. 'advice': what the forecast of the game calls most useful. Or a list of names in order: they save for the first of it, then for the next, then for the second level.
//   ahead: they plan the next building while this one is built, so the automatic mode puts material aside, and reserve it
//   invests 'early': in the first half of a building they buy also with the money for the next one, which comes in again until then
//   spend: they buy even when the money is then missing for the next building
const PLAYERS = {
  geschickt: { every: 10, wait: 10, invest: 'advice', ahead: true, invests: 'early' },
  normal: { every: 45, wait: 45, invest: 'advice' },
  gemuetlich: { every: 120, wait: 90, invest: 'cheapest' },
  passiv: { every: 240, wait: 180, invest: null }
};
// different ways to play well, with the attention of the first player
const LISTS = { produktion: ['upgrade:forestry', 'upgrade:sawmill', 'upgrade:quarry'], transport: ['improve:vehicles', 'improve:load', 'improve:handling'], lager: ['improve:yard', 'improve:handling'] };
LISTS.erstProduktion = ['upgrade:sawmill', 'improve:vehicles', 'upgrade:quarry', 'improve:load', 'improve:handling', 'upgrade:forestry'];
LISTS.erstTransport = ['improve:vehicles', 'improve:load', 'upgrade:sawmill', 'improve:handling', 'upgrade:quarry', 'upgrade:forestry'];
const STRATEGIES = { ausgewogen: { every: 10, wait: 10, invest: 'advice', ahead: true, invests: 'early' }, nurPlanen: { every: 10, wait: 10, invest: null, ahead: true, invests: 'early' }, nurAufpassen: { every: 10, wait: 10, invest: null }, verschwender: { every: 10, wait: 10, invest: 'cheapest', spend: true } };
for (const k in LISTS) STRATEGIES[k] = { every: 10, wait: 10, invest: LISTS[k], ahead: true, invests: 'early' };
const steps = E => E.progression.CHAPTERS.flatMap(c => c.steps), cost = (e, s) => (s && e.catalog.BLUEPRINTS[s].needs.money) || 0;
function buy(E, e, P) { if (!P.invest) return; if (!E.insight) { for (const f of ['sawmill', 'forestry']) { const v = e.view().facilities.find(x => x.def === f); if (v && v.upgrade !== null && e.view().money >= v.upgrade + 60) e.run('upgrade', { id: v.id }); } return; }
  const now = E.progression.now(e), l = steps(E), i = l.indexOf(now.step), p = now.project && e.state().projects[now.project], early = P.invests === 'early' && p && p.done * 2 < p.work, keep = P.spend ? 0 : (now.status !== 'active' ? cost(e, now.step) : 0) + (early ? 0 : cost(e, l[i + 1])); const can = E.insight.options(e).filter(o => o.cost + keep <= e.view().money); if (!can.length) return; let o = null;
  if (P.invest === 'cheapest') o = can.slice().sort((a, b) => a.cost - b.cost)[0]; else if (P.invest === 'advice') { const all = E.insight.advice(e, 240); o = all.length && can.find(c => c.kind === all[0].kind && c.id === all[0].id); } else { const kind = o => o.kind + ':' + (o.kind === 'upgrade' ? e.state().facilities[o.id].def : o.id), n = o => (o.kind === 'upgrade' ? e.state().facilities[o.id].level : e.state().tech[o.id]) * 10 + P.invest.indexOf(kind(o)); const wish = E.insight.options(e).filter(o => P.invest.includes(kind(o))).sort((a, b) => n(a) - n(b))[0]; o = wish && can.find(c => c.kind === wish.kind && c.id === wish.id); }
  if (o) { e.run(o.kind, o.kind === 'improve' ? { what: o.id } : { id: o.id }); P.log && P.log.push([Math.round(e.state().t / 6) / 10, o.id, o.cost]); } }
const find = (e, type) => Object.values(e.state().projects).find(p => p.type === type && !['gone', 'cancelled'].includes(p.status));
function look(E, e, P) { const n = E.progression.now(e), S = e.state(); if (!n.step) return true; let id = n.project; if (!id) { const r = e.run('plan', { type: n.step }); if (!r.ok) return false; id = r.project; } const p = S.projects[id];
  if (p.status === 'paused') e.run('resume', { project: id }); if (p.status === 'blueprint') e.run('begin', { project: id }); if (!p.auto) e.run('auto', { project: id, on: true });
  if (P.ahead) { const l = steps(E), next = l[l.indexOf(n.step) + 1]; if (next) { let q = find(e, next); if (!q) { const r = e.run('plan', { type: next }); q = r.ok && S.projects[r.project]; } if (q && q.status === 'blueprint' && p.status === 'active' && Object.keys(p.needs).every(r => e.view().projects.find(x => x.id === id).res[r].missing === 0 || !(r in q.needs))) e.run('reserve', { project: q.id }); } if (p.priority !== 5) e.run('priority', { project: id, value: 5 }); }
  buy(E, e, P); return false; }
// the second in which each step was finished, and the first steel
function play(E, e, P, limit, each) { const at = {}, waits = {}; let steel = null; const off = e.on(x => { if (x.type === 'completed') at[x.blueprint] = x.t; });
  for (let i = 0; i < limit && steel === null; i++) { if (i >= P.wait && (i - P.wait) % P.every === 0) look(E, e, P); e.advance(1); if (each) each(e); const n = E.progression.now(e), p = n.project && e.state().projects[n.project]; const w = !p ? 'plan' : p.status === 'blueprint' ? 'money' : p.waits || 'work'; waits[w] = (waits[w] || 0) + 1; const S = e.state(); if ((S.flow['in:made'] || {}).steel || e.core && e.core.state().company.steelMade > 0) steel = S.t; }
  off(); return { steel, at, waits }; }
module.exports = { PLAYERS, STRATEGIES, look, play };
