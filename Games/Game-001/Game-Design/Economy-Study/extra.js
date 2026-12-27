// Side questions of the study: offline time, old saves, sensitivity. Usage: node extra.js
'use strict';
const E = require('./economy-study.js'); const { MODELS, STRATEGIES, run } = E;
const c = t => t == null || !isFinite(t) ? '–' : (t / 60).toFixed(1);
const n = v => v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : v.toFixed(0);
console.log('Offline: one absence of 8 h after x minutes of play (S5), earnings against the price of all research still missing');
for (const m of 'ABCD') { const l = run(MODELS[m], STRATEGIES.S5);
  for (const i of [2, 4]) { const x = l.marks[i], miss = Object.keys(MODELS[m].tree).filter(r => !(l.res[r] <= x.t)).reduce((a, r) => a + MODELS[m].tree[r].cost, 0);
    console.log(` ${m} after ${x.t / 60} min: ${n(x.income * 28800)} earned offline, missing research costs ${n(miss)}, active play earned ${n(x.earned)} so far`); } }
console.log('Old saves: income of a v0.3 player (S4) at each mark, same factory under model D');
{ const M = MODELS.A, D = MODELS.D, l = run(M, STRATEGIES.S4);
  l.marks.forEach(x => { const s = E.newState(); s.n = x.n; s.l = x.l; s.r = Object.keys(M.tree).filter(r => l.res[r] <= x.t);
    console.log(` ${x.t / 60} min: ${n(E.income(M, s, 0))}/s -> ${n(E.income(D, s, 0))}/s; next mine ${n(E.buyCost(M, 'mine', s.n.mine))} -> ${n(E.buyCost(D, 'mine', s.n.mine))}; next mine upgrade ${n(E.upCost(M, 'mine', s.l.mine))} -> ${n(E.upCost(D, 'mine', s.l.mine))}; research kept ${s.r.length}`); }); }
console.log('Sensitivity of model D (minutes: lab / first technology / initial tree / all research)');
const scale = f => ({ machines: MODELS.D.machines, tree: Object.fromEntries(Object.entries(MODELS.D.tree).map(([k, r]) => [k, { ...r, cost: r.cost * f }])) });
for (const [name, M, S] of [['research prices -25 %', scale(.75)], ['as proposed', scale(1)], ['research prices +25 %', scale(1.25)]].flatMap(([a, M]) => ['S3', 'S4', 'S5'].map(k => [a + ', ' + k, M, STRATEGIES[k]]))
  .concat([['S4 looking every 15 s', MODELS.D, { ...STRATEGIES.S4, look: 15 }], ['S4 looking every 60 s', MODELS.D, { ...STRATEGIES.S4, look: 60 }], ['S6 with 10 taps/s', MODELS.D, { ...STRATEGIES.S6, taps: 10 }]])) {
  const l = run(M, S); console.log(` ${name}: ${c(l.lab)} / ${c(l.tech)} / ${c(l.tree)} / ${c(l.all)}, income at 60 min ${n(l.marks[5].income)}/s`); }
console.log('Tapping only at the start: minutes until 100 income/s');
for (const m of 'ABCD') console.log(` ${m}: ` + ['S5', 'S6'].map(k => k + ' ' + c((run(MODELS[m], STRATEGIES[k]).buys.find(b => b.after >= 100) || {}).t)).join(', '));
console.log('Research skipped: income at 60 min without research as share of S5');
for (const m of 'ABCD') console.log(` ${m}: ${(100 * run(MODELS[m], STRATEGIES.S2).marks[5].income / run(MODELS[m], STRATEGIES.S5).marks[5].income).toFixed(1)} %`);
