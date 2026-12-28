// The landscape: ground, river, yard, road, rails, rocks, plants. Painted once into a kept picture and painted again
// only when something about it changes (size, building stages, snow, wetness). The land has no edge: it is painted
// over the whole picture, whatever its shape. TEMPORARY ART, drawn by code.
'use strict';
(function () {
  const L = () => VP.LAYOUT;
  // The paved yard the factory stands on. It grows a little with the stages.
  const YARD = [[0.4, 7], [0.8, 2], [3.5, 1], [7.3, 0.3], [12.2, 0.5], [14.8, 3.2], [17.3, 4], [17.7, 9.4], [16.4, 11.4], [9, 11.6], [4.2, 11.3], [1.4, 9.4]];
  const RIVER = [[3.5, -8.5], [6.2, -5.4], [8.8, -3.8], [11.8, -2.6], [15.5, -1.4], [21, 0]];
  // With delivered pictures the buildings are larger and stand a little apart: the yard reaches further.
  const YARD_ART = [[-1.1, 7.2], [-0.8, 1.6], [3.5, 0.5], [6.8, -1.0], [12.4, -1.0], [14.8, 3.4], [18.9, 4.6], [19.2, 10.8], [17.6, 12.7], [9, 12.8], [4.2, 12.2], [0.4, 9.8]];
  VP.inYard = (x, y) => x > 0.2 && x < 17.9 && y > 0.2 && y < 11.7;
  VP.nearRiver = (x, y) => { for (let i = 0; i < RIVER.length - 1; i++) for (let t = 0; t <= 1; t += 0.25) if (Math.hypot(RIVER[i][0] + (RIVER[i + 1][0] - RIVER[i][0]) * t - x, RIVER[i][1] + (RIVER[i + 1][1] - RIVER[i][1]) * t - y) < 1.9) return true; return false; };

  // Where plants stand: the same places every time.
  VP.plantTrees = function () {
    const r = VP.rng(4242), out = [];
    for (let i = 0; i < 900 && out.length < 150; i++) {
      const x = -14 + r() * 44, y = -14 + r() * 40, d = x + y, kind = Math.floor(r() * 5), scale = 0.8 + r() * 0.5;
      if (d < -6 || d > 40 || x - y < -11 || x - y > 19) continue;                                   // outside every picture
      if (x > -1.6 && x < 19.6 && y > -1.4 && y < 13.6) continue;                                        // factory, road and rails
      if (VP.nearRiver(x, y)) continue;
      if (y > 9.6 && y < 13.4) continue;                                                             // the road and the track run on to both sides
      if (out.some(t => Math.hypot(t.x - x, t.y - y) < 1.1)) continue;
      out.push({ x: x, y: y, kind: kind, scale: scale, phase: r() * 7 });
    }
    return out.sort((a, b) => a.x + a.y - b.x - b.y);
  };

  // Paints the ground. view: { g, s, w, h, W(x, y, z) -> real pixel }, opt: { stages, snow, wet, quality, trees }.
  VP.paintGround = function (view, opt) {
    const g = view.g, s = view.s, W = view.W, r = VP.rng(99), w = view.w, h = view.h;
    const path = pts => { g.beginPath(); pts.forEach((p, i) => { const q = W(p[0], p[1], p[2] || 0); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); };
    let grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#6f9a86'); grd.addColorStop(0.25, '#5f9150'); grd.addColorStop(1, '#4a7a36');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const A = opt.art, yard = A && (A.is.mine || A.is.furnace || A.is.depot) ? YARD_ART : YARD;
    // A flat, repeating picture laid on the ground: per: how many of its pixels make one tile.
    const lay = (img, per, alpha) => { const o = W(0, 0), k = s / per; g.save(); g.globalAlpha = alpha; g.transform(20 * k, 10 * k, -20 * k, 10 * k, o[0], o[1]); g.fillStyle = g.createPattern(img, 'repeat'); g.fillRect(-40 * per, -40 * per, 100 * per, 100 * per); g.restore(); };
    if (A) { lay(A.grass, 64, 1); g.globalAlpha = 0.42; g.fillStyle = grd; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
    for (let i = 0; i < 260; i++) {   // patches of other greens
      const x = r() * w, y = r() * h, rad = (10 + r() * 34) * s;
      g.fillStyle = ['rgba(120,160,70,.16)', 'rgba(50,90,40,.16)', 'rgba(160,170,90,.1)'][i % 3]; g.beginPath(); g.ellipse(x, y, rad, rad * 0.45, 0, 0, 7); g.fill();
    }
    for (let i = 0; i < (A ? 300 : 1100); i++) { const x = r() * w, y = r() * h; g.strokeStyle = i % 2 ? 'rgba(40,80,35,.35)' : 'rgba(150,190,90,.3)'; g.lineWidth = 0.7 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2 * s, y - (2 + r() * 2.5) * s); g.stroke(); }   // blades of grass

    // River: comes out of the forest at the back and leaves to the right.
    const bank = (off, wide) => { const a = [], b = []; RIVER.forEach((p, i) => { const n = RIVER[Math.min(i + 1, RIVER.length - 1)], m = RIVER[Math.max(i - 1, 0)], dx = n[0] - m[0], dy = n[1] - m[1], len = Math.hypot(dx, dy); a.push([p[0] - dy / len * wide + off, p[1] + dx / len * wide]); b.unshift([p[0] + dy / len * wide + off, p[1] - dx / len * wide]); }); return a.concat(b); };
    path(bank(0, 1.45)); g.fillStyle = '#7d7a6c'; g.fill();
    path(bank(0, 1.15)); grd = g.createLinearGradient(0, 0, w, h * 0.5); grd.addColorStop(0, '#5f97a8'); grd.addColorStop(1, '#3f7f96'); g.fillStyle = grd; g.fill();
    for (let i = 0; i < 26; i++) { const t = r(), k = Math.min(RIVER.length - 2, Math.floor(t * (RIVER.length - 1))), f = t * (RIVER.length - 1) - k, side = r() < 0.5 ? -1 : 1, px = VP.lerp(RIVER[k][0], RIVER[k + 1][0], f), py = VP.lerp(RIVER[k][1], RIVER[k + 1][1], f), q = W(px + side * 0.2, py + side * (1.25 + r() * 0.3)); g.fillStyle = ['#8f8b82', '#a39e92', '#6f6c66'][i % 3]; g.beginPath(); g.ellipse(q[0], q[1], (3 + r() * 4) * s, (2 + r() * 2) * s, 0, 0, 7); g.fill(); }

    // Yard: trodden earth at first, then gravel, then stone slabs.
    const top = Math.max(opt.stages.mine, opt.stages.furnace, opt.stages.depot);
    g.save(); path(yard); g.clip();
    g.fillStyle = ['#8c7658', '#8f8573', '#99958b', '#9c9a94', '#a2a19c'][top]; g.fillRect(0, 0, w, h);
    if (A && top >= 2) { lay(A.stone, 150, 1); g.fillStyle = 'rgba(120,124,128,.2)'; g.fillRect(0, 0, w, h); }
    else if (top >= 2) {   // joints of the slabs
      g.strokeStyle = 'rgba(60,58,55,.32)'; g.lineWidth = 0.6 * s;
      for (let i = -14; i < 34; i++) { let a = W(i, -3), b = W(i, 14); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); a = W(-3, i * 0.8); b = W(22, i * 0.8); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    }
    for (let i = 0; i < 700; i++) { const q = W(r() * 20, -1 + r() * 13); g.fillStyle = ['rgba(40,34,26,.13)', 'rgba(255,245,225,.12)', 'rgba(70,90,50,.1)'][i % 3]; g.fillRect(q[0], q[1], (1 + r() * 2.5) * s, (0.6 + r()) * s); }
    g.restore();
    path(yard); g.strokeStyle = 'rgba(70,95,45,.5)'; g.lineWidth = 3 * s; g.lineJoin = 'round'; g.stroke();

    // Road for the vehicles: from the left edge past the loading place and out to the lower right.
    const roadY = A && A.laneY ? A.laneY : L().roadY;
    path([[-16, roadY - 0.55], [36, roadY - 0.55], [36, roadY + 0.55], [-16, roadY + 0.55]]); g.fillStyle = top >= 2 ? '#8b8983' : '#86704f'; g.fill();
    g.strokeStyle = 'rgba(50,42,30,.35)'; g.lineWidth = 1.1 * s;
    [-0.28, 0.28].forEach(o => { const a = W(-16, roadY + o), b = W(36, roadY + o); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
    // Railway track: comes with the warehouse of stage 60.
    if (opt.stages.depot >= 3) {
      path([[-16, L().railY - 0.5], [36, L().railY - 0.5], [36, L().railY + 0.5], [-16, L().railY + 0.5]]); g.fillStyle = '#7f786c'; g.fill();
      for (let x = -16; x < 36; x += 0.42) { path([[x, L().railY - 0.4], [x + 0.16, L().railY - 0.4], [x + 0.16, L().railY + 0.4], [x, L().railY + 0.4]]); g.fillStyle = '#5a4332'; g.fill(); }
      [-0.26, 0.26].forEach(o => { const a = W(-16, L().railY + o, 0.05), b = W(36, L().railY + o, 0.05); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = '#3d4046'; g.lineWidth = 1.6 * s; g.stroke(); g.strokeStyle = 'rgba(210,215,225,.6)'; g.lineWidth = 0.5 * s; g.stroke(); });
    }
    // Shadows of the buildings, falling to the lower right.
    g.fillStyle = 'rgba(20,24,40,.24)'; g.beginPath();
    const shadow = (x0, y0, x1, y1, hh) => { const d = hh * 0.55, e = hh * 0.22; [[[x0 + d, y0 + e], [x1 + d, y0 + e], [x1 + d, y1 + e], [x0 + d, y1 + e]], [[x1, y0], [x1 + d, y0 + e], [x1 + d, y1 + e], [x1, y1]], [[x0, y1], [x1, y1], [x1 + d, y1 + e], [x0 + d, y1 + e]]].forEach(pp => { pp.forEach((p, i) => { const q = W(p[0], p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); }); };
    const st = opt.stages, m = L().mine, f = L().furnace, dp = L().depot;
    const is = A ? A.is : {}, off = (n, p) => ({ x: p.x + A.off[n][0], y: p.y + A.off[n][1] });
    if (is.mine) { const p = off('mine', m); shadow(p.x + 0.7, p.y + 1.0, p.x + 3.6, p.y + 3.8, 2.4); shadow(p.x + 3.6, p.y + 1.2, p.x + 5.3, p.y + 3.0, 0.9); }
    else shadow(m.x + 0.9, m.y + 2, m.x + 2.1, m.y + 3.2, 1.2 + st.mine * 0.5);
    if (is.furnace) { const p = off('furnace', f); shadow(p.x + 0.2, p.y + 0.2, p.x + 4.3, p.y + 4.5, 2.1); }
    else shadow(f.x + [1.2, 0.7, 0.45, 0.4, 0.3][st.furnace], f.y + [2.5, 1.9, 1.3, 1.2, 0.6][st.furnace], f.x + [3.1, 3.5, 3.7, 3.7, 4.3][st.furnace], f.y + 4.4, 1.6 + st.furnace * 0.35);
    if (is.depot) shadow(dp.x + 0.1, dp.y + 0.1, dp.x + 4.9, dp.y + 4.9, 1.9);
    else shadow(dp.x + [0.6, 0.4, 0.3, 0.2, 0.1][st.depot], dp.y + [1.3, 1.0, 0.8, 0.6, 0.4][st.depot], dp.x + [3.2, 3.6, 3.7, 4.0, 4.4][st.depot], dp.y + [3.6, 4.0, 4.2, 4.3, 4.4][st.depot], 1.3 + st.depot * 0.3);
    g.fill();

    // Stones and flowers in the grass.
    for (let i = 0; i < 70; i++) {
      const x = -12 + r() * 40, y = -12 + r() * 38; if (VP.inYard(x, y) || VP.nearRiver(x, y) || (y > 9.8 && y < 12.8)) continue;
      const q = W(x, y);
      if (i % 3 === 0) { const rw = (3 + r() * 6) * s; grd = g.createLinearGradient(q[0] - rw, q[1] - rw, q[0] + rw, q[1]); grd.addColorStop(0, '#aaa69b'); grd.addColorStop(1, '#5d5a57'); g.fillStyle = grd; g.beginPath(); g.ellipse(q[0], q[1], rw, rw * 0.6, 0, 0, 7); g.fill(); }
      else for (let k = 0; k < 6; k++) { g.fillStyle = ['#e9a8c2', '#f3d9e4', '#f0d36a'][i % 3]; g.beginPath(); g.arc(q[0] + (r() - 0.5) * 14 * s, q[1] + (r() - 0.5) * 7 * s, 0.9 * s, 0, 7); g.fill(); }
    }
    // Far forest in the haze at the top: the land goes on.
    for (let row = 0; row < 3; row++) for (let i = 0; i < 46; i++) { const sp = VP.treeSprite(i % 4, s), k = 0.42 + row * 0.1, x = (i / 45) * w * 1.1 - w * 0.05 + (r() - 0.5) * 12 * s, y = (4 + row * 11 + r() * 5) * s; g.globalAlpha = 0.75 + row * 0.1; g.drawImage(sp.canvas, x - sp.w * k / 2, y - sp.h * k * 0.72, sp.w * k, sp.h * k); }
    g.globalAlpha = 1;
    grd = g.createLinearGradient(0, 0, 0, 70 * s); grd.addColorStop(0, 'rgba(176,205,206,.62)'); grd.addColorStop(1, 'rgba(176,205,206,0)'); g.fillStyle = grd; g.fillRect(0, 0, w, 70 * s);
    // Trees that do not move (when the picture is kept calm they are all painted here).
    if (opt.trees) opt.trees.forEach(t => { const sp = VP.treeSprite(t.kind, s), q = W(t.x, t.y); g.drawImage(sp.canvas, q[0] - sp.w * t.scale / 2, q[1] - sp.foot * t.scale, sp.w * t.scale, sp.h * t.scale); });
    // Weather on the ground.
    if (opt.wet > 0) {
      g.fillStyle = `rgba(28,36,52,${0.22 * opt.wet})`; g.fillRect(0, 0, w, h);
      const rp = VP.rng(31);
      for (let i = 0; i < 16; i++) { const q = W(1.5 + rp() * 15, 6.3 + rp() * 4.8), rw = (7 + rp() * 12) * s; grd = g.createLinearGradient(q[0], q[1] - rw * 0.4, q[0], q[1] + rw * 0.4); grd.addColorStop(0, `rgba(150,180,200,${0.55 * opt.wet})`); grd.addColorStop(1, `rgba(70,95,120,${0.5 * opt.wet})`); g.fillStyle = grd; g.beginPath(); g.ellipse(q[0], q[1], rw, rw * 0.36, 0, 0, 7); g.fill(); }
    }
    if (opt.snow > 0) {
      g.fillStyle = `rgba(238,244,250,${0.78 * opt.snow})`; g.fillRect(0, 0, w, h);
      const rs = VP.rng(77);
      for (let i = 0; i < 240; i++) { g.fillStyle = i % 2 ? `rgba(255,255,255,${0.3 * opt.snow})` : `rgba(190,205,225,${0.22 * opt.snow})`; g.beginPath(); g.ellipse(rs() * w, rs() * h, (10 + rs() * 26) * s, (3 + rs() * 6) * s, 0, 0, 7); g.fill(); }
      path(bank(0, 1.0)); g.fillStyle = `rgba(70,120,140,${0.75 * opt.snow})`; g.fill();   // the river stays open
    }
  };
  VP.RIVER = RIVER;
})();
