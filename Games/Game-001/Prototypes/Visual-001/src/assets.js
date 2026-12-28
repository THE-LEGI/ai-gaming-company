// Small moving things: ore, ingots, wheels, trees, vehicles, workers, smoke. All drawn by code: TEMPORARY ART.
// What a thing looks like depends on its seed only, so it looks the same from the first frame to the last.
'use strict';
(function () {
  // ---- Ore. Targets of the assignment: 12 outlines, 5 sizes, 6 colours, 8 surfaces, 8 turns. A lump is one small
  // picture made once and kept; the size is applied when it is drawn. Not every combination exists as a picture:
  // pictures are made when a lump with that look first appears.
  const ORE_COLORS = [['#5a4a42', '#8a7466'], ['#7a3f2e', '#b0664a'], ['#8a6a35', '#c09a55'], ['#4c5560', '#7f8c98'], ['#66625c', '#9a958c'], ['#5b4636', '#94745a']];
  VP.ORE = { outlines: 12, sizes: 5, colors: ORE_COLORS.length, surfaces: 8, turns: 8 };
  const SIZES = [0.72, 0.86, 1, 1.14, 1.3];
  const ores = new Map();
  VP.oreLook = seed => ({ outline: seed % 12, size: Math.floor(seed / 12) % 5, color: Math.floor(seed / 60) % 6, surface: Math.floor(seed / 360) % 8, turn: Math.floor(seed / 2880) % 8 });
  VP.oreSprite = function (seed, s) {
    const k = VP.oreLook(seed), key = k.outline + '-' + k.color + '-' + k.surface + '-' + k.turn + '@' + s;
    let sp = ores.get(key);
    if (sp) return sp;
    if (ores.size > 600) ores.clear();
    const R = 7 * s, c = VP.canvas(R * 2 + 4, R * 2 + 4), g = c.getContext('2d'), r = VP.rng(k.outline * 31 + 5), n = 6 + (k.outline % 4), pts = [], turn = k.turn / 8 * Math.PI * 2;
    for (let i = 0; i < n; i++) { const a = turn + i / n * Math.PI * 2 + (r() - 0.5) * 0.5, rad = R * (0.62 + r() * 0.38); pts.push([R + 2 + Math.cos(a) * rad, R + 2 + Math.sin(a) * rad * 0.78]); }
    const col = ORE_COLORS[k.color], grad = g.createLinearGradient(2, 2, R * 2, R * 2);
    grad.addColorStop(0, col[1]); grad.addColorStop(0.55, col[0]); grad.addColorStop(1, VP.shade(col[0], 0.55));
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = grad; g.fill();
    g.save(); g.clip();
    const q = VP.rng(k.surface * 97 + k.outline * 13 + 3), mid = [R + 2 + (q() - 0.5) * R * 0.5, R + 2 + (q() - 0.5) * R * 0.4];
    g.lineWidth = Math.max(0.5, 0.5 * s);
    pts.forEach((p, i) => { if (i % 2 === k.surface % 2) { g.beginPath(); g.moveTo(mid[0], mid[1]); g.lineTo(p[0], p[1]); g.strokeStyle = i % 3 ? 'rgba(20,14,10,.3)' : 'rgba(255,240,220,.22)'; g.stroke(); } });   // broken edges
    if (k.surface & 1) for (let i = 0; i < 5; i++) { g.fillStyle = ['rgba(255,236,170,.75)', 'rgba(220,235,255,.7)'][k.surface >> 2 & 1]; g.fillRect(2 + q() * R * 2, 2 + q() * R * 2, 0.9 * s, 0.9 * s); }                // mineral inclusions
    if (k.surface & 2) { g.beginPath(); let x = 2 + q() * R, y = 2 + q() * R; g.moveTo(x, y); for (let i = 0; i < 4; i++) { x += (q() - 0.2) * R * 0.5; y += (q() - 0.2) * R * 0.5; g.lineTo(x, y); } g.strokeStyle = 'rgba(15,10,8,.55)'; g.stroke(); }   // a crack
    if (k.surface & 4) { g.fillStyle = 'rgba(225,215,195,.22)'; g.fillRect(0, R * 1.1, R * 2 + 4, R); }                                                                                                      // dust on the lower part
    else { g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(R * 0.75, R * 0.7, R * 0.35, R * 0.16, -0.5, 0, 7); g.fill(); }                                                                     // a moist shine
    g.restore();
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.strokeStyle = 'rgba(20,14,12,.5)'; g.lineWidth = Math.max(0.5, 0.45 * s); g.stroke();
    sp = { canvas: c, half: R + 2, scale: SIZES[k.size] };
    ores.set(key, sp);
    return sp;
  };
  // A batch on the belt: one to four lumps. cx, cy: real pixels.
  VP.drawBatch = function (g, batch, cx, cy, s) {
    for (let i = 0; i < batch.lumps; i++) {
      const seed = batch.seed + i * 7577, sp = VP.oreSprite(seed, s), w = sp.canvas.width * sp.scale * 0.62;
      const dx = (VP.hash(seed) - 0.5) * 9 * s * (batch.lumps > 1 ? 1 : 0.2), dy = (VP.hash(seed + 1) - 0.5) * 4 * s - (i > 1 ? 2.2 * s : 0);
      g.drawImage(sp.canvas, cx + dx - w / 2, cy + dy - w * 0.62, w, w);
    }
  };

  // ---- Steel ingot. Always the same shape; the seed gives scratches and the marking, the temperature the colour.
  // heat: 1 = just cast ... 0 = cold.
  VP.ingotColor = function (heat) {
    if (heat > 0.75) return VP.mix('#ff9a2a', '#fff0b0', (heat - 0.75) * 4);
    if (heat > 0.4) return VP.mix('#b6382a', '#ff9a2a', (heat - 0.4) / 0.35);
    if (heat > 0.12) return VP.mix('#6f7884', '#b6382a', (heat - 0.12) / 0.28);
    return '#8d99a8';
  };
  VP.drawIngot = function (g, x, y, s, heat, seed, scale) {
    const k = (scale || 1) * s, w = 9 * k, d = 5 * k, h = 3.2 * k, col = VP.ingotColor(heat), tilt = (VP.hash(seed) - 0.5) * 0.6 * k;
    const A = [x - w, y + tilt], B = [x, y + d * 0.5], C = [x + w * 0.6, y - d * 0.3 - tilt], D = [x - w * 0.4, y - d * 0.8];
    g.fillStyle = VP.shade(col, 0.55); g.beginPath(); g.moveTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(C[0], C[1] + h); g.lineTo(B[0], B[1] + h); g.fill();
    g.fillStyle = VP.shade(col, 0.82); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(B[0], B[1] + h); g.lineTo(A[0], A[1] + h); g.fill();
    g.fillStyle = VP.shade(col, heat > 0.4 ? 1.05 : 1.22); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(D[0], D[1]); g.fill();
    g.strokeStyle = heat > 0.4 ? 'rgba(90,20,10,.4)' : 'rgba(20,24,32,.45)'; g.lineWidth = Math.max(0.5, 0.4 * s); g.stroke();
    if (heat < 0.4) {   // scratches and a production marking show once the ingot has lost its glow
      const t = VP.hash(seed + 5); g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(A[0] + w * (0.3 + t * 0.4), A[1] - d * 0.25); g.lineTo(A[0] + w * (0.6 + t * 0.4), A[1] - d * 0.1); g.stroke();
      g.fillStyle = 'rgba(30,40,55,.5)'; g.fillRect(x - w * 0.35 + t * w * 0.2, y - d * 0.2, 1.6 * k, 1 * k);
    }
  };

  // ---- A pulley wheel seen at the isometric angle.
  VP.drawWheel = function (g, x, y, r, angle, color, s) {
    g.save(); g.translate(x, y); g.scale(1, 0.94); g.lineCap = 'round';
    g.strokeStyle = VP.shade(color, 0.6); g.lineWidth = 2.6 * s; g.beginPath(); g.arc(1.2 * s, 1 * s, r, 0, 7); g.stroke();
    g.strokeStyle = color; g.lineWidth = 2.4 * s; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
    g.lineWidth = 1.2 * s;
    for (let i = 0; i < 6; i++) { const a = angle + i * Math.PI / 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
    g.fillStyle = VP.shade(color, 0.7); g.beginPath(); g.arc(0, 0, r * 0.18, 0, 7); g.fill();
    g.restore();
  };

  // ---- Trees. A few kept pictures; wind is applied when they are drawn.
  const trees = {};
  VP.treeSprite = function (kind, s) {
    const key = kind + '@' + s;
    if (trees[key]) return trees[key];
    const r = VP.rng(kind * 53 + 11), leafy = kind % 5 === 4, h = (leafy ? 34 : 40 + (kind % 3) * 8) * s, w = (leafy ? 30 : 22 + (kind % 2) * 4) * s, c = VP.canvas(w + 4, h + 6), g = c.getContext('2d'), cx = w / 2 + 2;
    g.fillStyle = '#4a3423'; g.fillRect(cx - 1.4 * s, h - 9 * s, 2.8 * s, 12 * s);
    if (leafy) {
      for (let i = 0; i < 9; i++) { const a = r() * 7, d = r() * w * 0.26, rad = w * (0.2 + r() * 0.14), x = cx + Math.cos(a) * d, y = h * 0.42 + Math.sin(a) * d * 0.8; const grd = g.createRadialGradient(x - rad * 0.4, y - rad * 0.5, 1, x, y, rad); grd.addColorStop(0, '#9aa64a'); grd.addColorStop(0.6, '#5f7a34'); grd.addColorStop(1, '#324a26'); g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
    } else {
      const tiers = 6, base = ['#2f5a3c', '#2a5238', '#35624a'][kind % 3];
      for (let i = 0; i < tiers; i++) {
        const t = i / (tiers - 1), y0 = h - 8 * s - (h - 12 * s) * (1 - t) * 1.0, half = w / 2 * (0.25 + 0.75 * t), top = y0 - (h / tiers) * 1.35;
        g.beginPath(); g.moveTo(cx, top); g.lineTo(cx + half, y0); g.lineTo(cx + half * 0.3, y0 - 2 * s); g.lineTo(cx, y0 + 1.5 * s); g.lineTo(cx - half * 0.35, y0 - 2 * s); g.lineTo(cx - half, y0); g.closePath();
        const grd = g.createLinearGradient(cx - half, 0, cx + half, 0); grd.addColorStop(0, VP.mix(base, '#b9c26a', 0.45)); grd.addColorStop(0.45, base); grd.addColorStop(1, VP.shade(base, 0.55));
        g.fillStyle = grd; g.fill();
      }
    }
    return (trees[key] = { canvas: c, w: c.width, h: c.height, foot: h + 2 * s });
  };

  // ---- A soft round puff for smoke, dust and steam, and a soft light.
  let puffs = {};
  VP.puff = function (color) {
    if (puffs[color]) return puffs[color];
    const c = VP.canvas(48, 48), g = c.getContext('2d'), grd = g.createRadialGradient(24, 24, 2, 24, 24, 24);
    grd.addColorStop(0, VP.rgba(color, 0.9)); grd.addColorStop(0.5, VP.rgba(color, 0.45)); grd.addColorStop(1, VP.rgba(color, 0));
    g.fillStyle = grd; g.fillRect(0, 0, 48, 48);
    return (puffs[color] = c);
  };

  // ---- Vehicles, seen driving to the lower right. Drawn fresh into a kept picture per size.
  const cars = {};
  VP.vehicle = function (kind, s) {
    const key = kind + '@' + s;
    if (cars[key]) return cars[key];
    const sp = VP.sprite(s, [-45, -40, 45, 34], p => {
      if (kind === 'truck') {
        [[-0.75, 0.32], [0.55, 0.32]].forEach(q => { const c = p.pt(q[0], q[1], 0.12); p.g.fillStyle = '#1b1b1f'; p.g.beginPath(); p.g.ellipse(c[0], c[1], 3.6 * s, 4.4 * s, 0.5, 0, 7); p.g.fill(); p.g.fillStyle = '#6b6f76'; p.g.beginPath(); p.g.arc(c[0], c[1], 1.4 * s, 0, 7); p.g.fill(); });
        p.box(-1.05, -0.3, 0.22, 1.5, 0.62, 0.1, '#4a4038');                                                  // frame under the load
        p.box(-1.05, -0.3, 0.32, 1.45, 0.06, 0.22, 'planks'); p.face([-1.05, 0.32, 0.54], [1.45, 0, 0], [0, 0, -0.22], 'planks', 1.05);   // side boards
        p.box(0.48, -0.28, 0.22, 0.5, 0.58, 0.62, '#3f7f7a'); p.box(0.98, -0.26, 0.22, 0.34, 0.54, 0.34, '#35706c');                     // cab and bonnet
        p.face([0.5, 0.3, 0.8], [0.3, 0, 0], [0, 0, -0.26], '#22303a', 1); p.face([0.98, 0.26, 0.8], [0, -0.5, 0], [0, 0, -0.22], '#1a262e', 1);
        p.lights.push({ kind: 'head', x: p.pt(1.34, 0.18, 0.4)[0], y: p.pt(1.34, 0.18, 0.4)[1] });
      } else {   // a flat wagon behind a small shunting engine
        [-1.3, -0.5, 0.6, 1.25].forEach(x => { const c = p.pt(x, 0.3, 0.1); p.g.fillStyle = '#1b1b1f'; p.g.beginPath(); p.g.ellipse(c[0], c[1], 2.8 * s, 3.4 * s, 0.5, 0, 7); p.g.fill(); });
        p.box(-1.55, -0.3, 0.2, 1.5, 0.6, 0.12, '#5a4636'); p.box(-1.55, -0.3, 0.32, 0.06, 0.6, 0.2, '#3b3530');
        p.box(0.15, -0.3, 0.2, 1.3, 0.6, 0.12, '#2f3338'); p.box(0.2, -0.26, 0.32, 0.55, 0.52, 0.62, '#b5732a'); p.box(0.75, -0.24, 0.32, 0.62, 0.48, 0.38, '#a5672a');
        p.face([0.22, 0.26, 0.86], [0.4, 0, 0], [0, 0, -0.24], '#22303a', 1);
        p.lights.push({ kind: 'head', x: p.pt(1.4, 0.1, 0.5)[0], y: p.pt(1.4, 0.1, 0.5)[1] });
      }
    });
    return (cars[key] = sp);
  };
  // ---- A worker: a few strokes. step swings the legs, clothes come from the seed.
  const CLOTHES = ['#2f5f9a', '#c2622a', '#5c6b78', '#3f7a4a'];
  VP.drawWorker = function (g, x, y, s, seed, step, busy) {
    const c = CLOTHES[seed % CLOTHES.length], sw = Math.sin(step) * 1.6 * s;
    g.lineCap = 'round'; g.strokeStyle = '#2a2f3a'; g.lineWidth = 1.5 * s;
    g.beginPath(); g.moveTo(x - 0.8 * s, y - 5 * s); g.lineTo(x - 0.8 * s - sw, y); g.moveTo(x + 0.8 * s, y - 5 * s); g.lineTo(x + 0.8 * s + sw, y); g.stroke();
    g.fillStyle = c; g.fillRect(x - 2.1 * s, y - 10.5 * s, 4.2 * s, 6 * s);
    g.strokeStyle = c; g.lineWidth = 1.3 * s; g.beginPath(); g.moveTo(x - 2.2 * s, y - 9.5 * s); g.lineTo(x - 3.2 * s, y - (busy ? 9 : 6) * s + (busy ? Math.sin(step * 3) * s : 0)); g.moveTo(x + 2.2 * s, y - 9.5 * s); g.lineTo(x + 3.2 * s, y - 6 * s); g.stroke();
    g.fillStyle = '#e2b48c'; g.beginPath(); g.arc(x, y - 12.2 * s, 1.7 * s, 0, 7); g.fill();
    g.fillStyle = seed % 3 ? '#e8b520' : '#e9e4d6'; g.beginPath(); g.arc(x, y - 12.8 * s, 1.9 * s, Math.PI, 0); g.fill();
  };
  VP.dropSmall = function () { ores.clear(); for (const k in trees) delete trees[k]; for (const k in cars) delete cars[k]; };
})();
