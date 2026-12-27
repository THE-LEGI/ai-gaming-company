// Company stages and achievements (v0.7).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../web/game-core.js');
const ALL = G.RESEARCH_IDS;
const round = s => G.deserialize(G.serialize(s), s.lastSeen);
// A factory that has exactly what the stage asks for.
const at = (earned, each, level, research) => { const s = G.newState(0); s.totalEarned = earned; s.research = ALL.slice(0, research);
  G.MACHINE_IDS.forEach(id => { s.machines[id].count = each; s.machines[id].level = level; }); return s; };
const READY = [null, () => at(50000, 10, 4, 0), () => at(150e6, 45, 11, 5), () => at(15e9, 75, 14, 10)];

test('exact stages and achievements', () => {
  assert.deepEqual(G.COMPANY, [{ id: 'C01', needs: {} }, { id: 'C02', needs: { earned: 50000, each: 10, flow: 50 } },
    { id: 'C03', needs: { earned: 150e6, each: 45, flow: 25000, research: 5 } }, { id: 'C04', needs: { earned: 15e9, each: 75, flow: 400000, research: 10 } }]);
  assert.deepEqual(G.ACHIEVEMENTS.map(a => [a.id, a.group, a.measure, a.goal].join(' ')), ['F1 finance earned 10000', 'F2 finance earned 100000000', 'F3 finance earned 10000000000',
    'P1 production machines 100', 'P2 production flow 1000', 'P3 production steelMade 1000000000', 'R1 research research 1', 'R2 research research 5', 'R3 research research 10',
    'K1 contracts contracts 1', 'K2 contracts contracts 25', 'K3 contracts rank 5']);
  assert.ok(!JSON.stringify(G.COMPANY).match(/contracts|rank|money/), 'no stage needs contracts or cash');
});

test('each stage needs every single requirement, and nothing is charged', () => {
  [1, 2, 3].forEach(n => {
    const s = READY[n](); s.money = 777;
    G.updateCompany(s);
    assert.equal(s.company.stage, n); assert.equal(s.money, 777); assert.equal(s.machines.mine.count, READY[n]().machines.mine.count);
    const breaks = [t => { t.totalEarned = G.COMPANY[n].needs.earned - 1; }, t => { t.machines.depot.count = G.COMPANY[n].needs.each - 1; }, t => { t.machines.smelter.level = [0, 0, 5, 9][n]; }];
    if (n > 1) breaks.push(t => { t.research = t.research.slice(0, -1); });
    breaks.forEach((b, i) => { const t = READY[n](); b(t); G.updateCompany(t); assert.equal(t.company.stage, n - 1, `C0${n + 1} without requirement ${i}`); });
  });
});

test('needs show the progress; the last stage has none', () => {
  const s = G.newState(0);
  assert.deepEqual(G.stageNeeds(s), [{ measure: 'earned', goal: 50000, now: 0, done: false }, { measure: 'each', goal: 10, now: 1, done: false }, { measure: 'flow', goal: 50, now: 0.5, done: false }]);
  const t = READY[3](); G.updateCompany(t); assert.equal(G.stageNeeds(t), null);
});

test('stages come from buying, researching and producing', () => {
  let s = READY[1](); s.machines.mine.count = 9; s.machines.mine.level = 5; s.money = 1e9; G.updateCompany(s);
  assert.equal(s.company.stage, 0); G.buy(s, 'mine'); assert.equal(s.company.stage, 1, 'by a machine');
  s = READY[1](); s.machines.depot.level = 2; s.money = 1e9; G.updateCompany(s);
  assert.equal(s.company.stage, 0); G.upgrade(s, 'depot'); G.upgrade(s, 'depot'); assert.equal(s.company.stage, 1, 'by an upgrade');
  s = READY[2](); s.research.pop(); s.money = 1e9; G.updateCompany(s);
  assert.equal(s.company.stage, 1); G.buyResearch(s, 'R04'); assert.equal(s.company.stage, 2, 'by research');
  s = READY[1](); s.totalEarned = 49000; G.updateCompany(s);
  assert.equal(s.company.stage, 0); G.applyOffline(s, 3600 * 1000); assert.equal(s.company.stage, 1, 'also while away');
});

test('every achievement: not one step early, then for good', () => {
  const set = { earned: (s, v) => { s.totalEarned = v; }, steelMade: (s, v) => { s.company.steelMade = v; }, research: (s, v) => { s.research = ALL.slice(0, v); }, contracts: (s, v) => { s.contracts.completed = v; },
    machines: (s, v) => { s.machines.mine.count = v - 2; }, rank: (s, v) => { s.contracts.points = 5 * v * (v + 1); },
    flow: (s, v) => { s.machines.mine.count = 2 * v; s.machines.smelter.count = s.machines.depot.count = v; } };
  G.ACHIEVEMENTS.forEach(a => {
    const s = G.newState(0);
    set[a.measure](s, a.goal - 1); G.updateCompany(s); assert.ok(!s.company.achievements.includes(a.id), a.id + ' too early');
    set[a.measure](s, a.goal); G.updateCompany(s); G.updateCompany(s);
    assert.equal(s.company.achievements.filter(x => x === a.id).length, 1, a.id);
    set[a.measure](s, a.measure === 'machines' ? 3 : a.measure === 'flow' ? 1 : 0); G.updateCompany(s);
    assert.ok(round(s).company.achievements.includes(a.id), a.id + ' stays');
  });
});

