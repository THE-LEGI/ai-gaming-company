// Endless Factory 0.5: the final economy, played by the six strategies of the study and replayed in the real game rules.
// Usage: node final.js     deterministic, same output on every run
'use strict';
const E = require('../Economy-Study/economy-study.js'), G = require('../../Development/web/game-core.js');
const END = 5400, IDS = G.RESEARCH_IDS, NAMES = Object.keys(E.STRATEGIES);
// The model is read from the game itself, so report and game cannot drift apart.
const MODEL = {
  machines: Object.fromEntries(G.MACHINE_IDS.map(id => { const m = G.MACHINES[id]; return [id, { base: m.baseCost, growth: m.costGrowth, upBase: m.upgradeBase, upGrowth: m.upgradeGrowth }]; })),
  tree: Object.fromEntries(IDS.map(id => { const r = G.RESEARCH[id]; return [id, { cost: r.cost, req: r.requires, speed: r.speed, price: r.steelBonus }]; }))
};
const clock = t => t && isFinite(t) ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '–';
const num = v => v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e4 ? (v / 1e3).toFixed(1) + 'k' : v.toFixed(0);
const play = M => Object.fromEntries(NAMES.map(k => [k, E.run(M, E.STRATEGIES[k], END)]));
const F = play(MODEL), D = play(E.MODELS.D);

console.log('### Replay in the real rules\n');
for (const k of NAMES) {
  const s = G.newState(0), log = F[k]; let j = 0;
  for (let i = 1; i <= END / E.DT; i++) {
    s.ore += E.STRATEGIES[k].taps * E.DT;
    G.step(s, E.DT);
    while (j < log.buys.length && Math.round(log.buys[j].t / E.DT) === i) {
      const a = log.buys[j++].a;
      if (!(a.k === 'buy' ? G.buy(s, a.id) : a.k === 'up' ? G.upgrade(s, a.id) : G.buyResearch(s, a.id))) throw new Error(k + ': the game refuses purchase ' + j);
    }
  }
  if (Math.abs(s.totalEarned - log.end.earned) / log.end.earned > 1e-9) throw new Error(k + ': earnings differ');
  console.log(`- ${k}: all ${j} purchases accepted, same earnings.`);
}
console.log('\n### Progress, 0.5 against original model D\n\n| Economy | Strategy | Chain widened | Laboratory | First technology | R00–R04 | All research | Income at 60 min | Share of S5 |\n|---|---|---|---|---|---|---|---|---|');
for (const [n, R] of [['0.5', F], ['D', D]]) for (const k of NAMES) { const l = R[k]; console.log(`| ${n} | ${k} ${E.STRATEGIES[k].name} | ${clock(l.chain)} | ${clock(l.lab)} | ${clock(l.tech)} | ${clock(l.tree)} | ${clock(l.all)} | ${num(l.marks[5].income)}/s | ${(100 * l.marks[5].income / R.S5.marks[5].income).toFixed(1)} % |`); }
// One minute can be a lucky or unlucky moment (just before or after a big purchase), so the targets are checked from minute 50 to 70.
const at = (l, t) => { let v = 2; for (const b of l.buys) { if (b.t > t) break; v = b.after; } return v; };
const mean = l => { let a = 0; for (let t = 3000; t <= 4200; t += 10) a += at(l, t); return a / 121; };
console.log('\n### Income as share of S5 around minute 60\n\n| Economy | Strategy | 50 min | 55 | 60 | 65 | 70 | Mean 50–70 | Lowest 50–70 |\n|---|---|---|---|---|---|---|---|---|');
for (const [n, R] of [['0.5', F], ['D', D]]) for (const k of ['S2', 'S3', 'S4', 'S6']) { let low = 1e9; for (let t = 3000; t <= 4200; t += 10) low = Math.min(low, at(R[k], t) / at(R.S5, t));
  console.log(`| ${n} | ${k} | ${[50, 55, 60, 65, 70].map(m => (100 * at(R[k], m * 60) / at(R.S5, m * 60)).toFixed(1) + ' %').join(' | ')} | ${(100 * mean(R[k]) / mean(R.S5)).toFixed(1)} % | ${(100 * low).toFixed(1)} % |`); }
