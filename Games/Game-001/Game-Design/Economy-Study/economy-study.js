// Endless Factory - economy study. Deterministic: no randomness, no clock, same output on every run.
// Usage: node economy-study.js            all tables (Markdown)
//        node economy-study.js check      compares model A with the real rules of v0.3 (core-v0.3.js)
'use strict';

const DT = 0.1;            // seconds per step
const END = 3600;          // one hour
const MARKS = [60, 300, 600, 900, 1800, 3600];
const IDS = ['mine', 'smelter', 'depot'];

// ---------- models ----------
const M_V03 = {
  mine:    { base: 10, growth: 1.15, upBase: 150, upGrowth: 5 },
  smelter: { base: 40, growth: 1.15, upBase: 400, upGrowth: 5 },
  depot:   { base: 60, growth: 1.15, upBase: 600, upGrowth: 5 }
};
const T_V03 = {
  R00: { cost: 500, req: [] },
  R01: { cost: 250, req: ['R00'], speed: { mine: 1.25 } },
  R02: { cost: 400, req: ['R00'], speed: { smelter: 1.25 } },
  R03: { cost: 500, req: ['R00'], price: 1 },
  R04: { cost: 1500, req: ['R01', 'R02', 'R03'], speed: { mine: 1.2, smelter: 1.2, depot: 1.2 } }
};
const MODELS = require('./models.js')(M_V03, T_V03);

// ---------- rules (same formulas as web/game-core.js) ----------
const newState = () => ({ money: 0, ore: 0, steel: 0, earned: 0, n: { mine: 1, smelter: 1, depot: 1 }, l: { mine: 0, smelter: 0, depot: 0 }, r: [] });
const rate = (M, s, id) => s.r.reduce((v, r) => v * ((M.tree[r].speed || {})[id] || 1), s.n[id] * Math.pow(2, s.l[id]));
const price = (M, s) => s.r.reduce((v, r) => v + (M.tree[r].price || 0), 4);
const buyCost = (M, id, n) => Math.ceil(M.machines[id].base * Math.pow(M.machines[id].growth, n));
const upCost = (M, id, l) => Math.ceil(M.machines[id].upBase * Math.pow(M.machines[id].upGrowth, l));
// Steel per second each part of the chain allows.
const caps = (M, s, taps) => ({ mine: (rate(M, s, 'mine') + taps) / 2, smelter: rate(M, s, 'smelter'), depot: rate(M, s, 'depot') });
const flow = (M, s, taps) => { const c = caps(M, s, taps); return Math.min(c.mine, c.smelter, c.depot); };
const income = (M, s, taps) => flow(M, s, taps) * price(M, s);
function step(M, s, taps) {
  s.ore += (rate(M, s, 'mine') + taps) * DT;
  const used = Math.min(s.ore, rate(M, s, 'smelter') * 2 * DT);
  s.ore -= used; s.steel += used / 2;
  const sold = Math.min(s.steel, rate(M, s, 'depot') * DT);
  s.steel -= sold;
  const e = sold * price(M, s); s.money += e; s.earned += e;
}
const costOf = (M, s, a) => a.k === 'buy' ? buyCost(M, a.id, s.n[a.id]) : a.k === 'up' ? upCost(M, a.id, s.l[a.id]) : M.tree[a.id].cost;
function apply(s, a) { if (a.k === 'buy') s.n[a.id]++; else if (a.k === 'up') s.l[a.id]++; else s.r.push(a.id); }
const copy = s => ({ money: s.money, ore: s.ore, steel: s.steel, earned: s.earned, n: { ...s.n }, l: { ...s.l }, r: s.r.slice() });
const open = (M, s) => Object.keys(M.tree).filter(r => !s.r.includes(r) && M.tree[r].req.every(q => s.r.includes(q)));

