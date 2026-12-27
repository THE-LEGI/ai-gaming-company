// Endless Factory - game rules. No DOM access here, so the same file runs in the app and in the tests.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSION = '0.2';               // game version; the Android build and the release tag read it from this line
  var SAVE_VERSION = 1;
  var OFFLINE_CAP_SECONDS = 8 * 3600; // offline production counts for at most 8 hours
  var ORE_PER_STEEL = 2;              // the smelter turns 2 ore into 1 steel
  var STEEL_PRICE = 4;                // money for 1 sold steel
  var UPGRADE_FACTOR = 2;             // each upgrade level doubles the speed of that machine type

  // baseRate: units per second of one machine at level 0 (mine: ore, smelter: steel made, depot: steel sold).
  var MACHINES = {
    mine:    { baseRate: 1, baseCost: 10, costGrowth: 1.15, upgradeBase: 150, upgradeGrowth: 5 },
    smelter: { baseRate: 1, baseCost: 40, costGrowth: 1.15, upgradeBase: 400, upgradeGrowth: 5 },
    depot:   { baseRate: 1, baseCost: 60, costGrowth: 1.15, upgradeBase: 600, upgradeGrowth: 5 }
  };
  var MACHINE_IDS = ['mine', 'smelter', 'depot'];

  function newState(now) {
    return {
      version: SAVE_VERSION,
      money: 0, ore: 0, steel: 0, totalEarned: 0,
      machines: {
        mine: { count: 1, level: 0 },
        smelter: { count: 1, level: 0 },
        depot: { count: 1, level: 0 }
      },
      lastSeen: now
    };
  }

  function rate(state, id) {
    var m = state.machines[id];
    return m.count * MACHINES[id].baseRate * Math.pow(UPGRADE_FACTOR, m.level);
  }

  function buyCost(state, id) {
    var d = MACHINES[id];
    return Math.ceil(d.baseCost * Math.pow(d.costGrowth, state.machines[id].count));
  }

  function upgradeCost(state, id) {
    var d = MACHINES[id];
    return Math.ceil(d.upgradeBase * Math.pow(d.upgradeGrowth, state.machines[id].level));
  }

  function buy(state, id) {
    if (!MACHINES[id]) return false;
    var cost = buyCost(state, id);
    if (state.money < cost) return false;
    state.money -= cost;
    state.machines[id].count += 1;
    return true;
  }

  function upgrade(state, id) {
    if (!MACHINES[id]) return false;
    var cost = upgradeCost(state, id);
    if (state.money < cost) return false;
    state.money -= cost;
    state.machines[id].level += 1;
    return true;
  }

  function mineByHand(state) { state.ore += 1; }

  // One production step of dt seconds: mine -> smelter -> depot.
  function step(state, dt) {
    if (!(dt > 0)) return;
    state.ore += rate(state, 'mine') * dt;
    var oreUsed = Math.min(state.ore, rate(state, 'smelter') * ORE_PER_STEEL * dt);
    state.ore -= oreUsed;
    state.steel += oreUsed / ORE_PER_STEEL;
    var sold = Math.min(state.steel, rate(state, 'depot') * dt);
    state.steel -= sold;
    var earned = sold * STEEL_PRICE;
    state.money += earned;
    state.totalEarned += earned;
  }

  // Runs a longer time span in steps of at most one second, so stocks fill and empty correctly.
  function simulate(state, seconds) {
    var left = seconds;
    while (left > 0) {
      var dt = Math.min(1, left);
      step(state, dt);
      left -= dt;
    }
  }

  // Credits the production since state.lastSeen. Returns what happened, for the welcome-back message.
  function applyOffline(state, now) {
    var away = Math.max(0, (now - state.lastSeen) / 1000);
    var counted = Math.min(away, OFFLINE_CAP_SECONDS);
    var before = state.money;
    simulate(state, counted);
    state.lastSeen = now;
    return { awaySeconds: away, countedSeconds: counted, earned: state.money - before, capped: away > OFFLINE_CAP_SECONDS };
  }

  // What currently flows per second, and where the chain is held up.
  function flows(state) {
    var oreMade = rate(state, 'mine');
    var steelCapacity = rate(state, 'smelter');
    var sellCapacity = rate(state, 'depot');
    var steelMade = state.ore > 0.5 ? steelCapacity : Math.min(steelCapacity, oreMade / ORE_PER_STEEL);
    var steelSold = state.steel > 0.5 ? sellCapacity : Math.min(sellCapacity, steelMade);
    return {
      oreMade: oreMade, steelMade: steelMade, steelSold: steelSold,
      moneyPerSecond: steelSold * STEEL_PRICE,
      smelterWaits: steelMade < steelCapacity - 1e-9,  // not enough ore
      depotWaits: steelSold < sellCapacity - 1e-9,      // not enough steel
      steelPilesUp: steelMade > sellCapacity + 1e-9     // depot too slow
    };
  }

  function serialize(state) { return JSON.stringify(state); }

  function num(v, fallback) { return typeof v === 'number' && isFinite(v) && v >= 0 ? v : fallback; }

  // Reads a save. Returns null when the text is not a usable save, so the caller starts a new game.
  function deserialize(text, now) {
    var raw;
    try { raw = JSON.parse(text); } catch (e) { return null; }
    if (!raw || typeof raw !== 'object' || raw.version !== SAVE_VERSION || !raw.machines) return null;
    var state = newState(now);
    state.money = num(raw.money, 0);
    state.ore = num(raw.ore, 0);
    state.steel = num(raw.steel, 0);
    state.totalEarned = num(raw.totalEarned, 0);
    MACHINE_IDS.forEach(function (id) {
      var m = raw.machines[id] || {};
      state.machines[id].count = Math.max(1, Math.floor(num(m.count, 1)));
      state.machines[id].level = Math.floor(num(m.level, 0));
    });
    // A clock set back must not hand out production: a save from the future counts as "just now".
    state.lastSeen = Math.min(num(raw.lastSeen, now), now);
    return state;
  }

  return {
    VERSION: VERSION, SAVE_VERSION: SAVE_VERSION, OFFLINE_CAP_SECONDS: OFFLINE_CAP_SECONDS, ORE_PER_STEEL: ORE_PER_STEEL,
    STEEL_PRICE: STEEL_PRICE, MACHINES: MACHINES, MACHINE_IDS: MACHINE_IDS,
    newState: newState, rate: rate, buyCost: buyCost, upgradeCost: upgradeCost, buy: buy, upgrade: upgrade,
    mineByHand: mineByHand, step: step, simulate: simulate, applyOffline: applyOffline, flows: flows,
    serialize: serialize, deserialize: deserialize
  };
});
