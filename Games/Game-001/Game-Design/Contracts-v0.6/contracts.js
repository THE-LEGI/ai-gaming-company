// Endless Factory 0.6: contracts, played in the real game rules. Deterministic. Usage: node contracts.js [strategy ...]
'use strict';
const E = require('../Economy-Study/economy-study.js'), G = require('../../Development/web/game-core.js');
const DT = 0.2, MARKS = [600, 1800, 3600, 7200, 14400], IDS = G.RESEARCH_IDS;
const MODEL = {
  machines: Object.fromEntries(G.MACHINE_IDS.map(id => { const m = G.MACHINES[id]; return [id, { base: m.baseCost, growth: m.costGrowth, upBase: m.upgradeBase, upGrowth: m.upgradeGrowth }]; })),
  tree: Object.fromEntries(IDS.map(id => { const r = G.RESEARCH[id]; return [id, { cost: r.cost, req: r.requires, speed: r.speed, price: r.steelBonus }]; }))
};
// The planner of the study sees the real state. "ignore" = machine types the plan takes as never limiting (pure contract play).
const view = (s, ignore) => ({ money: s.money, ore: s.ore, steel: s.steel, earned: 0, r: s.research.slice(),
  n: Object.fromEntries(G.MACHINE_IDS.map(i => [i, s.machines[i].count])), l: Object.fromEntries(G.MACHINE_IDS.map(i => [i, (ignore || []).includes(i) ? 60 : s.machines[i].level + ((ignore || []).includes(i + '+') ? 2 : (ignore || []).includes(i + '-') ? -1 : 0)])) });

// Contract behaviour: called once per second. good/size: what to accept; share: reservation; surplus: only when the stock already covers it.
const contract = (good, size, share, opt = {}) => s => {
  const c = s.contracts;
  if (!G.contractsOpen(s)) return;
  if (!c.active) {
    if (opt.surplus) {   // the largest contract that lies in stock already
      for (const g of ['steel', 'ore']) for (const z of ['large', 'medium', 'small']) if (s[g] >= G.contractOffer(s, g, z).need) { G.acceptContract(s, g, z); G.deliver(s); G.completeContract(s); return; }
      if (!good) return;
    }
    G.acceptContract(s, good, size); if (share) G.setReserve(s, share);
  }
  if (G.contractAvailable(s) >= c.active.need - c.active.delivered) { G.deliver(s); G.completeContract(s); }
};
const base = k => ({ name: E.STRATEGIES[k].name, buy: k, taps: E.STRATEGIES[k].taps });
const S = {
  S1: base('S1'), S2: base('S2'), S3: base('S3'), S4: base('S4'), S5: base('S5'), S6: base('S6'),
  C1: { name: 'Fastest return + surplus stock only', buy: 'S5', taps: 0, act: contract(null, null, 0, { surplus: true }) },
  C2: { name: 'Fastest return + large steel, half reserved, surplus', buy: 'S5', taps: 0, act: contract('steel', 'large', 0.5, { surplus: true }) },
  C3: { name: 'Casual + medium steel, half reserved, looks every 15 s', buy: 'S4', taps: 0, look: 15, act: contract('steel', 'medium', 0.5) },
  C4: { name: 'Contract-focused: large steel, all reserved', buy: 'S5', taps: 0, act: contract('steel', 'large', 1) },
  C5: { name: 'Contract-focused: small steel, all reserved', buy: 'S5', taps: 0, act: contract('steel', 'small', 1) },
  C6: { name: 'Contract-focused: medium steel, all reserved', buy: 'S5', taps: 0, act: contract('steel', 'medium', 1) },
  X1: { name: 'Exploit try: no depots after the laboratory, small steel', buy: 'S5', taps: 0, ignore: ['depot'], act: contract('steel', 'small', 1) },
  X2: { name: 'Exploit try: no depots after the laboratory, large steel', buy: 'S5', taps: 0, ignore: ['depot'], act: contract('steel', 'large', 1) },
  X3: { name: 'Exploit try: mines only after the laboratory, small ore', buy: 'S5', taps: 0, ignore: ['smelter', 'depot'], act: contract('ore', 'small', 1) },
  X4: { name: 'Exploit try: mines only after the laboratory, large ore', buy: 'S5', taps: 0, ignore: ['smelter', 'depot'], act: contract('ore', 'large', 1) }
};
S.X5 = { name: 'Exploit try: a quarter of the depots, small steel', buy: 'S5', taps: 0, ignore: ['depot+'], act: contract('steel', 'small', 1) };
S.X6 = { name: 'Exploit try: a quarter of the depots, large steel', buy: 'S5', taps: 0, ignore: ['depot+'], act: contract('steel', 'large', 1) };
S.X7 = { name: 'Exploit try: a quarter of the depots, all reserved, surplus', buy: 'S5', taps: 0, ignore: ['depot+'], act: contract('steel', 'medium', 1, { surplus: true }) };
S.X8 = { name: 'Exploit try: a quarter of the smelters, small ore', buy: 'S5', taps: 0, ignore: ['smelter+', 'depot+'], act: contract('ore', 'small', 1) };
S.X9 = { name: 'Overbuild: twice the mines and smelters, large steel, half reserved', buy: 'S5', taps: 0, ignore: ['mine-', 'smelter-'], act: contract('steel', 'large', 0.5) };
S.X10 = { name: 'Overbuild: twice the mines, large ore, half reserved', buy: 'S5', taps: 0, ignore: ['mine-'], act: contract('ore', 'large', 0.5) };
function play(k, end = 14400) {
  const P = S[k], B = E.STRATEGIES[P.buy], s = G.newState(0), log = { res: {}, marks: [], saves: [], big: [], contractMoney: 0 };
  let plan = [], next = 0, ref = 2; const every = Math.round((B.look || 1) / DT), look = Math.round((P.look || 1) / DT);
  for (let i = 1; i <= Math.round(end / DT); i++) {
    s.ore += P.taps * DT; G.step(s, DT); const t = i * DT;
    if (P.act && i % look === 0) { const n = s.contracts.completed, m = s.money; P.act(s); if (s.contracts.completed > n) log.contractMoney += s.money - m; }
    if (i % every === 0) {
      const v = view(s, G.contractsOpen(s) ? P.ignore : []);
      if (!plan.length) { const p = B.next(MODEL, v, P.taps); plan = p ? p.plan.slice() : []; }
      if (plan.length) { const a = plan[0], ok = a.k === 'buy' ? G.buy(s, a.id) : a.k === 'up' ? G.upgrade(s, a.id) : G.buyResearch(s, a.id);
        if (ok) { plan.shift(); if (a.k === 'res') log.res[a.id] = t; } }
    }
    if (Math.abs(t - MARKS[next]) < DT / 2) { log.marks.push({ earned: s.totalEarned, contract: log.contractMoney, done: s.contracts.completed, rank: G.contractRank(s).rank, research: s.research.length, income: E.income(MODEL, view(s), 0) }); log.saves.push(G.serialize(s)); next++; }
  }
  return log;
}
module.exports = { S, play, G, MARKS, MODEL };
const num = v => v >= 1e12 ? (v / 1e12).toFixed(2) + 'T' : v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e4 ? (v / 1e3).toFixed(1) + 'k' : v.toFixed(0);
const clock = t => t ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '–';
module.exports.num = num; module.exports.clock = clock;

