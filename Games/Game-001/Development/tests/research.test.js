'use strict';
// Research system (v0.3). The numbers in the comments are the test points of the v0.3 specification.
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../web/game-core.js');

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not close to ${b}`);
const withResearch = (...ids) => { const s = G.newState(0); s.research = ids; return s; };
const rich = () => { const s = G.newState(0); s.money = 1e6; return s; };

test('1: the laboratory costs 500, gives no bonus and unlocks the three first technologies', () => {
  const s = G.newState(0);
  ['R01', 'R02', 'R03', 'R04'].forEach(id => assert.equal(G.researchStatus(s, id), 'locked'));
  assert.equal(G.researchStatus(s, 'R00'), 'poor');
  s.money = 500;
  assert.equal(G.researchStatus(s, 'R00'), 'available');
  assert.equal(G.buyResearch(s, 'R00'), true);
  assert.equal(s.money, 0);
  assert.deepEqual(s.research, ['R00']);
  G.MACHINE_IDS.forEach(id => assert.equal(G.rate(s, id), 1));
  assert.equal(G.steelPrice(s), 4);
  ['R01', 'R02', 'R03'].forEach(id => assert.equal(G.researchStatus(s, id), 'poor'));
  assert.equal(G.researchStatus(s, 'R04'), 'locked');
});

test('2: without enough money nothing is bought and nothing is taken', () => {
  const s = G.newState(0);
  s.money = 499.99;
  assert.equal(G.buyResearch(s, 'R00'), false);
  assert.equal(s.money, 499.99);
  assert.deepEqual(s.research, []);
  s.research = ['R00'];
  s.money = 249;
  assert.equal(G.buyResearch(s, 'R01'), false);
  assert.equal(s.money, 249);
});

test('3: prerequisites cannot be skipped', () => {
  const s = rich();
  ['R01', 'R02', 'R03', 'R04'].forEach(id => assert.equal(G.buyResearch(s, id), false));
  assert.equal(s.money, 1e6);
  G.buyResearch(s, 'R00'); G.buyResearch(s, 'R01'); G.buyResearch(s, 'R02');
  assert.equal(G.buyResearch(s, 'R04'), false, 'R04 needs R03 too');
  G.buyResearch(s, 'R03');
  assert.equal(G.buyResearch(s, 'R04'), true);
  assert.equal(G.buyResearch(s, 'R99'), false, 'unknown research');
  assert.equal(s.money, 1e6 - 500 - 250 - 400 - 500 - 1500);
});

test('4: a research is bought once only and its bonus counts once only', () => {
  const s = rich();
  G.buyResearch(s, 'R00');
  assert.equal(G.buyResearch(s, 'R00'), false);
  G.buyResearch(s, 'R01');
  const money = s.money;
  assert.equal(G.buyResearch(s, 'R01'), false);
  assert.equal(s.money, money);
  assert.deepEqual(s.research, ['R00', 'R01']);
  near(G.rate(s, 'mine'), 1.25);
  assert.equal(G.researchStatus(s, 'R01'), 'done');
});

test('5: each research has exactly its own effect', () => {
  let s = withResearch('R00', 'R01');
  near(G.rate(s, 'mine'), 1.25); near(G.rate(s, 'smelter'), 1); near(G.rate(s, 'depot'), 1); assert.equal(G.steelPrice(s), 4);
  s = withResearch('R00', 'R02');
  near(G.rate(s, 'mine'), 1); near(G.rate(s, 'smelter'), 1.25); near(G.rate(s, 'depot'), 1); assert.equal(G.steelPrice(s), 4);
  s = withResearch('R00', 'R03');
  G.MACHINE_IDS.forEach(id => near(G.rate(s, id), 1));
  assert.equal(G.steelPrice(s), 5);
  s = withResearch('R00', 'R01', 'R02', 'R03', 'R04');
  G.mineByHand(s);
  assert.equal(s.ore, 1, 'mining by hand stays +1');
  assert.equal(G.ORE_PER_STEEL, 2, 'still 2 ore for 1 steel');
});

test('6: bonuses multiply with each other and with machine upgrades', () => {
  const s = withResearch('R00', 'R01', 'R02', 'R03', 'R04');
  near(G.rate(s, 'mine'), 1.5);
  near(G.rate(s, 'smelter'), 1.5);
  near(G.rate(s, 'depot'), 1.2);
  assert.equal(G.steelPrice(s), 5);
  s.machines.mine.count = 3; s.machines.mine.level = 2;      // 3 machines * 4 (two upgrades) * 1.5
  near(G.rate(s, 'mine'), 18);
  s.machines.depot.count = 2; s.machines.depot.level = 1;    // 2 * 2 * 1.2
  near(G.rate(s, 'depot'), 4.8);
});

test('7: production stays limited by the input, stocks never go below zero', () => {
  // Faster smelters without more ore make no more steel.
  const s = withResearch('R00', 'R02');
  G.simulate(s, 100);
  near(s.money, 200);                       // 1 ore/s -> 0.5 steel/s -> 2 money/s, as without research
  near(G.flows(s).moneyPerSecond, 2);
  assert.equal(G.flows(s).smelterWaits, true);
  // Full research, one machine each: 1.5 ore/s -> 0.75 steel/s, depot could sell 1.2/s, price 5.
  const t = withResearch('R00', 'R01', 'R02', 'R03', 'R04');
  for (let i = 0; i < 1000; i++) { G.step(t, 0.137); assert.ok(t.ore >= 0 && t.steel >= 0 && t.money >= 0); }
  near(t.money, 137 * 0.75 * 5, 1e-6);
  near(G.flows(t).moneyPerSecond, 3.75);
  // Fractions are kept inside: 0.1 s at 1.5 ore/s is 0.075 steel and 0.375 money.
  const u = withResearch('R00', 'R01', 'R02', 'R03', 'R04');
  G.step(u, 0.1);
  near(u.money, 0.375);
});

test('8: a v0.2 save loads unchanged and has no research', () => {
  const v02 = '{"version":1,"money":812.5,"ore":3.25,"steel":1.5,"totalEarned":2400,"machines":{"mine":{"count":7,"level":1},"smelter":{"count":4,"level":0},"depot":{"count":3,"level":1}},"lastSeen":5000}';
  const s = G.deserialize(v02, 5000);
  assert.equal(s.version, 2);
  assert.deepEqual(s.research, []);
  assert.equal(s.money, 812.5); assert.equal(s.ore, 3.25); assert.equal(s.steel, 1.5); assert.equal(s.totalEarned, 2400);
  assert.deepEqual(s.machines, { mine: { count: 7, level: 1 }, smelter: { count: 4, level: 0 }, depot: { count: 3, level: 1 } });
  assert.equal(G.rate(s, 'mine'), 14);
  assert.equal(G.steelPrice(s), 4);
});

test('9: bought research survives saving and loading; damaged lists are cleaned', () => {
  const s = rich();
  ['R00', 'R03', 'R01'].forEach(id => G.buyResearch(s, id));
  const loaded = G.deserialize(G.serialize(s), 0);
  assert.deepEqual(loaded.research, ['R00', 'R01', 'R03']);
  assert.equal(G.steelPrice(loaded), 5);
  near(G.rate(loaded, 'mine'), 1.25);
  const save = research => G.deserialize(JSON.stringify({ version: 2, machines: {}, research }), 0).research;
  assert.deepEqual(save(['R01', 'R04']), [], 'no laboratory, no technology');
  assert.deepEqual(save(['R00', 'R00', 'R01', 'R01', 'R04', 'R77', 5, null]), ['R00', 'R01'], 'no doubles, no unknowns, R04 needs all three');
  assert.deepEqual(save('R00'), []);
  assert.deepEqual(save(undefined), []);
});

test('10: offline production uses the same rules and the research bonuses', () => {
  const s = withResearch('R00', 'R01', 'R02', 'R03', 'R04');
  const r = G.applyOffline(s, 3600 * 1000);
  near(r.earned, 3600 * 3.75, 1e-3);
  const active = withResearch('R00', 'R01', 'R02', 'R03', 'R04');
  for (let i = 0; i < 3600 * 5; i++) G.step(active, 0.2);   // the same hour, played in 0.2 s ticks
  near(active.money, s.money, 1e-3);
  const capped = withResearch('R00', 'R03');
  near(G.applyOffline(capped, 48 * 3600 * 1000).earned, 8 * 3600 * 0.5 * 5, 1e-3);
});

test('11: a new game has no research', () => {
  const s = rich();
  G.RESEARCH_IDS.forEach(id => G.buyResearch(s, id));
  assert.equal(s.research.length, 5);
  const fresh = G.newState(0);
  assert.deepEqual(fresh.research, []);
  assert.equal(G.steelPrice(fresh), 4);
  G.MACHINE_IDS.forEach(id => assert.equal(G.rate(fresh, id), 1));
});

test('the specified costs and the v0.2 economy are unchanged', () => {
  assert.deepEqual(G.RESEARCH_IDS.map(id => G.RESEARCH[id].cost), [500, 250, 400, 500, 1500]);
  const s = G.newState(0);
  assert.deepEqual(G.MACHINE_IDS.map(id => G.buyCost(s, id)), [12, 46, 69]);
  assert.deepEqual(G.MACHINE_IDS.map(id => G.upgradeCost(s, id)), [150, 400, 600]);
  assert.equal(G.OFFLINE_CAP_SECONDS, 8 * 3600);
  assert.equal(G.STEEL_PRICE, 4);
});
