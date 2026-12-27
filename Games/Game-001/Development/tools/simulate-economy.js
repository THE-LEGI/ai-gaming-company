// Plays the economy with a few fixed strategies and prints when each research milestone is reached.
// Usage: node tools/simulate-economy.js
// Time runs in 1-second steps with the real rules from web/game-core.js. No randomness: same output every run.
'use strict';
const G = require('../web/game-core.js');

const clone = s => JSON.parse(JSON.stringify(s));
// Income once stocks have settled.
const income = s => { const c = clone(s); c.ore = 0; c.steel = 0; return G.flows(c).moneyPerSecond; };

function options(s, withResearch) {
  const list = [];
  G.MACHINE_IDS.forEach(id => { list.push({ kind: 'buy', id }); list.push({ kind: 'upgrade', id }); });
  if (withResearch) G.RESEARCH_IDS.forEach(id => { if (!G.hasResearch(s, id)) list.push({ kind: 'research', id }); });
  return list;
}
const cost = (s, o) => o.kind === 'buy' ? G.buyCost(s, o.id) : o.kind === 'upgrade' ? G.upgradeCost(s, o.id) : G.RESEARCH[o.id].cost;
const act = (s, o) => o.kind === 'buy' ? G.buy(s, o.id) : o.kind === 'upgrade' ? G.upgrade(s, o.id) : G.buyResearch(s, o.id);
const order = plan => plan.slice().sort((a, b) => (a.kind === 'research') - (b.kind === 'research') || (a.id < b.id ? -1 : 1));

// The set of one to three purchases that pays for itself fastest. Sets are needed because the chain is often
// balanced: then one more machine alone earns nothing, but a mine plus a smelter does.
function bestPlan(s, withResearch) {
  const all = options(s, withResearch), base = income(s);
  let best = null;
  const consider = plan => {
    const c = clone(s); c.money = Infinity;
    let total = 0;
    for (const o of order(plan)) { total += cost(c, o); if (!act(c, o)) return; }
    const gain = income(c) - base;
    if (gain > 1e-9 && (!best || total / gain < best.payback)) best = { plan: order(plan), payback: total / gain, total };
  };
  for (let i = 0; i < all.length; i++) {
    consider([all[i]]);
    for (let j = i + 1; j < all.length; j++) {
      consider([all[i], all[j]]);
      for (let k = j + 1; k < all.length; k++) consider([all[i], all[j], all[k]]);
    }
  }
  return best;
}

function run(name, strategy, tapsPerSecond) {
  const s = G.newState(0);
  const log = { name, lab: null, first: null, all: null };
  let t = 0;
  const LIMIT = 12 * 3600;
  const wait = price => {
    while (s.money < price && t < LIMIT) {
      for (let i = 0; i < tapsPerSecond; i++) G.mineByHand(s);
      G.step(s, 1); t += 1;
    }
  };
  const purchase = o => {
    wait(cost(s, o));
    if (t >= LIMIT || !act(s, o)) return false;
    if (o.kind === 'research') {
      const mark = { t, income: income(s), machines: G.MACHINE_IDS.map(id => s.machines[id].count + 'x L' + (s.machines[id].level + 1)).join(' / ') };
      if (o.id === 'R00') log.lab = mark;
      else if (!log.first) log.first = Object.assign({ id: o.id }, mark);
      if (s.research.length === G.RESEARCH_IDS.length) log.all = mark;
    }
    return true;
  };
  while (!log.all && t < LIMIT) {
    const plan = strategy(s);
    if (!plan) break;
    for (const o of plan) if (!purchase(o)) break;
  }
  return log;
}

const researchOnly = s => { const next = ['R00', 'R01', 'R03', 'R02', 'R04'].find(id => !G.hasResearch(s, id)); return next && [{ kind: 'research', id: next }]; };
const greedy = s => { const b = bestPlan(s, true); return b && b.plan; };
const factoryFirst = target => s => income(s) < target ? bestPlan(s, false).plan : researchOnly(s);

const clock = sec => sec == null ? 'not reached' : Math.floor(sec / 60) + ' min ' + String(sec % 60).padStart(2, '0') + ' s';
const line = (label, m) => console.log('  ' + label.padEnd(22) + (m ? clock(m.t).padEnd(14) + ('income ' + m.income.toFixed(2) + '/s').padEnd(20) + 'machines ' + m.machines + (m.id ? '  (' + m.id + ')' : '') : 'not reached in 12 h'));

[
  run('A  Research only, no purchases, no tapping', researchOnly, 0),
  run('B  Fastest payback first (machines and research), no tapping', greedy, 0),
  run('C  Factory first until 50 money/s, then all research, no tapping', factoryFirst(50), 0),
  run('D  Like B, plus 3 taps per second the whole time', greedy, 3)
].forEach(r => {
  console.log(r.name);
  line('laboratory (R00)', r.lab);
  line('first technology', r.first);
  line('all research (5/5)', r.all);
});

// What each research is worth where it lands: income gain per money spent.
console.log('Research value at the start (one machine each, income 2.00/s):');
const start = G.newState(0); start.research = ['R00'];
['R01', 'R02', 'R03'].forEach(id => { const c = clone(start); c.research.push(id); console.log('  ' + id + ': +' + (income(c) - income(start)).toFixed(2) + '/s for ' + G.RESEARCH[id].cost); });
const full = G.newState(0); full.research = G.RESEARCH_IDS.slice();
const balanced = G.newState(0); balanced.machines.mine.count = 2;
const balancedFull = clone(balanced); balancedFull.research = G.RESEARCH_IDS.slice();
console.log('All research, one machine each: ' + income(G.newState(0)).toFixed(2) + ' -> ' + income(full).toFixed(2) + '/s (x' + (income(full) / income(G.newState(0))).toFixed(3) + ')');
console.log('All research, balanced chain (2 mines : 1 smelter : 1 depot): ' + income(balanced).toFixed(2) + ' -> ' + income(balancedFull).toFixed(2) + '/s (x' + (income(balancedFull) / income(balanced)).toFixed(3) + ')');
console.log('Total research cost: ' + G.RESEARCH_IDS.reduce((a, id) => a + G.RESEARCH[id].cost, 0));