// Offline: the save of this minute, h hours away; compared: no contract / the running contract half reserved / a large steel order fully reserved.
function away(text, h, mode) {
  const s = G.deserialize(text, JSON.parse(text).lastSeen), now = s.lastSeen, before = s.totalEarned;
  if (mode) { G.cancelContract(s); if (G.contractsOpen(s)) { G.acceptContract(s, 'steel', 'large'); G.setReserve(s, 1); } } else G.cancelContract(s);
  G.applyOffline(s, now + h * 3600e3);
  if (mode) { G.deliver(s); G.completeContract(s); }
  return s.totalEarned - before;
}
module.exports.away = away;
if (require.main === module) for (const k of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(S)) {
  const l = play(k), m = l.marks;
  console.log(`| ${k} | ${S[k].name} | ${m.map(x => num(x.earned)).join(' | ')} | ${num(m[4].income)}/s | ${m.map(x => x.research).join(' / ')} | ${clock(l.res.R04)} | ${clock(l.res.R09)} | ${m.map(x => x.done).join(' / ')} | ${m[4].rank} | ${(100 * m[4].contract / m[4].earned).toFixed(0)} % |`);
  if (['S4', 'S5', 'C1', 'C2'].includes(k)) l.saves.forEach((t, i) => console.log(`@ ${k} | ${MARKS[i] / 60} min | ${[1, 2, 8].map(h => { const a = away(t, h, false), b = away(t, h, true); return `${num(a)} → ${num(b)} (${b >= a ? '+' : ''}${(100 * (b / a - 1)).toFixed(1)} %)`; }).join(' | ')} |`));
}
