// Delivered pictures for the buildings of level 40 (the third look), package "S3 v2", and everything needed to make the
// moving parts fit them. TEMPORARY ART until reviewed. The planned layout (VP.LAYOUT) and the simulation stay as they are.
// Without the pictures, or when they are switched off, the code-drawn buildings are used.
'use strict';
(function () {
  // Places inside the 1024 x 1024 pictures, in their pixels. First line of each building: the delivered ports.json.
  // The rest (clips, lips, rope ends, windows) was measured on the pictures for this integration.
  const PORTS = {
    anchor: [512, 300],
    mine: { bearings: [[464, 110], [532, 81]], hopperInterior: [572, 399], outlet: [614, 514], portal: [409, 457],
      portalClip: [[399, 421], [428, 435], [440, 457], [440, 486], [399, 506]], hopperClip: [[512, 401], [571, 431], [638, 401], [638, 330], [512, 330]],
      ropeDown: [[25, 12, 34], [25, 12, 30]], shedRoof: [338, 290], tip: [560, 352], beltStart: [622, 528, 0.22],
      glows: [[415, 462, 10, 0.8], [308, 342, 6, 0.6], [335, 355, 6, 0.6]] },
    furnace: { chimneys: [[453, 53], [619, 104]], intake: [309, 395], archCenter: [411, 456], pourLip: [411, 510],
      fireClip: [[372, 482], [372, 421], [378, 405], [388, 394], [399, 391], [413, 398], [426, 406], [441, 424], [451, 442], [459, 472], [459, 529]],
      intakeClip: [[276, 391], [321, 413], [345, 395], [345, 300], [276, 300]], beltEnd: [302, 384, 0.74], lip: [411, 510, 0.1],
      glows: [[347, 300, 7, 0.7], [400, 317, 7, 0.7], [455, 341, 7, 0.7], [639, 370, 7, 0.6], [692, 353, 7, 0.6]] },
    depot: { stockClip: [[283, 320], [510, 404], [510, 582], [283, 465]], floor: [[286, 447], [396, 411], [509, 453], [509, 581], [286, 467]], doorGround: [[292, 471], [404, 527]],
      glows: [[390, 470, 26, 0.55], [622, 436, 7, 0.6], [715, 389, 7, 0.6]] }
  };
  const FILES = ['mine_s3', 'furnace_s3', 'depot_s3_back', 'depot_s3_front', 'wheel_yellow', 'ground_yard_stone', 'ground_grass'];
  // Placement by connection: a picture is drawn where its own connection place meets the planned one (mine: start of the
  // belt, furnace: end of the belt). OFF is the resulting distance from the planned plot in tiles; it is computed, not chosen.
  // With "#geo=plots" in the address the pictures stay on their plots and the belt line moves instead (for comparison).
  const art = VP.art = { on: true, ready: false, failed: false, img: {}, STAGE: 2, ports: PORTS, OFF: { mine: [0, 0], furnace: [0, 0], depot: [0, 0] }, geo: /geo=plots/.test(location.hash) ? 'plots' : 'ports' };
  // A place of a picture (pixel x, pixel y, height in tiles) in tiles from the corner of its plot.
  art.local = p => { const d = (p[0] - 512) / 60, q = (p[1] - 300 + (p[2] || 0) * 3 * VP.ZH) / 30; return [(q + d) / 2, (q - d) / 2, p[2] || 0]; };
  if (art.geo === 'ports') {
    const L = VP.LAYOUT, m = art.local(PORTS.mine.beltStart), f = art.local(PORTS.furnace.beltEnd);
    art.OFF.mine = [L.beltFrom[0] - L.mine.x - m[0], L.beltFrom[1] - L.mine.y - m[1]]; art.OFF.furnace = [L.beltTo[0] - L.furnace.x - f[0], L.beltTo[1] - L.furnace.y - f[1]];
  }
  // FRONT: the line in front of the open side of the warehouse, where the cooling bed ends and the crane stands.
  const FRONT = { bedY: 9.65, bedEnd: 13.5, pick: [14.0, 9.65], near: 9.28, laneY: 10.5, stopX: 14.5 };
  art.use = stage => art.on && art.ready && stage === art.STAGE;
  art.load = function (done) {
    const src = VP.ART_SRC || {}; let left = FILES.length;
    FILES.forEach(n => { const im = new Image(); im.onload = () => { art.img[n] = im; if (--left === 0) { art.ready = true; if (done) done(); } }; im.onerror = () => { art.failed = true; if (done) done(); }; im.src = src[n] || '../assets/painted/' + n + '.webp'; });
  };

  // ---- pictures at the size of the scene: 3 picture pixels are 1 design pixel
  const cache = {};
  function scaled(name, s) {
    const size = Math.max(2, Math.round(1024 / 3 * s)), c = VP.canvas(size, size), g = c.getContext('2d');
    let from = art.img[name], w = 1024;
    while (w / 2 >= size) { const h = VP.canvas(w / 2, w / 2), hg = h.getContext('2d'); hg.imageSmoothingQuality = 'high'; hg.drawImage(from, 0, 0, w / 2, w / 2); from = h; w /= 2; }   // halved step by step, so small sizes stay clean
    g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, size, size);
    return c;
  }
  function sprites(name, s) {
    const key = name + '|' + s; if (cache[key]) return cache[key];
    const P = PORTS[name], size = Math.max(2, Math.round(1024 / 3 * s)), f = size / 1024, lights = P.glows.map(q => ({ kind: 'glow', x: q[0] * f, y: q[1] * f, r: q[2], a: q[3] }));
    if (name === 'furnace') lights.push({ kind: 'fire', x: P.archCenter[0] * f, y: P.archCenter[1] * f, pts: P.fireClip.map(q => [q[0] * f, q[1] * f]) });
    const one = file => ({ canvas: scaled(file, s), ax: 512 * f, ay: 300 * f, lights: [], s: s });
    const rec = { art: true, off: art.OFF[name], dyn: Object.assign({}, proc(name, art.STAGE, s).dyn) };
    if (name === 'depot') { rec.back = one('depot_s3_back'); rec.front = one('depot_s3_front'); rec.dyn.area = [0.9, 2.9, 4.5, 4.7]; rec.dyn.foot = [0.9, 1.3, 4.7, 4.7]; }   // foot: the open side and the right wall are read from the picture (doorGround, floor); the far edge is an estimate
    else rec.front = one(name + '_s3');
    rec.front.lights = lights;
    return (cache[key] = rec);
  }
  const proc = VP.buildingSprites, drop = VP.dropSprites;
  VP.buildingSprites = (name, stage, s) => art.use(stage) ? sprites(name, s) : proc(name, stage, s);
  VP.dropSprites = function () { drop(); for (const k in cache) delete cache[k]; };
  // The two pulley wheels (delivered wheel picture), for the scene and for the small pictures. ax, ay: where the anchor
  // of the mine picture is. The wheel is turned first and then laid into the plane of the tower, so it stays an ellipse.
  art.wheels = function (g, ax, ay, s, angle) {
    const k = s / 3, b = PORTS.mine.bearings, at = p => [ax + (p[0] - 512) * k, ay + (p[1] - 300) * k], im = art.img.wheel_yellow, out = [];
    for (const i of [1, 0]) { const q = at(b[i]); g.save(); g.translate(q[0], q[1]); g.transform(0.21 * k, 0.105 * k, 0, 0.257 * k, 0, 0); g.rotate(i ? -angle : angle); if (im) g.drawImage(im, -128, -128); g.restore(); out[i] = q; }
    return [out[0], out[1], 124 * k];
  };

  const S = VP.Scene.prototype;
  S.isArt = function (name) { return art.use(this.stages()[name]); };
  S.at = function (name) { const L = VP.LAYOUT[name], o = this.isArt(name) ? art.OFF[name] : [0, 0]; return { x: L.x + o[0], y: L.y + o[1] }; };
  // A place given in picture pixels, as a real pixel of the scene (A) or as a design pixel (AD).
  S.A = function (name, p) { const L = VP.LAYOUT[name], o = art.OFF[name], q = this.W(L.x + o[0], L.y + o[1], 0), k = this.s / 3; return [q[0] + (p[0] - 512) * k, q[1] + (p[1] - 300) * k]; };
  S.AD = function (name, p) { const q = this.A(name, p); return [q[0] / this.s, q[1] / this.s]; };

  // ---- local adapters: where belt, casting and cooling bed begin and end
  S.beltPath = function () {
    const L = VP.LAYOUT, m = this.isArt('mine'), f = this.isArt('furnace');
    return { from: m ? this.port('mine', 'beltStart') : L.beltFrom, to: f ? this.port('furnace', 'beltEnd') : L.beltTo, lead: m ? 0 : 0.8, late: f };
  };
  // A connection place of a painted building in the world.
  S.port = function (name, key) { const a = this.at(name), l = art.local(PORTS[name][key]); return [a.x + l[0], a.y + l[1], l[2]]; };
  S.castPath = function () {
    const L = VP.LAYOUT;
    if (!this.isArt('furnace')) return { lipS: this.W(L.furnace.x + 2.2, L.furnace.y + 4.4, 0.42), mould: L.mould };
    const lip = this.port('furnace', 'lip'); return { lipS: this.A('furnace', PORTS.furnace.pourLip), mould: [lip[0], lip[1] + 0.63, 0.27] };
  };
  // The cooling bed. With the painted warehouse it turns towards the viewer and ends in front of the open side;
  // with the painted furnace it begins in front of the arch.
  S.bedPath = function () {
    const L = VP.LAYOUT, f = this.isArt('furnace'), d = this.isArt('depot'), z = L.bedFrom[2], lip = f ? this.port('furnace', 'lip') : null, BX = f ? lip[0] : 0, a = f ? [BX, lip[1] + 1.0, z] : L.bedFrom, pts = [a];
    if (d) { const x = f ? BX : 10.7; if (!f) pts.push([x, a[1], z]); pts.push([x, FRONT.bedY, z], [FRONT.bedEnd, FRONT.bedY, z]); }
    else { if (f) pts.push([BX, L.bedTo[1], z]); pts.push(L.bedTo); }
    return pts;
  };
  // Drawn after the belt when the furnace is painted: the near walls of its intake cover the ore that falls in.
  S.beltOver = function () {
    if (!this.isArt('furnace')) return;
    const g = this.g, P = PORTS.furnace, sp = VP.buildingSprites('furnace', art.STAGE, this.s).front, q = this.A('furnace', PORTS.anchor);
    g.save(); g.beginPath(); const c = [[262, 386], [276, 391], [321, 413], [345, 395], [356, 392], [356, 446], [321, 462], [262, 432]]; c.forEach((p, i) => { const w = this.A('furnace', p); if (i) g.lineTo(w[0], w[1]); else g.moveTo(w[0], w[1]); }); g.closePath(); g.clip();
    g.drawImage(sp.canvas, q[0] - sp.ax, q[1] - sp.ay); g.restore();
  };
  S.groundArt = function () {
    if (!art.on || !art.ready) return null;
    const a = { mine: this.isArt('mine'), furnace: this.isArt('furnace'), depot: this.isArt('depot') };
    return { key: 'art' + [a.mine, a.furnace, a.depot].join(), is: a, off: art.OFF, laneY: a.depot ? FRONT.laneY : 0, stone: art.img.ground_yard_stone, grass: art.img.ground_grass };
  };
  S.yardArt = function () { return this.isArt('depot') ? FRONT : null; };

  const poly = (scene, name, pts) => { const g = scene.g; g.beginPath(); pts.forEach((p, i) => { const q = scene.A(name, p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); };

  // ---- mine: the tower is painted; wheels, ropes, the tub in the portal and the ore are added
  S.mineArt = function (dt) {
    const sim = this.sim, g = this.g, s = this.s, k = s / 3, P = PORTS.mine, L = VP.LAYOUT.mine;
    const up = sim.cage < 0.5, lift = VP.smooth(up ? sim.cage * 2 : (1 - sim.cage) * 2);
    this.wheel += dt * (up ? 1 : -1) * 4.5 * sim.act.mine * (this.moves() ? 1 : 0);
    this.building('mine', L, 0);
    // The tub: it comes out of the dark of the portal when the cage is near the top, and rolls back in. Cut to the opening.
    const vis = VP.clamp((lift - 0.5) / 0.5, 0, 1);
    if (vis > 0.01) {
      g.save(); poly(this, 'mine', P.portalClip); g.clip();
      const c = this.A('mine', [446 - vis * 30, 468 + vis * 15]), w = 24 * k, h = 17 * k;
      g.fillStyle = '#2f343b'; g.fillRect(c[0] - w / 2, c[1] - h, w, h); g.fillStyle = '#596069'; g.fillRect(c[0] - w / 2, c[1] - h, w, 3 * k);
      g.fillStyle = '#17181b'; g.beginPath(); g.arc(c[0] - w * 0.28, c[1], 3.2 * k, 0, 7); g.arc(c[0] + w * 0.28, c[1], 3.2 * k, 0, 7); g.fill();
      if (up) { g.fillStyle = '#7a5a48'; g.beginPath(); g.ellipse(c[0], c[1] - h, w * 0.42, 4.5 * k, 0, Math.PI, 0); g.fill(); }
      g.restore();
    }
    // Wheels, then the ropes. Their ends are fixed: each rope leaves its wheel at the same place and goes straight down to
    // the deck; one more runs back to the engine house. Marks on them show which way they run.
    const an = this.A('mine', PORTS.anchor), wq = art.wheels(g, an[0], an[1], s, this.wheel), r = wq[2];
    const ropes = P.ropeDown.map((d, i) => [[wq[i][0] + d[0] * k, wq[i][1] + d[1] * k], [wq[i][0] + d[0] * k, wq[i][1] + (d[1] + d[2]) * k]]);
    ropes.push([[wq[0][0] - 25 * k, wq[0][1] - 12 * k], this.A('mine', P.shedRoof)]);
    g.lineCap = 'butt';
    ropes.forEach((q, i) => {
      g.strokeStyle = '#1d1d21'; g.lineWidth = 0.9 * s; g.setLineDash([]); g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); g.stroke();
      g.strokeStyle = 'rgba(190,196,205,.55)'; g.lineWidth = 0.5 * s; g.setLineDash([1.6 * s, 5 * s]); g.lineDashOffset = (i === 1 ? 1 : -1) * this.wheel * r * 0.55; g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(q[1][0], q[1][1]); g.stroke();
    });
    g.setLineDash([]); g.lineDashOffset = 0;
    // Ore: what waits lies in the hopper; a fresh load tips in from the tower.
    g.save(); poly(this, 'mine', P.hopperClip); g.clip();
    const hp = this.A('mine', P.hopperInterior);
    for (let i = 0; i < Math.min(5, sim.hopper); i++) { const o = VP.oreSprite(977 + i * 131, s), w = o.canvas.width * 0.72; g.drawImage(o.canvas, hp[0] - w / 2 + (i - 2) * 5.2 * s + (i % 2) * 2 * s, hp[1] - w * 0.62 + (i % 2 ? -2.4 : 1.2) * s, w, w); }
    g.restore();
    const age = this.t - this.dumped;
    if (age >= 0 && age < 0.7 && this.moves()) {
      const a = this.A('mine', P.tip);
      for (let i = 0; i < 3; i++) { const u = VP.clamp((age - i * 0.09) / 0.42, 0, 1); if (u <= 0 || u >= 1) continue; const o = VP.oreSprite(311 + i * 77, s), w = o.canvas.width * 0.62; g.drawImage(o.canvas, VP.lerp(a[0], hp[0], u) - w / 2 + (i - 1) * 3 * s, VP.lerp(a[1], hp[1] - 5 * s, u * u) - w / 2, w, w); }
    }
    this.dustAt = this.AD('mine', [P.hopperInterior[0], P.hopperInterior[1] - 14]);
  };

  // ---- furnace: fire inside the arch (drawn with the lights), smoke from both rims, sparks at the sill
  S.furnaceArt = function (dt) {
    const sim = this.sim, P = PORTS.furnace;
    this.building('furnace', VP.LAYOUT.furnace, 0);
    if (!this.moves()) return;
    const q = this.q().particles / 130;
    P.chimneys.forEach((c, i) => { if (Math.random() < dt * (1.5 + 9 * sim.act.furnace) * q * (i ? 0.7 : 1)) { const p = this.AD('furnace', c); this.emit('smoke', p[0], p[1] - 1, (Math.random() - 0.5) * 3, -9 - Math.random() * 5, 3.5 + Math.random() * 2, i ? 5 : 6.5); } });
    if (sim.fire > 0.5 && Math.random() < dt * 2.5 * q) { const p = this.AD('furnace', [P.pourLip[0] + (Math.random() - 0.5) * 50, P.pourLip[1] - 12]); this.emit('spark', p[0], p[1], (Math.random() - 0.6) * 26, -20 - Math.random() * 16, 0.7, 1); }
  };

  // ---- warehouse: back picture, the stock cut to the opening, front picture
  const STOCK = { cols: 5, rows: 2, x0: 1.25, dx: 0.6, y0: 3.35, dy: 0.72 };
  S.depotArt = function () {
    const sim = this.sim, L0 = VP.LAYOUT.depot, L = this.at('depot'), g = this.g, s = this.s, per = STOCK.cols * STOCK.rows, layers = Math.ceil(sim.stock / per);
    this.depotPart = 'back'; this.building('depot', L0, 0);
    g.save(); poly(this, 'depot', PORTS.depot.stockClip); g.clip();
    for (let row = 0; row < STOCK.rows; row++) for (let layer = 0; layer < layers; layer++) for (let col = 0; col < STOCK.cols; col++) {
      const i = layer * per + row * STOCK.cols + col; if (i >= sim.stock) continue;
      const q = this.W(L.x + STOCK.x0 + col * STOCK.dx, L.y + STOCK.y0 + row * STOCK.dy, 0.05 + layer * 0.19);
      VP.drawIngot(g, q[0], q[1], s, 0, i * 31 + 7, 1.3);
    }
    g.restore();
    this.depotPart = 'front'; this.building('depot', L0, 0); this.depotPart = null;
    // The hand-over place at the end of the cooling bed, under the crane.
    const q = this.W(FRONT.pick[0], FRONT.pick[1], 0); g.fillStyle = '#6a5a44'; g.beginPath(); g.moveTo(q[0], q[1] - 5 * s); g.lineTo(q[0] + 9 * s, q[1]); g.lineTo(q[0], q[1] + 5 * s); g.lineTo(q[0] - 9 * s, q[1]); g.fill();
  };

  // ---- help for checking: planned connection places (blue) against the ones used with the pictures (pink)
  S.drawPorts = function () {
    const g = this.g, s = this.s, L = VP.LAYOUT;
    const mark = (q, color, text) => { g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 1.2 * s; g.beginPath(); g.moveTo(q[0] - 4 * s, q[1]); g.lineTo(q[0] + 4 * s, q[1]); g.moveTo(q[0], q[1] - 4 * s); g.lineTo(q[0], q[1] + 4 * s); g.stroke(); if (text) { g.font = `600 ${6.5 * s}px system-ui, sans-serif`; g.textAlign = 'left'; g.fillText(text, q[0] + 5 * s, q[1] - 3 * s); } };
    const plan = '#35c8ff', used = '#ff4fd8', w = p => this.W(p[0], p[1], p[2]);
    mark(w(L.beltFrom), plan, 'Band Start'); mark(w(L.beltTo), plan, 'Band Ende'); mark(w(L.mould), plan, 'Guss'); mark(w(L.bedFrom), plan, 'Kühlbett Start'); mark(w(L.bedTo), plan, 'Kühlbett Ende'); mark(w(L.pallet), plan, 'Übergabe');
    const bp = this.beltPath(), bed = this.bedPath(), cp = this.castPath();
    mark(w(bp.from), used); mark(w(bp.to), used); mark(w(cp.mould), used); mark(cp.lipS, used); mark(w(bed[0]), used); mark(w(bed[bed.length - 1]), used);
    if (art.ready) {
      g.strokeStyle = '#ffe14a'; g.lineWidth = 0.8 * s;
      const ring = (name, p) => { const q = this.A(name, p); g.beginPath(); g.arc(q[0], q[1], 3 * s, 0, 7); g.stroke(); };
      if (this.isArt('mine')) { PORTS.mine.bearings.forEach(p => ring('mine', p)); ring('mine', PORTS.mine.outlet); ring('mine', PORTS.mine.hopperInterior); ring('mine', PORTS.mine.portal); poly(this, 'mine', PORTS.mine.portalClip); g.stroke(); }
      if (this.isArt('furnace')) { PORTS.furnace.chimneys.forEach(p => ring('furnace', p)); ring('furnace', PORTS.furnace.intake); ring('furnace', PORTS.furnace.pourLip); poly(this, 'furnace', PORTS.furnace.fireClip); g.stroke(); poly(this, 'furnace', PORTS.furnace.intakeClip.slice(0, 3).concat([[304, 376]])); g.stroke(); }
      if (this.isArt('depot')) { poly(this, 'depot', PORTS.depot.stockClip); g.stroke(); }
    }
  };
})();
