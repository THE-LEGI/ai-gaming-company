// Endless Factory - game rules. No DOM access here, so the same file runs in the app and in the tests.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSION = '0.5';               // game version; the Android build and the release tag read it from this line
  var SAVE_VERSION = 3;               // 1 = v0.1/v0.2 (no research), 2 = v0.3/v0.4 (R00-R04), 3 = R00-R09; all are read
  var OFFLINE_START_HOURS = 2;        // offline production counts for at most this long; research raises it
  var OLD_OFFLINE_HOURS = 8;          // limit up to v0.4, still granted for the absence that ends with the update
  var MAX_NUMBER = 1e300;             // money and stocks stop here, so they never become "infinite"
  var ORE_PER_STEEL = 2;              // the smelter turns 2 ore into 1 steel
  var STEEL_PRICE = 4;                // money for 1 sold steel (research adds to it)
  var UPGRADE_FACTOR = 2;             // each upgrade level doubles the speed of that machine type

  // baseRate: units per second of one machine at level 0 (mine: ore, smelter: steel made, depot: steel sold).
  var MACHINES = {
    mine:    { baseRate: 1, baseCost: 10, costGrowth: 1.20, upgradeBase: 300, upgradeGrowth: 4 },
    smelter: { baseRate: 1, baseCost: 40, costGrowth: 1.20, upgradeBase: 800, upgradeGrowth: 4 },
    depot:   { baseRate: 1, baseCost: 60, costGrowth: 1.20, upgradeBase: 1200, upgradeGrowth: 4 }
  };
  var MACHINE_IDS = ['mine', 'smelter', 'depot'];

  // Research: bought once, kept for good. "speed" multiplies the automatic throughput of the named machine
  // types, "steelBonus" adds to the money per sold steel, "offlineHours" raises the offline limit.
  // Mining by hand is never changed by research. "stage" only groups the list on the screen.
  var RESEARCH = {
    R00: { stage: 1, cost: 1500,     requires: [], offlineHours: 4 },
    R01: { stage: 1, cost: 2500,     requires: ['R00'], speed: { mine: 1.5 } },
    R02: { stage: 1, cost: 10000,    requires: ['R00'], speed: { smelter: 1.5 } },
    R03: { stage: 1, cost: 20000,    requires: ['R00'], steelBonus: 1 },
    R04: { stage: 1, cost: 600000,   requires: ['R01', 'R02', 'R03'], speed: { mine: 1.2, smelter: 1.2, depot: 1.2 }, offlineHours: 6 },
    R05: { stage: 2, cost: 1000000,  requires: ['R04'], speed: { mine: 1.2 } },
    R06: { stage: 2, cost: 1500000,  requires: ['R04'], speed: { smelter: 1.2 } },
    R07: { stage: 2, cost: 1500000,  requires: ['R04'], speed: { depot: 1.2 } },
    R08: { stage: 3, cost: 6000000,  requires: ['R05', 'R06', 'R07'], steelBonus: 1 },
    R09: { stage: 3, cost: 12000000, requires: ['R08'], speed: { mine: 1.2, smelter: 1.2, depot: 1.2 }, offlineHours: 8 }
  };
  var RESEARCH_IDS = Object.keys(RESEARCH);

  function newState(now) {
    return {
      version: SAVE_VERSION,
      money: 0, ore: 0, steel: 0, totalEarned: 0,
      machines: {
        mine: { count: 1, level: 0 },
        smelter: { count: 1, level: 0 },
        depot: { count: 1, level: 0 }
      },
      research: [],
      lastSeen: now
    };
  }

  function hasResearch(state, id) { return state.research.indexOf(id) !== -1; }

  // All research bonuses for one machine type, multiplied together (R01 and R04: 1.5 * 1.2 = 1.8).
  function researchSpeed(state, id) {
    var factor = 1;
    RESEARCH_IDS.forEach(function (r) {
      var speed = RESEARCH[r].speed;
      if (speed && speed[id] && hasResearch(state, r)) factor *= speed[id];
    });
    return factor;
  }

  function steelPrice(state) {
    var price = STEEL_PRICE;
    RESEARCH_IDS.forEach(function (r) {
      if (RESEARCH[r].steelBonus && hasResearch(state, r)) price += RESEARCH[r].steelBonus;
    });
    return price;
  }

  // How long the factory works without the player, in seconds.
  function offlineCap(state) {
    var hours = OFFLINE_START_HOURS;
    RESEARCH_IDS.forEach(function (r) {
      if (RESEARCH[r].offlineHours && hasResearch(state, r)) hours = Math.max(hours, RESEARCH[r].offlineHours);
    });
    return hours * 3600;
  }

  function rate(state, id) {
    var m = state.machines[id];
    return m.count * MACHINES[id].baseRate * Math.pow(UPGRADE_FACTOR, m.level) * researchSpeed(state, id);
  }

  // 'done', 'locked' (a prerequisite is missing), 'poor' (not enough money) or 'available'.
  function researchStatus(state, id) {
    if (hasResearch(state, id)) return 'done';
    var open = RESEARCH[id].requires.every(function (r) { return hasResearch(state, r); });
    if (!open) return 'locked';
    return state.money >= RESEARCH[id].cost ? 'available' : 'poor';
  }

  // Buys a research once. Takes no money unless the purchase really happens.
  function buyResearch(state, id) {
    if (!RESEARCH[id] || researchStatus(state, id) !== 'available') return false;
    state.money -= RESEARCH[id].cost;
    state.research.push(id);
    return true;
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
    var earned = sold * steelPrice(state);
    state.money = Math.min(MAX_NUMBER, state.money + earned);
    state.totalEarned = Math.min(MAX_NUMBER, state.totalEarned + earned);
    state.ore = Math.min(MAX_NUMBER, state.ore);
    state.steel = Math.min(MAX_NUMBER, state.steel);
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
    // Research bought before leaving counts. A save from an older version gets its old limit one last time.
    var cap = state.fromOldVersion ? OLD_OFFLINE_HOURS * 3600 : offlineCap(state);
    delete state.fromOldVersion;
    var counted = Math.min(away, cap);
    var before = state.money;
    simulate(state, counted);
    state.lastSeen = now;
    return { awaySeconds: away, countedSeconds: counted, earned: state.money - before, capped: away > cap, capSeconds: cap };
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
      moneyPerSecond: steelSold * steelPrice(state),
      smelterWaits: steelMade < steelCapacity - 1e-9,  // not enough ore
      depotWaits: steelSold < sellCapacity - 1e-9,      // not enough steel
      steelPilesUp: steelMade > sellCapacity + 1e-9     // depot too slow
    };
  }

  // True when deserialize has to replace a damaged value. The caller then keeps a copy of the original text.
  function isDamaged(text) {
    var raw;
    try { raw = JSON.parse(text); } catch (e) { return true; }
    var bad = function (v) { return typeof v !== 'number' || !isFinite(v) || v < 0; };
    if (!raw || !raw.machines || bad(raw.money) || bad(raw.ore) || bad(raw.steel)) return true;
    if (raw.version > 1 && !Array.isArray(raw.research)) return true;
    return MACHINE_IDS.some(function (id) { var m = raw.machines[id]; return !m || bad(m.count) || m.count < 1 || bad(m.level); });
  }

  function serialize(state) { return JSON.stringify(state); }

  function num(v, fallback) { return typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(v, MAX_NUMBER) : fallback; }

  // Reads a save. Returns null when the text is not a usable save, so the caller starts a new game.
  function deserialize(text, now) {
    var raw;
    try { raw = JSON.parse(text); } catch (e) { return null; }
    if (!raw || typeof raw !== 'object' || [1, 2, SAVE_VERSION].indexOf(raw.version) === -1 || !raw.machines) return null;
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
    // Saves from before v0.3 have no research. Unknown, repeated or out-of-order entries are dropped,
    // so a research only counts when everything it requires is there too.
    var saved = Array.isArray(raw.research) ? raw.research : [];
    RESEARCH_IDS.forEach(function (id) {
      var open = RESEARCH[id].requires.every(function (r) { return hasResearch(state, r); });
      if (saved.indexOf(id) !== -1 && open) state.research.push(id);
    });
    // A clock set back must not hand out production: a save from the future counts as "just now".
    state.lastSeen = Math.min(num(raw.lastSeen, now), now);
    if (raw.version < SAVE_VERSION) state.fromOldVersion = true;   // used up by applyOffline, never saved
    return state;
  }

  return {
    VERSION: VERSION, SAVE_VERSION: SAVE_VERSION, ORE_PER_STEEL: ORE_PER_STEEL,
    STEEL_PRICE: STEEL_PRICE, MACHINES: MACHINES, MACHINE_IDS: MACHINE_IDS, RESEARCH: RESEARCH, RESEARCH_IDS: RESEARCH_IDS,
    hasResearch: hasResearch, researchSpeed: researchSpeed, steelPrice: steelPrice, researchStatus: researchStatus, buyResearch: buyResearch,
    newState: newState, rate: rate, buyCost: buyCost, upgradeCost: upgradeCost, buy: buy, upgrade: upgrade,
    mineByHand: mineByHand, step: step, simulate: simulate, applyOffline: applyOffline, offlineCap: offlineCap, flows: flows,
    serialize: serialize, deserialize: deserialize, isDamaged: isDamaged
  };
});
