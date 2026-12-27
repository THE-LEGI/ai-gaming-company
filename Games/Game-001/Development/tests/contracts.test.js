// Contracts (v0.6).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../web/game-core.js');
const near = (a, b, rel = 1e-9) => assert.ok(Math.abs(a - b) <= rel * Math.max(1, Math.abs(b)), `${a} is not close to ${b}`);
const factory = (mine, smelter, depot, ...research) => { const s = G.newState(0); s.research = research.length ? research : ['R00'];
  s.machines.mine.count = mine; s.machines.smelter.count = smelter; s.machines.depot.count = depot; return s; };
const round = s => G.deserialize(G.serialize(s), s.lastSeen);

test('exact parameters', () => {
  assert.deepEqual(G.CONTRACTS, { requires: 'R00', levelStep: 1.25, sizes: {
    small: { seconds: 120, points: 1, factor: { ore: 0.8, steel: 1.05 } },
    medium: { seconds: 300, points: 3, factor: { ore: 0.9, steel: 1.15 } },
    large: { seconds: 600, points: 6, factor: { ore: 1, steel: 1.3 } } }, pointsPerRank: 10, bonusPerRank: 0.01, maxRankBonus: 0.1 });
});

test('offers are deterministic and follow the factory', () => {
  const s = factory(2, 1, 1);   // 1 steel/s through the whole chain
  const o = (good, size) => { const x = G.contractOffer(s, good, size); return [x.need, x.reward, x.usual]; };
  assert.deepEqual(o('steel', 'small'), [120, 504, 480]);
  assert.deepEqual(o('steel', 'medium'), [300, 1380, 1200]);
  assert.deepEqual(o('steel', 'large'), [600, 3120, 2400]);
  assert.deepEqual(o('ore', 'small'), [240, 384, 480]);
  assert.deepEqual(o('ore', 'large'), [1200, 2400, 2400]);
  assert.deepEqual(G.contractOffer(s, 'ore', 'large'), G.contractOffer(s, 'ore', 'large'));
  s.machines.mine.level = s.machines.smelter.level = s.machines.depot.level = 10;
  assert.ok(G.contractOffer(s, 'steel', 'small').reward > 400 * 500, 'rewards keep up with the factory');
});

test('a missing depot or smelter makes contracts pay less, never more', () => {
  const full = G.contractOffer(factory(8, 4, 4), 'steel', 'small'), few = G.contractOffer(factory(8, 4, 1), 'steel', 'small');
  assert.equal(few.need, full.need);
  near(few.reward, full.reward / 4, 0.01);
  near(G.contractOffer(factory(8, 1, 4), 'ore', 'small').reward, G.contractOffer(factory(8, 4, 4), 'ore', 'small').reward / 4, 0.01);
});

test('accepting needs the laboratory, one contract at a time, terms stay fixed', () => {
  const s = factory(2, 1, 1);
  const none = G.newState(0);
  assert.equal(G.acceptContract(none, 'steel', 'small'), false);
  assert.equal(G.acceptContract(s, 'gold', 'small'), false);
  assert.equal(G.acceptContract(s, 'steel', 'huge'), false);
  assert.equal(G.acceptContract(s, 'steel', 'small'), true);
  assert.equal(G.acceptContract(s, 'ore', 'large'), false);
  s.machines.mine.count = 500; s.machines.smelter.count = 500; s.machines.depot.count = 500;
  assert.deepEqual(s.contracts.active, { good: 'steel', size: 'small', need: 120, reward: 504, delivered: 0 });
});

test('partial deliveries, completion and one single reward', () => {
  const s = factory(2, 1, 1); s.steel = 50;
  assert.equal(G.deliver(s), 0, 'nothing to deliver to');
  G.acceptContract(s, 'steel', 'small');
  assert.equal(G.completeContract(s), false);
  assert.equal(G.deliver(s), 50);
  assert.equal(s.steel, 0);
  assert.equal(G.deliver(s), 0, 'no stock, no delivery');
  assert.equal(G.completeContract(s), false, '50 of 120 is not enough');
  s.steel = 100;
  assert.equal(G.deliver(s), 70);
  assert.equal(s.steel, 30, 'only what is missing is taken');
  assert.equal(G.contractDone(s), true);
  assert.equal(G.deliver(s), 0);
  assert.equal(s.money, 0, 'the player collects the reward');
  const saved = round(s);
  assert.equal(G.completeContract(s), true);
  assert.equal(s.money, 504); assert.equal(s.totalEarned, 504);
  assert.equal(G.completeContract(s), false, 'no second reward');
  assert.equal(G.completeContract(round(s)), false, 'also not after a restart');
  assert.equal(s.money, 504);
  assert.equal(G.completeContract(saved), true, 'a finished, unpaid contract is still there after a restart');
  assert.deepEqual([s.contracts.completed, s.contracts.points, s.contracts.active], [1, 1, null]);
});

