// Puts the picture of the factory together, frame by frame: kept ground, buildings, moving goods, effects, light, weather.
// It only reads the state of the simulation. Nothing here changes what the factory produces.
'use strict';
(function () {
  const QUALITY = {
    low: { particles: 50, sway: false, shadows: false, reflections: false, workers: 0, birds: false, fps: 30, ratio: 1.25, rain: 60, snow: 50 },
    standard: { particles: 130, sway: true, shadows: true, reflections: true, workers: 2, birds: true, fps: 60, ratio: 2, rain: 130, snow: 110 },
    high: { particles: 260, sway: true, shadows: true, reflections: true, workers: 3, birds: true, fps: 60, ratio: 3, rain: 240, snow: 200, shafts: true }
  };
  VP.QUALITY = QUALITY;
  const LIGHT = { day: { tint: null, lamps: 0, warm: 0 }, sunset: { tint: '#ffbe94', lamps: 0.85, warm: 1 }, night: { tint: '#46599a', lamps: 1, warm: 0 } };

  function Scene(canvas, sim) {
    this.canvas = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.sim = sim;
    this.opt = { light: 'day', weather: 'clear', quality: 'standard', calm: false, wind: 0.5 };
    this.t = 0; this.wheel = 0; this.parts = []; this.texts = []; this.birds = []; this.nextBird = 6;
    this.snow = 0; this.wet = 0; this.dumped = -9; this.painted = null; this.ground = null; this.selected = ''; this.flash = null;
    this.trees = VP.plantTrees(); this.lit = []; this.stats = { parts: 0, sprites: 0 };
    this.workers = [
      { path: [[5.4, 5.2], [7.0, 5.3], [7.0, 5.9], [5.7, 6.0]], art: [[5.2, 5.2], [7.0, 5.3], [7.6, 6.2], [5.6, 6.3]], seed: 1, at: 0, wait: 0, pos: 0 },
      { path: [[8.9, 7.1], [11.4, 7.2], [11.85, 7.4], [10.0, 7.6]], art: [[6.2, 7.2], [8.6, 7.1], [8.6, 8.9], [6.4, 8.8]], seed: 5, at: 1, wait: 1, pos: 0 },
      { path: [[14.95, 9.3], [16.6, 9.25], [16.7, 9.75], [15.0, 9.8]], art: [[15.6, 12.5], [17.2, 12.4], [17.3, 12.6], [15.2, 12.6]], yard: true, seed: 6, at: 2, wait: 2, pos: 0 }
    ];
  }
  const S = Scene.prototype;
  S.q = function () { return QUALITY[this.opt.quality]; };
  S.moves = function () { return !this.opt.calm; };
  // The picture has VIEW design pixels across; its height follows the place it is given. The camera never moves.
  const VIEW = 368, NEED = 358;
  S.resize = function (cssW, cssH, ratio) {
    this.canvas.width = Math.max(2, Math.round(cssW * ratio)); this.canvas.height = Math.max(2, Math.round(cssH * ratio));
    // The factory needs VIEW design pixels across and NEED down. On a low picture it is made smaller, so nothing is cut off.
    this.w = this.canvas.width; this.h = this.canvas.height; this.s = Math.round(Math.min(this.w / VIEW, this.h / NEED) * 100) / 100;
    const hd = this.h / this.s; this.wd = this.w / this.s;
    this.ox = ((this.wd - VIEW) / 2 + 107) * this.s; this.oy = (hd * 0.5 - 100) * this.s;
    this.painted = null; VP.dropSprites(); VP.dropSmall();
  };
  S.W = function (x, y, z) { return [this.ox + (x - y) * VP.TW / 2 * this.s, this.oy + ((x + y) * VP.TH / 2 - (z || 0) * VP.ZH) * this.s]; };
  S.stages = function () { const sim = this.sim, b = sim.build, st = n => b && b.name === n && b.t < 0.5 ? b.from : sim.stage(n); return { mine: st('mine'), furnace: st('furnace'), depot: st('depot') }; };

  // Where things connect. These are the planned places; painted.js replaces the four functions for delivered pictures.
  S.isArt = function () { return false; };
  S.at = function (name) { return VP.LAYOUT[name]; };
  S.beltPath = function () { const L = VP.LAYOUT; return { from: L.beltFrom, to: L.beltTo, lead: 0.8 }; };
  S.castPath = function () { const L = VP.LAYOUT; return { lipS: this.W(L.furnace.x + 2.2, L.furnace.y + 4.4, 0.42), mould: L.mould }; };
  S.bedPath = function () { const L = VP.LAYOUT; return [L.bedFrom, L.bedTo]; };
  S.groundArt = function () { return null; };
  S.yardArt = function () { return null; };
  // A point on a path of straight pieces, t from 0 to 1 along its whole length.
  S.along = function (pts, t) {
    let total = 0; const len = []; for (let i = 1; i < pts.length; i++) { len.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); total += len[i - 1]; }
    let u = VP.clamp(t, 0, 1) * total;
    for (let i = 0; i < len.length; i++) { if (u <= len[i] || i === len.length - 1) { const f = len[i] ? Math.min(1, u / len[i]) : 0, a = pts[i], b = pts[i + 1]; return [VP.lerp(a[0], b[0], f), VP.lerp(a[1], b[1], f), VP.lerp(a[2], b[2], f)]; } u -= len[i]; }
    return pts[0];
  };
  S.pathLength = function (pts) { let total = 0; for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return total; };

  S.paintGround = function () {
    const st = this.stages(), snow = Math.round(this.snow * 5) / 5, wet = Math.round(this.wet * 4) / 4, sway = this.q().sway && this.moves();
    const ga = this.groundArt(), key = [st.mine, st.furnace, st.depot, snow, wet, sway, this.w, this.h, ga ? ga.key : ''].join();
    if (this.painted === key) return;
    this.painted = key;
    if (!this.ground || this.ground.width !== this.w || this.ground.height !== this.h) this.ground = VP.canvas(this.w, this.h);
    const split = this.trees.findIndex(t => t.x + t.y > 13);
    this.backTrees = this.trees.slice(0, split); this.frontTrees = this.trees.slice(split);
    VP.paintGround({ g: this.ground.getContext('2d'), s: this.s, w: this.w, h: this.h, W: (x, y, z) => this.W(x, y, z) }, { stages: st, snow: snow, wet: wet, trees: sway ? null : this.backTrees, art: ga });
  };

  // ---- particles: one list, reused entries
  S.emit = function (kind, x, y, vx, vy, life, size) { if (this.parts.length >= this.q().particles) return; this.parts.push({ kind: kind, x: x, y: y, vx: vx, vy: vy, life: life, max: life, size: size }); };
  S.runParticles = function (dt) {
    const wind = this.opt.wind * 14;
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.life -= dt;
      if (p.life <= 0) { this.parts[i] = this.parts[this.parts.length - 1]; this.parts.pop(); continue; }
      if (p.kind === 'spark') p.vy += 60 * dt; else { p.vx += (wind - p.vx) * dt * 0.8; p.size += dt * (p.kind === 'smoke' ? 5 : 3); }
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  };
  S.drawParticles = function () {
    const g = this.g, s = this.s, night = this.opt.light === 'night';
    for (const p of this.parts) {
      const a = p.life / p.max;
      if (p.kind === 'spark') { g.fillStyle = `rgba(255,${150 + Math.floor(a * 100)},60,${a})`; g.fillRect(p.x * s, p.y * s, 1.4 * s, 1.4 * s); continue; }
      const img = VP.puff(p.kind === 'dust' ? '#b8a584' : night ? '#6a7184' : '#e4e0da'), d = p.size * 2 * s;
      g.globalAlpha = Math.min(1, a * 1.6) * (p.kind === 'dust' ? 0.5 : 0.4); g.drawImage(img, p.x * s - d / 2, p.y * s - d / 2, d, d);
    }
    g.globalAlpha = 1;
  };
  // Design pixels of a world point (particles live in design pixels so they survive a change of size).
  S.D = function (x, y, z) { const q = this.W(x, y, z); return [q[0] / this.s, q[1] / this.s]; };

  S.put = function (sp, wx, wy, alpha) {
    const q = this.W(wx, wy, 0), g = this.g;
    if (alpha !== undefined && alpha < 1) g.globalAlpha = alpha;
    g.drawImage(sp.canvas, Math.round(q[0] - sp.ax), Math.round(q[1] - sp.ay));
    if (this.snow > 0.05) { g.globalAlpha = Math.min(1, this.snow * 1.2) * (alpha === undefined ? 1 : alpha); g.drawImage(this.cap(sp), Math.round(q[0] - sp.ax), Math.round(q[1] - sp.ay)); }
    g.globalAlpha = 1;
    this.stats.sprites++;
    if (sp.lights.length) this.lit.push([sp, q[0] - sp.ax, q[1] - sp.ay]);
  };
  // Snow lies on what faces up: the upper edge of everything in a picture.
  S.cap = function (sp) {
    if (sp.snow) return sp.snow;
    const c = VP.canvas(sp.canvas.width, sp.canvas.height), g = c.getContext('2d'), k = Math.round(3.2 * this.s);
    g.drawImage(sp.canvas, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(sp.canvas, 0, k);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#f3f7fb'; g.fillRect(0, 0, c.width, c.height);
    return (sp.snow = c);
  };

  // A strip that carries goods: the belt or the cooling bed.
  // It may run along either ground direction. shift: how far its surface has moved, in tiles. The side towards the viewer gets the edge and the legs.
  S.strip = function (from, to, half, color, shift, marks, legs) {
    const g = this.g, s = this.s, len = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    let nx = -(to[1] - from[1]) / len * half, ny = (to[0] - from[0]) / len * half; if (nx + ny < 0) { nx = -nx; ny = -ny; }
    const a0 = this.W(from[0] - nx, from[1] - ny, from[2]), a1 = this.W(from[0] + nx, from[1] + ny, from[2]), b0 = this.W(to[0] - nx, to[1] - ny, to[2]), b1 = this.W(to[0] + nx, to[1] + ny, to[2]);
    for (let i = 0; i <= legs; i++) { const t = i / legs, x = VP.lerp(from[0], to[0], t) + nx, y = VP.lerp(from[1], to[1], t) + ny, z = VP.lerp(from[2], to[2], t), p = this.W(x, y, z), q = this.W(x, y, 0); g.strokeStyle = '#3b3f46'; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); }
    g.fillStyle = '#4b5059'; g.beginPath(); g.moveTo(a1[0], a1[1]); g.lineTo(b1[0], b1[1]); g.lineTo(b1[0], b1[1] + 3 * s); g.lineTo(a1[0], a1[1] + 3 * s); g.fill();
    g.fillStyle = color; g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(b0[0], b0[1]); g.lineTo(b1[0], b1[1]); g.lineTo(a1[0], a1[1]); g.fill();
    g.strokeStyle = marks; g.lineWidth = 0.8 * s; g.beginPath();
    const step = 0.22 / len;
    for (let t = ((shift / len) % step + step) % step; t < 1; t += step) { g.moveTo(VP.lerp(a0[0], b0[0], t), VP.lerp(a0[1], b0[1], t)); g.lineTo(VP.lerp(a1[0], b1[0], t), VP.lerp(a1[1], b1[1], t)); }
    g.stroke();
    g.strokeStyle = 'rgba(15,16,20,.6)'; g.lineWidth = 0.7 * s; g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(b0[0], b0[1]); g.moveTo(a1[0], a1[1]); g.lineTo(b1[0], b1[1]); g.stroke();
  };

  S.drawMine = function (dt) {
    const sim = this.sim, L = VP.LAYOUT.mine, st = this.stages().mine, sp = VP.buildingSprites('mine', st, this.s), d = sp.dyn, g = this.g, s = this.s;
    if (sp.art) return this.mineArt(dt, sp);
    const shake = this.moves() && sim.act.mine > 0.5 ? Math.sin(this.t * 43) * 0.012 : 0;
    this.building('mine', L, shake);
    const up = sim.cage < 0.5, lift = VP.smooth(up ? sim.cage * 2 : (1 - sim.cage) * 2), cz = 0.15 + lift * (d.top - 0.75);
    this.wheel += dt * (up ? 1 : -1) * 4.5 * sim.act.mine * (this.moves() ? 1 : 0);
    const c = this.W(L.x + d.shaft[0], L.y + d.shaft[1], cz), cw = 6.5 * s, ch = 8 * s;
    g.fillStyle = '#3a3f47'; g.fillRect(c[0] - cw / 2, c[1] - ch, cw, ch); g.fillStyle = '#585e68'; g.fillRect(c[0] - cw / 2, c[1] - ch, cw, 1.4 * s);
    if (up && sim.act.mine > 0.2) { g.fillStyle = '#7a5a48'; g.beginPath(); g.ellipse(c[0], c[1] - ch, cw * 0.42, 2 * s, 0, Math.PI, 0); g.fill(); }
    const r = d.r * 26 * s, wc = this.W(L.x + d.shaft[0], L.y + d.shaft[1], d.top + 0.12 + d.r * 1.15), win = this.W(L.x + d.winch[0], L.y + d.winch[1], d.winch[2]);
    g.strokeStyle = '#2a2a2e'; g.lineWidth = 0.8 * s; g.beginPath(); g.moveTo(wc[0] + r * 0.2, wc[1] - r * 0.9); g.lineTo(c[0], c[1] - ch); g.moveTo(wc[0] - r * 0.85, wc[1] - r * 0.4); g.lineTo(win[0], win[1]); g.stroke();
    if (d.wheels > 1) VP.drawWheel(g, wc[0] + r * 0.9, wc[1] + r * 0.35, r * 0.8, -this.wheel, d.wheelColor, s);
    VP.drawWheel(g, wc[0], wc[1], r, this.wheel, d.wheelColor, s);
    // Ore that waits in the hopper shows as a heap on top of it.
    if (sim.hopper > 0) { const hp = this.W(L.x + 3.52, L.y + 2.1, 1.0 + st * 0.06); for (let i = 0; i < Math.min(4, sim.hopper); i++) { const o = VP.oreSprite(977 + i * 131, s), w = o.canvas.width * 0.6; g.drawImage(o.canvas, hp[0] - w / 2 + (i - 1.5) * 3 * s, hp[1] - w * 0.7 - (i % 2) * 2 * s, w, w); } }
    this.dustAt = this.D(L.x + d.dust[0], L.y + d.dust[1], d.dust[2] + 0.3);
  };
  // A building: its picture, or during a rebuild the old one going and the new one coming, inside a scaffold.
  S.building = function (name, L, shake) {
    const b = this.sim.build, s = this.s;
    const draw = (stage, alpha, part) => { const sp = VP.buildingSprites(name, stage, s), o = sp.off || [0, 0]; if (sp[part]) this.put(sp[part], L.x + o[0] + (shake || 0), L.y + o[1], alpha); };
    const part = this.depotPart || 'front';
    if (b && b.name === name) { if (b.t < 0.75) draw(b.from, 1 - VP.smooth(VP.clamp((b.t - 0.25) * 2, 0, 1)), part); if (b.t > 0.25) draw(b.to, VP.smooth(VP.clamp((b.t - 0.25) * 2, 0, 1)), part); }
    else draw(this.sim.stage(name), 1, part);
  };
  S.scaffold = function () {
    const b = this.sim.build; if (!b) return;
    const L = this.at(b.name), g = this.g, s = this.s, hgt = 2.2 + b.to * 0.4, rise = VP.clamp(b.t * 3, 0, 1) * (b.t > 0.85 ? (1 - b.t) / 0.15 : 1);
    g.strokeStyle = '#c9a46a'; g.lineWidth = 1.1 * s; g.beginPath();
    for (let i = 0; i <= 4; i++) { [[L.x + i * 1.1, L.y + 4.5], [L.x + 4.5, L.y + 4.5 - i * 1.1]].forEach(q => { const a = this.W(q[0], q[1], 0), c = this.W(q[0], q[1], hgt * rise); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }); }
    for (let z = 0.7; z < hgt * rise; z += 0.7) { let a = this.W(L.x, L.y + 4.5, z), c = this.W(L.x + 4.5, L.y + 4.5, z), e = this.W(L.x + 4.5, L.y, z); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.lineTo(e[0], e[1]); }
    g.stroke();
    if (this.moves() && Math.random() < 0.5) { const q = this.D(L.x + Math.random() * 4.4, L.y + 3 + Math.random() * 1.5, Math.random() * 1.5); this.emit('dust', q[0], q[1], (Math.random() - 0.5) * 10, -6, 1.2, 4); }
  };

  S.drawBelt = function () {
    const sim = this.sim, s = this.s, bp = this.beltPath(), from = bp.from, to = bp.to;
    this.strip([from[0] - bp.lead, from[1], from[2] - (bp.lead ? 0.3 : 0)], to, 0.26, '#2b2d33', sim.beltShift * (to[0] - from[0]), 'rgba(120,125,135,.35)', 4);
    for (const b of sim.belt) {
      const t = Math.min(1, b.pos), q = this.W(VP.lerp(from[0], to[0], t), from[1], VP.lerp(from[2], to[2], t) + 0.06), fall = bp.late ? VP.clamp((t - 0.9) / 0.1, 0, 1) : 0;   // into the open intake
      VP.drawBatch(this.g, b, q[0] + fall * 3 * s, q[1] + fall * fall * 7 * s, s);
    }
  };
  S.drawFurnace = function (dt) {
    const sim = this.sim, L = VP.LAYOUT.furnace, sp = VP.buildingSprites('furnace', this.stages().furnace, this.s), d = sp.dyn;
    if (sp.art) return this.furnaceArt(dt, sp);
    this.building('furnace', L, 0);
    if (!this.moves()) return;
    const q = this.q().particles / 130;
    for (const st of d.stacks) if (Math.random() < dt * (1.5 + 9 * sim.act.furnace) * q * st[3]) { const p = this.D(L.x + st[0], L.y + st[1], st[2]); this.emit('smoke', p[0], p[1], (Math.random() - 0.5) * 3, -9 - Math.random() * 5, 3.5 + Math.random() * 2, 3 + st[3] * 3); }
    if (sim.fire > 0.5 && Math.random() < dt * 2.5 * q) { const p = this.D(L.x + d.sparks[0] + (Math.random() - 0.5) * 0.5, L.y + d.sparks[1], d.sparks[2]); this.emit('spark', p[0], p[1], (Math.random() - 0.3) * 26, -22 - Math.random() * 18, 0.7, 1); }
  };
  S.drawCooling = function () {
    const sim = this.sim, g = this.g, s = this.s, cp = this.castPath(), m = this.W(cp.mould[0], cp.mould[1], cp.mould[2]), mouth = cp.lipS, bed = this.bedPath(), bedLen = this.pathLength(bed), roofed = !this.isArt('depot');
    // Runner from the furnace mouth to the mould; the metal runs while steel is cast.
    g.strokeStyle = '#3d3a3a'; g.lineWidth = 3.4 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(mouth[0], mouth[1]); g.lineTo(m[0], m[1]); g.stroke();
    if (sim.pour > 0) { g.strokeStyle = '#ffd36a'; g.lineWidth = 1.8 * s; g.beginPath(); g.moveTo(mouth[0], mouth[1]); g.lineTo(VP.lerp(mouth[0], m[0], Math.min(1, sim.pour * 3)), VP.lerp(mouth[1], m[1], Math.min(1, sim.pour * 3))); g.stroke(); }
    g.fillStyle = '#34363c'; g.beginPath(); g.ellipse(m[0], m[1], 7 * s, 3.6 * s, 0, 0, 7); g.fill();
    if (sim.pour > 0.2 || sim.smelt >= 1) { g.fillStyle = VP.ingotColor(1); g.globalAlpha = sim.pour > 0 ? Math.min(1, sim.pour * 2) : 0.25; g.beginPath(); g.ellipse(m[0], m[1], 5.4 * s, 2.5 * s, 0, 0, 7); g.fill(); g.globalAlpha = 1; this.glows.push([m[0], m[1], 16 * s, '#ff9a3a', 0.5]); }
    let before = 0;
    for (let i = 1; i < bed.length; i++) {   // each straight piece, lengthened a little where two meet so the corner is closed
      const a = bed[i - 1], b = bed[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, e0 = i > 1 ? 0.24 : 0, e1 = i < bed.length - 1 ? 0.24 : 0;
      this.strip([a[0] - ux * e0, a[1] - uy * e0, a[2]], [b[0] + ux * e1, b[1] + uy * e1, b[2]], 0.24, '#565b63', sim.bedShift * bedLen - before + e0, 'rgba(20,22,26,.55)', Math.max(2, Math.round(l * 1.6)));
      before += l;
    }
    for (let i = sim.bed.length - 1; i >= 0; i--) {
      const b = sim.bed[i], t = Math.min(1, b.pos), heat = VP.clamp(1 - (sim.t - b.born) / 16, 0, 1), w = this.along(bed, t), q = this.W(w[0], w[1], w[2] + 0.08);
      if (roofed && t > 0.93) continue;   // under the roof of the warehouse
      VP.drawIngot(g, q[0], q[1], s, heat, b.seed, 1);
      if (heat > 0.45) this.glows.push([q[0], q[1], 11 * s, '#ff7a2a', (heat - 0.45) * 0.9]);
    }
  };
  S.drawDepot = function () {
    const sim = this.sim, L = VP.LAYOUT.depot, st = this.stages().depot, sp = VP.buildingSprites('depot', st, this.s), d = sp.dyn, g = this.g, s = this.s;
    if (sp.art) return this.depotArt(sp);
    this.depotPart = 'back'; this.building('depot', L, 0);
    // Stored steel: bundles in rows, stacked up to three high. How full the warehouse is can be seen.
    const nx = Math.max(2, Math.floor((d.area[2] - d.area[0]) / 0.55)), ny = Math.max(2, Math.floor((d.area[3] - d.area[1]) / 0.62)), per = nx * ny;
    for (let i = 0; i < sim.stock; i++) {
      const layer = Math.floor(i / per), k = i % per, ix = k % nx, iy = Math.floor(k / nx);
      const q = this.W(L.x + d.area[0] + 0.3 + ix * 0.55, L.y + d.area[1] + 0.3 + iy * 0.62, 0.05 + layer * 0.19);
      VP.drawIngot(g, q[0], q[1], s, 0, i * 31 + 7, 1.25);
    }
    this.depotPart = 'front'; this.building('depot', L, 0); this.depotPart = null;
  };
  // The yard: the vehicle, the load on its way to it, the crane or the hand cart, workers. Painted from back to front.
  S.drawYard = function (dt) {
    const sim = this.sim, L = VP.LAYOUT, g = this.g, s = this.s, st = this.stages().depot, tr = sim.truck, c = sim.carry, items = [];
    const ya = this.yardArt(), stop = tr.rail ? [L.pallet[0] - 0.6, L.railY] : ya ? [ya.stopX, ya.laneY] : [L.truckStop[0], L.roadY], laneY = stop[1];
    if (tr.state !== 'away') {
      const x = tr.pos <= 1 ? VP.lerp(-9, stop[0], VP.smooth(tr.pos) * 0.35 + tr.pos * 0.65) : VP.lerp(stop[0], 31, tr.pos - 1);
      items.push({ d: x + laneY, draw: () => {
        const sp = VP.vehicle(tr.rail ? 'train' : 'truck', s), bump = this.moves() && tr.state !== 'loading' ? Math.sin(x * 5.2) * 0.4 * s : 0, q = this.W(x, laneY, 0);
        g.drawImage(sp.canvas, q[0] - sp.ax, q[1] - sp.ay + bump); this.lit.push([sp, q[0] - sp.ax, q[1] - sp.ay]);
        for (let i = 0; i < tr.load; i++) { const b = this.W(x - (tr.rail ? 1.25 : 0.8) + (i % 3) * 0.42, laneY + 0.02, (tr.rail ? 0.36 : 0.36) + Math.floor(i / 3) * 0.17); VP.drawIngot(g, b[0], b[1] + bump, s, 0, tr.seed * 13 + i, 1.15); }
        if (tr.state === 'leaving' && this.moves() && st < 2 && Math.random() < 0.3) { const p = this.D(x - 1.2, laneY, 0.05); this.emit('dust', p[0], p[1], -8, -3, 0.9, 3); }
      } });
    }
    // The load on its way: lifted by the crane (from stage 40) or pushed on a hand cart.
    const pick = ya ? ya.pick : [L.pallet[0] - 0.6, L.pallet[1] + 0.15], near = ya ? ya.near : pick[1] - 0.45, drop = [stop[0] - 0.35, laneY];
    const go = c.phase < 0.12 ? 0 : c.phase < 0.5 ? VP.smooth((c.phase - 0.12) / 0.38) : c.phase < 0.6 ? 1 : 1 - VP.smooth((c.phase - 0.6) / 0.4);
    const cy = VP.lerp(pick[1], drop[1], c.busy ? go : 0), cx = VP.lerp(pick[0], drop[0], c.busy ? go : 0);
    if (st >= 2) {
      const far = st >= 3 ? L.railY + 0.75 : laneY + 0.85, bx = pick[0], top = 2.0 + (st - 2) * 0.25, col = '#e2a82c';
      const leg = y => { [-0.55, 0.55].forEach(o => { const a = this.W(bx + o, y, 0), b = this.W(bx, y, top); g.strokeStyle = VP.shade(col, o < 0 ? 0.7 : 1); g.lineWidth = 2.6 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }); };
      items.push({ d: bx + near - 0.05, draw: () => leg(near) });
      items.push({ d: bx + far + 0.3, draw: () => {
        leg(far);
        const a = this.W(bx, near, top), b = this.W(bx, far, top); g.strokeStyle = col; g.lineWidth = 3.4 * s; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.strokeStyle = VP.shade(col, 0.6); g.lineWidth = 0.8 * s; g.stroke();
        const lower = c.busy ? (c.phase < 0.12 ? 1 - c.phase / 0.12 : c.phase > 0.5 && c.phase < 0.6 ? (c.phase - 0.5) / 0.1 : c.phase >= 0.6 && c.phase < 0.66 ? 1 - (c.phase - 0.6) / 0.06 : 0) : 0;
        const hz = VP.lerp(top - 0.75, 0.55, lower), t0 = this.W(bx, cy, top), hk = this.W(bx, cy, hz);
        g.fillStyle = '#4a4f57'; g.fillRect(t0[0] - 3 * s, t0[1] - 2 * s, 6 * s, 3.4 * s);
        g.strokeStyle = '#26262a'; g.lineWidth = 0.8 * s; g.beginPath(); g.moveTo(t0[0], t0[1]); g.lineTo(hk[0], hk[1]); g.stroke();
        if (c.loaded) { VP.drawIngot(g, hk[0], hk[1] + 5 * s, s, 0, 99, 1.2); VP.drawIngot(g, hk[0] + 1 * s, hk[1] + 2 * s, s, 0, 98, 1.2); }
      } });
    } else if (c.busy || st < 2) {
      items.push({ d: cx + cy + 0.1, draw: () => {
        const q = this.W(cx, cy, 0);
        g.fillStyle = '#6b4a2a'; g.fillRect(q[0] - 6 * s, q[1] - 4 * s, 11 * s, 2.4 * s); g.fillStyle = '#26262a'; g.beginPath(); g.arc(q[0] - 3 * s, q[1], 2 * s, 0, 7); g.fill();
        if (c.loaded) VP.drawIngot(g, q[0], q[1] - 5.5 * s, s, 0, 99, 1.15);
        if (c.busy) VP.drawWorker(g, q[0] + 9 * s, q[1] + 1 * s, s, 4, this.gait(Math.hypot(cx - pick[0], cy - pick[1])), false);
      } });
    }
    // Workers that are not behind a building (those were painted before it, see crewAt).
    for (const m of this.crew) if (!m.slot) items.push({ d: m.x + m.y, draw: m.draw });
    items.sort((p, q) => p.d - q.d).forEach(it => it.draw());
  };

  // Workers walk their rounds and stop for a moment at each corner. A worker is a thing in the world like any other: one
  // who stands behind a building is painted before that building, so the building covers him (crewAt), the others are
  // sorted into the yard. The legs swing with the distance walked, so a worker who is held up does not walk on the spot.
  S.gait = function (tiles) { return tiles * 16.4; };
  S.walk = function (dt) {
    const g = this.g, s = this.s, n = this.q().workers, running = this.moves() && this.sim.mode !== 'stopped', artAll = this.isArt('depot') || this.isArt('furnace');
    this.crew = [];
    for (let i = 0; i < n; i++) {
      // the round in front of the warehouse follows the warehouse alone: the track of the later stages lies where its painted round is
      const w = this.workers[i], path = (w.yard ? this.isArt('depot') : artAll) ? w.art : w.path, a = path[w.at % path.length], b = path[(w.at + 1) % path.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (w.wait > 0) w.wait -= running ? dt : 0; else { w.pos += dt * 0.55 / len * (running ? 1 : 0); if (w.pos >= 1) { w.pos = 0; w.at++; w.wait = 1 + VP.hash(w.at * 17 + w.seed) * 3.5; } }
      const x = VP.lerp(a[0], b[0], w.pos), y = VP.lerp(a[1], b[1], w.pos), step = w.wait > 0 ? 0 : this.gait(w.pos * len), busy = w.wait > 0 && w.at % 2 === 0;
      this.crew.push({ x: x, y: y, w: w, step: step, slot: ['mine', 'furnace', 'depot'].find(name => this.behind(name, x, y)) || '', draw: () => { const q = this.W(x, y, 0); VP.drawWorker(g, q[0], q[1], s, w.seed, step, busy); } });
    }
  };
  // The ground a building stands on, in the world: [x0, y0, x1, y1].
  S.foot = function (name) { const f = VP.buildingSprites(name, this.stages()[name], this.s).dyn.foot, L = this.at(name); return [L.x + f[0], L.y + f[1], L.x + f[2], L.y + f[3]]; };
  // Is a point on the ground behind a building, as the camera sees it? Behind: not beyond its two near walls, and inside
  // the strip of the picture the building takes up (half a body and the eaves to either side).
  S.behind = function (name, x, y) { const f = this.foot(name), m = 0.35; return x < f[2] && y < f[3] && x - y > f[0] - f[3] - m && x - y < f[2] - f[1] + m; };
  S.crewAt = function (name) { for (const m of this.crew) if (m.slot === name) m.draw(); };

  S.drawTrees = function (list) {
    const g = this.g, s = this.s, wind = this.opt.wind, snow = this.snow;
    for (const t of list) {
      const sp = VP.treeSprite(t.kind, s), q = this.W(t.x, t.y), sway = Math.sin(this.t * (1.1 + t.scale * 0.5) + t.phase) * 0.035 * wind + Math.sin(this.t * 2.9 + t.phase * 2) * 0.012 * wind;
      if (q[0] < -40 * s || q[0] > this.w + 40 * s || q[1] < -10 * s || q[1] > this.h + 70 * s) continue;
      g.setTransform(t.scale, 0, -sway * t.scale, t.scale, q[0], q[1]);
      g.drawImage(sp.canvas, -sp.w / 2, -sp.foot);
      if (snow > 0.05) { g.globalAlpha = snow; g.drawImage(this.cap(sp), -sp.w / 2, -sp.foot); g.globalAlpha = 1; }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  S.drawWater = function () {
    const g = this.g, s = this.s, R = VP.RIVER, n = this.q().reflections ? 26 : 10, flow = this.moves() ? this.t * 0.12 : 0;
    g.lineCap = 'round'; g.lineWidth = 1 * s;
    for (let i = 0; i < n; i++) {
      const u = (VP.hash(i * 7 + 1) + flow * (0.7 + VP.hash(i) * 0.6)) % 1, k = Math.min(R.length - 2, Math.floor(u * (R.length - 1))), f = u * (R.length - 1) - k, off = (VP.hash(i * 3 + 2) - 0.5) * 1.7;
      const x = VP.lerp(R[k][0], R[k + 1][0], f), y = VP.lerp(R[k][1], R[k + 1][1], f) + off, a = this.W(x, y), b = this.W(x + 0.35, y + 0.08);
      g.strokeStyle = `rgba(235,248,255,${0.25 + 0.3 * Math.sin(u * Math.PI)})`; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
  };
  S.drawSky = function (dt) {
    const g = this.g, s = this.s, o = this.opt;
    if (this.q().shadows && o.weather === 'clear' && o.light !== 'night') {   // shadows of clouds drift over the land
      for (let i = 0; i < 3; i++) { const x = ((this.t * 5 * o.wind + i * 190 + 60) % 620 - 110) * s, y = (60 + i * 130) * s; const grd = g.createRadialGradient(x, y, 4 * s, x, y, 120 * s); grd.addColorStop(0, 'rgba(18,28,48,.16)'); grd.addColorStop(1, 'rgba(18,28,48,0)'); g.fillStyle = grd; g.save(); g.translate(x, y); g.scale(1, 0.45); g.translate(-x, -y); g.fillRect(x - 120 * s, y - 120 * s, 240 * s, 240 * s); g.restore(); }
    }
    if (!this.q().birds || !this.moves() || o.weather !== 'clear' || o.light === 'night') { this.birds.length = 0; return; }
    this.nextBird -= dt;
    if (this.nextBird <= 0) { this.nextBird = (this.opt.quality === 'high' ? 7 : 14) + Math.random() * 10; const y = 30 + Math.random() * 120, n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) this.birds.push({ x: -20 - i * 14, y: y + i * 7, v: 26 + Math.random() * 6, p: Math.random() * 7 }); }
    g.strokeStyle = 'rgba(30,32,40,.75)'; g.lineWidth = 1 * s; g.beginPath();
    for (let i = this.birds.length - 1; i >= 0; i--) { const b = this.birds[i]; b.x += b.v * dt; b.y -= dt * 2; if (b.x > this.wd + 30) { this.birds.splice(i, 1); continue; } const f = Math.sin(this.t * 9 + b.p) * 2.2; g.moveTo((b.x - 3.5) * s, (b.y - f) * s); g.lineTo(b.x * s, b.y * s); g.lineTo((b.x + 3.5) * s, (b.y - f) * s); }
    g.stroke();
  };

  // Light: first the colour of the hour over everything, then everything that shines by itself.
  S.drawLight = function () {
    const g = this.g, s = this.s, o = this.opt, L = LIGHT[o.light], sim = this.sim;
    g.globalCompositeOperation = 'multiply';
    if (L.tint) { g.fillStyle = L.tint; g.fillRect(0, 0, this.w, this.h); }
    if (o.weather !== 'clear') { g.fillStyle = o.weather === 'snow' ? '#dfe5ec' : o.weather === 'fog' ? '#d6dade' : '#b3bdc9'; g.fillRect(0, 0, this.w, this.h); }
    g.globalCompositeOperation = 'source-over';
    if (L.warm && o.weather === 'clear') { const grd = g.createLinearGradient(0, 0, this.w * 0.8, this.h * 0.7); grd.addColorStop(0, 'rgba(255,196,110,.42)'); grd.addColorStop(0.5, 'rgba(255,170,90,.12)'); grd.addColorStop(1, 'rgba(255,150,80,0)'); g.globalCompositeOperation = 'screen'; g.fillStyle = grd; g.fillRect(0, 0, this.w, this.h); g.globalCompositeOperation = 'source-over'; }
    if (o.light === 'day' && o.weather === 'clear' && this.q().shafts) { const grd = g.createLinearGradient(0, 0, this.w * 0.6, this.h * 0.5); grd.addColorStop(0, 'rgba(255,244,200,.2)'); grd.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = grd; g.fillRect(0, 0, this.w, this.h); }
    const lamps = Math.max(L.lamps, o.weather === 'fog' || o.weather === 'rain' ? 0.6 : 0), flick = this.moves() ? 0.85 + 0.15 * Math.sin(this.t * 13) * Math.sin(this.t * 7.3) : 0.9, wetRef = this.q().reflections ? this.wet : 0;
    const glow = (x, y, rad, color, a) => { if (a <= 0.01) return; g.globalAlpha = Math.min(1, a); const img = VP.puff(color); g.drawImage(img, x - rad, y - rad, rad * 2, rad * 2); };
    for (const [sp, x0, y0] of this.lit) for (const l of sp.lights) {
      const x = x0 + l.x, y = y0 + l.y;
      if (l.kind === 'window') { if (lamps <= 0) continue; g.globalCompositeOperation = 'source-over'; g.globalAlpha = lamps; g.fillStyle = '#ffd27a'; g.beginPath(); l.pts.forEach((p, i) => i ? g.lineTo(x0 + p[0], y0 + p[1]) : g.moveTo(x0 + p[0], y0 + p[1])); g.fill(); g.globalCompositeOperation = 'lighter'; glow(x, y, 9 * s, '#ffb24a', lamps * 0.35); }
      else if (l.kind === 'fire' || l.kind === 'lampglow') {
        const f = l.kind === 'fire' ? sim.fire * flick : 0.35 + lamps * 0.4;
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, f);
        const grd = g.createRadialGradient(x, y + 3 * s, 1, x, y, 16 * s); grd.addColorStop(0, l.kind === 'fire' ? '#fff3b0' : '#ffcf7a'); grd.addColorStop(0.5, l.kind === 'fire' ? '#ff9a2a' : '#c9791e'); grd.addColorStop(1, l.kind === 'fire' ? '#b23a12' : '#3a2410');
        g.fillStyle = grd; g.beginPath(); l.pts.forEach((p, i) => i ? g.lineTo(x0 + p[0], y0 + p[1]) : g.moveTo(x0 + p[0], y0 + p[1])); g.fill();
        g.globalCompositeOperation = 'lighter'; glow(x, y, (l.kind === 'fire' ? 34 : 14) * s, '#ff8a2a', f * (l.kind === 'fire' ? 0.55 : 0.3));
        if (l.kind === 'fire') { glow(x - 10 * s, y + 20 * s, 30 * s, '#ff7a2a', f * (0.22 + wetRef * 0.25)); }
      } else if (l.kind === 'lamp') { if (lamps <= 0) continue; g.globalCompositeOperation = 'lighter'; glow(x, y, 9 * s, '#ffd99a', lamps * 0.85); glow(x - 4 * s, y + 22 * s, 20 * s, '#ffc46a', lamps * (0.2 + wetRef * 0.3)); }
      else if (l.kind === 'glow') { if (lamps <= 0) continue; g.globalCompositeOperation = 'lighter'; glow(x, y, l.r * s, '#ffc46a', lamps * (l.a || 0.75)); }
      else if (l.kind === 'head') { if (lamps <= 0) continue; g.globalCompositeOperation = 'lighter'; glow(x, y, 8 * s, '#fff2c8', lamps); glow(x + 16 * s, y + 9 * s, 22 * s, '#ffe9b0', lamps * 0.4); }
    }
    g.globalCompositeOperation = 'lighter';
    for (const q of this.glows) glow(q[0], q[1], q[2], q[3], q[4]);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  };
  S.drawWeather = function (dt) {
    const g = this.g, s = this.s, o = this.opt, q = this.q(), tt = this.moves() ? this.t : 0;
    if (o.weather === 'rain') {
      g.strokeStyle = 'rgba(215,230,245,.5)'; g.lineWidth = 0.9 * s; g.beginPath();
      for (let i = 0; i < q.rain; i++) { const span = this.wd + 60, x = ((VP.hash(i) * span + tt * 60 * o.wind) % span - 30) * s, y = ((VP.hash(i + 500) * this.h / s + tt * (330 + VP.hash(i + 9) * 120)) % (this.h / s + 20) - 10) * s; g.moveTo(x, y); g.lineTo(x + 2.2 * o.wind * s, y + 9 * s); }
      g.stroke();
      if (this.moves()) { g.strokeStyle = 'rgba(220,235,250,.4)'; g.lineWidth = 0.7 * s; for (let i = 0; i < q.rain / 8; i++) { const k = Math.floor(tt * 3 + i * 0.37), ph = (tt * 3 + i * 0.37) % 1, c = this.W(1.5 + VP.hash(k * 13 + i) * 15, 6.3 + VP.hash(k * 7 + i * 3) * 5); g.globalAlpha = 1 - ph; g.beginPath(); g.ellipse(c[0], c[1], (1 + ph * 5) * s, (0.5 + ph * 2) * s, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; }
    } else if (o.weather === 'snow') {
      g.fillStyle = 'rgba(250,252,255,.9)'; g.beginPath();
      for (let i = 0; i < q.snow; i++) { const fall = 22 + VP.hash(i + 3) * 24, x = ((VP.hash(i) * (this.wd + 40) + Math.sin(tt * 0.9 + i) * 7 + tt * 12 * o.wind) % (this.wd + 40) - 20) * s, y = ((VP.hash(i + 700) * this.h / s + tt * fall) % (this.h / s + 10) - 5) * s, r = (0.8 + VP.hash(i + 5) * 1.1) * s; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); }
      g.fill();
    } else if (o.weather === 'fog') {
      const grd = g.createLinearGradient(0, 0, 0, this.h); grd.addColorStop(0, 'rgba(214,222,228,.78)'); grd.addColorStop(0.45, 'rgba(214,222,228,.42)'); grd.addColorStop(1, 'rgba(214,222,228,.16)'); g.fillStyle = grd; g.fillRect(0, 0, this.w, this.h);
      const img = VP.puff('#dfe5ea');
      for (let i = 0; i < (q.shadows ? 7 : 0); i++) { const x = ((VP.hash(i + 40) * 600 + tt * (6 + i) * o.wind) % 600 - 100) * s, y = (40 + VP.hash(i + 60) * 260) * s; g.globalAlpha = 0.32; g.drawImage(img, x, y, 220 * s, 80 * s); }
      g.globalAlpha = 1;
    }
  };

  S.frame = function (dt) {
    const g = this.g, sim = this.sim, o = this.opt, s = this.s;
    this.t += dt; this.lit.length = 0; this.glows = []; this.stats.sprites = 0;
    // Snow gathers and melts, the ground gets wet and dries: slowly, never at a stroke.
    const snowTo = o.weather === 'snow' ? 1 : 0, wetTo = o.weather === 'rain' ? 1 : this.snow > 0.2 && o.weather !== 'snow' ? 0.5 : 0, pace = this.jump ? 1 : dt / 9;
    this.snow += VP.clamp(snowTo - this.snow, -pace * 0.6, pace); this.wet += VP.clamp(wetTo - this.wet, -pace * 0.5, pace * 1.6); this.jump = false;
    for (const e of sim.events.splice(0)) {
      if (e.type === 'dump') this.dumped = this.t;
      if (e.type === 'dump' && this.dustAt && this.moves()) for (let i = 0; i < 5; i++) this.emit('dust', this.dustAt[0] + (Math.random() - 0.5) * 8, this.dustAt[1], (Math.random() - 0.5) * 12, -5 - Math.random() * 6, 1.3, 3.5);
      if (e.type === 'cast' && this.moves()) { const cm = this.castPath().mould, m = this.D(cm[0], cm[1], 0.4); for (let i = 0; i < 9; i++) this.emit('spark', m[0], m[1], (Math.random() - 0.5) * 44, -18 - Math.random() * 26, 0.8, 1); }
      if (e.type === 'sale') { const q = this.D(22, VP.LAYOUT.roadY - 1.2, 1.2); this.texts.push({ x: Math.min(q[0], this.wd - 45), y: Math.min(q[1], this.h / s - 30), text: '+' + VP.fmt(e.pay), life: 2.2 }); }
      if (e.type === 'built') { this.flash = { name: e.name, t: 0 }; }
      if (this.onEvent) this.onEvent(e);
    }
    this.paintGround();
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(this.ground, 0, 0);
    this.drawWater();
    const sway = this.q().sway && this.moves();
    if (sway) this.drawTrees(this.backTrees);
    this.walk(dt);
    const late = this.beltPath().late; if (!late) this.drawBelt(); this.crewAt('mine'); this.drawMine(dt); this.crewAt('furnace'); this.drawFurnace(dt); if (late) { this.drawBelt(); this.beltOver(); } this.drawCooling(); this.crewAt('depot'); this.drawDepot(); this.drawYard(dt);
    this.scaffold();
    this.drawTrees(this.frontTrees);
    this.runParticles(dt); this.drawParticles(); this.stats.parts = this.parts.length;
    this.drawSky(dt);
    this.drawLight();
    this.drawWeather(dt);
    // What was tapped is marked on the ground; a finished rebuild shines for a moment.
    if (this.selected) { const L = this.at(this.selected), c = this.W(L.x + 2.2, L.y + 2.6, 0), pulse = this.moves() ? 0.6 + 0.4 * Math.sin(this.t * 4) : 0.8; g.strokeStyle = `rgba(245,196,84,${pulse})`; g.lineWidth = 2 * s; g.beginPath(); g.ellipse(c[0], c[1] + 8 * s, 62 * s, 31 * s, 0, 0, 7); g.stroke(); }
    if (this.flash) { this.flash.t += dt / 0.9; const L = this.at(this.flash.name), c = this.W(L.x + 2.2, L.y + 2.6, 1); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, 1 - this.flash.t) * 0.7; g.drawImage(VP.puff('#ffe9a8'), c[0] - 90 * s, c[1] - 90 * s, 180 * s, 180 * s); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; if (this.flash.t >= 1) this.flash = null; }
    // A machine that cannot work gets a sign over it, so the place where the line is stuck can be found at a glance.
    for (const name of ['mine', 'furnace', 'depot']) {
      const st = sim.shown(name); if (st === 'runs' || st === 'stopped') continue;
      const L = this.at(name), c = this.W(L.x + 2.2, L.y + 2.4, 3.1 + this.stages()[name] * 0.35 + (this.isArt(name) ? 0.9 : 0)), bob = this.moves() ? Math.sin(this.t * 3) * 1.5 * s : 0;
      g.fillStyle = 'rgba(10,31,38,.85)'; g.strokeStyle = '#ffb347'; g.lineWidth = 1.6 * s; g.beginPath(); g.arc(c[0], c[1] + bob, 9 * s, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#ffb347'; g.fillRect(c[0] - 3.6 * s, c[1] + bob - 4 * s, 2.6 * s, 8 * s); g.fillRect(c[0] + 1 * s, c[1] + bob - 4 * s, 2.6 * s, 8 * s);
    }
    if (o.ports && this.drawPorts) this.drawPorts();
    g.font = `700 ${13 * s}px system-ui, sans-serif`; g.textAlign = 'center';
    for (let i = this.texts.length - 1; i >= 0; i--) { const t = this.texts[i]; t.life -= dt; if (t.life <= 0) { this.texts.splice(i, 1); continue; } t.y -= dt * 9; g.globalAlpha = Math.min(1, t.life); g.lineWidth = 3 * s; g.strokeStyle = 'rgba(10,30,36,.8)'; g.strokeText(t.text, t.x * s, t.y * s); g.fillStyle = '#f7c948'; g.fillText(t.text, t.x * s, t.y * s); }
    g.globalAlpha = 1;
  };
  // Which building lies under a point of the canvas (real pixels), front ones first.
  // First what was actually painted there: the picture of a building, the nearest one first. Only where no picture lies
  // does the ground around a building count (a finger is wider than a post).
  S.hit = function (px, py) {
    const st = this.stages();
    for (const name of ['depot', 'furnace', 'mine']) if (this.onPicture(name, st[name], px, py)) return name;
    for (const name of ['depot', 'furnace', 'mine']) {
      const L = this.at(name), c = this.W(L.x + 2.2, L.y + 2.4, 0.9), dx = (px - c[0]) / (64 * this.s), dy = (py - c[1]) / (52 * this.s);
      if (dx * dx + dy * dy < 1) return name;
    }
    return '';
  };
  // Does the picture of a building cover this point of the canvas? Asked of the very pictures the frame is made of.
  S.onPicture = function (name, stage, px, py) {
    const sp = VP.buildingSprites(name, stage, this.s), L = VP.LAYOUT[name], o = sp.off || [0, 0], q = this.W(L.x + o[0], L.y + o[1], 0);
    for (const part of [sp.front, sp.back]) {
      if (!part) continue;
      const x = Math.round(px) - Math.round(q[0] - part.ax), y = Math.round(py) - Math.round(q[1] - part.ay);
      if (x < 0 || y < 0 || x >= part.canvas.width || y >= part.canvas.height) continue;
      try { if (part.canvas.getContext('2d').getImageData(x, y, 1, 1).data[3] > 40) return true; } catch (e) { return false; }   // pictures opened from a folder cannot be read: the ground rule below decides
    }
    return false;
  };
  VP.Scene = Scene;

  // A small picture of a building in its stage, for the controls. simple: a plain sign in place of the detailed picture.
  VP.miniature = function (canvas, name, stage, simple) {
    let g = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    g.clearRect(0, 0, w, h);
    if (simple) {
      g.fillStyle = '#e9b23a'; g.strokeStyle = '#f3e6c8'; g.lineWidth = w * 0.035; g.lineJoin = 'round';
      const u = w / 10; g.beginPath();
      if (name === 'mine') { g.moveTo(2 * u, 8 * u); g.lineTo(5 * u, 2.5 * u); g.lineTo(8 * u, 8 * u); g.moveTo(3.4 * u, 5.6 * u); g.lineTo(6.6 * u, 5.6 * u); g.stroke(); g.beginPath(); g.arc(5 * u, 2.4 * u, 1.3 * u, 0, 7); }
      else if (name === 'furnace') { g.rect(2 * u, 4.5 * u, 6 * u, 3.5 * u); g.rect(6 * u, 1.8 * u, 1.3 * u, 2.7 * u); g.stroke(); g.beginPath(); g.arc(4.4 * u, 8 * u, 1.3 * u, Math.PI, 0); g.fill(); g.beginPath(); }
      else { g.moveTo(1.6 * u, 5 * u); g.lineTo(5 * u, 2.6 * u); g.lineTo(8.4 * u, 5 * u); g.lineTo(8.4 * u, 8 * u); g.lineTo(1.6 * u, 8 * u); g.closePath(); g.stroke(); g.beginPath(); g.rect(3.6 * u, 6.2 * u, 2.8 * u, 1.8 * u); g.fill(); g.beginPath(); }
      g.stroke();
      for (let i = 0; i <= stage; i++) { g.fillStyle = '#e9b23a'; g.fillRect(2 * u + i * 1.3 * u, 8.9 * u, 0.9 * u, 0.5 * u); }
      return;
    }
    // Painted large first, then fitted into the small picture by what was actually painted.
    const s = 1.5, sp = VP.buildingSprites(name, stage, s), big = VP.canvas(sp.front.canvas.width, sp.front.canvas.height), ax = sp.front.ax, ay = sp.front.ay, into = g;
    g = big.getContext('2d');
    if (sp.back) g.drawImage(sp.back.canvas, ax - sp.back.ax, ay - sp.back.ay);
    if (name === 'depot') for (let i = 0; i < 4 + stage * 2; i++) { const p = VP.P(sp.dyn.area[0] + 0.3 + (i % 3) * 0.55, sp.dyn.area[1] + 0.4 + Math.floor(i / 3) % 3 * 0.6, 0.05); VP.drawIngot(g, ax + p[0] * s, ay + p[1] * s, s, 0, i, 1.25); }
    g.drawImage(sp.front.canvas, ax - sp.front.ax, ay - sp.front.ay);
    if (name === 'mine' && sp.art) VP.art.wheels(g, ax, ay, s, 0.4);
    else if (name === 'mine') { const d = sp.dyn, p = VP.P(d.shaft[0], d.shaft[1], d.top + 0.12 + d.r * 1.15); VP.drawWheel(g, ax + p[0] * s, ay + p[1] * s, d.r * 26 * s, 0.4, d.wheelColor, s); }
    if (name === 'furnace') { const l = sp.front.lights.find(q => q.kind === 'fire'); if (l) { const grd = g.createRadialGradient(l.x, l.y + 4, 1, l.x, l.y, 22); grd.addColorStop(0, '#fff3b0'); grd.addColorStop(0.5, '#ff9a2a'); grd.addColorStop(1, '#b23a12'); g.fillStyle = grd; g.beginPath(); l.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill(); } }
    const data = g.getImageData(0, 0, big.width, big.height).data; let x0 = big.width, y0 = big.height, x1 = 0, y1 = 0;
    for (let y = 0; y < big.height; y += 2) for (let x = 0; x < big.width; x += 2) if (data[(y * big.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const k = Math.min(w * 0.94 / (x1 - x0 + 4), h * 0.9 / (y1 - y0 + 4)), dw = (x1 - x0 + 4) * k, dh = (y1 - y0 + 4) * k;
    into.fillStyle = 'rgba(86,128,70,.6)'; into.beginPath(); into.ellipse(w * 0.5, h * 0.95 - dh * 0.14, dw * 0.52, dh * 0.16, 0, 0, 7); into.fill();
    into.drawImage(big, x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4, (w - dw) / 2, h * 0.95 - dh, dw, dh);
  };
})();