// ---------- planning ----------
// Cheapest purchases that lift every part of the chain to "target" steel/s: 0 to 2 upgrades, the rest machines.
function lift(M, s, taps, target) {
  const c = caps(M, s, taps), plan = []; let total = 0;
  for (const id of IDS) {
    if (c[id] >= target - 1e-9) continue;
    let best = null;
    const need = id === 'mine' ? target * 2 - taps : target;
    for (let u = 0; u <= 2; u++) {
      let cost = 0; const acts = [];
      for (let i = 0; i < u; i++) { cost += upCost(M, id, s.l[id] + i); acts.push({ k: 'up', id }); }
      const each = rate(M, s, id) / s.n[id] * Math.pow(2, u);
      const count = Math.ceil(need / each - 1e-9);
      if (count - s.n[id] > 60) continue;
      for (let n = s.n[id]; n < count; n++) { cost += buyCost(M, id, n); acts.push({ k: 'buy', id }); }
      if (!best || cost < best.cost) best = { cost, acts };
    }
    if (!best) return null;
    total += best.cost; plan.push(...best.acts);
  }
  return { cost: total, plan };
}
const FACTORS = [1, 1.02, 1.05, 1.1, 1.2, 1.35, 1.5, 1.75, 2, 2.5];
// Lowest (waiting time + payback time): the usual yardstick for idle games.
function bestInvestment(M, s, taps, research) {
  const inc = income(M, s, taps); let best = null;
  const sets = [[]];
  if (research) Object.keys(M.tree).filter(r => !s.r.includes(r)).forEach(r => {
    const chain = []; const add = x => { if (s.r.includes(x) || chain.includes(x)) return; M.tree[x].req.forEach(add); chain.push(x); };
    add(r); sets.push(chain);
  });
  for (const set of sets) {
    const t = copy(s); let rc = 0;
    set.forEach(r => { rc += M.tree[r].cost; t.r.push(r); });
    const f0 = flow(M, t, taps), c = caps(M, t, taps);
    const targets = FACTORS.map(f => f0 * f).concat(Object.values(c).filter(v => v > f0 && v < f0 * 3));
    for (const target of targets) {
      const l = lift(M, t, taps, target); if (!l) continue;
      const u = copy(t); l.plan.forEach(a => apply(u, a));
      const gain = income(M, u, taps) - inc, cost = rc + l.cost;
      if (gain <= 1e-9 || cost <= 0) continue;
      const score = Math.max(0, cost - s.money) / inc + cost / gain;
      if (!best || score < best.score - 1e-9) best = { score, cost, gain, payback: cost / gain, plan: l.plan.concat(set.map(id => ({ k: 'res', id }))) };
    }
  }
  if (best) best.plan.sort((a, b) => costOf(M, s, a) - costOf(M, s, b));
  return best;
}
// ---------- strategies: return a plan (list of purchases) or null ----------
const STRATEGIES = {
  S1: { name: 'No interaction at all', taps: 0, next: () => null },
  S2: { name: 'Machines only', taps: 0, next: (M, s, t) => bestInvestment(M, s, t, false) },
  S3: { name: 'Research first', taps: 0, next: (M, s, t) => {
    // The cheapest open research is the goal; machines only when they bring that goal closer.
    const goal = open(M, s).sort((a, b) => M.tree[a].cost - M.tree[b].cost)[0];
    const b = bestInvestment(M, s, t, false);
    if (!goal) return b;
    const C = M.tree[goal].cost, inc = income(M, s, t);
    if (b && b.cost < C && Math.max(0, C - s.money) / inc > Math.max(0, b.cost - s.money) / inc + Math.max(0, C - Math.max(0, s.money - b.cost)) / (inc + b.gain)) return b;
    return { plan: [{ k: 'res', id: goal }], cost: C };
  } },
  S4: { name: 'Balanced (casual player)', taps: 0, look: 5, next: (M, s, t) => {
    // Looks every 5 s, no planning ahead: a research when it costs at most 60 s of income, else the cheapest thing that widens the narrowest part.
    const inc = income(M, s, t);
    const r = open(M, s).sort((a, b) => M.tree[a].cost - M.tree[b].cost)[0];
    if (r && M.tree[r].cost <= inc * 60) return { plan: [{ k: 'res', id: r }], cost: M.tree[r].cost };
    const c = caps(M, s, t), id = IDS.reduce((a, b) => c[b] < c[a] - 1e-9 ? b : a);
    const buy = buyCost(M, id, s.n[id]), up = upCost(M, id, s.l[id]);
    const a = up / s.n[id] < buy ? { k: 'up', id } : { k: 'buy', id };   // compares the price per machine-equivalent
    return { plan: [a], cost: costOf(M, s, a) };
  } },
  S5: { name: 'Fastest return', taps: 0, next: (M, s, t) => bestInvestment(M, s, t, true) },
  S6: { name: 'Fastest return + 3 taps/s', taps: 3, next: (M, s, t) => bestInvestment(M, s, t, true) }
};