test('reservation holds goods back and can be undone', () => {
  const s = factory(2, 1, 1); s.steel = 50;
  assert.equal(G.setReserve(s, 1), false, 'no contract, no reservation');
  G.acceptContract(s, 'steel', 'small');
  assert.equal(G.setReserve(s, 0.7), false);
  G.setReserve(s, 1);
  assert.deepEqual([s.steel, s.contracts.held], [0, 50]);
  G.simulate(s, 20);
  near(s.contracts.held, 70); assert.equal(s.money, 0);
  assert.equal(G.flows(s).moneyPerSecond, 0);
  G.setReserve(s, 0.5);
  G.simulate(s, 20);
  near(s.contracts.held, 80); near(s.money, 40);
  assert.equal(G.flows(s).moneyPerSecond, 2);
  G.setReserve(s, 0);
  near(s.steel, 80); assert.equal(s.contracts.held, 0);
  G.setReserve(s, 1);
  G.simulate(s, 100);
  near(s.contracts.held, 120); assert.ok(s.money > 40, 'once covered, the rest is sold as usual');
});

test('ore reservations keep ore away from the smelter', () => {
  const s = factory(2, 1, 1);
  G.acceptContract(s, 'ore', 'small'); G.setReserve(s, 1);
  G.simulate(s, 60);
  near(s.contracts.held, 120); assert.equal(s.steel, 0); assert.equal(s.money, 0);
  assert.equal(G.deliver(s) > 0, true); near(s.contracts.active.delivered, 120);
});

test('cancelling returns everything, nothing is created or lost', () => {
  for (const good of G.CONTRACT_GOODS) {
    const s = factory(9, 3, 2), t = factory(9, 3, 2); s[good] = t[good] = 77.5;
    assert.equal(G.cancelContract(s), false);
    G.acceptContract(s, good, 'large'); G.setReserve(s, 1); G.deliver(s); s[good] += 5; t[good] += 5; G.setReserve(s, 0.5);
    G.cancelContract(s);
    near(s[good], t[good]);
    assert.deepEqual(s.contracts, G.newState(0).contracts);
  }
});

test('random play never creates goods, negative stocks or extra money', () => {
  let x = 7; const rnd = n => (x = (x * 1103515245 + 12345) % 2147483648) % n;
  for (let run = 0; run < 20; run++) {
    const s = factory(1 + rnd(30), 1 + rnd(12), 1 + rnd(12)), price = G.steelPrice(s);
    let mined = 0, delivered = { ore: 0, steel: 0 }, rewards = 0;
    for (let i = 0; i < 1500; i++) {
      const what = rnd(12), dt = 0.1 + rnd(30) / 10;
      if (what === 0) G.acceptContract(s, G.CONTRACT_GOODS[rnd(2)], G.CONTRACT_SIZES[rnd(3)]);
      else if (what === 1) G.setReserve(s, G.RESERVE_SHARES[rnd(3)]);
      else if (what === 2) G.deliver(s);
      else if (what === 3) { const a = s.contracts.active; if (G.completeContract(s)) { delivered[a.good] += a.need; rewards += a.reward; } }
      else if (what === 4 && rnd(5) === 0) G.cancelContract(s);
      else { mined += G.rate(s, 'mine') * dt; G.step(s, dt); }
      const c = s.contracts, a = c.active;
      assert.ok(s.ore >= 0 && s.steel >= 0 && s.money >= 0 && c.held >= 0);
      assert.ok(a || c.held === 0);
      const inContract = good => a && a.good === good ? c.held + a.delivered : 0;
      const sold = (s.totalEarned - rewards) / price;
      near(s.ore + inContract('ore') + delivered.ore + 2 * (s.steel + inContract('steel') + delivered.steel + sold), mined, 1e-6);
    }
    assert.equal(G.isDamaged(G.serialize(s)), false);
    G.updateCompany(s);   // single steps do not check the company; loading does
    assert.deepEqual(round(s), s);
  }
});

