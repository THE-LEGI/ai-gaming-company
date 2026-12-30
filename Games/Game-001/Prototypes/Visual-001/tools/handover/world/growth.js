// Visible growth of the three buildings (ALPHA 02). Display only: it reads the counts the page around the world sends (ui.growth) and never
// touches simulation, camera or economy. Without ui.growth nothing is drawn and the picture is the same as before.
(function (root) {
  'use strict';
  const TIERS = [2, 5, 10, 25];       // from this many machines on, one more extension stands beside the building (model.js repeats the list; a test compares them)
  const tier = count => TIERS.filter(n => count >= n).length;
  // free standing places [x, y] in world tiles, checked against solids, lanes, crane zone and walking routes (alpha02/world.check.cjs)
  const UNITS = {
    mine: { name: 'Bergwerk', half: [0.5, 0.42], h: 0.75, spots: [[5.3, 7.3], [4.0, 7.3], [2.7, 7.3], [1.4, 7.3]], beacons: [[5.3, 8.3], [4.0, 8.3], [2.7, 8.3], [1.4, 8.3]], badge: [3.3, 6.3, 1.5] },
    smelter: { name: 'Ofen', half: [0.34, 0.3], h: 1.25, spots: [[10.05, 8.45], [10.05, 7.55], [10.05, 6.65], [10.05, 5.75]], beacons: [[10.65, 8.45], [10.65, 7.55], [10.65, 6.65], [10.65, 5.75]], badge: [9.6, 3.0, 4.1] },
    depot: { name: 'Lager', half: [0.17, 0.27], h: 0.9, spots: [[17.02, 7.9], [17.02, 7.25], [17.02, 6.6], [17.02, 5.95]], beacons: [[17.0, 8.4], [17.0, 5.45], [17.0, 5.15], [17.0, 4.85]], badge: [14.6, 6.9, 3.3] }
  };
  const footprints = () => Object.keys(UNITS).reduce((out, id) => out.concat(UNITS[id].spots.map((p, i) => [id + ' unit ' + (i + 1), p[0] - UNITS[id].half[0], p[1] - UNITS[id].half[1], p[0] + UNITS[id].half[0], p[1] + UNITS[id].half[1]]), UNITS[id].beacons.map((p, i) => [id + ' beacon ' + (i + 1), p[0] - 0.07, p[1] - 0.07, p[0] + 0.07, p[1] + 0.07])), []);
  const RISE = 0.7, PULSE = 1.8;       // seconds
  function create(K) {
    const { g, P, col, poly, line, sbox, prism, circle, shadow, boxPts, glow, ui, env, NX, NY, NZ, hash, clamp, css } = K;
    let seen = null; const born = {}, pulse = {}; let queue = [], texts = [], slot = {};      // texts: the boxes of what labels() wrote last
    const now = () => performance.now() / 1000;
    const snow = pts => { if (env.snowCover > 0.05) poly(g, pts, K.snowCss(clamp(env.snowCover, 0, 0.9))); };
    // compares the counts with those of the last frame: a change starts the pulse, a new extension rises from the ground
    function read() {
      const G = ui.growth; if (!G) { seen = null; return null; }
      for (const id of Object.keys(UNITS)) { const a = G[id] || { count: 1, level: 0 }, b = seen && seen[id];
        if (b && (a.count > b.count || a.level > b.level)) { pulse[id] = { t: now(), text: a.count > b.count ? '+' + (a.count - b.count) : 'Tempo ×' + 2 ** a.level };
          for (let k = tier(b.count); k < tier(a.count); k++) born[id + k] = now(); for (let k = b.level; k < Math.min(4, a.level); k++) born[id + 'b' + k] = now(); } }
      seen = JSON.parse(JSON.stringify(G)); return G;
    }
    const rise = key => { const t = born[key]; if (t === undefined || ui.reduceMotion) return 1; const u = clamp((now() - t) / RISE, 0, 1); return 1 - (1 - u) * (1 - u); };
    // ---- the three kinds of extension. k = 0..1 while it rises
    function oreBay(x, y, i, k) {
      const x0 = x - 0.5, x1 = x + 0.5, y0 = y - 0.42, y1 = y + 0.42, z = 0.42 * k;
      shadow(g, boxPts([x0, y0, 0], [x1, y0 + 0.1, z]), 0.8);
      sbox(g, [x0, y0, 0], [x1, y1, 0.05], [112, 100, 86]);
      sbox(g, [x0, y0, 0.05], [x1, y0 + 0.1, z], [130, 92, 58], { edge: 1 }); sbox(g, [x0, y0 + 0.1, 0.05], [x0 + 0.1, y1, z], [122, 86, 54], { edge: 1 });
      // ore heap: stacked rings, then loose lumps with a few bright seams
      for (let r = 0; r < 4; r++) prism(g, circle(x + 0.02, y + 0.03, 0.36 - 0.08 * r, 9), 0.05 + 0.11 * r * k, 0.05 + 0.11 * (r + 1) * k, [66 + 5 * r, 56 + 4 * r, 52 + 3 * r]);
      for (let n = 0; n < 9; n++) { const a = hash(i, n) * 6.28, d = 0.05 + 0.27 * hash(i, n + 20), q = P([x + Math.cos(a) * d, y + Math.sin(a) * d, (0.47 - d) * k + 0.05]), s = (2.5 + 2.5 * hash(i, n + 40)) * K.sc; g.fillStyle = n % 3 ? css([150, 104, 66]) : css([224, 164, 74]); g.fillRect(q[0] - s, q[1] - s, 2 * s, 1.6 * s); }
      sbox(g, [x1 - 0.1, y0 + 0.1, 0.05], [x1, y1 - 0.2, 0.2 * k], [122, 86, 54]);
      snow([[x0, y0, z], [x1, y0, z], [x1, y0 + 0.1, z], [x0, y0 + 0.1, z]]);
    }
    function kiln(x, y, i, k) {
      const S = K.S, hot = S.fur.heat > 0.1, h = 0.55 * k;
      shadow(g, boxPts([x - 0.28, y - 0.28, 0], [x + 0.28, y + 0.28, 0.8 * k]), 0.8);
      sbox(g, [x - 0.34, y - 0.3, 0], [x + 0.34, y + 0.3, 0.08], [116, 112, 104]);
      prism(g, circle(x, y, 0.28, 10), 0.08, 0.08 + h, [166, 82, 58]); prism(g, circle(x, y, 0.29, 10), 0.08 + 0.55 * h, 0.08 + 0.68 * h, [84, 80, 76]);
      prism(g, circle(x, y, 0.19, 10), 0.08 + h, 0.08 + 1.35 * h, [150, 74, 52], [120, 60, 44]);
      sbox(g, [x - 0.07, y - 0.07, 0.08 + 1.3 * h], [x + 0.07, y + 0.07, 0.08 + 1.3 * h + 0.45 * k], [96, 88, 82], { top: [30, 26, 24] });
      // mouth towards the viewer, glowing while the furnace burns
      const m = [[x - 0.1, y + 0.285, 0.1], [x - 0.1, y + 0.285, 0.1 + 0.22 * k], [x, y + 0.285, 0.1 + 0.3 * k], [x + 0.1, y + 0.285, 0.1 + 0.22 * k], [x + 0.1, y + 0.285, 0.1]];
      poly(g, m, hot ? css([255, 150 + 60 * Math.sin(K.tNow * 7 + i), 60]) : css([38, 22, 16]));
      if (hot) { glow([x, y + 0.35, 0.22], 0.55, css([255, 140, 50]), 0.4 * (0.5 + 0.5 * env.dark));
        if (!ui.reduceMotion) for (let n = 0; n < 3; n++) { const u = (K.tNow * 0.45 + n / 3 + i * 0.21) % 1, q = P([x + 0.1 * u, y - 0.05 * u, 0.55 + 1.3 * h + 0.8 * u]); g.fillStyle = css([150, 146, 140], 0.42 * (1 - u) * k); g.beginPath(); g.arc(q[0], q[1], (6 + 14 * u) * K.sc, 0, 6.29); g.fill(); } }
      snow(circle(x, y, 0.19, 10).map(p => [p[0], p[1], 0.08 + 1.35 * h]));
    }
    function goods(x, y, i, k) {
      const x0 = x - 0.17, x1 = x + 0.17, y0 = y - 0.27, y1 = y + 0.27;
      shadow(g, boxPts([x0, y0, 0], [x1, y1, 0.7 * k]), 0.8);
      sbox(g, [x0, y0, 0], [x1, y1, 0.07], [150, 112, 70], { edge: 1 });
      const box = (z0, z1, rgb) => { sbox(g, [x0 + 0.01, y0 + 0.02, z0], [x1 - 0.01, y1 - 0.02, z1], rgb, { edge: 1 }); for (let r = 1; r < 4; r++) line(g, [[x1 - 0.01, y0 + 0.02 + r * 0.125, z0 + 0.03], [x1 - 0.01, y0 + 0.02 + r * 0.125, z1 - 0.03]], 'rgba(0,0,0,.28)', Math.max(1, 1.5 * K.sc)); };
      const paint = [[196, 92, 52], [62, 118, 166], [208, 160, 52], [80, 140, 100]];
      box(0.07, 0.07 + 0.38 * k, paint[i % 4]); if (i >= 2) box(0.07 + 0.38 * k, 0.07 + 0.72 * k, paint[(i + 1) % 4]);
      else for (let r = 0; r < 3; r++) sbox(g, [x0 + 0.06, y0 + 0.06 + 0.16 * r, 0.07 + 0.38 * k], [x1 - 0.06, y0 + 0.16 + 0.16 * r, 0.07 + 0.5 * k], [150, 170, 186], { edge: 1 });
      const zt = 0.07 + (i >= 2 ? 0.72 : 0.38) * k; snow([[x0, y0, zt], [x1, y0, zt], [x1, y1, zt], [x0, y1, zt]]);
    }
    // one amber lamp on a post for every speed level
    function beacon(x, y, k) {
      const z = 0.95 * k; line(g, [[x, y, 0], [x, y, z]], col([70, 74, 80], NX), Math.max(1.5, 3 * K.sc));
      sbox(g, [x - 0.07, y - 0.07, z], [x + 0.07, y + 0.07, z + 0.14 * k], [255, 186, 60]);
      glow([x, y, z + 0.07], 0.45, css([255, 190, 70]), 0.45 + (ui.reduceMotion ? 0 : 0.2 * Math.sin(K.tNow * 5)));
    }
    const DRAW = { mine: oreBay, smelter: kiln, depot: goods };
    // the ground ring under the extensions of a building that was just bought
    function ring(id) {
      const p = pulse[id]; if (!p || ui.reduceMotion) return; const u = (now() - p.t) / PULSE; if (u >= 1) return;
      const U = UNITS[id], n = Math.max(1, tier(seen[id].count)), c = U.spots.slice(0, n).reduce((a, s) => [a[0] + s[0] / n, a[1] + s[1] / n], [0, 0]);
      line(g, circle(c[0], c[1], 0.5 + 1.6 * u, 28).concat([[c[0] + 0.5 + 1.6 * u, c[1]]]).map(q => [q[0], q[1], 0.03]), 'rgba(255,205,90,' + (1 - u).toFixed(3) + ')', Math.max(2, 7 * K.sc * (1 - u * 0.6)));
    }
    // puts every standing extension into the painting slot the scene's depth order gives it
    function place(slots) {
      queue = []; const G = read(); if (!G) return;
      for (const id of Object.keys(UNITS)) { const U = UNITS[id], a = G[id] || { count: 1, level: 0 }, items = [];
        for (let i = 0; i < tier(a.count); i++) items.push({ p: U.spots[i], h: U.h, f: () => DRAW[id](U.spots[i][0], U.spots[i][1], i, rise(id + i)) });
        for (let i = 0; i < Math.min(4, a.level); i++) items.push({ p: U.beacons[i], h: 1.1, f: () => beacon(U.beacons[i][0], U.beacons[i][1], rise(id + 'b' + i)) });
        for (const it of items) { const sl = K.slotOf(it.p[0], it.p[1], it.h); it.d = it.p[0] + it.p[1]; if (sl === 'open') queue.push(it); else slots[sl].push(it.f); }
        slots.mine.push(() => ring(id));
      }
      queue.sort((a, b) => a.d - b.d);
    }
    // open places: painted in depth order between the people, so a person in front of an extension stays in front of it
    function upTo(depth) { while (queue.length && queue[0].d <= depth) queue.shift().f(); }
    // building name and count above the building, plus the rising "+n" of a fresh purchase; screen size, not world size
    function labels() {
      if (!ui.growth || !seen) return;
      const cv = g.canvas, k = cv.width / (cv.getBoundingClientRect().width || cv.width);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; texts = []; const put = (text, x, y, w, h) => texts.push({ text, x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 }), signs = [];
      if (ui.corner) { const [w, h] = ui.corner.map(v => v * k); put('', cv.width - w / 2, cv.height - h / 2, w, h); }       // buttons of the page around lie there
      for (const id of Object.keys(UNITS)) { const U = UNITS[id], a = seen[id] || { count: 1, level: 0 }, q = P(U.badge), p = pulse[id], u = p ? (now() - p.t) / PULSE : 1, hot = u < 0.55, news = K.shell && K.shell.note(id === 'smelter' ? 'furnace' : id);
        if (news) { signs.push([id, roof(id), U.name + ' ' + a.count + ': ' + title(news), news.u]); if (!ui.extensions) continue; } else delete slot[id];
        const text = U.name + ' ' + a.count + (a.level ? ' · ×' + 2 ** a.level : ''), size = (hot && !ui.reduceMotion ? 13.5 : 11.5) * k;
        g.font = '700 ' + size + 'px system-ui,sans-serif'; const w = g.measureText(text).width + 12 * k, h = size + 8 * k;
        g.fillStyle = hot ? '#ffd27b' : 'rgba(6,27,32,.82)'; g.strokeStyle = hot ? '#fff1cf' : 'rgba(150,190,188,.75)'; g.lineWidth = k;
        g.beginPath(); if (g.roundRect) g.roundRect(q[0] - w / 2, q[1] - h / 2, w, h, 7 * k); else g.rect(q[0] - w / 2, q[1] - h / 2, w, h); g.fill(); g.stroke();
        g.fillStyle = hot ? '#2c200a' : '#fff4d8'; g.fillText(text, q[0], q[1] + 0.5 * k); put(text, q[0], q[1], w, h);
        if (u < 1 && !news) { g.font = '800 ' + 17 * k + 'px system-ui,sans-serif'; const y = q[1] - h / 2 - (8 + (ui.reduceMotion ? 6 : 26 * u)) * k; g.globalAlpha = clamp(2.4 * (1 - u), 0, 1); g.lineWidth = 3.5 * k; g.strokeStyle = 'rgba(20,12,4,.85)'; g.strokeText(p.text, q[0], y); g.fillStyle = '#ffd96b'; g.fillText(p.text, q[0], y); g.globalAlpha = 1; put(p.text, q[0], y, g.measureText(p.text).width, 14 * k); } }
      for (const x of signs) sign(...x, k, put);
      g.restore();
    }
    // ALPHA 08A: one sign over the roof tells what an improvement brings; no name and no rising number over the building meanwhile. It takes the nearest free
    // place, keeps it while it is shown, and is never wider than the picture. Of several new parts the first is named; the page around the picture says more.
    const title = n => { const l = n.milestone ? [n.de] : n.de.split(', '); return l[0] + (l.length > 1 ? ' …' : ''); };
    const roof = id => { const b = root.EFProgress.BOX[id === 'smelter' ? 'furnace' : id]; return P([(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, b.max[2]]); };
    function sign(id, q, text, u, k, put) {
      let size = 12.5 * k; const type = () => { g.font = '700 ' + size + 'px system-ui,sans-serif'; return g.measureText(text).width + 16 * k; }, room = g.canvas.width - 12 * k; g.save(); let w = type(); if (w > room) { size *= (room - 16 * k) / (w - 16 * k); w = type(); } const h = size + 11 * k, W = g.canvas.width, H = g.canvas.height, x = clamp(q[0], w / 2 + 6 * k, W - w / 2 - 6 * k);
      const at = n => Math.max(h / 2 + 4 * k, q[1]) + n * (h + 3 * k), free = n => { const y = at(n); return y - h / 2 >= 3 * k && y + h / 2 <= H - 3 * k && !texts.some(t => x - w / 2 < t.x1 && t.x0 < x + w / 2 && y - h / 2 < t.y1 && t.y0 < y + h / 2); };
      const places = [0, -1, 1, -2, 2, -3, 3], n = slot[id] !== undefined && free(slot[id]) ? slot[id] : places.find(free); if (n === undefined) { g.restore(); return; } slot[id] = n; const y = at(n);
      g.globalAlpha = clamp(Math.min(u * 12, (1 - u) * 6), 0, 1); g.fillStyle = 'rgba(6,27,32,.92)'; g.strokeStyle = '#ffd27b'; g.lineWidth = 1.5 * k; g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - h / 2, w, h, 8 * k); else g.rect(x - w / 2, y - h / 2, w, h); g.fill(); g.stroke();
      g.fillStyle = '#ffe9b8'; g.fillText(text, x, y + 0.5 * k); g.restore(); put(text, x, y, w, h);
    }
    return { place, upTo, labels, state: () => ({ seen, texts, units: seen ? Object.keys(UNITS).reduce((o, id) => (o[id] = { extensions: tier((seen[id] || {}).count || 1), beacons: Math.min(4, (seen[id] || {}).level || 0) }, o), {}) : null }) };
  }
  const api = { create, TIERS, tier, UNITS, footprints };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFGrowth = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