function run(M, S, end = END) {
  const s = newState(), log = { buys: [], marks: [], res: {}, limit: { mine: 0, smelter: 0, depot: 0 }, plans: [] };
  let plan = [], cur = null; const steps = Math.round(end / DT);
  const every = Math.round((S.look || 1) / DT);              // at most one purchase per second (casual: per 5 s)
  for (let i = 1; i <= steps; i++) {
    step(M, s, S.taps); const t = i * DT;
    if (i % every === 0) {
      if (!plan.length) { cur = S.next(M, s, S.taps); plan = cur ? cur.plan.slice() : []; if (cur) cur.from = income(M, s, S.taps); }
      if (plan.length && s.money >= costOf(M, s, plan[0])) {
        const a = plan.shift(), cost = costOf(M, s, a), before = income(M, s, S.taps);
        s.money -= cost; apply(s, a);
        log.buys.push({ t, a, cost, before, after: income(M, s, S.taps) });
        if (a.k === 'res') log.res[a.id] = t;
        if (!plan.length) log.plans.push({ t, cost: cur.cost, gain: income(M, s, S.taps) - cur.from });
      }
    }
    if (i % 10 === 0) { const c = caps(M, s, S.taps), f = Math.min(...Object.values(c)); log.limit[IDS.find(id => c[id] <= f + 1e-9)]++; }
    if (MARKS.includes(Math.round(t * 10) / 10)) {
      const lp = log.plans.filter(p => p.gain > 0).slice(-1)[0];
      log.marks.push({ t, income: income(M, s, S.taps), money: s.money, ore: s.ore, steel: s.steel, earned: s.earned, n: { ...s.n }, l: { ...s.l }, r: s.r.length,
        payback: lp ? lp.cost / lp.gain : null, limit: (() => { const c = caps(M, s, S.taps), f = flow(M, s, S.taps); return IDS.filter(id => c[id] <= f * 1.02).join('+'); })() });
    }
  }
  log.first = (log.buys[0] || {}).t;
  const seen = new Set(); log.chain = null;
  for (const b of log.buys) { if (b.a.k !== 'res') seen.add(b.a.id); if (seen.size === 3) { log.chain = b.t; break; } }
  const initial = ['R00', 'R01', 'R02', 'R03', 'R04'], all = Object.keys(M.tree);
  log.lab = log.res.R00; log.tech = Math.min(...all.filter(r => r !== 'R00').map(r => log.res[r] || Infinity));
  const doneAt = list => list.every(r => log.res[r]) ? Math.max(...list.map(r => log.res[r])) : null;
  log.tree = doneAt(initial); log.all = doneAt(all); log.end = s;
  // Steps that lift income by 10 % or more since the last such step, and every research.
  log.big = []; let ref = 2;
  for (const b of log.buys) if (b.a.k === 'res' || b.after >= ref * 1.1) { log.big.push(b.t); ref = Math.max(ref, b.after); }
  return log;
}
module.exports = { MODELS, STRATEGIES, run, newState, step, income, caps, rate, buyCost, upCost, bestInvestment, MARKS, DT, END, IDS, price };

