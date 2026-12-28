// The state of the demonstration: what the factory is doing right now. No drawing here.
// It is NOT the economy of the published game: its numbers only drive what can be seen. One visible lump of ore or one
// ingot stands for a batch of goods, however much the factory makes.
'use strict';
var VP = globalThis.VP = globalThis.VP || {};
(function () {
  const SPEED = { low: 0.5, medium: 1, high: 2.2, stopped: 0, shortage: 1, bottleneck: 1 };
  const NAMES = ['mine', 'furnace', 'depot'];
  const GAP = 0.085;   // least distance between two batches on the belt (belt length = 1)

  function Sim(seed) {
    this.rand = VP.rng(seed || 7);
    this.t = 0; this.n = 0; this.held = { mine: 0, furnace: 0, depot: 0 };
    this.levels = { mine: 1, furnace: 1, depot: 1 };
    this.mode = 'medium'; this.trucks = true;
    this.act = { mine: 0, furnace: 0, depot: 0 };       // how much each machine is running, 0 to 1: it starts up and winds down
    this.cage = 0; this.hopper = 0; this.hopperWait = 0; // cage: 0 at the bottom ... 0.5 at the top ... 1 at the bottom again
    this.belt = []; this.beltShift = 0; this.beltRuns = false;
    this.buffer = 0; this.smelt = 0; this.pour = 0; this.fire = 0;
    this.bed = []; this.bedShift = 0; this.bedRuns = false;
    this.stock = 2; this.carry = { phase: 0, busy: false, loaded: false };
    this.truck = { state: 'away', pos: 0, load: 0, wait: 2, seed: 1 };
    this.money = 1250; this.sold = 0;
    this.build = null;                                   // a building that is being rebuilt: { name, from, to, t }
    this.events = [];
  }
  const S = Sim.prototype;
  S.stage = function (name) { return VP.stageOf(this.levels[name]); };
  S.cap = function () { return [6, 12, 20, 30, 42][this.stage('depot')]; };
  S.rate = function (name) { return 1 + this.levels[name] / 40; };
  // What the machine could do and why it is not doing it. Used for the picture and for the text in the controls.
  // What is told to the player: short waits belong to normal work, only a state that lasts is reported.
  S.shown = function (name) { const st = this.status(name); return st === 'stopped' || this.held[name] > 5 ? st : 'runs'; };
  S.status = function (name) {
    if (this.mode === 'stopped') return 'stopped';
    if (name === 'mine') return this.mode === 'shortage' ? 'empty' : this.hopper >= 4 && !this.beltRuns ? 'blocked' : 'runs';   // a full hopper is a jam only when the belt stands
    if (name === 'furnace') return this.buffer === 0 && this.smelt === 0 && !this.belt.length ? 'waits' : this.bedBlocked() && this.smelt >= 1 ? 'blocked' : 'runs';
    return this.stock >= this.cap() && !this.trucks ? 'full' : 'runs';
  };
  S.bedBlocked = function () { return this.bed.length > 0 && this.bed[0].pos >= 1 && this.stock >= this.cap(); };
  S.price = function (name) { const base = { mine: 60, furnace: 80, depot: 40 }[name], raw = base * Math.pow(1.07, this.levels[name]) * 4; const step = raw < 1000 ? 10 : raw < 10000 ? 50 : 500; return Math.round(raw / step) * step; };
  S.buy = function (name, count) {
    const before = this.stage(name);
    this.levels[name] = Math.min(99, this.levels[name] + count);
    this.setStage(name, before);
  };
  S.setLevel = function (name, level) { const before = this.stage(name); this.levels[name] = VP.clamp(Math.round(level), 1, 99); this.setStage(name, before); };
  S.setStage = function (name, before) {
    const now = this.stage(name);
    if (now !== before) { this.build = { name: name, from: before, to: now, t: 0 }; this.events.push({ type: 'build', name: name, stage: now }); }
    if (name === 'depot') this.stock = Math.min(this.stock, this.cap());
  };
  S.newBatch = function () { return { pos: 0, seed: ++this.n * 7919 + Math.floor(this.rand() * 1e6), lumps: 1 + Math.min(3, this.stage('mine') + (this.rand() < 0.4 ? 1 : 0)) }; };

  S.step = function (dt) {
    dt = Math.min(dt, 0.1);
    this.t += dt;
    for (const k in this.held) this.held[k] = this.status(k) === 'runs' ? Math.max(0, this.held[k] - dt * 2) : Math.min(8, this.held[k] + dt);
    const speed = SPEED[this.mode], on = speed > 0, ease = (name, want) => { const a = this.act[name]; this.act[name] = a + VP.clamp(want - a, -dt / 1.6, dt / 1.1); };
    if (this.build) { this.build.t += dt / 2.4; if (this.build.t >= 1) { this.events.push({ type: 'built', name: this.build.name, stage: this.build.to }); this.build = null; } }
    const building = this.build ? this.build.name : '';

    // Mine: the cage brings ore up; at the top it is tipped into the hopper. A full hopper makes the mine wait.
    const mineOn = on && this.mode !== 'shortage' && building !== 'mine' && this.hopper < 4;
    ease('mine', mineOn ? 1 : 0);
    const before = this.cage;
    this.cage = (this.cage + dt * 0.24 * speed * this.rate('mine') * this.act.mine * (this.stage('mine') >= 2 ? 0.5 : 1)) % 1;   // the larger cage brings two loads, so it may travel at half the pace
    if (before < 0.5 && this.cage >= 0.5 && mineOn) { this.hopper += 1 + (this.stage('mine') >= 2 ? 1 : 0); this.events.push({ type: 'dump' }); }

    // Belt: runs while its end is free. A batch waits at the end until the furnace takes it; then the whole belt stands.
    const head = this.belt[0], blocked = !!head && head.pos >= 1 && (this.buffer >= 2 || building === 'furnace');
    this.beltRuns = on && !blocked && building !== 'mine';
    if (this.beltRuns) {
      let d = dt * 0.2 * (0.6 + 0.4 * speed);
      if (head && head.pos + d > 1) d = Math.max(0, 1 - head.pos);   // the first batch stops exactly at the end
      this.beltShift += d;
      for (const b of this.belt) b.pos += d;
      if (head && head.pos >= 1 && this.buffer < 2) { this.belt.shift(); this.buffer++; this.events.push({ type: 'intake' }); }
      this.hopperWait -= dt;
      const last = this.belt[this.belt.length - 1];
      if (this.hopper > 0 && this.hopperWait <= 0 && (!last || last.pos > GAP * (1.2 + this.rand() * 2.5))) { this.hopper--; this.belt.push(this.newBatch()); this.hopperWait = 0.25 + this.rand() * 0.5; }
    }

    // Furnace: melts one batch after the other and casts an ingot when the start of the cooling bed is free.
    const slow = this.mode === 'bottleneck' ? 0.22 : 1, furnaceOn = on && building !== 'furnace';
    const working = furnaceOn && (this.buffer > 0 || this.smelt > 0);
    ease('furnace', working ? 1 : furnaceOn ? 0.25 : 0);
    this.fire = VP.lerp(this.fire, working ? 1 : furnaceOn ? 0.3 : 0.05, Math.min(1, dt * 1.5));
    if (furnaceOn) {
      if (this.smelt === 0 && this.buffer > 0) { this.buffer--; this.smelt = 0.0001; }
      if (this.smelt > 0 && this.smelt < 1) this.smelt = Math.min(1, this.smelt + dt * 0.42 * speed * slow * this.rate('furnace'));
      const first = this.bed[this.bed.length - 1];
      if (this.smelt >= 1 && this.pour === 0 && (!first || first.pos > 0.16)) { this.pour = 0.0001; this.events.push({ type: 'cast' }); }
      if (this.pour > 0) { this.pour += dt / 0.9 * Math.max(1, speed * this.rate('furnace') * 0.8); if (this.pour >= 1) { this.pour = 0; this.smelt = 0; this.bed.push({ pos: 0, born: this.t, seed: ++this.n * 104729 }); } }
    }

    // Cooling bed: rollers carry the ingots to the warehouse. It stands when the warehouse is full.
    const bedHead = this.bed[0], full = this.stock >= this.cap() || building === 'depot';
    this.bedRuns = on && !(bedHead && bedHead.pos >= 1 && full);
    if (this.bedRuns) {
      let d = dt * 0.11 * (0.6 + 0.4 * speed);
      if (bedHead && bedHead.pos + d > 1) d = Math.max(0, 1 - bedHead.pos);
      this.bedShift += d;
      for (const b of this.bed) b.pos += d;
      if (bedHead && bedHead.pos >= 1 && !full) { this.bed.shift(); this.stock++; }
    }

    // Yard: a vehicle comes, is loaded from the stock, leaves. Its load is sold when it leaves.
    const depotOn = on && building !== 'depot', tr = this.truck, c = this.carry;
    ease('depot', depotOn && tr.state === 'loading' && this.stock + (c.loaded ? 1 : 0) > 0 ? 1 : 0);
    if (depotOn) {
      const v = 0.6 + 0.4 * speed;
      if (tr.state === 'away') { tr.wait -= dt * v; if (tr.wait <= 0 && this.trucks) { tr.state = 'arriving'; tr.pos = 0; tr.load = 0; tr.seed = ++this.n; tr.rail = this.stage('depot') >= 3 && tr.seed % 3 === 0; } }
      else if (tr.state === 'arriving') { tr.pos += dt * 0.28 * v; if (tr.pos >= 1) { tr.pos = 1; tr.state = 'loading'; } }
      else if (tr.state === 'leaving') { tr.pos += dt * 0.3 * v * Math.min(1, 0.25 + (tr.pos - 1) * 4); if (tr.pos >= 2) { tr.state = 'away'; tr.wait = 1.5 + this.rand() * 3; } }
      else {
        const size = tr.rail ? 6 : 4;
        if (!c.busy && tr.load < size && this.stock > 0) { c.busy = true; c.phase = 0; c.loaded = false; }
        if (c.busy) {
          const before2 = c.phase;
          c.phase += dt * 0.32 * v * this.rate('depot');
          if (before2 < 0.12 && c.phase >= 0.12) { this.stock--; c.loaded = true; }
          if (before2 < 0.6 && c.phase >= 0.6) { c.loaded = false; tr.load++; }
          if (c.phase >= 1) { c.busy = false; c.phase = 0; }
        } else if (tr.load >= size || (tr.load > 0 && this.stock === 0 && this.bed.length === 0 && this.smelt === 0 && this.buffer === 0)) {
          tr.state = 'leaving'; const pay = tr.load * 25 * (1 + this.stage('depot')); this.money += pay; this.sold += tr.load; this.events.push({ type: 'sale', pay: pay });
        }
      }
    }
  };
  // The numbers of the top line. They belong to this demonstration only.
  S.counters = function () { return { ore: (this.hopper + this.belt.length + this.buffer) * 20 + Math.floor(this.cage * 10), steel: (this.stock + this.bed.length) * 10, money: this.money }; };
  VP.Sim = Sim; VP.SIM_NAMES = NAMES;
  if (typeof module === 'object' && module.exports) module.exports = VP;
})();
