'use strict';
// Research, offline limits and old saves (v0.5 economy).
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../web/game-core.js');

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not close to ${b}`);
const withResearch = (...ids) => { const s = G.newState(0); s.research = ids; return s; };
const rich = () => { const s = G.newState(0); s.money = 1e8; return s; };
const ALL = ['R00', 'R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08', 'R09'];

test('every price, requirement and effect of the v0.5 economy', () => {
  const s = G.newState(0);
  assert.deepEqual(G.MACHINE_IDS.map(id => G.MACHINES[id]), [
    { baseRate: 1, baseCost: 10, costGrowth: 1.2, upgradeBase: 300, upgradeGrowth: 4 },
    { baseRate: 1, baseCost: 40, costGrowth: 1.2, upgradeBase: 800, upgradeGrowth: 4 },
    { baseRate: 1, baseCost: 60, costGrowth: 1.2, upgradeBase: 1200, upgradeGrowth: 4 }]);
  assert.deepEqual(G.MACHINE_IDS.map(id => G.buyCost(s, id)), [12, 48, 72]);
  assert.deepEqual(G.MACHINE_IDS.map(id => G.upgradeCost(s, id)), [300, 800, 1200]);
  assert.equal(G.STEEL_PRICE, 4); assert.equal(G.ORE_PER_STEEL, 2);
  assert.deepEqual(G.RESEARCH_IDS, ALL);
  const all = f => ({ mine: f, smelter: f, depot: f }), first = ['R00'];
  assert.deepEqual(ALL.map(id => { const { stage, ...rest } = G.RESEARCH[id]; return rest; }), [
    { cost: 1500, requires: [], offlineHours: 4 },
    { cost: 2500, requires: first, speed: { mine: 1.5 } },
    { cost: 10000, requires: first, speed: { smelter: 1.5 } },
    { cost: 20000, requires: first, steelBonus: 1 },
    { cost: 600000, requires: ['R01', 'R02', 'R03'], speed: all(1.2), offlineHours: 6 },
    { cost: 1000000, requires: ['R04'], speed: { mine: 1.2 } },
    { cost: 1500000, requires: ['R04'], speed: { smelter: 1.2 } },
    { cost: 1500000, requires: ['R04'], speed: { depot: 1.2 } },
    { cost: 6000000, requires: ['R05', 'R06', 'R07'], steelBonus: 1 },
    { cost: 12000000, requires: ['R08'], speed: all(1.2), offlineHours: 8 }]);
  assert.deepEqual(ALL.map(id => G.RESEARCH[id].stage), [1, 1, 1, 1, 1, 2, 2, 2, 3, 3]);
});

test('a research is charged exactly once and only when it can be bought', () => {
  ALL.forEach((id, i) => {
    const s = withResearch(...ALL.slice(0, i)), cost = G.RESEARCH[id].cost;
    s.money = cost - 0.01;
    assert.equal(G.researchStatus(s, id), 'poor');
    assert.equal(G.buyResearch(s, id), false);
    assert.equal(s.money, cost - 0.01, 'nothing is taken');
    s.money = cost;
    assert.equal(G.researchStatus(s, id), 'available');
    assert.equal(G.buyResearch(s, id), true);
    assert.equal(s.money, 0);
    s.money = 1e9;
    assert.equal(G.buyResearch(s, id), false, 'no second purchase');
    assert.equal(s.money, 1e9);
    assert.equal(s.research.filter(r => r === id).length, 1);
    assert.equal(G.researchStatus(s, id), 'done');
  });
});

test('no prerequisite can be skipped', () => {
  ALL.slice(1).forEach(id => G.RESEARCH[id].requires.forEach(missing => {
    const s = rich(); s.research = ALL.slice(0, ALL.indexOf(id)).filter(r => r !== missing);
    assert.equal(G.researchStatus(s, id), 'locked', id + ' without ' + missing);
    assert.equal(G.buyResearch(s, id), false);
    assert.equal(s.money, 1e8);
  }));
  assert.equal(G.buyResearch(rich(), 'R99'), false, 'unknown research');
});

test('effects add up and multiply with machine upgrades', () => {
  const rates = s => G.MACHINE_IDS.map(id => +G.rate(s, id).toFixed(9));
  assert.deepEqual(rates(withResearch('R00')), [1, 1, 1]);
  assert.deepEqual(rates(withResearch('R00', 'R01')), [1.5, 1, 1]);
  assert.deepEqual(rates(withResearch('R00', 'R02')), [1, 1.5, 1]);
  assert.deepEqual(rates(withResearch(...ALL.slice(0, 5))), [1.8, 1.8, 1.2]);
  assert.deepEqual(rates(withResearch(...ALL.slice(0, 8))), [2.16, 2.16, 1.44]);
  assert.deepEqual(rates(withResearch(...ALL)), [2.592, 2.592, 1.728]);
  assert.deepEqual([0, 4, 8, 9, 10].map(n => G.steelPrice(withResearch(...ALL.slice(0, n)))), [4, 5, 5, 6, 6]);
  const s = withResearch(...ALL); s.machines.mine.count = 3; s.machines.mine.level = 2;
  near(G.rate(s, 'mine'), 3 * 4 * 2.592);
  G.mineByHand(s); assert.equal(s.ore, 1, 'mining by hand stays +1');
});

test('production stays limited by the input, stocks never go below zero', () => {
  const s = withResearch('R00', 'R02');
  G.simulate(s, 100);
  near(s.money, 200);                       // faster smelters without more ore earn nothing extra
  assert.equal(G.flows(s).smelterWaits, true);
  const t = withResearch(...ALL.slice(0, 5));   // 1.8 ore/s -> 0.9 steel/s at 5 money
  for (let i = 0; i < 1000; i++) { G.step(t, 0.137); assert.ok(t.ore >= 0 && t.steel >= 0 && t.money >= 0); }
  near(t.money, 137 * 0.9 * 5, 1e-6);
});

test('offline limits: 2 h, 4 h with R00, 6 h with R04, 8 h with R09', () => {
  const hours = n => G.offlineCap(withResearch(...ALL.slice(0, n))) / 3600;
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(hours), [2, 4, 4, 4, 4, 6, 6, 6, 6, 6, 8]);
  [[0, 2], [1, 4], [5, 6], [10, 8]].forEach(([n, h]) => {
    const at = seconds => G.applyOffline(withResearch(...ALL.slice(0, n)), seconds * 1000);
    let r = at(h * 3600); assert.equal(r.capped, false); assert.equal(r.countedSeconds, h * 3600);
    r = at(h * 3600 + 1); assert.equal(r.capped, true); assert.equal(r.countedSeconds, h * 3600); assert.equal(r.capSeconds, h * 3600);
  });
});

test('offline production equals active production', () => {
  [0, 1, 5, 8, 10].forEach(n => {
    const make = () => { const s = withResearch(...ALL.slice(0, n)); s.machines.mine.count = 9; s.machines.smelter.count = 4; s.machines.depot.count = 3; return s; };
    const away = make(), active = make();
    G.applyOffline(away, 3600 * 1000);
    for (let i = 0; i < 3600 * 5; i++) G.step(active, 0.2);
    ['money', 'ore', 'steel'].forEach(k => assert.ok(Math.abs(active[k] - away[k]) <= 1e-3 * Math.max(1, active[k]), n + ' ' + k));
  });
});

const V02 = '{"version":1,"money":812.5,"ore":3.25,"steel":1.5,"totalEarned":2400,"machines":{"mine":{"count":7,"level":1},"smelter":{"count":4,"level":0},"depot":{"count":3,"level":1}},"lastSeen":5000}';
const V04 = '{"version":2,"money":98765.4,"ore":12.5,"steel":7,"totalEarned":500000,"machines":{"mine":{"count":30,"level":3},"smelter":{"count":21,"level":3},"depot":{"count":22,"level":2}},"research":["R00","R01","R02","R03","R04"],"lastSeen":5000}';

test('saves of all older versions keep everything', () => {
  [[V02, []], [V04, ALL.slice(0, 5)]].forEach(([text, research]) => {
    const raw = JSON.parse(text), s = G.deserialize(text, 5000);
    ['money', 'ore', 'steel', 'totalEarned', 'lastSeen'].forEach(k => assert.equal(s[k], raw[k]));
    assert.deepEqual(s.machines, raw.machines);
    assert.deepEqual(s.research, research);
    assert.equal(s.version, G.SAVE_VERSION);
    assert.equal(G.isDamaged(text), false);
    G.applyOffline(s, 5000);
    assert.deepEqual(G.deserialize(G.serialize(s), 5000), s, 'saving and loading again changes nothing');
  });
});

test('no old factory earns less after the update', () => {
  // The bonuses of v0.3/v0.4.
  const old = { R01: { mine: 1.25 }, R02: { smelter: 1.25 }, R04: { mine: 1.2, smelter: 1.2, depot: 1.2 } };
  const sets = [[], ['R00'], ['R00', 'R01'], ['R00', 'R02'], ['R00', 'R03'], ['R00', 'R01', 'R02'], ['R00', 'R01', 'R03'], ['R00', 'R02', 'R03'], ALL.slice(0, 4), ALL.slice(0, 5)];
  sets.forEach(research => {
    const s = withResearch(...research);
    G.MACHINE_IDS.forEach(id => assert.ok(G.rate(s, id) >= research.reduce((v, r) => v * ((old[r] || {})[id] || 1), 1) - 1e-9));
    assert.ok(G.steelPrice(s) >= (research.includes('R03') ? 5 : 4));
  });
});

test('the absence that ends with the update still counts up to 8 hours, later ones follow the new limits', () => {
  const day = 24 * 3600 * 1000, s = G.deserialize(V02, 5000 + day);
  assert.equal(G.applyOffline(s, 5000 + day).countedSeconds, 8 * 3600);
  assert.equal(G.applyOffline(s, 5000 + 2 * day).countedSeconds, 2 * 3600);
  const t = G.deserialize(V04, 5000 + day); G.applyOffline(t, 5000 + day);
  assert.ok(!/fromOldVersion/.test(G.serialize(t)));
  assert.equal(G.applyOffline(G.deserialize(G.serialize(t), 5000 + 2 * day), 5000 + 2 * day).countedSeconds, 6 * 3600);
});

test('new saves keep all research; damaged lists are cleaned', () => {
  const s = rich(); ALL.forEach(id => assert.equal(G.buyResearch(s, id), true));
  assert.deepEqual(G.deserialize(G.serialize(s), 0).research, ALL);
  const save = research => G.deserialize(JSON.stringify({ version: 3, machines: {}, research }), 0).research;
  assert.deepEqual(save(['R01', 'R04']), [], 'no laboratory, no technology');
  assert.deepEqual(save(['R00', 'R00', 'R01', 'R01', 'R04', 'R77', 5, null, 'R09']), ['R00', 'R01']);
  assert.deepEqual(save('R00'), []);
});

test('damaged and foreign saves are recognised, so a copy can be kept', () => {
  assert.equal(G.isDamaged(G.serialize(G.newState(0))), false);
  ['', 'x', 'null', '{}', '[]', V04.replace('98765.4', 'null'), V04.replace('"count":30', '"count":"30"'), V04.replace('"count":30', '"count":0'),
    V04.replace('["R00","R01","R02","R03","R04"]', '7'), V04.slice(0, 80)].forEach(text => assert.equal(G.isDamaged(text), true, text));
  assert.equal(G.deserialize(V04.replace('"version":2', '"version":5'), 0), null, 'a save of a later version is not touched');
});

test('very large numbers stay finite', () => {
  const s = withResearch(...ALL); s.money = 1e299; s.totalEarned = 1e299;
  G.MACHINE_IDS.forEach(id => { s.machines[id].count = 1e6; s.machines[id].level = 1000; });
  G.applyOffline(s, 8 * 3600 * 1000);
  ['money', 'ore', 'steel', 'totalEarned'].forEach(k => assert.ok(Number.isFinite(s[k]) && s[k] >= 0, k + ' ' + s[k]));
  assert.equal(G.buy(s, 'mine'), false, 'an endless price cannot be paid');
  assert.equal(G.upgrade(s, 'mine'), false);
  const back = G.deserialize(G.serialize(s), s.lastSeen);
  assert.equal(back.money, s.money);
  assert.equal(G.isDamaged(G.serialize(s)), false);
});

test('a new game has no research', () => {
  const fresh = G.newState(0);
  assert.deepEqual(fresh.research, []);
  assert.equal(G.steelPrice(fresh), 4);
  assert.equal(G.offlineCap(fresh), 7200);
});
