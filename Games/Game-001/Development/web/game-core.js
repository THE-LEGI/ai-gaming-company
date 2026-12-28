// Endless Factory - game rules. No DOM access here, so the same file runs in the app and in the tests.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GameCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSION = '8.1';               // game version; the Android build and the release tag read it from this line
  var SAVE_VERSION = 5;               // 1 = v0.1/v0.2, 2 = v0.3/v0.4 (R00-R04), 3 = v0.5 (R00-R09), 4 = v0.6 (contracts), 5 = with company; all are read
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

  // Contracts: optional deliveries for money. One at a time, no deadline. Size and reward follow from the
  // factory at the moment of accepting and then stay fixed.
  //   need   = seconds * step, where step is the production per second of that good, rounded down to a power of 1.25
  //   reward = need * usual value * balance * factor * (1 + rank bonus)
  // The usual value of 1 steel is its selling price, of 1 ore half of that (2 ore make 1 steel).
  // balance = what the whole chain carries / what is made of that good. It is 1 in a balanced factory and keeps
  // players from leaving out depots or smelters and living on contracts alone.
  var CONTRACTS = {
    requires: 'R00',
    levelStep: 1.25,
    sizes: {
      small:  { seconds: 120, points: 1, factor: { ore: 0.80, steel: 1.05 } },
      medium: { seconds: 300, points: 3, factor: { ore: 0.90, steel: 1.15 } },
      large:  { seconds: 600, points: 6, factor: { ore: 1.00, steel: 1.30 } }
    },
    pointsPerRank: 10,      // rank n -> n + 1 takes 10 * (n + 1) points
    bonusPerRank: 0.01,     // each rank adds 1 % to rewards ...
    maxRankBonus: 0.10      // ... up to 10 %; ranks themselves go on
  };
  var CONTRACT_SIZES = Object.keys(CONTRACTS.sizes);
  var CONTRACT_GOODS = ['ore', 'steel'];
  var RESERVE_SHARES = [0, 0.5, 1];

  function noContracts() { return { active: null, reserve: 0, held: 0, points: 0, completed: 0 }; }

  // Company stages: earned for good, one after the other, free of charge. Contracts are never needed.
  // earned = money earned in total, each = machines of every type, flow = steel per second the whole chain can carry.
  var COMPANY = [
    { id: 'C01', needs: {} },
    { id: 'C02', needs: { earned: 50000, each: 10, flow: 50 } },
    { id: 'C03', needs: { earned: 150e6, each: 45, flow: 25000, research: 5 } },
    { id: 'C04', needs: { earned: 15e9, each: 75, flow: 400000, research: 10 } }
  ];
  // Achievements: earned for good, no bonus. "steelMade" is counted since v0.7 only.
  var ACHIEVEMENTS = [
    { id: 'F1', group: 'finance',    measure: 'earned',    goal: 10000 },
    { id: 'F2', group: 'finance',    measure: 'earned',    goal: 100e6 },
    { id: 'F3', group: 'finance',    measure: 'earned',    goal: 10e9 },
    { id: 'P1', group: 'production', measure: 'machines',  goal: 100 },
    { id: 'P2', group: 'production', measure: 'flow',      goal: 1000 },
    { id: 'P3', group: 'production', measure: 'steelMade', goal: 1e9 },
    { id: 'R1', group: 'research',   measure: 'research',  goal: 1 },
    { id: 'R2', group: 'research',   measure: 'research',  goal: 5 },
    { id: 'R3', group: 'research',   measure: 'research',  goal: 10 },
    { id: 'K1', group: 'contracts',  measure: 'contracts', goal: 1 },
    { id: 'K2', group: 'contracts',  measure: 'contracts', goal: 25 },
    { id: 'K3', group: 'contracts',  measure: 'rank',      goal: 5 }
  ];

  // stage: index in COMPANY; seen: the highest stage whose message the player has closed.
  function newCompany() { return { stage: 0, seen: 0, achievements: [], steelMade: 0 }; }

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
      contracts: noContracts(),
      company: newCompany(),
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
    updateCompany(state);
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
    updateCompany(state);
    return true;
  }

  function upgrade(state, id) {
    if (!MACHINES[id]) return false;
    var cost = upgradeCost(state, id);
    if (state.money < cost) return false;
    state.money -= cost;
    state.machines[id].level += 1;
    updateCompany(state);
    return true;
  }

  function mineByHand(state) { state.ore += 1; }

  // ---------- contracts ----------
  function contractsOpen(state) { return hasResearch(state, CONTRACTS.requires); }

  function contractRank(state) {
    var rank = 0, left = state.contracts.points;
    while (left >= CONTRACTS.pointsPerRank * (rank + 1) && rank < 1e5) { left -= CONTRACTS.pointsPerRank * (rank + 1); rank += 1; }
    return { rank: rank, points: left, next: CONTRACTS.pointsPerRank * (rank + 1), bonus: Math.min(CONTRACTS.maxRankBonus, rank * CONTRACTS.bonusPerRank) };
  }

  // Two leading digits, so 1.234 becomes 1.200.
  function roundNice(n) {
    var unit = Math.pow(10, Math.max(0, Math.floor(Math.log(n) / Math.LN10 + 1e-9) - 1));
    return Math.max(1, Math.round(n / unit) * unit);
  }

  // Steel per second the whole chain can carry, from mine to depot.
  function chainFlow(state) { return Math.min(rate(state, 'mine') / ORE_PER_STEEL, rate(state, 'smelter'), rate(state, 'depot')); }

  // Units of this good made per second, counted in steel (2 ore = 1 steel).
  function production(state, good) {
    var ore = rate(state, 'mine') / ORE_PER_STEEL;
    return good === 'ore' ? ore : Math.min(ore, rate(state, 'smelter'));
  }

  function contractOffer(state, good, size) {
    var def = CONTRACTS.sizes[size], made = production(state, good);
    var level = Math.floor(Math.log(made) / Math.log(CONTRACTS.levelStep) + 1e-9);
    var need = roundNice(Math.min(1e250, def.seconds * Math.pow(CONTRACTS.levelStep, level) * (good === 'ore' ? ORE_PER_STEEL : 1)));
    var usual = need * steelPrice(state) / (good === 'ore' ? ORE_PER_STEEL : 1);
    var reward = Math.max(1, Math.round(usual * (chainFlow(state) / made) * def.factor[good] * (1 + contractRank(state).bonus)));
    return { good: good, size: size, need: need, reward: reward, usual: Math.round(usual), points: def.points };
  }

  function acceptContract(state, good, size) {
    if (!contractsOpen(state) || state.contracts.active || CONTRACT_GOODS.indexOf(good) === -1 || CONTRACT_SIZES.indexOf(size) === -1) return false;
    var o = contractOffer(state, good, size);
    state.contracts.active = { good: o.good, size: o.size, need: o.need, reward: o.reward, delivered: 0 };
    return true;
  }

  // What is still missing and not reserved yet.
  function reserveRoom(state) {
    var c = state.contracts, a = c.active;
    return a ? Math.max(0, a.need - a.delivered - c.held) : 0;
  }

  // share: 0 (nothing), 0.5 or 1. First the stock is reserved, then this share of everything newly made,
  // until the contract is covered. 0 gives everything reserved back to the stock.
  function setReserve(state, share) {
    var c = state.contracts;
    if (!c.active || RESERVE_SHARES.indexOf(share) === -1) return false;
    c.reserve = share;
    if (share === 0) { state[c.active.good] += c.held; c.held = 0; }
    else { var take = Math.min(state[c.active.good], reserveRoom(state)); state[c.active.good] -= take; c.held += take; }
    return true;
  }

  function contractAvailable(state) {
    var c = state.contracts;
    return c.active ? c.held + state[c.active.good] : 0;
  }

  function contractDone(state) { var a = state.contracts.active; return !!a && a.delivered >= a.need; }

  // Hands over what is there, reserved goods first. Returns the delivered amount.
  function deliver(state) {
    var c = state.contracts, a = c.active;
    if (!a) return 0;
    var missing = a.need - a.delivered, amount = Math.min(missing, contractAvailable(state));
    if (!(amount > 0)) return 0;
    var fromHeld = Math.min(c.held, amount);
    c.held -= fromHeld;
    state[a.good] = Math.max(0, state[a.good] - (amount - fromHeld));
    // The last delivery sets the exact amount, so rounding can never leave a tiny rest.
    a.delivered = amount === missing ? a.need : a.delivered + amount;
    if (a.delivered >= a.need) { state[a.good] += c.held; c.held = 0; c.reserve = 0; }
    return amount;
  }

  // Pays once: the contract is gone in the same moment.
  function completeContract(state) {
    if (!contractDone(state)) return false;
    var c = state.contracts, a = c.active;
    c.active = null; c.held = 0; c.reserve = 0;
    c.points += CONTRACTS.sizes[a.size].points;
    c.completed += 1;
    state.money = Math.min(MAX_NUMBER, state.money + a.reward);
    state.totalEarned = Math.min(MAX_NUMBER, state.totalEarned + a.reward);
    updateCompany(state);
    return true;
  }

  // Everything delivered or reserved comes back.
  function cancelContract(state) {
    var c = state.contracts, a = c.active;
    if (!a) return false;
    state[a.good] += c.held + a.delivered;
    c.active = null; c.held = 0; c.reserve = 0;
    return true;
  }

  // Moves the reserved share of newly made goods out of reach of smelter and depot. Returns what is left.
  function holdBack(state, good, made) {
    var c = state.contracts;
    if (!c.active || c.active.good !== good || !c.reserve) return made;
    var take = Math.min(made * c.reserve, reserveRoom(state));
    c.held += take;
    return made - take;
  }

  // ---------- company ----------
  function measure(state, what) {
    var counts = MACHINE_IDS.map(function (id) { return state.machines[id].count; });
    switch (what) {
      case 'earned': return state.totalEarned;
      case 'each': return Math.min.apply(null, counts);
      case 'machines': return counts.reduce(function (a, b) { return a + b; }, 0);
      case 'flow': return chainFlow(state);
      case 'research': return state.research.length;
      case 'steelMade': return state.company.steelMade;
      case 'contracts': return state.contracts.completed;
      case 'rank': return contractRank(state).rank;
    }
  }

  // What the next stage asks for: [{ measure, goal, now, done }], or null at the highest stage.
  function stageNeeds(state) {
    var next = COMPANY[state.company.stage + 1];
    return next ? Object.keys(next.needs).map(function (what) {
      var now = measure(state, what), goal = next.needs[what];
      return { measure: what, goal: goal, now: now, done: now >= goal };
    }) : null;
  }

  // Grants what has been reached. Nothing is ever taken away again.
  function updateCompany(state) {
    var c = state.company, needs;
    while ((needs = stageNeeds(state)) && needs.every(function (n) { return n.done; })) c.stage += 1;
    ACHIEVEMENTS.forEach(function (a) {
      if (c.achievements.indexOf(a.id) === -1 && measure(state, a.measure) >= a.goal) c.achievements.push(a.id);
    });
    var order = ACHIEVEMENTS.map(function (a) { return a.id; });
    c.achievements.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
  }

  // The player closed the message about the reached stage; it does not come again.
  function stageSeen(state) { state.company.seen = state.company.stage; }

  // One production step of dt seconds: mine -> smelter -> depot.
  function step(state, dt) {
    if (!(dt > 0)) return;
    state.ore += holdBack(state, 'ore', rate(state, 'mine') * dt);
    var oreUsed = Math.min(state.ore, rate(state, 'smelter') * ORE_PER_STEEL * dt);
    state.ore -= oreUsed;
    state.steel += holdBack(state, 'steel', oreUsed / ORE_PER_STEEL);
    state.company.steelMade = Math.min(MAX_NUMBER, state.company.steelMade + oreUsed / ORE_PER_STEEL);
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
    updateCompany(state);   // everything measured only ever grows, so once at the end is enough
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
    // Goods held back for a contract do not flow on.
    var c = state.contracts, held = function (good) { return c.active && c.active.good === good && reserveRoom(state) > 0 ? c.reserve : 0; };
    var steelMade = state.ore > 0.5 ? steelCapacity : Math.min(steelCapacity, oreMade * (1 - held('ore')) / ORE_PER_STEEL);
    var steelLeft = steelMade * (1 - held('steel'));
    var steelSold = state.steel > 0.5 ? sellCapacity : Math.min(sellCapacity, steelLeft);
    return {
      oreMade: oreMade, steelMade: steelMade, steelSold: steelSold,
      moneyPerSecond: steelSold * steelPrice(state),
      smelterWaits: steelMade < steelCapacity - 1e-9,  // not enough ore
      depotWaits: steelSold < sellCapacity - 1e-9,      // not enough steel
      steelPilesUp: steelLeft > sellCapacity + 1e-9     // depot too slow
    };
  }

  // For the display only. The machine types that hold the whole chain back; empty when all three keep pace.
  function bottleneck(state) {
    var can = { mine: rate(state, 'mine') / ORE_PER_STEEL, smelter: rate(state, 'smelter'), depot: rate(state, 'depot') };
    var least = Math.min(can.mine, can.smelter, can.depot), most = Math.max(can.mine, can.smelter, can.depot);
    return most <= least * (1 + 1e-9) ? [] : MACHINE_IDS.filter(function (id) { return can[id] <= least * (1 + 1e-9); });
  }

  // For the display only. Everything the player owns of a good: stock, reserved, and what lies in the open contract.
  // Goods for a contract count until it is completed, because cancelling gives them back.
  function owned(state, good) {
    var c = state.contracts, mine = c.active && c.active.good === good;
    var set = mine ? c.held + c.active.delivered : 0;
    return { total: state[good] + set, inContract: set };
  }

  // True when deserialize has to replace a damaged value. The caller then keeps a copy of the original text.
  function isDamaged(text) {
    var raw;
    try { raw = JSON.parse(text); } catch (e) { return true; }
    var bad = function (v) { return typeof v !== 'number' || !isFinite(v) || v < 0; };
    if (!raw || !raw.machines || bad(raw.money) || bad(raw.ore) || bad(raw.steel)) return true;
    if (raw.version > 1 && !Array.isArray(raw.research)) return true;
    if (raw.version > 3 && !goodContracts(raw.contracts)) return true;
    if (raw.version > 4 && !goodCompany(raw.company)) return true;
    return MACHINE_IDS.some(function (id) { var m = raw.machines[id]; return !m || bad(m.count) || m.count < 1 || bad(m.level); });
  }

  function serialize(state) { return JSON.stringify(state); }

  function num(v, fallback) { return typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(v, MAX_NUMBER) : fallback; }

  // A contract is only taken over when every value fits; a half-read contract could pay too much.
  function goodContracts(c) {
    var ok = function (v) { return typeof v === 'number' && isFinite(v) && v >= 0 && v <= MAX_NUMBER; };
    if (!c || !ok(c.points) || !ok(c.completed) || !ok(c.held) || RESERVE_SHARES.indexOf(c.reserve) === -1) return false;
    var a = c.active;
    if (a === null) return c.held === 0 && c.reserve === 0;
    return !!a && CONTRACT_GOODS.indexOf(a.good) !== -1 && CONTRACT_SIZES.indexOf(a.size) !== -1 && ok(a.need) && a.need >= 1 && ok(a.reward) &&
      ok(a.delivered) && a.delivered <= a.need && c.held <= (a.need - a.delivered) * (1 + 1e-9);
  }

  function goodCompany(c) {
    var stage = function (v) { return typeof v === 'number' && v % 1 === 0 && v >= 0 && v < COMPANY.length; };
    return !!c && stage(c.stage) && stage(c.seen) && c.seen <= c.stage && Array.isArray(c.achievements) &&
      typeof c.steelMade === 'number' && isFinite(c.steelMade) && c.steelMade >= 0;
  }

  // Reads a save. Returns null when the text is not a usable save, so the caller starts a new game.
  function deserialize(text, now) {
    var raw;
    try { raw = JSON.parse(text); } catch (e) { return null; }
    if (!raw || typeof raw !== 'object' || [1, 2, 3, 4, SAVE_VERSION].indexOf(raw.version) === -1 || !raw.machines) return null;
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
    if (goodContracts(raw.contracts)) state.contracts = JSON.parse(JSON.stringify(raw.contracts));
    if (goodCompany(raw.company)) {
      state.company = { stage: raw.company.stage, seen: raw.company.seen, steelMade: num(raw.company.steelMade, 0),
        achievements: ACHIEVEMENTS.map(function (a) { return a.id; }).filter(function (id) { return raw.company.achievements.indexOf(id) !== -1; }) };
    }
    updateCompany(state);   // older saves get what their numbers prove
    // A clock set back must not hand out production: a save from the future counts as "just now".
    state.lastSeen = Math.min(num(raw.lastSeen, now), now);
    if (raw.version < 3) state.fromOldVersion = true;   // used up by applyOffline, never saved
    return state;
  }

  return {
    VERSION: VERSION, SAVE_VERSION: SAVE_VERSION, ORE_PER_STEEL: ORE_PER_STEEL,
    STEEL_PRICE: STEEL_PRICE, MACHINES: MACHINES, MACHINE_IDS: MACHINE_IDS, RESEARCH: RESEARCH, RESEARCH_IDS: RESEARCH_IDS,
    hasResearch: hasResearch, researchSpeed: researchSpeed, steelPrice: steelPrice, researchStatus: researchStatus, buyResearch: buyResearch,
    CONTRACTS: CONTRACTS, CONTRACT_SIZES: CONTRACT_SIZES, CONTRACT_GOODS: CONTRACT_GOODS, RESERVE_SHARES: RESERVE_SHARES,
    contractsOpen: contractsOpen, contractRank: contractRank, contractOffer: contractOffer, acceptContract: acceptContract, setReserve: setReserve,
    contractAvailable: contractAvailable, contractDone: contractDone, deliver: deliver, completeContract: completeContract, cancelContract: cancelContract,
    COMPANY: COMPANY, ACHIEVEMENTS: ACHIEVEMENTS, measure: measure, stageNeeds: stageNeeds, updateCompany: updateCompany, stageSeen: stageSeen,
    bottleneck: bottleneck, owned: owned,
    newState: newState, rate: rate, buyCost: buyCost, upgradeCost: upgradeCost, buy: buy, upgrade: upgrade,
    mineByHand: mineByHand, step: step, simulate: simulate, applyOffline: applyOffline, offlineCap: offlineCap, flows: flows,
    serialize: serialize, deserialize: deserialize, isDamaged: isDamaged
  };
});
