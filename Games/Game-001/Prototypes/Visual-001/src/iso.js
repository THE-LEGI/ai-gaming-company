// Isometric drawing. World: x runs to the lower right of the screen, y to the lower left, z up. One unit is one tile.
// Sizes are "design pixels": the scene is laid out for a width of 400 of them and scaled to the real canvas.
'use strict';
(function () {
  // The permanent projection: 2:1 dimetric, as an orthographic camera turned 45 degrees and looking down 30 degrees.
  // A tile is 40 x 20 design pixels; one tile of height is 20 * sqrt(1.5) = 24.495 design pixels. docs/handover/GEOMETRY.json
  const TW = 40, TH = 20, ZH = TW / 2 * Math.sqrt(1.5);
  VP.TW = TW; VP.TH = TH; VP.ZH = ZH;
  VP.P = (x, y, z) => [(x - y) * TW / 2, (x + y) * TH / 2 - (z || 0) * ZH];

  // ---- Surface textures: small tiles, 16 texture pixels per world unit. Temporary procedural stand-ins for painted ones.
  const TEX = {}, T = 16;
  function tex(name, w, h, draw) { const c = VP.canvas(w, h), g = c.getContext('2d'); draw(g, VP.rng(name.length * 977 + w)); TEX[name] = c; }
  function speckle(g, r, w, h, n, colors, s) { for (let i = 0; i < n; i++) { g.fillStyle = colors[Math.floor(r() * colors.length)]; g.fillRect(r() * w, r() * h, s || 1, s || 1); } }
  VP.makeTextures = function () {
    tex('brick', 32, 32, (g, r) => {
      g.fillStyle = '#6d3b2c'; g.fillRect(0, 0, 32, 32);
      for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) {
        g.fillStyle = VP.mix('#a04e36', ['#b8603f', '#8c4230', '#c06c48', '#96503a'][Math.floor(r() * 4)], r());
        g.fillRect(x * 8 + (y % 2 ? 4 : 0) + 0.5, y * 4 + 0.5, 7, 3);
      }
    });
    tex('stone', 32, 32, (g, r) => {
      g.fillStyle = '#5b5a58'; g.fillRect(0, 0, 32, 32);
      for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) {
        g.fillStyle = VP.mix('#8d8a84', ['#a39f97', '#7b7873', '#96918a'][Math.floor(r() * 3)], r());
        g.fillRect(x * 12 + (y % 2 ? 6 : 0) + 0.7, y * 8 + 0.7, 10.6, 6.6);
      }
      speckle(g, r, 32, 32, 60, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.1)']);
    });
    tex('planks', 32, 32, (g, r) => {
      for (let x = 0; x < 8; x++) { g.fillStyle = VP.mix('#8a5a34', ['#9c6a3e', '#7a4d2c', '#a47444'][Math.floor(r() * 3)], r()); g.fillRect(x * 4, 0, 4, 32); g.fillStyle = 'rgba(40,20,8,.45)'; g.fillRect(x * 4, 0, 0.6, 32); }
      speckle(g, r, 32, 32, 40, ['rgba(40,20,8,.25)', 'rgba(255,220,170,.12)'], 1.5);
    });
    tex('darkwood', 32, 32, (g, r) => {
      for (let x = 0; x < 8; x++) { g.fillStyle = VP.mix('#5e3c22', ['#6b4628', '#52331c'][Math.floor(r() * 2)], r()); g.fillRect(x * 4, 0, 4, 32); g.fillStyle = 'rgba(20,10,4,.5)'; g.fillRect(x * 4, 0, 0.6, 32); }
    });
    tex('slate', 32, 32, (g, r) => {
      g.fillStyle = '#4b5563'; g.fillRect(0, 0, 32, 32);
      for (let y = 0; y < 8; y++) { g.fillStyle = 'rgba(15,20,30,.45)'; g.fillRect(0, y * 4, 32, 0.8); for (let x = 0; x < 8; x++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r() * .1})`; g.fillRect(x * 4 + (y % 2) * 2, y * 4 + 1, 4, 3); } }
    });
    tex('thatch', 32, 32, (g, r) => {
      g.fillStyle = '#7a6a48'; g.fillRect(0, 0, 32, 32);
      for (let i = 0; i < 90; i++) { g.fillStyle = ['rgba(60,48,28,.4)', 'rgba(170,150,100,.35)'][i % 2]; g.fillRect(r() * 32, r() * 32, 0.8, 3 + r() * 5); }
    });
    tex('metal', 32, 32, (g, r) => {
      for (let x = 0; x < 16; x++) { g.fillStyle = x % 2 ? '#8a949c' : '#6e7880'; g.fillRect(x * 2, 0, 2, 32); }
      speckle(g, r, 32, 32, 30, ['rgba(120,70,40,.18)', 'rgba(255,255,255,.08)'], 2);
    });
    tex('steelblue', 32, 32, (g, r) => {
      for (let x = 0; x < 8; x++) { g.fillStyle = x % 2 ? '#4a6c8c' : '#42627f'; g.fillRect(x * 4, 0, 4, 32); }
      speckle(g, r, 32, 32, 30, ['rgba(20,30,40,.2)', 'rgba(255,255,255,.08)'], 2);
    });
    tex('concrete', 32, 32, (g, r) => { g.fillStyle = '#9a968e'; g.fillRect(0, 0, 32, 32); speckle(g, r, 32, 32, 120, ['rgba(0,0,0,.07)', 'rgba(255,255,255,.08)'], 2); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 0, 32, 0.7); g.fillRect(0, 0, 0.7, 32); });
    tex('rock', 32, 32, (g, r) => { g.fillStyle = '#77736c'; g.fillRect(0, 0, 32, 32); speckle(g, r, 32, 32, 70, ['rgba(0,0,0,.14)', 'rgba(255,255,255,.12)', 'rgba(90,110,70,.18)'], 3); });
  };
  VP.TEX = TEX;

  // ---- A painter draws world shapes into one canvas. s: real pixels per design pixel. ox, oy: where world 0,0,0 lies.
  // Light comes from the upper left: faces that look to the lower left (+y) are lit, faces to the lower right (+x) are in shade.
  function Painter(g, s, ox, oy) { this.g = g; this.s = s; this.ox = ox; this.oy = oy; this.lights = []; }
  const pr = Painter.prototype;
  pr.pt = function (x, y, z) { const p = VP.P(x, y, z); return [this.ox + p[0] * this.s, this.oy + p[1] * this.s]; };
  pr.path = function (pts) { const g = this.g; g.beginPath(); pts.forEach((p, i) => { const q = this.pt(p[0], p[1], p[2]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); };
  pr.poly = function (pts, fill, stroke) { const g = this.g; this.path(pts); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = Math.max(0.6, 0.6 * this.s); g.stroke(); } };
  // A flat four-sided face from corner p with the edges u and v (world vectors). tex: a texture name or a colour.
  // light: 1 = as painted, below darker, above lighter.
  pr.face = function (p, u, v, tex, light) {
    if (!tex) return;
    const g = this.g, A = this.pt(p[0], p[1], p[2]), B = this.pt(p[0] + u[0], p[1] + u[1], p[2] + u[2]), D = this.pt(p[0] + v[0], p[1] + v[1], p[2] + v[2]);
    const C = [B[0] + D[0] - A[0], B[1] + D[1] - A[1]];
    g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(D[0], D[1]); g.closePath();
    if (TEX[tex]) {
      const lu = Math.hypot(u[0], u[1], u[2]) * T, lv = Math.hypot(v[0], v[1], v[2]) * T;
      g.save(); g.clip();
      g.transform((B[0] - A[0]) / lu, (B[1] - A[1]) / lu, (D[0] - A[0]) / lv, (D[1] - A[1]) / lv, A[0], A[1]);
      g.fillStyle = g.createPattern(TEX[tex], 'repeat'); g.fillRect(0, 0, lu, lv);
      g.restore();
      g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(D[0], D[1]); g.closePath();
      if (light < 1) { g.fillStyle = `rgba(18,22,40,${(1 - light) * 0.75})`; g.fill(); }
      else if (light > 1) { g.fillStyle = `rgba(255,236,190,${(light - 1) * 0.6})`; g.fill(); }
    } else { g.fillStyle = VP.shade(tex, light); g.fill(); }
    g.strokeStyle = 'rgba(20,18,26,.35)'; g.lineWidth = Math.max(0.5, 0.45 * this.s); g.stroke();
  };
  const L_LEFT = 1.08, L_RIGHT = 0.62, L_TOP = 1.2;
  // A box standing on (x, y, z) with width w (along x), depth d (along y) and height h. m: { top, left, right } or one material.
  pr.box = function (x, y, z, w, d, h, m) {
    if (typeof m === 'string') m = { top: m, left: m, right: m };
    this.face([x, y + d, z + h], [w, 0, 0], [0, 0, -h], m.left, L_LEFT);
    this.face([x + w, y + d, z + h], [0, -d, 0], [0, 0, -h], m.right, L_RIGHT);
    this.face([x, y, z + h], [w, 0, 0], [0, d, 0], m.top, L_TOP);
  };
  // A house with a ridge roof. ridge 'x': the ridge runs along x, the gable ends look along x.
  pr.house = function (x, y, z, w, d, h, rise, ridge, wall, roof, over) {
    const o = over === undefined ? 0.15 : over;
    this.face([x, y + d, z + h], [w, 0, 0], [0, 0, -h], wall, L_LEFT);
    this.face([x + w, y + d, z + h], [0, -d, 0], [0, 0, -h], wall, L_RIGHT);
    if (ridge === 'x') {
      this.poly([[x + w, y + d, z + h], [x + w, y, z + h], [x + w, y + d / 2, z + h + rise]], this.wallColor(wall, L_RIGHT), 'rgba(20,18,26,.35)');   // gable end
      this.face([x - o, y + d / 2, z + h + rise], [w + 2 * o, 0, 0], [0, -d / 2 - o, -rise - o * rise * 2 / d], roof, 0.8);                        // back slope
      this.face([x - o, y + d / 2, z + h + rise], [w + 2 * o, 0, 0], [0, d / 2 + o, -rise - o * rise * 2 / d], roof, 1.12);                        // front slope
    } else {
      this.poly([[x, y + d, z + h], [x + w, y + d, z + h], [x + w / 2, y + d, z + h + rise]], this.wallColor(wall, L_LEFT), 'rgba(20,18,26,.35)');
      this.face([x + w / 2, y - o, z + h + rise], [0, d + 2 * o, 0], [-w / 2 - o, 0, -rise - o * rise * 2 / w], roof, 1.15);
      this.face([x + w / 2, y - o, z + h + rise], [0, d + 2 * o, 0], [w / 2 + o, 0, -rise - o * rise * 2 / w], roof, 0.72);
    }
  };
  const BASE = { brick: '#a2523a', stone: '#8a8780', planks: '#8f5f38', darkwood: '#5e3c22', metal: '#7c868e', steelblue: '#46678a', concrete: '#9a968e', rock: '#77736c', slate: '#4b5563', thatch: '#7a6a48' };
  pr.wallColor = function (wall, light) { const c = BASE[wall] || wall; return light < 1 ? VP.mix('#12162a', c, 1 - (1 - light) * 0.75) : VP.mix(c, '#ffecbe', (light - 1) * 0.6); };
  // An upright cylinder: tanks, chimneys, pipes.
  pr.cyl = function (x, y, z, r, h, color, cap) {
    const g = this.g, s = this.s, a = this.pt(x, y, z), b = this.pt(x, y, z + h), rx = r * TW / 2 * 1.41 * s, ry = rx / 2;
    const grad = g.createLinearGradient(a[0] - rx, 0, a[0] + rx, 0);
    grad.addColorStop(0, VP.shade(color, 1.25)); grad.addColorStop(0.45, color); grad.addColorStop(1, VP.shade(color, 0.5));
    g.beginPath(); g.ellipse(a[0], a[1], rx, ry, 0, 0, Math.PI); g.lineTo(b[0] - rx, b[1]); g.ellipse(b[0], b[1], rx, ry, 0, Math.PI, 0, true); g.closePath();
    g.fillStyle = grad; g.fill(); g.strokeStyle = 'rgba(20,18,26,.4)'; g.lineWidth = Math.max(0.5, 0.45 * s); g.stroke();
    g.beginPath(); g.ellipse(b[0], b[1], rx, ry, 0, 0, Math.PI * 2); g.fillStyle = cap || VP.shade(color, 1.15); g.fill(); g.stroke();
  };
  pr.line = function (a, b, color, width) { const g = this.g, p = this.pt(a[0], a[1], a[2]), q = this.pt(b[0], b[1], b[2]); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.strokeStyle = color; g.lineWidth = Math.max(0.6, width * this.s); g.lineCap = 'round'; g.stroke(); };
  // A window on a wall. side 'L': the wall that looks to the lower left (runs along x at depth y), 'R': the one to the
  // lower right (runs along y at x). a: position along the wall, zb: height of its lower edge. It is remembered as a light.
  pr.window = function (side, x, y, a, zb, w, h, arch) {
    const p = side === 'L' ? [x + a, y, zb + h] : [x, y - a, zb + h], u = side === 'L' ? [w, 0, 0] : [0, -w, 0];
    this.face([p[0] - u[0] * 0.12, p[1] - u[1] * 0.12, p[2] + 0.04], [u[0] * 1.24, u[1] * 1.24, 0], [0, 0, -h - 0.08], side === 'L' ? '#3a2a22' : '#2a1e1a', 1);
    this.face(p, u, [0, 0, -h], side === 'L' ? '#27323c' : '#1c252e', 1);
    const c = this.pt(p[0] + u[0] / 2, p[1] + u[1] / 2, zb + h / 2);
    this.lights.push({ kind: 'window', x: c[0], y: c[1], pts: [this.pt(p[0], p[1], p[2]), this.pt(p[0] + u[0], p[1] + u[1], p[2]), this.pt(p[0] + u[0], p[1] + u[1], p[2] - h), this.pt(p[0], p[1], p[2] - h)] });
  };
  // An arched opening that glows: the furnace mouth, a mine entrance.
  pr.arch = function (side, x, y, a, w, h, glow, color) {
    const g = this.g, n = 10, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, ang = Math.PI * t, px = a + w / 2 - Math.cos(ang) * w / 2, pz = h * 0.55 + Math.sin(ang) * h * 0.45; pts.push(side === 'L' ? [x + px, y, pz] : [x, y - px, pz]); }
    pts.push(side === 'L' ? [x + a + w, y, 0] : [x, y - a - w, 0]); pts.push(side === 'L' ? [x + a, y, 0] : [x, y - a, 0]);
    this.poly(pts, color || '#17100c', 'rgba(20,18,26,.5)');
    const c = this.pt(side === 'L' ? x + a + w / 2 : x, side === 'L' ? y : y - a - w / 2, h * 0.4);
    if (glow) this.lights.push({ kind: glow, x: c[0], y: c[1], w: w, h: h, pts: pts.map(p => this.pt(p[0], p[1], p[2])) });
  };
  pr.lamp = function (x, y, z) { const c = this.pt(x, y, z), g = this.g; g.fillStyle = '#d8d2c0'; g.beginPath(); g.arc(c[0], c[1], 1.3 * this.s, 0, 7); g.fill(); this.lights.push({ kind: 'lamp', x: c[0], y: c[1] }); };
  VP.Painter = Painter;

  // A sprite: a picture of a part of the world plus the point of the picture where its world origin lies.
  // draw(painter) paints with world coordinates relative to that origin. box: [left, top, right, bottom] in design pixels around the origin.
  VP.sprite = function (s, box, draw) {
    const c = VP.canvas((box[2] - box[0]) * s, (box[3] - box[1]) * s), g = c.getContext('2d');
    const p = new Painter(g, s, -box[0] * s, -box[1] * s);
    draw(p, g);
    return { canvas: c, ax: -box[0] * s, ay: -box[1] * s, lights: p.lights, s: s };
  };
})();
