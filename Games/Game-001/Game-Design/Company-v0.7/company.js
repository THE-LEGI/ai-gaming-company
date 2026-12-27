// Endless Factory 0.7: when does each way of playing reach the company stages and achievements? Real rules, deterministic.
// Usage: node company.js [strategy ...]      with "offline" as first word: one absence of 1, 2 or 8 h, then active play goes on
'use strict';
const E = require('../Economy-Study/economy-study.js'), { G, S, MODEL, clock } = require('../Contracts-v0.6/contracts.js');
const DT = 0.2, END = 6 * 3600;
const view = s => ({ money: s.money, ore: s.ore, steel: s.steel, earned: 0, r: s.research.slice(),
  n: Object.fromEntries(G.MACHINE_IDS.map(i => [i, s.machines[i].count])), l: Object.fromEntries(G.MACHINE_IDS.map(i => [i, s.machines[i].level])) });
// Times are minutes of active play. away = { at: second, hours }
function play(k, away) {
  const P = S[k], B = E.STRATEGIES[P.buy], s = G.newState(0), log = { stage: {}, need: {}, done: {} };
  let plan = []; const every = Math.round((B.look || 1) / DT), look = Math.round((P.look || 1) / DT);
  const note = t => {
    G.updateCompany(s);
    for (let i = 1; i <= s.company.stage; i++) log.stage[i] = log.stage[i] || t;
    s.company.achievements.forEach(a => { log.done[a] = log.done[a] || t; });
    G.COMPANY.forEach((c, i) => Object.keys(c.needs).forEach(m => { const key = i + m; if (!log.need[key] && G.measure(s, m) >= c.needs[m]) log.need[key] = t; }));
  };
  for (let i = 1; i <= END / DT; i++) {
    s.ore += P.taps * DT; G.step(s, DT); const t = i * DT;
    if (P.act && i % look === 0) P.act(s);
    if (i % every === 0) {
      if (!plan.length) { const p = B.next(MODEL, view(s), P.taps); plan = p ? p.plan.slice() : []; }
      if (plan.length) { const a = plan[0]; if (a.k === 'buy' ? G.buy(s, a.id) : a.k === 'up' ? G.upgrade(s, a.id) : G.buyResearch(s, a.id)) plan.shift(); }
    }
    if (away && Math.abs(t - away.at) < DT / 2) { G.simulate(s, Math.min(away.hours * 3600, G.offlineCap(s))); plan = []; }
    if (i % 5 === 0) note(t);
  }
  return log;
}
module.exports = { play };
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === 'offline') for (const k of args.slice(1)) for (const at of [1800, 3600]) for (const hours of [1, 8]) {
    const l = play(k, { at, hours }); console.log(`O| ${k} | ${at / 60} min | ${hours} h | ${[1, 2, 3].map(i => clock(l.stage[i])).join(' | ')} |`);
  } else for (const k of args.length ? args : ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6']) {
    const l = play(k);
    console.log(`A| ${k} ${S[k].name} | ${[1, 2, 3].map(i => clock(l.stage[i])).join(' | ')} |`);
    console.log(`B| ${k} | ${G.COMPANY.slice(1).flatMap((c, i) => Object.keys(c.needs).map(m => clock(l.need[i + 1 + m]))).join(' | ')} |`);
    console.log(`C| ${k} | ${G.ACHIEVEMENTS.map(a => clock(l.done[a.id])).join(' | ')} |`);
  }
}
