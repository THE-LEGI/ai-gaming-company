// ALPHA 11C exploration fog: an overlay drawn above the game's picture. It keeps no game state and runs no clock: the host supplies
// what is explored, discovery progress, time, darkness and the camera; the same input gives the same picture.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const hash = (a, b, s) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // value noise, -1..1
  function noise(x, y, s) { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
    return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v) * 2 - 1; }
  const wobble = (x, y, s) => noise(x / 5, y / 5, s) * 1.9 + noise(x / 1.9, y / 1.9, s + 1) * 0.8 + noise(x / 0.8, y / 0.8, s + 2) * 0.25;
  const SOFT = 2.2;       // width of the transition at a boundary, tiles

  // state.areas: [{x, y, r, progress?}] in tiles; progress 0..1 while an area is being discovered (absent: explored).
  // Returns how well the place is known, 0 (unexplored) .. 1 (explored, nothing is drawn over it).
  function knowledge(x, y, areas, seed, still, w) {
    let k = 0; if (w === undefined) w = wobble(x, y, seed || 1);
    for (const a of areas) {
      const p = a.progress === undefined ? 1 : clamp(a.progress, 0, 1); if (p <= 0) continue;
      const grow = still || p >= 1 ? 1 : 0.15 + 0.85 * smooth(p), d = Math.hypot(x - a.x, y - a.y), r = a.r * grow + w * Math.min(1, a.r / 5);
      const v = smooth((r - d) / SOFT + 0.5) * (still ? p : Math.min(1, p * 2.5));
      if (v > k) k = v; if (k >= 1) break;
    }
    return k;
  }

  const STYLES = {
    A: { name: 'Dunkler Nebel', day: [40, 48, 64], night: [8, 11, 20], wisp: [120, 136, 170], wispNight: [44, 56, 92], cover: 0.97 },
    B: { name: 'Gezeichnete Karte', day: [216, 190, 142], night: [92, 78, 62], wisp: [172, 138, 94], wispNight: [60, 48, 38], cover: 0.99 },
    C: { name: 'Wolken und Dunst', day: [206, 217, 226], night: [52, 62, 86], wisp: [255, 255, 255], wispNight: [104, 118, 152], cover: 0.965 }
  };
  const rgb = (c, a) => 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : +a.toFixed(3)) + ')';
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

  function create(opt) {
    const B = opt.bounds, seed = opt.seed || 1, PER = 4, mk = opt.canvas || ((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
    const mw = Math.ceil((B.x1 - B.x0) * PER), mh = Math.ceil((B.y1 - B.y0) * PER), mask = mk(mw, mh), mc = mask.getContext('2d'), img = mc.createImageData(mw, mh);
    const W = new Float32Array(mw * mh); for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) W[j * mw + i] = wobble(B.x0 + (i + 0.5) / PER, B.y0 + (j + 0.5) / PER, seed);
    let key = null, layer = null, wispTile = null, puff = null, builds = 0;

    function buildMask(areas, still) {
      const k = JSON.stringify([areas, !!still]); if (k === key) return; key = k; builds++;
      const d = img.data;
      for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) { const n = j * mw + i, edge = i < 2 || j < 2 || i > mw - 3 || j > mh - 3;
        d[n * 4 + 3] = edge ? 0 : Math.round(255 * knowledge(B.x0 + (i + 0.5) / PER, B.y0 + (j + 0.5) / PER, areas, seed, still, W[n])); }
      mc.putImageData(img, 0, 0);
    }
    // soft round sprite, tinted by drawing it once per colour
    function sprite(col) { const c = mk(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, rgb(col, 1)); gr.addColorStop(0.6, rgb(col, 0.6)); gr.addColorStop(1, rgb(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; }

    // view: {sc, ox, oy, z, tx, ty, w, h} - the renderer's ground projection (canvas px). state: {areas, style, t, dark, reducedMotion}
    function draw(ctx, view, state) {
      const S = STYLES[state.style] || STYLES.A, id = STYLES[state.style] ? state.style : 'A', dark = clamp(state.dark || 0, 0, 1), t = state.reducedMotion ? 0 : state.t || 0;
      const half = 0.5, lw = Math.max(1, Math.round(view.w * half)), lh = Math.max(1, Math.round(view.h * half));
      if (!layer || layer.width !== lw || layer.height !== lh) layer = mk(lw, lh);
      buildMask(state.areas, state.reducedMotion);
      const g = layer.getContext('2d'), s = view.sc * view.z * half, ox = (view.ox * view.z + view.tx) * half, oy = (view.oy * view.z + view.ty) * half;
      const at = (x, y) => [(x - y) * 60 * s + ox, (x + y) * 30 * s + oy];
      const col = mix(S.day, S.night, dark), wisp = mix(S.wisp, S.wispNight, dark), wk = id + Math.round(dark * 20);
      if (!puff || wispTile !== wk) { puff = sprite(wisp); wispTile = wk; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, lw, lh);
      g.fillStyle = rgb(col, S.cover); g.fillRect(0, 0, lw, lh);
      // the tiles of the world that can be seen
      const cx = [], cy = []; for (const [px, py] of [[0, 0], [lw, 0], [0, lh], [lw, lh]]) { const u = (px - ox) / (60 * s), v = (py - oy) / (30 * s); cx.push((u + v) / 2); cy.push((v - u) / 2); }
      const x0 = Math.min(...cx) - 4, x1 = Math.max(...cx) + 4, y0 = Math.min(...cy) - 4, y1 = Math.max(...cy) + 4;
      // things that belong to a place: a lattice in world space, so they stay put when the camera moves
      const lattice = (step, salt, fn) => { for (let j = Math.floor(y0 / step); j <= y1 / step; j++) for (let i = Math.floor(x0 / step); i <= x1 / step; i++) {
        const x = (i + 0.15 + 0.7 * hash(i, j, salt)) * step, y = (j + 0.15 + 0.7 * hash(i, j, salt + 1)) * step, p = at(x, y); if (p[0] < -200 * s - 60 || p[0] > lw + 200 * s + 60 || p[1] < -100 * s - 60 || p[1] > lh + 100 * s + 60) continue; fn(x, y, p, hash(i, j, salt + 2), i, j); } };
      const blob = (p, rx, ry, a) => { g.globalAlpha = a; g.drawImage(puff, p[0] - rx, p[1] - ry, rx * 2, ry * 2); g.globalAlpha = 1; };
      if (id === 'A') for (const [step, size, a, speed] of [[5, 250, 0.2, 5], [3, 130, 0.13, -8]]) lattice(step, step, (x, y, p, h) => blob([p[0] + Math.sin(t * 0.11 * Math.sign(speed) + h * TAU) * speed * 6 * s, p[1]], size * s * (0.7 + h), size * s * 0.42 * (0.7 + h), a));
      if (id === 'C') { for (const [step, size, a] of [[3.2, 170, 0.75], [1.9, 105, 0.5]]) lattice(step, step * 10 | 0, (x, y, p, h) => { const q = [p[0] + Math.sin(t * 0.09 + h * TAU) * 40 * s, p[1] + Math.cos(t * 0.07 + h * 9) * 10 * s];
          blob([q[0], q[1] + 16 * s], size * s * (0.7 + 0.6 * h), size * s * 0.4, a * 0.25); blob(q, size * s * (0.7 + 0.6 * h), size * s * 0.46 * (0.8 + 0.4 * h), a * (0.5 + 0.5 * h)); }); }
      if (id === 'B') { const ink = mix([116, 82, 50], [34, 26, 20], dark);
        lattice(2.6, 7, (x, y, p, h) => blob(p, 120 * s, 60 * s, 0.22 * h));
        // drawn signs: chosen from the place's number only, never from what really lies there
        if (s > 0.09) { g.strokeStyle = rgb(ink, 0.55); g.lineWidth = Math.max(0.8, 2.4 * s); g.lineJoin = g.lineCap = 'round';
          lattice(3.4, 31, (x, y, p, h) => { if (h > 0.62) return; const u = 44 * s; g.beginPath();
            if (noise(x / 9, y / 9, seed + 5) > 0.1) { g.moveTo(p[0] - u, p[1]); g.lineTo(p[0] - u * 0.2, p[1] - u); g.lineTo(p[0] + u * 0.25, p[1] - u * 0.4); g.lineTo(p[0] + u * 0.55, p[1] - u * 0.75); g.lineTo(p[0] + u, p[1]); }
            else if (h < 0.3) { for (const dx of [-0.5, 0.35]) { g.moveTo(p[0] + dx * u, p[1]); g.lineTo(p[0] + dx * u, p[1] - u * 0.35); g.moveTo(p[0] + dx * u + u * 0.28, p[1] - u * 0.55); g.arc(p[0] + dx * u, p[1] - u * 0.55, u * 0.28, 0, TAU); } }
            else for (const dy of [0, u * 0.3]) { g.moveTo(p[0] - u * 0.7, p[1] + dy); g.quadraticCurveTo(p[0] - u * 0.35, p[1] + dy - u * 0.25, p[0], p[1] + dy); g.quadraticCurveTo(p[0] + u * 0.35, p[1] + dy + u * 0.25, p[0] + u * 0.7, p[1] + dy); }
            g.stroke(); }); } }
      // punch out what is known: explored land ends up with nothing over it
      g.globalCompositeOperation = 'destination-out';
      const a = at(B.x0, B.y0);
      g.setTransform(60 * s / PER, 30 * s / PER, -60 * s / PER, 30 * s / PER, a[0], a[1]); g.drawImage(mask, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-over';
      // the boundary: billows (C) or an inked coast line (B), just on the unexplored side
      if (id !== 'A') { const areas = state.areas;
        for (const ar of areas) { const p = ar.progress === undefined ? 1 : ar.progress; if (p <= 0) continue; const n = Math.max(16, Math.round(ar.r * (id === 'C' ? 4 : 9)));
          let prev = null;
          for (let i = 0; i <= n; i++) { const q = edge(ar, i % n / n * TAU, areas, state.reducedMotion);
            if (!q) { prev = null; continue; } const sp = at(q[0], q[1]), h = hash(i % n, ar.r * 10 | 0, seed);
            if (id === 'C') { if (i < n) blob([sp[0] + Math.sin(t * 0.2 + h * TAU) * 14 * s, sp[1]], (55 + 55 * h) * s, (28 + 24 * h) * s, 0.42 + 0.3 * h); }
            else if (prev) { g.strokeStyle = rgb(mix([98, 66, 40], [30, 22, 16], dark), 0.8); g.lineWidth = Math.max(1, 3.2 * s); g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(sp[0], sp[1]); g.stroke(); }
            prev = sp; } } }
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(layer, 0, 0, view.w, view.h); ctx.restore();
      // a discovery in progress: a soft ring of light runs with the opening border
      if (!state.reducedMotion) for (const ar of state.areas) if (ar.progress > 0 && ar.progress < 1) {
        const r = ar.r * (0.15 + 0.85 * smooth(ar.progress)), c = at(ar.x, ar.y); ctx.strokeStyle = 'rgba(255,232,170,' + (0.75 * Math.sin(Math.PI * ar.progress)).toFixed(3) + ')'; ctx.lineWidth = Math.max(2, 14 * s);
        ctx.beginPath(); ctx.ellipse(c[0] / half, c[1] / half, r * 60 * Math.SQRT2 * s / half, r * 30 * Math.SQRT2 * s / half, 0, 0, TAU); ctx.stroke(); }
    }
    // the point of an area's border in direction `ang`, or null where another area has already opened that place
    function edge(ar, ang, areas, still) {
      const p = ar.progress === undefined ? 1 : ar.progress, grow = still || p >= 1 ? 1 : 0.15 + 0.85 * smooth(p), dx = Math.cos(ang), dy = Math.sin(ang);
      let r = ar.r * grow; for (let i = 0; i < 2; i++) r = ar.r * grow + wobble(ar.x + dx * r, ar.y + dy * r, seed) * Math.min(1, ar.r / 5);
      const x = ar.x + dx * (r + 0.4), y = ar.y + dy * (r + 0.4); for (const o of areas) if (o !== ar && knowledge(x, y, [o], seed, still) > 0.4) return null;
      return [x, y];
    }
    return { draw, knowledge: (x, y, state) => knowledge(x, y, state.areas, seed, state.reducedMotion), builds: () => builds };
  }
  const api = { create, knowledge, STYLES, SOFT, hash, noise };
  root.EFFog = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