console.log('\n### Sensitivity: all research prices changed (0.5)\n\n| Prices | Strategy | Laboratory | First technology | R00–R04 | All research |\n|---|---|---|---|---|---|');
for (const f of [0.75, 0.9, 1.1, 1.25]) for (const k of ['S3', 'S4', 'S5']) { const l = E.run({ machines: MODEL.machines, tree: Object.fromEntries(IDS.map(r => [r, { ...MODEL.tree[r], cost: MODEL.tree[r].cost * f }])) }, E.STRATEGIES[k], END); console.log(`| ×${f} | ${k} | ${[l.lab, l.tech, l.tree, l.all].map(clock).join(' | ')} |`); }
const longest = (l, a, b) => { const p = [a, ...l.big.filter(t => t > a && t <= b), b]; return Math.max(...p.slice(1).map((t, i) => t - p[i])); };
console.log('\n### Longest wait between noticeable steps\n\n| Economy | Strategy | 0–10 min | 10–30 min | 30–60 min |\n|---|---|---|---|---|');
for (const [n, R] of [['0.5', F], ['D', D]]) for (const k of NAMES.slice(1)) console.log(`| ${n} | ${k} | ${[[0, 600], [600, 1800], [1800, 3600]].map(x => clock(longest(R[k], ...x))).join(' | ')} |`);
console.log('\n### When each research is bought (0.5)\n\n| Research | Cost | S3 | S4 | S5 | S6 |\n|---|---|---|---|---|---|');
for (const r of IDS) console.log(`| ${r} | ${num(G.RESEARCH[r].cost)} | ${['S3', 'S4', 'S5', 'S6'].map(k => clock(F[k].res[r])).join(' | ')} |`);

// Offline: a real save of that minute, the real offline rule; then the open research is bought in order.
const offline = (k, mark, hours, cap) => {
  const x = F[k].marks[mark], s = G.newState(0);
  s.money = x.money; s.ore = x.ore; s.steel = x.steel;
  G.MACHINE_IDS.forEach(id => { s.machines[id].count = x.n[id]; s.machines[id].level = x.l[id]; });
  s.research = IDS.filter(r => F[k].res[r] <= x.t);
  const before = s.research.length, limit = cap ? cap(s) * 3600 : G.offlineCap(s);
  const m = s.money; G.simulate(s, Math.min(hours * 3600, limit)); const earned = s.money - m;
  IDS.forEach(r => G.buyResearch(s, r));
  return { before, limit: limit / 3600, earned, after: s.research.length };
};
const table = (title, cap) => {
  console.log(`\n### ${title}\n\nCell: money earned offline, then research done before → after.\n\n| Strategy | Active play | Limit | 1 h away | 2 h away | 8 h away |\n|---|---|---|---|---|---|`);
  for (const k of ['S2', 'S3', 'S4', 'S5']) for (const i of [2, 4, 5]) {
    const c = [1, 2, 8].map(h => offline(k, i, h, cap));
    console.log(`| ${k} | ${E.MARKS[i] / 60} min | ${+c[0].limit.toFixed(2)} h | ${c.map(o => num(o.earned) + (k === 'S2' ? '' : `, ${o.before} → ${o.after}`)).join(' | ')} |`);
  }
};
const steps = h => s => G.hasResearch(s, 'R09') ? h[3] : G.hasResearch(s, 'R04') ? h[2] : G.hasResearch(s, 'R00') ? h[1] : h[0];
table('Offline returns, limits 2 / 4 / 6 / 8 h (as specified)');
table('Alternative: 1 / 2 / 3 / 4 h', steps([1, 2, 3, 4]));
table('Alternative: 15 min / 30 min / 1 h / 8 h', steps([0.25, 0.5, 1, 8]));
table('Alternative: 10 min / 10 min / 10 min / 8 h', steps([1 / 6, 1 / 6, 1 / 6, 8]));
