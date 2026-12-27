'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../web/game-core.js');

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not close to ${b}`);

test('a new factory earns 2 money per second (1 ore/s -> 0.5 steel/s -> sold at 4)', () => {
  const s = G.newState(0);
  G.simulate(s, 10);
  near(s.money, 20);
  near(s.ore, 0);
  near(s.steel, 0);
  near(G.flows(s).moneyPerSecond, 2);
});

test('the chain is limited by its slowest part', () => {
  const s = G.newState(0);
  s.machines.mine.count = 10;           // 10 ore/s, but the smelter only takes 2 ore/s
  G.simulate(s, 10);
  near(s.money, 40);                    // 1 steel/s * 4 * 10 s
  near(s.ore, 80);                      // unused ore piles up
  s.machines.smelter.count = 5;         // now 5 steel/s made, depot sells only 1/s
  const f = G.flows(s);
  assert.equal(f.steelPilesUp, true);
  near(f.moneyPerSecond, 4);
});

test('buying costs money, raises the price and the output', () => {
  const s = G.newState(0);
  assert.equal(G.buyCost(s, 'mine'), 12);
  assert.equal(G.buy(s, 'mine'), false, 'no money, no machine');
  s.money = 12;
  assert.equal(G.buy(s, 'mine'), true);
  assert.equal(s.money, 0);
  assert.equal(s.machines.mine.count, 2);
  assert.equal(G.rate(s, 'mine'), 2);
  assert.ok(G.buyCost(s, 'mine') > 12);
  assert.equal(G.buy(s, 'nothing'), false);
});

test('an upgrade doubles the speed of that machine type', () => {
  const s = G.newState(0);
  s.money = G.upgradeCost(s, 'mine');
  assert.equal(G.upgrade(s, 'mine'), true);
  assert.equal(s.money, 0);
  assert.equal(G.rate(s, 'mine'), 2);
  assert.equal(G.upgradeCost(s, 'mine'), 1200);
  assert.equal(G.upgrade(s, 'mine'), false);
});

test('offline production is credited and capped at 2 hours without research', () => {
  const s = G.newState(0);
  let r = G.applyOffline(s, 60 * 1000);
  near(r.earned, 120);
  assert.equal(r.capped, false);
  assert.equal(s.lastSeen, 60 * 1000);

  const t = G.newState(0);
  r = G.applyOffline(t, 24 * 3600 * 1000);
  assert.equal(r.capped, true);
  assert.equal(r.countedSeconds, 2 * 3600);
  near(r.earned, 2 * 3600 * 2, 1e-3);
});

test('a clock that was set back gives nothing and breaks nothing', () => {
  const s = G.newState(1000000);
  const r = G.applyOffline(s, 500000);
  assert.equal(r.earned, 0);
  assert.equal(s.money, 0);
});

test('saving and loading keeps the factory', () => {
  const s = G.newState(0);
  s.money = 1234.5; s.ore = 7; s.steel = 3; s.machines.depot.count = 4; s.machines.smelter.level = 2; s.lastSeen = 999;
  const loaded = G.deserialize(G.serialize(s), 5000);
  assert.deepEqual(loaded, s);
});

test('broken or foreign saves are refused, bad numbers are repaired', () => {
  assert.equal(G.deserialize('not json', 0), null);
  assert.equal(G.deserialize('{}', 0), null);
  assert.equal(G.deserialize(JSON.stringify({ version: 99, machines: {} }), 0), null);
  const s = G.deserialize(JSON.stringify({ version: 1, money: -5, ore: 'x', machines: { mine: { count: 0, level: -1 } }, lastSeen: 9e15 }), 1000);
  assert.equal(s.money, 0);
  assert.equal(s.ore, 0);
  assert.equal(s.machines.mine.count, 1);
  assert.equal(s.machines.mine.level, 0);
  assert.equal(s.machines.smelter.count, 1);
  assert.equal(s.lastSeen, 1000, 'a save from the future counts as now');
});

test('mining by hand adds one ore', () => {
  const s = G.newState(0);
  G.mineByHand(s);
  assert.equal(s.ore, 1);
});
