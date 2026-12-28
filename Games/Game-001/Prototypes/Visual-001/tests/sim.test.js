// node --test tests/sim.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/core.js');
const VP = require('../src/sim.js');
const run = (sim, seconds) => { for (let i = 0; i < seconds * 30; i++) sim.step(1 / 30); return sim; };
const check = sim => {
  for (let i = 1; i < sim.belt.length; i++) assert.ok(sim.belt[i - 1].pos - sim.belt[i].pos > 0.05, 'batches on the belt keep apart');
  for (let i = 1; i < sim.bed.length; i++) assert.ok(sim.bed[i - 1].pos - sim.bed[i].pos > 0.1, 'ingots on the bed keep apart');
  assert.ok(sim.belt.every(b => b.pos >= 0 && b.pos <= 1.0001) && sim.bed.every(b => b.pos >= 0 && b.pos <= 1.0001));
  assert.ok(sim.stock >= 0 && sim.stock <= sim.cap() && sim.buffer >= 0 && sim.buffer <= 2 && sim.hopper >= 0 && sim.hopper <= 5);
};
test('the same seed gives the same factory', () => {
  const a = run(new VP.Sim(3), 120), b = run(new VP.Sim(3), 120);
  assert.deepEqual([a.belt, a.bed, a.stock, a.money, a.sold], [b.belt, b.bed, b.stock, b.money, b.sold]);
});
test('goods pass through the whole line and are sold, in every stage', () => {
  for (const level of [1, 20, 40, 60, 80]) for (const mode of ['low', 'medium', 'high']) {
    const sim = new VP.Sim(level); VP.SIM_NAMES.forEach(n => sim.setLevel(n, level)); sim.mode = mode;
    for (let i = 0; i < 240 * 30; i++) { sim.step(1 / 30); if (i % 15 === 0) check(sim); }
    assert.ok(sim.sold > 0 && sim.money > 1250, `level ${level}, ${mode}: sold ${sim.sold}`);
  }
});
test('a batch keeps its look for its whole way', () => {
  const sim = new VP.Sim(5); let seen = null;
  for (let i = 0; i < 3000; i++) { sim.step(1 / 30); if (!seen && sim.belt.length) seen = { ref: sim.belt[0], seed: sim.belt[0].seed, lumps: sim.belt[0].lumps }; if (seen) assert.deepEqual([seen.ref.seed, seen.ref.lumps], [seen.seed, seen.lumps]); }
  assert.ok(seen);
});
test('stopped: nothing moves and everything winds down', () => {
  const sim = run(new VP.Sim(1), 40); sim.mode = 'stopped'; run(sim, 5);
  const snap = JSON.stringify([sim.belt, sim.bed, sim.stock, sim.cage]); run(sim, 20);
  assert.equal(JSON.stringify([sim.belt, sim.bed, sim.stock, sim.cage]), snap);
  assert.deepEqual(sim.act, { mine: 0, furnace: 0, depot: 0 });
});
test('shortage: the belt runs empty and the furnace waits', () => {
  const sim = run(new VP.Sim(1), 40); sim.mode = 'shortage'; run(sim, 90);
  assert.equal(sim.belt.length, 0); assert.equal(sim.status('mine'), 'empty'); assert.equal(sim.status('furnace'), 'waits');
});
test('bottleneck: the belt stands with ore on it and the mine waits', () => {
  const sim = new VP.Sim(1); sim.mode = 'bottleneck'; run(sim, 240); check(sim);
  assert.ok(sim.belt.length >= 3, 'ore stands on the belt'); assert.equal(sim.status('mine'), 'blocked');
});
test('full warehouse: the line backs up to the mine', () => {
  const sim = new VP.Sim(1); sim.trucks = false; sim.stock = sim.cap(); run(sim, 400); check(sim);
  assert.equal(sim.stock, sim.cap()); assert.equal(sim.bedRuns, false); assert.equal(sim.status('depot'), 'full'); assert.equal(sim.status('mine'), 'blocked');
});
test('a new stage is built first, and levels never leave their range', () => {
  const sim = new VP.Sim(1); sim.buy('mine', 10); assert.equal(sim.build, null); sim.buy('mine', 10);
  assert.deepEqual([sim.build.name, sim.build.from, sim.build.to], ['mine', 0, 1]); run(sim, 4); assert.equal(sim.build, null);
  sim.buy('mine', 500); assert.equal(sim.levels.mine, 99); sim.setLevel('depot', -4); assert.equal(sim.levels.depot, 1);
});