// ---------- output ----------
const clock = t => t == null || !isFinite(t) ? '–' : t < 100 ? t.toFixed(0) + ' s' : Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const num = v => v == null ? '–' : v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e4 ? (v / 1e3).toFixed(1) + 'k' : v >= 100 ? v.toFixed(0) : v.toFixed(1);
const gaps = (list, a, b) => { const p = [a, ...list.filter(t => t > a && t <= b), b], g = p.slice(1).map((t, i) => t - p[i]).sort((x, y) => x - y); return { n: p.length - 2, med: g[Math.floor(g.length / 2)], max: g[g.length - 1] }; };
if (require.main === module) {
  if (process.argv[2] === 'check') {
    const G = require('./core-v0.3.js'), A = MODELS.A; let n = 0;
    for (const k of Object.keys(STRATEGIES)) {
      const log = run(A, STRATEGIES[k]), g = G.newState(0); let j = 0;
      for (let i = 1; i <= END / DT; i++) {
        for (let q = 0; q < 1; q++) g.ore += STRATEGIES[k].taps * DT;
        G.step(g, DT);
        while (j < log.buys.length && Math.round(log.buys[j].t / DT) === i) {
          const a = log.buys[j++].a, ok = a.k === 'buy' ? G.buy(g, a.id) : a.k === 'up' ? G.upgrade(g, a.id) : G.buyResearch(g, a.id);
          if (!ok) throw new Error(k + ': the real game refuses purchase ' + j); n++;
        }
      }
      const rel = Math.abs(g.totalEarned - log.end.earned) / log.end.earned;
      if (rel > 1e-9) throw new Error(k + ': earnings differ by ' + rel);
      console.log(k + ': real v0.3 rules accept all ' + j + ' purchases, same earnings (' + log.end.earned.toFixed(1) + ')');
    }
  } else {
    const res = {};
    for (const m of Object.keys(MODELS)) { res[m] = {}; for (const k of Object.keys(STRATEGIES)) res[m][k] = run(MODELS[m], STRATEGIES[k]); }
    console.log('### Milestones\n\n| Model | Strategy | First purchase | Whole chain widened | Laboratory | First technology | Initial tree 5/5 | All research | Income at 60 min |\n|---|---|---|---|---|---|---|---|---|');
    for (const m in res) for (const k in res[m]) { const l = res[m][k]; console.log(`| ${m} | ${k} ${STRATEGIES[k].name} | ${clock(l.first)} | ${clock(l.chain)} | ${clock(l.lab)} | ${clock(l.tech)} | ${clock(l.tree)} | ${clock(l.all)} | ${num(l.marks[5].income)}/s |`); }
    if (process.argv[2] === 'short') process.exit();
    for (const m in res) {
      console.log(`\n### Model ${m}: state over time\n\n| Strategy | Minute | Income/s | Money | Ore | Steel | Machines (mine/smelter/depot) | Upgrades bought | Research | Payback of last investment | Limited by |\n|---|---|---|---|---|---|---|---|---|---|---|`);
      for (const k in res[m]) for (const x of res[m][k].marks) console.log(`| ${k} | ${x.t / 60 | 0} | ${num(x.income)} | ${num(x.money)} | ${num(x.ore)} | ${num(x.steel)} | ${IDS.map(i => x.n[i]).join('/')} | ${IDS.map(i => x.l[i]).join('/')} | ${x.r}/${Object.keys(MODELS[m].tree).length} | ${x.payback ? clock(x.payback) : '–'} | ${x.limit} |`);
    }
    console.log('\n### Waiting times\n\n"Any" = every purchase. "Big" = a research, or income at least 10 % above the last big step. Each cell: number, median gap, longest gap.\n\n| Model | Strategy | Any 0–10 min | Any 10–30 | Any 30–60 | Big 0–10 min | Big 10–30 | Big 30–60 |\n|---|---|---|---|---|---|---|---|');
    for (const m in res) for (const k in res[m]) { if (k === 'S1') continue; const l = res[m][k], c = list => [[0, 600], [600, 1800], [1800, 3600]].map(([a, b]) => { const g = gaps(list, a, b); return `${g.n} / ${clock(g.med)} / ${clock(g.max)}`; }).join(' | '); console.log(`| ${m} | ${k} | ${c(l.buys.map(b => b.t))} | ${c(l.big)} |`); }
    console.log('\n### Bottleneck: share of the hour in which a machine type was the narrowest\n\n| Model | Strategy | Mine | Smelter | Depot |\n|---|---|---|---|---|');
    for (const m in res) for (const k in res[m]) { const L = res[m][k].limit, sum = IDS.reduce((a, i) => a + L[i], 0); console.log(`| ${m} | ${k} | ${IDS.map(i => Math.round(100 * L[i] / sum) + ' %').join(' | ')} |`); }
    console.log('\n### Money earned in the hour, relative to S5\n\n| Model | ' + Object.keys(STRATEGIES).join(' | ') + ' |\n|---|---|---|---|---|---|---|');
    for (const m in res) console.log(`| ${m} | ` + Object.keys(STRATEGIES).map(k => (100 * res[m][k].end.earned / res[m].S5.end.earned).toFixed(1) + ' %').join(' | ') + ' |');
    console.log('\n### When each research is bought\n\n| Model | Research | S3 | S4 | S5 |\n|---|---|---|---|---|');
    for (const m in res) for (const r in MODELS[m].tree) console.log(`| ${m} | ${r} | ${['S3', 'S4', 'S5'].map(k => clock(res[m][k].res[r])).join(' | ')} |`);
  }
}