test('achievements and stages give no bonus', () => {
  const s = at(1, 5, 1, 0), t = at(1, 5, 1, 0); t.company = { stage: 3, seen: 3, steelMade: 0, achievements: G.ACHIEVEMENTS.map(a => a.id) };
  G.simulate(s, 100); G.simulate(t, 100);
  assert.equal(t.money, s.money);
});

test('made steel is counted once, also when reserved, sold or away', () => {
  const s = at(0, 4, 0, 1);              // 4 ore/s -> 2 steel/s
  G.acceptContract(s, 'steel', 'small'); G.setReserve(s, 1);
  G.simulate(s, 50); assert.ok(Math.abs(s.company.steelMade - 100) < 1e-6);
  G.deliver(s); G.cancelContract(s); G.setReserve(s, 0);
  assert.ok(Math.abs(s.company.steelMade - 100) < 1e-6, 'moving steel around makes none');
  G.applyOffline(s, 100 * 1000); assert.ok(Math.abs(s.company.steelMade - 300) < 1e-6);
});

const V06 = '{"version":4,"money":5,"ore":1,"steel":2,"totalEarned":2e8,"machines":{"mine":{"count":60,"level":11},"smelter":{"count":50,"level":10},"depot":{"count":50,"level":10}},"research":["R00","R01","R02","R03","R04"],"contracts":{"active":{"good":"steel","size":"small","need":120,"reward":504,"delivered":20},"reserve":0.5,"held":3,"points":30,"completed":26},"lastSeen":5000}';
test('older saves: everything is kept, only proven things are granted', () => {
  const raw = JSON.parse(V06), s = G.deserialize(V06, 5000);
  ['money', 'ore', 'steel', 'totalEarned', 'machines', 'research', 'contracts', 'lastSeen'].forEach(k => assert.deepEqual(s[k], raw[k]));
  assert.equal(s.version, 5); assert.equal(G.isDamaged(V06), false);
  assert.deepEqual(s.company, { stage: 2, seen: 0, steelMade: 0, achievements: ['F1', 'F2', 'P1', 'P2', 'R1', 'R2', 'K1', 'K2'] });
  [1, 2, 3].forEach(version => { const old = JSON.stringify({ ...raw, version, contracts: undefined }); const t = G.deserialize(old, 5000);
    assert.equal(t.company.stage, 2); assert.equal(t.company.steelMade, 0); assert.ok(!t.company.achievements.includes('K1')); assert.equal(G.isDamaged(old), false); });
  assert.equal(G.deserialize('{"version":4,"machines":{}}', 0).company.stage, 0);
});

test('a message is shown until it was closed, never twice', () => {
  const s = READY[2](); G.updateCompany(s);
  assert.ok(s.company.seen < s.company.stage);
  assert.ok(round(s).company.seen < 2, 'a restart does not lose it');
  G.stageSeen(s); assert.equal(round(s).company.seen, 2);
  G.simulate(s, 10); assert.equal(s.company.seen, s.company.stage);
});

test('damaged company data is rebuilt from the save and reported', () => {
  const s = READY[1](); s.money = 5; G.updateCompany(s);
  assert.deepEqual(round(s), s);
  [c => { c.stage = 9; }, c => { c.stage = 1.5; }, c => { c.seen = 3; }, c => { c.achievements = 'all'; }, c => { c.steelMade = null; }].forEach(change => {
    const raw = JSON.parse(G.serialize(s)); change(raw.company); const t = JSON.stringify(raw);
    assert.equal(G.isDamaged(t), true); const back = G.deserialize(t, 0);
    assert.equal(back.company.stage, 1); assert.equal(back.money, 5);
  });
  const raw = JSON.parse(G.serialize(s)); raw.company.achievements = ['F1', 'F1', 'ZZ', 4];
  assert.deepEqual(G.deserialize(JSON.stringify(raw), 0).company.achievements, ['F1']);
});

test('a new game starts as Kleinbetrieb without achievements; huge numbers stay finite', () => {
  assert.deepEqual(G.newState(0).company, { stage: 0, seen: 0, achievements: [], steelMade: 0 });
  const s = at(1e299, 1e6, 1000, 10); s.company.steelMade = 1e299;
  G.simulate(s, 1000);
  assert.ok(Number.isFinite(s.company.steelMade)); assert.equal(s.company.stage, 3); assert.equal(G.isDamaged(G.serialize(s)), false);
});