test('ranks: 10, 20, 30 ... points, 1 % each, at most 10 %', () => {
  const s = factory(2, 1, 1), at = p => { s.contracts.points = p; const r = G.contractRank(s); return [r.rank, r.next - r.points, r.bonus]; };
  assert.deepEqual(at(0), [0, 10, 0]); assert.deepEqual(at(9), [0, 1, 0]); assert.deepEqual(at(10), [1, 20, 0.01]);
  assert.deepEqual(at(30), [2, 30, 0.02]); assert.deepEqual(at(550), [10, 110, 0.1]); assert.equal(at(5000)[2], 0.1);
  assert.equal(G.contractOffer(s, 'steel', 'small').reward, Math.round(504 * 1.1));
});

test('offline respects reservations and never delivers or pays by itself', () => {
  const hour = 3600 * 1000, s = factory(2, 1, 1), plain = factory(2, 1, 1);
  G.acceptContract(s, 'steel', 'small'); G.setReserve(s, 0.5);
  G.applyOffline(s, hour); G.applyOffline(plain, hour);
  near(s.contracts.held, 120);
  assert.equal(s.contracts.active.delivered, 0); assert.equal(s.contracts.completed, 0);
  near(plain.money - s.money, 480, 1e-6);   // exactly the 120 held steel were not sold
  const active = factory(2, 1, 1); G.acceptContract(active, 'steel', 'small'); G.setReserve(active, 0.5);
  for (let i = 0; i < 18000; i++) G.step(active, 0.2);
  near(active.money, s.money, 1e-3);
  assert.equal(G.applyOffline(s, 25 * hour).countedSeconds, 4 * 3600, 'limits are unchanged');
});

test('v0.5 saves load with everything and without a contract', () => {
  const text = '{"version":3,"money":5e6,"ore":12.5,"steel":7,"totalEarned":9e6,"machines":{"mine":{"count":30,"level":3},"smelter":{"count":21,"level":3},"depot":{"count":22,"level":2}},"research":["R00","R01","R02","R03","R04","R05"],"lastSeen":5000}';
  const raw = JSON.parse(text), s = G.deserialize(text, 5000);
  ['money', 'ore', 'steel', 'totalEarned', 'machines', 'research', 'lastSeen'].forEach(k => assert.deepEqual(s[k], raw[k]));
  assert.equal(s.version, G.SAVE_VERSION); assert.deepEqual(s.contracts, G.newState(0).contracts);
  assert.equal(G.isDamaged(text), false);
  assert.equal(G.applyOffline(s, 5000 + 24 * 3600 * 1000).countedSeconds, 6 * 3600, 'no extra 8 hours for v0.5 saves');
});

test('contract state survives saving; damaged contracts are dropped and reported', () => {
  const s = factory(2, 1, 1); s.steel = 30; G.acceptContract(s, 'steel', 'medium'); G.deliver(s); G.setReserve(s, 0.5); G.simulate(s, 10);
  assert.deepEqual(round(s), s);
  const bad = change => { const raw = JSON.parse(G.serialize(s)); change(raw.contracts, raw); const t = JSON.stringify(raw); assert.equal(G.isDamaged(t), true); return G.deserialize(t, 0); };
  [c => { c.active.delivered = 1e9; }, c => { c.held = 1e9; }, c => { c.active.reward = null; }, c => { c.active.good = 'gold'; }, c => { c.reserve = 3; }, c => { c.active = null; }, c => { c.points = -1; }, (c, raw) => { delete raw.contracts; }]
    .forEach(change => { const t = bad(change); assert.deepEqual(t.contracts, G.newState(0).contracts); assert.equal(t.money, s.money); });
});

test('very large numbers stay finite', () => {
  const s = factory(1e6, 1e6, 1e6); G.MACHINE_IDS.forEach(id => { s.machines[id].level = 1000; }); s.money = 1e299; s.contracts.points = 1e15;
  for (const good of G.CONTRACT_GOODS) for (const size of G.CONTRACT_SIZES) {
    assert.equal(G.acceptContract(s, good, size), true);
    const a = s.contracts.active; assert.ok(Number.isFinite(a.need) && Number.isFinite(a.reward), good + size);
    G.setReserve(s, 1); G.applyOffline(s, s.lastSeen + 3600 * 1000);
    assert.equal(G.isDamaged(G.serialize(s)), false);
    G.deliver(s); assert.equal(G.completeContract(s), true); assert.ok(Number.isFinite(s.money));
  }
});
