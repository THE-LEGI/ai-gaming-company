// The picture of the wide country (ALPHA 07): framings, ground in tiles, order of everything that stands, lake, paths, and what moves out there.
// Works on top of render.js and only for a site with a land plan (land.js); the pictures of the objects come from landart/*.js.
//  - The ground is kept in tiles of 384 pixels at the shown scale. Only tiles near the camera exist; they are built in slices between the frames,
//    nearest first, and the least used go again. A small copy of the whole country always exists, so there is never an empty place.
//  - Moving things are painted over the kept picture; whatever stands in front of them is painted once more inside their outline.
//  - Vehicles out there are pictures only: they read the simulation and never change it.
'use strict';
(function (root) {
  const TAU = Math.PI * 2, TILE = 384, OVERVIEW = 0.2, V = 60 * Math.sqrt(1.5), clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  // framings of the works [centre X, Y, width, height] in design pixels: the headframe, all roofs, the chimney and the loading bay lie inside
  const FRAMES = { A: [246, 352, 1176, 1112], B: [246, 366, 1390, 1310] }, ROAM = 250, WORKS = [-520, -620, 1010, 1010];
  function create(K, I) {
    const site = K.site, L = site.land, env = K.env, ui = K.ui, stats = K.stats, R = L.RECT, ART = root.EFLandArt || {}, Q = K.Q || { level: 'STANDARD' };
    // K for the objects: the same helpers plus how strongly windows are lit; `bare` leaves out ground shadows (for painting a thing once more)
    const pen = Object.create(K, { dusk: { get: () => sm((env.dark - 0.15) / 0.5) } }), bare = Object.create(pen, { contact: { value: () => {} }, shadow: { value: () => {} } });
    // the level of the ground where a soft shadow lies (0 on the valley floor), and the cast shadow of an object at the height of its own ground
    const sx=new Float64Array(2048).fill(NaN),sy=new Float64Array(2048),sz=new Float64Array(2048);
    const floor=(x,y)=>{
      if(!(y>15.5||y< -7||x>31))return 0;
      const i=(Math.imul(x*1999|0,7919)^Math.imul(y*2003|0,3413))&2047;
      if(sx[i]===x&&sy[i]===y)return sz[i];
      const v=Math.max(0,site.height(x,y));sx[i]=x;sy[i]=y;sz[i]=v;return v;
    }; let own = 0;
    Object.defineProperty(pen, 'shadow', { value: (c, pts, k) => { const a = K.lightK.shadowA * (k || 1); if (a < 0.02) return; const h = I.hull(pts.map(I.shPt)); if (h.length > 2) K.poly(c, h.map(p => [p[0], p[1], own + 0.006]), 'rgba(8,16,30,' + a.toFixed(3) + ')'); } });
    const X = (x, y) => (x - y) * 60, Y = (x, y, z) => (x + y) * 30 - (z || 0) * V;
    const mode = () => ui.frame || 'A';
    function frame(W, H) { const m = mode();
      if (m === 'whole') { const s = Math.min(W / (R.x1 - R.x0), H / (R.y1 - R.y0)); return { sc: s, ox: W / 2 - (R.x0 + R.x1) / 2 * s, oy: H / 2 - (R.y0 + R.y1) / 2 * s }; }       // test picture of the whole country
      // exploration: the whole height of the country on a tall screen, never less than fills the screen, and not smaller than 1.2 times the reference width
      if (m === 'explore') { const s = Math.max(W / (R.x1 - R.x0), H / (R.y1 - R.y0), Math.min(W, H) / (L.REF.w * 1.2)); return { sc: s, ox: W / 2 - L.REF.X * s, oy: H / 2 - L.REF.Y * s }; }
      // the works as large as they fit, but never so small that the view reaches beyond the country: a flat strip (phone held sideways) shows less of their height, not bare ground beside it
      const f = FRAMES[m] || FRAMES.A, s = Math.max(Math.min(W / f[2], H / f[3]), W / (R.x1 - R.x0), H / (R.y1 - R.y0)); return { sc: s, ox: clamp(W / 2 - f[0] * s, W - R.x1 * s, -R.x0 * s), oy: clamp(H / 2 - f[1] * s, H - R.y1 * s, -R.y0 * s) }; }
    // where the camera may go, in points of the 100 % picture
    function region() { const b = K.base, m = mode(), to = (x0, y0, x1, y1) => [x0 * b.sc + b.ox, y0 * b.sc + b.oy, x1 * b.sc + b.ox, y1 * b.sc + b.oy];
      if (m === 'whole') return null; if (m === 'explore') return to(R.x0, R.y0, R.x1, R.y1);
      const f = FRAMES[m] || FRAMES.A, w = Math.max(f[2], K.CW / b.sc) / 2 + ROAM, h = Math.max(f[3], K.CH / b.sc) / 2 + ROAM; return to(Math.max(R.x0, f[0] - w), Math.max(R.y0, f[1] - h), Math.min(R.x1, f[0] + w), Math.min(R.y1, f[1] + h)); }
    // is a box of the ground (with everything up to height h on it) in the view that is being drawn?
    const vis = (x0, y0, x1, y1, h) => { const s = K.sc, ax = I.ox + X(x0, y1) * s, bx = I.ox + X(x1, y0) * s, ay = I.oy + Y(x0, y0, h || 0) * s, by = I.oy + Y(x1, y1) * s; return bx > -30 && ax < K.CW + 30 && by > -30 && ay < K.CH + 30; };
    const onView = b => { const s = K.sc; return I.ox + b[2] * s > 0 && I.ox + b[0] * s < K.CW && I.oy + b[3] * s > 0 && I.oy + b[1] * s < K.CH; };       // b: rectangle in design pixels
    const worksVisible = () => onView(WORKS);

    // ---------------------------------------------------------------- terrain: the same tiles as before, only those of the view, with heights kept
    const bd = site.bounds, nx = bd.x[1] - bd.x[0] + 3, ny = bd.y[1] - bd.y[0] + 3, heights = new Float32Array(nx * ny).fill(NaN);
    const H = (x, y) => { const i = (y - bd.y[0]) * nx + x - bd.x[0]; let h = heights[i]; if (h !== h) h = heights[i] = site.height(x, y); return h; };
    function* terrain(c, sn, tint) { const B = site.biome, step = K.sc < 0.13 ? 2 : 1, s = K.sc, u0 = Math.floor((0 - I.ox) / s / 60) - 2, u1 = Math.ceil((K.CW - I.ox) / s / 60) + 2, v0 = Math.floor((0 - I.oy) / s / 30) - 3, v1 = Math.ceil((K.CH - I.oy) / s / 30 + 9 * V / 30) + 2, lerp = K.lerp, n0 = step === 2 ? 1 : 0; let k0 = 0;
      for (let d = Math.max(v0 + (n0 & v0), bd.x[0] + bd.y[0]); d < Math.min(v1, bd.x[1] + bd.y[1]); d += step) for (let x = Math.max(bd.x[0], Math.ceil((d + u0) / 2), d - bd.y[1] + 1); x < Math.min(bd.x[1], (d + u1) / 2, d - bd.y[0] + 1); x += step) { const y = d - x; if (y < bd.y[0] || y >= bd.y[1]) continue;
        const h00 = H(x, y), h10 = H(x + step, y), h01 = H(x, y + step), h11 = H(x + step, y + step), top = I.oy + Y(x, y, Math.max(h00, h10, h01, h11)) * s, bottom = I.oy + Y(x + step, y + step, Math.min(h00, h10, h01, h11)) * s; if (bottom < -2 || top > K.CH + 2) continue;
        const ax = -(h10 - h00) / step, ay = -(h01 - h00) / step, nl = Math.hypot(ax, ay, 1), n = [ax / nl, ay / nl, 1 / nl], slope = 1 - n[2], v = K.hash(x * 3 + 7, y * 5 + 1), q = L.lake.q(x + 0.5, y + 0.5), wet = Math.max(clamp(1 - Math.abs(y - site.river.c(x)) / 8, 0, 1), clamp(1 - (q - 1) / 1.6, 0, 1));
        let k = h00 > B.hillN * 0.55 || slope > 0.16 ? B.rock.map((r, i) => lerp(B.grass[i], r, sm((slope - 0.08) / 0.14 + (h00 - B.hillN * 0.55) / 2))) : B.grass.map((r, i) => lerp(B.dry[i], r, 0.35 + 0.65 * wet)); const m = meadow(x + 0.5, y + 0.5); if (m) k = k.map((r, i) => lerp(r, [150, 172, 86][i], 0.4 * m)); k = k.map(r => r * (0.97 + 0.06 * v));
        const cs = K.css(tint(K.lit(k, n), x, y)), pp = [[x, y, h00], [x + step, y, h10], [x + step, y + step, h11], [x, y + step, h01]]; K.poly(c, pp, cs); K.line(c, pp, cs, 1, true);
        if (h00 > -0.1) { const sa = clamp(1.02 - slope * 3, 0.25, 1), ss = K.css(K.dim([236, 242, 247]), +sa.toFixed(2)); K.poly(sn, pp, ss); if (sa >= 1) K.line(sn, pp, ss, 1, true); } if ((++k0 & 63) === 0) yield; } }
    const meadow = (x, y) => { let m = 0; for (const a of L.meadows) { const r = Math.hypot((x - a[0]) / a[2], (y - a[1]) / a[3]); if (r < 1.15) m = Math.max(m, sm((1.15 - r) / 0.5)); } return m; };
    const flowers = []; { let i = 0; for (const a of L.meadows) for (let k = 0; k < Math.round(a[2] * a[3] * 9); k++) { i++; const r = Math.sqrt(K.hash(i, 501)), w = K.hash(i, 502) * TAU, x = a[0] + Math.cos(w) * r * a[2], y = a[1] + Math.sin(w) * r * a[3]; if (!L.inWater(x, y, 0.1) && site.roadDist(x, y) > 0.1 && !L.places.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3])) flowers.push([x, y, site.height(x, y), K.hash(i, 503)]); } }

    // ---------------------------------------------------------------- lake and brook (kept picture)
    const reeds = []; for (let i = 0; i < 90; i++) { const a = K.hash(i, 521) * TAU, k = 1.0 + 0.05 * K.hash(i, 522), p = L.lake.shore(k)[Math.floor(a / TAU * 64) % 64]; if (K.hash(Math.floor(a * 2.2), 523) < 0.5 && Math.hypot(p[0] + 1.3, p[1] - 22) > 1.3) reeds.push([p[0] + 0.25 * (K.hash(i, 524) - 0.5), p[1] + 0.2 * (K.hash(i, 525) - 0.5), K.hash(i, 526)]); }
    const lilies = []; for (let i = 0; i < 26; i++) { const a = 3.3 + 1.5 * K.hash(i, 531), r = 0.62 + 0.24 * K.hash(i, 532); lilies.push([L.lake.c[0] + Math.cos(a) * 3.4 * r, L.lake.c[1] + Math.sin(a) * 2.45 * r, K.hash(i, 533)]); }
    const brookBand = w => { const p = L.brook.pts, a = [], b = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 6; k++) { const t = k / 6, p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)], at = j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t), q = [at(0), at(1)], ww = w * (0.85 + 0.2 * Math.sin(i * 6 + k)); a.push([q[0], q[1] - ww, L.brook.z]); b.push([q[0], q[1] + ww, L.brook.z]); } return a.concat(b.reverse()); };
    const at = (p, z) => [p[0], p[1], z];
    function stillWater(c, sn, tint) { if (!vis(-17, 15, 6, 24, 0.5)) return; const B = site.biome, NZ = K.NZ, z = L.lake.z, k = K.lightK, wat = B.water, mix = q => q.map((v, i) => K.lerp(v, k.sky[i], 0.32) * (0.35 + 0.65 * (1 - 0.8 * env.dark))), ring = f => L.lake.shore(f).map(p => at(p, z));
      const soil = K.css(K.lit(B.soil.map(v => v * 0.86), NZ)), sand = K.css(K.lit([176, 164, 132], NZ));
      K.poly(c, brookBand(L.brook.half + 0.24), soil); K.poly(c, ring(1.13), soil); K.poly(c, brookBand(L.brook.half + 0.1), sand); K.poly(c, ring(1.055), sand); K.poly(c, brookBand(L.brook.half), K.css(mix(wat.map(v => v * 1.4 + 22))));
      for (const [f, m, a] of [[1, 1.5, 30], [0.9, 1.25, 10], [0.74, 1.02, 0], [0.52, 0.84, 0], [0.3, 0.72, 0]]) K.poly(c, ring(f), K.css(mix(wat.map(v => v * m + a))));
      for (const p of lilies) { const q = K.P([p[0], p[1], z]); c.fillStyle = K.css(K.lit([84 + 30 * p[2], 134, 70], NZ)); c.beginPath(); c.ellipse(q[0], q[1], (7 + 5 * p[2]) * K.sc, (3.4 + 2.4 * p[2]) * K.sc, 0, 0.5, TAU); c.fill(); if (p[2] > 0.7) { c.fillStyle = K.css(K.dim([246, 226, 236])); c.beginPath(); c.arc(q[0], q[1] - 2 * K.sc, 2.6 * K.sc, 0, TAU); c.fill(); } }
      for (let i = 0; i < 44; i++) { const p = L.lake.shore(1.03 + 0.05 * K.hash(i, 541))[Math.floor(K.hash(i, 542) * 64)]; I.rock(c, { x: p[0], y: p[1], z: z + 0.03, r: 0.035 + 0.07 * K.hash(i, 543) }); }
      K.poly(sn, ring(1.03), K.css(K.dim([220, 232, 240]), 0.85));
      for (const p of reeds) reed(c, p); }
    const reed = (c, p) => { const q = K.P([p[0], p[1], L.lake.z]), s = K.sc; c.strokeStyle = K.css(K.lit([112, 132, 72], null)); c.lineWidth = Math.max(1, 1.6 * s); c.beginPath(); for (let j = -1; j <= 1; j++) { c.moveTo(q[0] + j * 3 * s, q[1]); c.lineTo(q[0] + j * 4.2 * s + 3 * s, q[1] - (19 + 11 * p[2]) * s); } c.stroke(); if (p[2] > 0.4) { c.strokeStyle = K.css(K.lit([104, 70, 44], null)); c.lineWidth = Math.max(1.4, 3 * s); c.beginPath(); c.moveTo(q[0] + 3 * s, q[1] - (17 + 9 * p[2]) * s); c.lineTo(q[0] + 3.2 * s, q[1] - (24 + 9 * p[2]) * s); c.stroke(); } };
    // trodden paths, the holding place of the carriers beside the west road, meadow flowers
    function paths(c, sn, tint, ribbon, dense) { const NZ = K.NZ, near = pts => vis(Math.min(...pts.map(p => p[0])) - 1, Math.min(...pts.map(p => p[1])) - 1, Math.max(...pts.map(p => p[0])) + 1, Math.max(...pts.map(p => p[1])) + 1, 3);
      for (const f of flowers) { if (!K.onScreen([f[0], f[1], f[2]], 6) || K.sc < 0.18) continue; const q = K.P([f[0], f[1], f[2]]), r = Math.max(1, (1.5 + 1.2 * f[3]) * K.sc); c.fillStyle = K.css(K.dim([[250, 236, 150], [240, 206, 226], [250, 248, 240], [196, 178, 232]][(f[3] * 4) | 0]), 0.9); c.fillRect(q[0] - r / 2, q[1] - 4 * K.sc, r, r); }
      for (const p of L.paths) { if (!near(p.pts)) continue; const pts = smooth(p.pts), hole = p.id === 'lakePath' ? q => q[1] > L.footbridge.a[1] + 0.05 && q[1] < L.footbridge.b[1] - 0.05 : () => false, runs = [[]]; for (const q of pts) if (hole(q)) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(q);
        for (const r of runs) if (r.length > 1) { K.poly(c, ribbon(r, p.w / 2 + 0.05), K.css(K.lit([146, 138, 92], NZ), 0.7)); K.poly(c, ribbon(r, p.w / 2), K.css(tint(K.lit([178, 158, 118], NZ), r[0][0], r[0][1]))); K.poly(sn, ribbon(r, p.w / 2), 'rgba(0,0,0,.3)'); } }
      if (vis(-9, 11, -3, 14)) { const y = site.TK ? site.TK.mainY : K.D.truck.mainY, z = 0.011; K.poly(c, [[-9.2, y + 0.6, z], [-2.8, y + 0.6, z], [-3.9, y + 1.12, z], [-8.1, y + 1.12, z]], K.css(K.lit([150, 140, 118], NZ))); } }
    const smooth = p => { const out = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 4; k++) { const t = k / 4, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); } out.push(p[p.length - 1]); return out; };

    // ---------------------------------------------------------------- everything that stands, in the one order in which it is painted
    const LIVE = { deer: 1, sheep: 1, cow: 1, duck: 1, birds: 1, rowboat: 1, fisher: 1 }, front = y => y > K.D.truck.mainY + 0.75;
    const bboxOf = b => [X(b[0], b[3]), Y(b[0], b[1], b[5]), X(b[2], b[1]), Y(b[2], b[3], b[4])];       // [x0, y0, x1, y1, bottom, top] -> rectangle in design pixels
    const boxOf = o => { const A = ART[o.type], b = A && A.box ? A.box(o) : [o.x - 0.3, o.y - 0.3, o.x + 0.3, o.y + 0.3, 0.8]; return [b[0], b[1], b[2], b[3], (o.z || 0) - 0.2, (o.z || 0) + b[4]]; };
    // how far a drawing reaches beyond its box; the depth box of the signpost is its post only, its boards hang above the road
    const REACH = { oak: 72, birch: 42 }, slim = (o, b) => o.type === 'signpost' ? [o.x - 0.06, o.y - 0.06, o.x + 0.06, o.y + 0.06, b[4], b[5]] : b, things = [], live = [];
    for (const o of L.objects) { const A = ART[o.type]; if (!A) continue; const full = boxOf(o), b = slim(o, full); if (!LIVE[o.type]) things.push({ o, b, r: grow(bboxOf(full), REACH[o.type] || 14), front: front(o.y), draw: (c, k) => { own = Math.max(0, o.z || 0); if (A.draw) A.draw(c, o, k); if (o.type === 'tractor') A.live(c, o, k, 0); } }); const lb = LIVE[o.type] ? b : A.liveBox ? A.liveBox(o) : [b[0], b[1], b[2] + 0.02, b[3] + 0.02, b[4], b[5]];       // liveBox: only the moving part (smoke, flag), so that little has to be painted again in front of it; null: nothing moves
      if (A.live && o.type !== 'tractor' && lb) live.push({ o, b: lb, front: front(o.y) }); }
    function grow(r, m) { return [r[0] - m, r[1] - m, r[2] + m, r[3] + m]; }
    for (const t of site.trees) { if (!L.inside(t.x, t.y, 260)) continue; const w = t.h * 0.4; things.push({ t, b: [t.x - 0.06, t.y - 0.06, t.x + 0.06, t.y + 0.06, t.z, t.z + t.h * 1.1], r: [X(t.x, t.y) - w * 85, Y(t.x, t.y, t.z + t.h * 1.1) - 4, X(t.x, t.y) + w * 85, Y(t.x, t.y, t.z) + 14], front: front(t.y), draw: c => I.tree(c, t) }); }
    for (const p of site.props.powerPoles) { const z = Math.max(0, site.height(p[0], p[1])); things.push({ pole: p, b: [p[0] - 0.06, p[1] - 0.06, p[0] + 0.06, p[1] + 0.06, z, 1.95], r: [X(p[0], p[1]) - 24, Y(p[0], p[1], 2) - 4, X(p[0], p[1]) + 24, Y(p[0], p[1], z) + 10], front: false, draw: (c, k) => { k.contact(c, p[0], p[1], 0.12, 0.12, 0.4); const w = K.css(K.lit([84, 66, 48], null)); K.line(c, [[p[0], p[1], z], [p[0], p[1], 1.9]], w, Math.max(1.5, 5 * K.sc)); K.line(c, [[p[0] - 0.28, p[1], 1.78], [p[0] + 0.28, p[1], 1.78]], w, Math.max(1, 3.4 * K.sc)); } }); }
    // the overhead line in short pieces, so that it runs behind the windmill and in front of what stands north of it
    { const pp = site.props.powerPoles, at = (i, t, o_) => [K.lerp(pp[i - 1][0], pp[i][0], t) + o_, K.lerp(pp[i - 1][1], pp[i][1], t), 1.78 - 0.22 * Math.sin(Math.PI * t)]; for (let i = 1; i < pp.length; i++) for (let k = 0; k < 4; k++) { const a = at(i, k / 4, 0), e = at(i, (k + 1) / 4, 0), b = [a[0] - 0.25, Math.min(a[1], e[1]) - 0.01, e[0] + 0.25, Math.max(a[1], e[1]) + 0.01, 1.54, 1.8]; things.push({ wire: true, b, r: grow(bboxOf(b), 3), front: false, draw: c => { for (const o_ of [-0.25, 0.25]) K.line(c, [0, 1, 2].map(j => at(i, (k + j / 2) / 4, o_)), 'rgba(20,22,26,.7)', 1); } }); } }
    // the railing of the road bridge on the side of the viewer stands in the kept picture already; it is only needed in front of a vehicle
    { const G = K.bridgeGeom(), rail = [G.at(-0.05, 1, G.z), G.at(1.05, 1, G.z)]; const xs = rail.map(p => p[0]), ys = rail.map(p => p[1]); things.push({ rail: true, b: [Math.max(...xs), Math.min(...ys), Math.max(...xs) + 0.05, Math.max(...ys), G.z, G.z + 0.22], r: [X(Math.min(...xs), Math.max(...ys)) - 10, Y(Math.min(...xs), Math.min(...ys), G.z + 0.25), X(Math.max(...xs), Math.min(...ys)) + 10, Y(Math.max(...xs), Math.max(...ys), G.z) + 6], front: false, only: true, draw: c => { const k = K.css(K.lit([70, 90, 110], null)); K.line(c, [G.at(-0.05, 1, G.z + 0.2), G.at(1.05, 1, G.z + 0.2)], k, Math.max(1, 2.6 * K.sc)); for (let t = 0; t <= 1.001; t += 0.125) K.line(c, [G.at(t, 1, G.z), G.at(t, 1, G.z + 0.2)], k, Math.max(1, 1.6 * K.sc)); } }); }
    const meets = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    // 1: a stands behind b, -1: in front, 0: neither (they cannot cover each other)
    const behind = (a, b) => { const ab = a[2] <= b[0] + 1e-6 || a[3] <= b[1] + 1e-6, ba = b[2] <= a[0] + 1e-6 || b[3] <= a[1] + 1e-6; return ab === ba ? 0 : ab ? 1 : -1; };
    { for (const a of things) { a.d = (a.b[0] + a.b[1] + a.b[2] + a.b[3]) / 2; a.n = 0; a.out = []; } things.sort((a, b) => a.r[0] - b.r[0]);
      for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length && things[j].r[0] < things[i].r[2]; j++) { const a = things[i], b = things[j]; if (!meets(a.r, b.r)) continue; const k = behind(a.b, b.b) || (a.d <= b.d ? 1 : -1), [p, q] = k > 0 ? [a, b] : [b, a]; p.out.push(q); q.n++; }
      const left = new Set(things), ready = things.filter(a => !a.n), res = []; while (res.length < things.length) { ready.sort((a, b) => b.d - a.d); let a = ready.pop(); if (!a) a = [...left].reduce((m, q) => q.d < m.d ? q : m); if (!left.has(a)) continue; left.delete(a); res.push(a); for (const q of a.out) if (--q.n === 0 && left.has(q)) ready.push(q); }
      things.length = 0; things.push(...res.filter(a => !a.only), ...res.filter(a => a.only)); for (const a of things) { delete a.out; delete a.n; } }
    function* standing(c, fc, sn, fs, tint) { const k = K.lightK, s = K.sc, snow = sn.canvas.width > 2; let n = 0;
      for (const a of things) { if (a.only) continue; const r = a.r, f = I.shPt([0, 0, a.b[5] - a.b[4]]), dx = X(f[0], f[1]), dy = Y(f[0], f[1], 0), low = Math.min(r[3], Y(a.b[0], a.b[1], a.b[4]) - 20);       // the ground below the thing, moved to where the shadow of its top falls
        if (!onView(r) && !(k.shadowA > 0.02 && onView([Math.min(r[0], r[0] + dx), Math.min(low, low + dy), Math.max(r[2], r[2] + dx), Math.max(r[3], r[3] + dy)]))) continue; const cc = a.front ? fc : c, seen = onView(a.r);
        if (a.t) { const t = a.t; if (k.shadowA > 0.03) { const tip = I.shPt([t.x, t.y, t.h * 0.8]), w = 0.12 * t.h; K.poly(c, [[t.x - w, t.y + w, t.z], [t.x + w, t.y - w, t.z], [tip[0] + 0.1 * t.h, tip[1], t.z], [tip[0], tip[1] + 0.1 * t.h, t.z]], 'rgba(8,16,30,' + (k.shadowA * 0.7).toFixed(3) + ')'); } if (!seen) continue; K.contact(cc, t.x, t.y, t.h * 0.22, t.h * 0.22, 0.32); I.tree(cc, t); if (snow) { if (a.front) I.tree(fs, t, true); else { sn.globalCompositeOperation = 'destination-out'; I.tree(sn, t); sn.globalCompositeOperation = 'source-over'; I.tree(sn, t, true); } } if ((++n & 15) === 0) yield; }
        else { cc.lineJoin = cc.lineCap = 'round'; a.draw(cc, pen); if (snow && !a.front) { sn.globalCompositeOperation = 'destination-out'; a.draw(sn, bare); sn.globalCompositeOperation = 'source-over'; } yield; } } void s; void tint; }

    // ---------------------------------------------------------------- kept ground in tiles
    const tiles = new Map(), LAYERS = ['ground', 'front', 'snow', 'frontSnow', 'near'], MOST = () => Q.level === 'LOW' ? 56 : 84 /* canvases, a tile has 1 to 5 */, pool = [], dummy = I.mkCanvas(2, 2); let shown = null, job = null, over = null, tick = 0, alive = 0;
    const cv = () => { const c = pool.pop(); if (c) return c; alive++; stats.cacheAllocs++; return typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(TILE, TILE) : Object.assign(document.createElement('canvas'), { width: TILE, height: TILE }); };
    const drop = t => { for (const n of LAYERS) if (t[n]) { if (pool.length < 12) pool.push(t[n]); else alive--; t[n] = null; } };
    const snowOn = () => env.snowCover > 0.005 || (env.precip.type === 'snow' && env.precip.rate > 0.02);
    const id = (set, x, y) => set.id + '|' + x + '|' + y, setOf = (sc, key) => ({ sc, key, id: sc.toFixed(5) + '|' + key });
    // the tiles that cover the view of the given camera at scale set.sc; more: additional border in tiles
    const recentCells=[null,null];
    function cells(set, view, more) {
      const index=more===0?0:1, prev=recentCells[index];
      if(prev&&prev.scale===set.sc&&prev.sc===view.sc&&prev.x===view.ox&&prev.y===view.oy&&prev.width===K.CW&&prev.height===K.CH&&prev.more===more)return prev.list;
      const list=orderedCells(set,view,more);
      recentCells[index]={scale:set.sc,sc:view.sc,x:view.ox,y:view.oy,width:K.CW,height:K.CH,more,list};return list;
    }
    function orderedCells(set, view, more) { const k = set.sc / view.sc, x0 = -view.ox * k / TILE - more, y0 = -view.oy * k / TILE - more, x1 = (K.CW - view.ox) * k / TILE + more, y1 = (K.CH - view.oy) * k / TILE + more, mx = (x0 + x1) / 2 - 0.5, my = (y0 + y1) / 2 - 0.5, out = [];
      const lx0 = Math.floor(R.x0 * set.sc / TILE), lx1 = Math.floor(R.x1 * set.sc / TILE), ly0 = Math.floor(R.y0 * set.sc / TILE), ly1 = Math.floor(R.y1 * set.sc / TILE);
      for (let y = Math.max(ly0, Math.floor(y0)); y <= Math.min(ly1, Math.ceil(y1) - 1); y++) for (let x = Math.max(lx0, Math.floor(x0)); x <= Math.min(lx1, Math.ceil(x1) - 1); x++) out.push([x, y, Math.hypot(x - mx, y - my)]); return out.sort((a, b) => a[2] - b[2]); }
    // a used canvas still has the pens of its last picture (round or flat ends of lines: the foot of a trunk looked different after a journey); every picture starts like the first one
    const ctx = c => { const x = (c || dummy).getContext('2d'); x.lineCap = 'butt'; x.lineJoin = 'miter'; return x; };
    function begin(set, x, y) { const snow = snowOn(), view = { sc: set.sc, ox: -x * TILE, oy: -y * TILE, W: TILE, H: TILE }, t = { set, x, y, view, ms: 0, used: tick, ground: cv(), front: null, snow: snow ? cv() : null, frontSnow: null }, area = [view.ox / -set.sc, view.oy / -set.sc, (TILE - view.ox) / set.sc, (TILE - view.oy) / set.sc];
      if (things.some(a => a.front && meets(a.r, area))) { t.front = cv(); if (snow) t.frontSnow = cv(); }
      t.gen = I.buildGround(ctx(t.ground), ctx(t.front), ctx(t.snow), ctx(t.frontSnow), t); return t; }
    let lastDark=null;      // the light of the pictures on hand: after a sudden jump none of them stands in
    function beginOver(key) { const w = Math.ceil((R.x1 - R.x0) * OVERVIEW), h = Math.ceil((R.y1 - R.y0) * OVERVIEW), mk = () => { stats.cacheAllocs++; return new OffscreenCanvas(w, h); }, old = over && over.spare, snow = snowOn(), view = { sc: OVERVIEW, ox: Math.round(-R.x0 * OVERVIEW), oy: Math.round(-R.y0 * OVERVIEW), W: w, H: h }, t = { over: true, key, view, cam: { sc: view.sc, ox: view.ox, oy: view.oy }, ms: 0, ground: old ? old.ground : mk(), front: old ? old.front : mk(), snow: snow ? old && old.snow || mk() : null, frontSnow: snow ? old && old.frontSnow || mk() : null };
      if (over) over.spare = null; t.gen = I.buildGround(ctx(t.ground), ctx(t.front), ctx(t.snow), ctx(t.frontSnow), t); return t; }
    // run the current job for at most `budget` milliseconds; true when it is finished
    function run(budget) { const t0 = performance.now(); let done = false; I.withView(job.view, () => { do { done = job.gen.next().done; } while (!done && performance.now() - t0 < budget); }); job.ms += performance.now() - t0; if (!done) return false; delete job.gen;
      if (job.over) { const old = over; over = job; if (old) { old.spare = null; over.spare = old; } I.setHome(over); } else { tiles.set(id(job.set, job.x, job.y), job); stats.detailBuilds++; stats.detailBuildMs = job.ms; } job = null; return true; }
    const stop = () => { if (!job) return; if (!job.over) drop(job); job = null; stats.buildsDropped++; };
    function complete(set, view) { return cells(set, view, 0).every(c => tiles.has(id(set, c[0], c[1]))); }
    let frameMs = 16.7, lastAt = 0;
    function ensure(sync) { tick++; const now = performance.now(), key = K.contentKey(), here = { sc: K.sc, ox: I.ox, oy: I.oy }, w = I.want, there = w ? { sc: K.base.sc * w.z, ox: K.base.ox * w.z + w.tx, oy: K.base.oy * w.z + w.ty } : here; if (lastAt) frameMs += (Math.min(200, now - lastAt) - frameMs) * 0.1; lastAt = now;
      const jump=lastDark!==null&&Math.abs(lastDark-env.dark)>.42;
      lastDark=env.dark;
      if(jump)invalidate();
      if(!over||jump){stop();job=beginOver(key);run(1e9);}       // later lights renew the small copy in slices: it is not seen while every place has its tile
      const zooming = !w && now - I.zMovedAt < 90 && !sync, want = zooming && shown && shown.key === key ? shown : setOf(there.sc, key); target = want;
      if (job && !job.over && job.set.id !== want.id && !sync) stop();
      // what is needed: the places in view first, then a border around them while nothing else is to do
      const next = () => { for (const [set, view, more] of sync ? [[want, there, 0]] : [[want, there, 0], [want, there, 0.6]]) for (const c of cells(set, view, more)) if (!tiles.has(id(set, c[0], c[1]))) return begin(set, c[0], c[1]); return null; };
      const base = Q.level === 'LOW' ? I.tune.sliceLow : I.tune.slice, budget = clamp(frameMs * I.tune.sliceShare, base, I.tune.sliceMax) * (now - I.camMovedAt > 250 ? 1.5 : 1), t0 = performance.now(), W = K.work, left = share(); W.most = budget;
      // Who has the time of this picture. A place of the view is without its tile: two for the ground, one for the mine. Only the border around the view is missing: the mine first. Otherwise both.
      function share() { const asks = W.asks; if (sync) return 0; W.asks = false; if (!view.gaps) return budget - W.used - (!asks ? 0 : complete(want, there) ? budget : W.mine ? 0 : Math.min(4, budget / 2)); if (asks && ++turn % 3 === 0) return budget - 4; if (asks) W.mine = W.TAKEN; return budget; }
      if (sync) { if (job && (job.over || job.set.id !== want.id)) stop(); do { if (job) run(1e9); job = next(); } while (job); }
      else if (left > 0 || ++waited > 2) { waited = 0; do { if (!job) { job = zooming ? null : next(); if (!job && over.key !== key) job = beginOver(key); } if (!job) break; run(Math.max(1, left - (performance.now() - t0))); } while (performance.now() - t0 < left); W.add(performance.now() - t0); }       // never more than two pictures without a step
      // a new light appears in one step, when the whole view is ready; a new scale of the same light tile by tile
      if (!shown || shown.key === want.key || complete(want, here)) { if (!shown || shown.id !== want.id) { if (!before || !shown || before.key !== want.key || complete(shown, here)) before = shown; shown = want; } }       // a scale that was never finished is no help for the next one
      if (want.id !== shown.id) for (const c of cells(want, there, 0.6)) { const t = tiles.get(id(want, c[0], c[1])); if (t) t.used = tick; }       // a new light in the making must not lose its finished tiles again
      for (const c of cells(shown, here, 0.6)) { const t = tiles.get(id(shown, c[0], c[1])); if (t) t.used = tick; } if (before) for (const c of cells(before, here, 0)) { const t = tiles.get(id(before, c[0], c[1])); if (t) t.used = tick - 1; }
      const held = () => alive - pool.length; if (held() > MOST()) { const old = [...tiles.entries()].filter(e => e[1].used < tick - 2 && e[1].set.id !== want.id || e[1].used < tick - 24).sort((a, b) => a[1].used - b[1].used); for (const e of old) { if (held() <= MOST()) break; drop(e[1]); tiles.delete(e[0]); } } }
    let before = null, target = null, waited = 0, turn = 0;
    // one kept layer under the current camera. Every place of the view: its own tile, else the tiles of the scale before, else the small copy.
    function blit(c, name) { if (!shown) return; const s = K.sc, ox = I.ox, oy = I.oy, k = s / shown.sc, exact = Math.abs(k - 1) < 1e-6; c.imageSmoothingEnabled = !exact; c.imageSmoothingQuality = 'low'; let gaps = 0;
      const place = (img, sx, sy, sw, sh, a) => { const x0 = Math.round(ox + a[0] * s), y0 = Math.round(oy + a[1] * s), x1 = Math.round(ox + a[2] * s), y1 = Math.round(oy + a[3] * s); if (x1 > x0 && y1 > y0 && sw > 0.01 && sh > 0.01) c.drawImage(img, sx, sy, sw, sh, x0, y0, x1 - x0, y1 - y0); };
      const small = a => { const img = over && over[name]; if (img) place(img, a[0] * OVERVIEW + over.view.ox, a[1] * OVERVIEW + over.view.oy, (a[2] - a[0]) * OVERVIEW, (a[3] - a[1]) * OVERVIEW, a); };
      for (const p of cells(shown, { sc: s, ox, oy }, 0)) { const t = tiles.get(id(shown, p[0], p[1])), T = TILE / shown.sc, a = [p[0] * T, p[1] * T, p[0] * T + T, p[1] * T + T]; if (t) { if (t[name]) { if (exact) c.drawImage(t[name], ox + p[0] * TILE, oy + p[1] * TILE); else place(t[name], 0, 0, TILE, TILE, a); } continue; } gaps++; c.imageSmoothingEnabled = true;
        if (!before) small(a); else { const B = TILE / before.sc; for (let y = Math.floor(a[1] / B); y * B < a[3]; y++) for (let x = Math.floor(a[0] / B); x * B < a[2]; x++) { const q = [Math.max(a[0], x * B), Math.max(a[1], y * B), Math.min(a[2], x * B + B), Math.min(a[3], y * B + B)], o = tiles.get(id(before, x, y)); if (!o) small(q); else if (o[name]) place(o[name], (q[0] - x * B) * before.sc, (q[1] - y * B) * before.sc, (q[2] - q[0]) * before.sc, (q[3] - q[1]) * before.sc, q); } } c.imageSmoothingEnabled = !exact; }
      if (name === 'ground') { view.gaps = gaps; if (gaps) stats.homeFrames++; } c.imageSmoothingEnabled = true; }
    const view = { gaps: 0, frontPaints: 0, frontBytes: 0 };
    const memory = () => { const px = alive * TILE * TILE + (over ? [over, over.spare].reduce((n, t) => n + (t ? LAYERS.reduce((m, l) => m + (t[l] ? t[l].width * t[l].height : 0), 0) : 0), 0) : 0); return { tiles: tiles.size, canvases: alive, megabytes: +(px * 4 / 1048576).toFixed(1) }; };
    function invalidate() { forgetFronts(); stop(); for (const t of tiles.values()) drop(t); tiles.clear(); shown = before = null; if (over) over.key = ''; }
    // ALPHA 08C: this view is not shown any more. The memory of its pictures is given back at once, not when the browser gets round to it
    function dispose() { forgetFronts(); const all = pool.splice(0); for (const t of [job, over, over && over.spare, ...tiles.values()]) if (t) for (const n of LAYERS) if (t[n]) { all.push(t[n]); t[n] = null; } for (const c of all) c.width = c.height = 0; tiles.clear(); job = over = shown = before = target = null; alive = 0; }

    // ---------------------------------------------------------------- what moves out there
    const still = () => ui.calm || ui.reduceMotion;
    // paint a moving thing with footprint box b, then once more whatever stands in front of it, inside its outline only
    const inFront = (b, pad, more) => { const r = grow(bboxOf(b), pad || 6), out = []; if (more) { r[0] = Math.min(r[0], more[0]); r[1] = Math.min(r[1], more[1]); r[2] = Math.max(r[2], more[2]); r[3] = Math.max(r[3], more[3]); } for (const a of things) if (meets(a.r, r) && behind(b, a.b) === 1) out.push(a); return [r, out]; };
    // ALPHA 12 I4: the things in front of something that stays put (smoke, a flag, sails) are painted once into a picture of their own and laid on again in every
    // picture; it is painted anew when the camera or the light changes. What moves over the country (vans, animals) has them painted as before.
    const KEEP_ONE = 4e5, KEEP_ALL = 2e6, held = new Set(); let keptPx = 0, keepFront = true, look = '';
    const letGo = keep => { if (!keep.pic) return; const c = keep.pic.c; keptPx -= c.width * c.height; c.width = c.height = 0; keep.pic = null; held.delete(keep); };
    const forgetFronts = () => { for (const k of [...held]) letGo(k); };
    const paintFront = (g, list) => { for (const a of list) a.draw(g, bare); view.frontPaints += list.length; };
    function keptFront(keep, f, x0, y0, w, h) {
      if (typeof OffscreenCanvas === 'undefined' || w <= 0 || h <= 0 || w * h > KEEP_ONE) return null;
      const at = K.P([0, 0, 0]), key = [look, K.sc.toFixed(5), (at[0] - x0).toFixed(2), (at[1] - y0).toFixed(2), w, h].join('|'), p = keep.pic;
      if (p && p.f === f && p.key === key) return p.c;
      letGo(keep); if (keptPx + w * h > KEEP_ALL) return null;
      const c = new OffscreenCanvas(w, h), g = c.getContext('2d'); g.translate(-x0, -y0); g.lineJoin = g.lineCap = 'round'; paintFront(g, f[1]);
      keep.pic = { c, f, key }; keptPx += w * h; held.add(keep); return c; }
    function over_(g, b, keep, draw) { const same = !!keep.f && keep.bx === b[0] && keep.by === b[1], f = same ? keep.f : keep.f = inFront(b, keep.pad, keep.more); keep.bx = b[0]; keep.by = b[1]; const r = f[0]; if (!onView(r)) return false; draw(); if (!f[1].length) return true;
      const s = K.sc, x0 = Math.floor(I.ox + r[0] * s), y0 = Math.floor(I.oy + r[1] * s), w = Math.ceil(I.ox + r[2] * s) - x0, h = Math.ceil(I.oy + r[3] * s) - y0;
      if (!same) letGo(keep);
      // (Android 'Dorf-Turbo': it can be switched off; the pictures kept are given back then)
      const quick = same && keepFront && (typeof window === 'undefined' || window.EFQuickFront !== false); if (same && !quick) letGo(keep);
      const pic = quick ? keptFront(keep, f, x0, y0, w, h) : null;
      if (pic) g.drawImage(pic, x0, y0); else { g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); paintFront(g, f[1]); g.restore(); }
      g.lineJoin = g.lineCap = 'round'; return true; }
    const shimmer = new Path2D(); L.lake.shore(0.96).forEach((p, i) => i ? shimmer.lineTo(X(p[0], p[1]), Y(p[0], p[1], L.lake.z)) : shimmer.moveTo(X(p[0], p[1]), Y(p[0], p[1], L.lake.z)));
    function lakeLive(g) { if (!vis(-15.5, 16.5, 5, 23.5, 0.4)) return; const k = K.lightK, t = still() ? 3 : K.tNow, s = K.sc, z = L.lake.z; g.strokeStyle = K.css([225, 238, 246].map(v => v * (0.45 + 0.55 * (1 - env.dark))), 0.16 + 0.2 * k.sunI); g.lineWidth = Math.max(1, 1.2 * s); g.beginPath();
      for (let i = 0; i < 46; i++) { const a = K.hash(i, 551) * TAU, r = Math.sqrt(K.hash(i, 552)) * 0.86, x = L.lake.c[0] + Math.cos(a) * r * 3.4, y = L.lake.c[1] + Math.sin(a) * r * 2.45, w = 0.5 + 0.5 * Math.sin(t * 0.9 + i * 2.4); if (w < 0.25) continue; const q = K.P([x, y, z]); g.moveTo(q[0] - (4 + 9 * w) * s, q[1]); g.lineTo(q[0] + (4 + 9 * w) * s, q[1]); }
      const B = L.brook.pts; for (let i = 0; i < 26; i++) { const u = (K.hash(i, 561) + t * 0.035) % 1 * (B.length - 1), j = Math.floor(u), f = u - j, x = B[j][0] + (B[j + 1][0] - B[j][0]) * f, y = B[j][1] + (B[j + 1][1] - B[j][1]) * f + (K.hash(i, 562) - 0.5) * 0.3, a = K.P([x, y, z]), b = K.P([x - 0.2, y + 0.02, z]); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke();
      // now and then a fish: a ring that widens
      if (!still()) { const e = Math.floor(K.tNow / 9), ph = K.tNow % 9 / 2.4; if (ph < 1 && K.hash(e, 571) < 0.8) { const a = K.hash(e, 572) * TAU, q = K.P([L.lake.c[0] + Math.cos(a) * 1.7, L.lake.c[1] + Math.sin(a) * 1.2, z]); g.strokeStyle = K.css(K.dim([240, 248, 250]), +(0.55 * (1 - ph)).toFixed(2)); g.lineWidth = 1; g.beginPath(); g.ellipse(q[0], q[1], (4 + 20 * ph) * s, (2 + 10 * ph) * s, 0, 0, TAU); g.stroke(); } } }
    for (const l of live) l.keep = { pad: l.o.type === 'windmill' ? 75 : 6 };       // the sails reach beyond the mill
    live.sort((a, b) => (a.b[0] + a.b[1] + a.b[2] + a.b[3]) - (b.b[0] + b.b[1] + b.b[2] + b.b[3]));
    function paintLive(g, south) { const t = still() ? 3.3 : K.tNow, day = env.dark < 0.55; view.live = 0; if (!south) view.frontPaints = 0; look = K.contentKey() + '|' + pen.dusk.toFixed(2) + '|' + (env.snowCover || 0).toFixed(2); g.lineJoin = g.lineCap = 'round';
      const cars = south ? [] : vans(); let ci = 0;
      const car = () => { const v = cars[ci++], ax = v.o.x + 1.67 * Math.cos(v.o.h), ay = v.o.y + 1.67 * Math.sin(v.o.h); v.keep.more = pen.dusk < 0.15 || v.o.off ? null : [X(ax, ay) - 95, Y(ax, ay, v.o.z) - 48, X(ax, ay) + 95, Y(ax, ay, v.o.z) + 48];       // the light on the road belongs to the van: what stands in front covers it too
        over_(g, v.b, v.keep, () => { own = Math.max(0, v.o.z); ART.van.live(g, v.o, pen, t); view.live++; }); };
      for (const l of live) { if (l.front !== south || l.o.type === 'birds') continue; while (ci < cars.length && cars[ci].d < l.b[0] + l.b[1]) car(); if (l.o.type === 'fisher' && !day || l.o.type === 'campfire' && env.dark < 0.2) continue; if (over_(g, l.b, l.keep, () => { own = Math.max(0, l.o.z || 0); ART[l.o.type].live(g, l.o, pen, t); })) view.live++; }
      while (ci < cars.length) car();
      if (south && day) for (const l of live) if (l.o.type === 'birds' && !still()) ART.birds.live(g, l.o, pen, t);
      view.frontBytes = keptPx * 4; }
    // warm light of windows, lamps and vehicles in the dark
    // a light behind a building nearer to the viewer is not seen: its glow is left out
    const WALLS = things.filter(a => a.o && ['house', 'church', 'barn', 'cabin', 'windmill', 'well'].includes(a.o.type)).map(a => { const b = a.b; return { a, p: [[b[0], b[3], b[4]], [b[0], b[3], b[5] - 0.5], [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[5]], [b[2], b[1], b[5] - 0.5], [b[2], b[1], b[4]], [b[2], b[3], b[4]]].map(q => [X(q[0], q[1]), Y(q[0], q[1], q[2])]) }; });
    const covered = (l, own_) => { const q = [X(l[0], l[1]), Y(l[0], l[1], l[2])], b = [l[0], l[1], l[0], l[1], l[2], l[2]]; return WALLS.some(w => { if (w.a.o === own_ || behind(b, w.a.b) !== 1) return false; let sign = 0; for (let i = 0; i < w.p.length; i++) { const u = w.p[i], v = w.p[(i + 1) % w.p.length], k = Math.sign((v[0] - u[0]) * (q[1] - u[1]) - (v[1] - u[1]) * (q[0] - u[0])); if (k && sign && k !== sign) return false; sign = k || sign; } return true; }); };
    const lamps = L.objects.filter(o => ART[o.type] && ART[o.type].lights).map(o => ({ o, seen: new Map() })), seenLight = (e, i, l) => { if (!e.seen.has(i)) e.seen.set(i, !covered(l[0], e.o)); return e.seen.get(i); };
    function lights() { if (env.dark < 0.2) return; const k = pen.dusk; for (const e of lamps) { const o = e.o; if (LIVE[o.type] || o.type === 'tractor') continue; for (const [i, l] of ART[o.type].lights(o).entries()) if (K.onScreen(l[0], 160 * K.sc) && seenLight(e, i, l)) K.glow(l[0], l[1], l[2], l[3] * k); } for (const v of vans()) if (onView(grow(bboxOf(v.b), 40)) && ART.van.lights) for (const l of ART.van.lights(v.o)) if (!covered(l[0])) K.glow(l[0], l[1], l[2], l[3] * k); }

    // ---- vehicles. Surface of the branch road and the lanes for the wheels.
    const br = site.bridge, ground = (x, y) => { const h = Math.max(0, site.height(x, y)); if (Math.abs(x - site.branchX(y)) > 0.9) return h; if (y < br.end[0] + br.ramp + 0.6 && y > br.end[1] - br.ramp - 0.6) { if (y <= br.end[0] && y >= br.end[1]) return Math.max(h, br.z); return Math.max(h, br.rampZ(y)); } return h; };
    const route = pts => { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, s, len: s[s.length - 1] }; }, along = (r, d) => { let i = 1; while (i < r.s.length - 1 && r.s[i] < d) i++; const a = r.pts[i - 1], b = r.pts[i], f = clamp((d - r.s[i - 1]) / (r.s[i] - r.s[i - 1] || 1), 0, 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
    const out = route(smooth(L.van.pts)), home = route(smooth(L.van.back)), yieldAt = (() => { let d = 0; while (along(out, d)[1] < 8.9) d += 0.2; return d; })();       // far enough back that a carrier leaving the loading lane passes in front of the van
    const van = { leg: 'stop', d: 0, v: 0, wait: 9, dist: 0, keep: {} };
    const truck = () => K.S.truck, junctionFree = () => { const t = truck(), x = ghosts.reduce((m, q) => q.kind === 'gone' ? Math.min(m, q.x) : m, 99); return !(t.state === 'out' && t.x < 30) && x > 31; };
    function stepVan(dt) { const r = van.leg === 'home' ? home : out; if (van.leg === 'stop' || van.leg === 'away') { van.v = 0; van.wait -= dt; if (van.wait <= 0) { van.leg = van.leg === 'stop' ? 'out' : 'home'; van.d = 0; } return; }
      let stopAt = van.leg === 'home' ? home.len : van.d < yieldAt + 0.05 && !junctionFree() ? yieldAt : 1e9; const lane = van.leg === 'out' && along(out, van.d)[0] > 26 ? 2.7 : 1.7, room = stopAt - van.d, goal = Math.min(lane, Math.sqrt(Math.max(0, 2 * 0.9 * room)));
      van.v = clamp(goal, van.v - 1.6 * dt, van.v + 0.8 * dt); if (room < 0.03) van.v = 0; van.d += van.v * dt; van.dist += van.v * dt; if (van.leg === 'home' && room < 0.05) { van.leg = 'stop'; van.wait = 24; } else if (van.leg === 'out' && van.d >= out.len - 0.05) { van.leg = 'away'; van.wait = 16; } }
    function vans() { if (!ART.van || van.leg === 'away') return []; const r = van.leg === 'home' ? home : out, d = van.leg === 'stop' ? 0 : van.d, p = van.leg === 'stop' ? out.pts[0] : along(r, d), a = van.leg === 'stop' ? along(out, 0.6) : along(r, Math.min(r.len, d + 0.55)), b = van.leg === 'stop' ? p : along(r, Math.max(0, d - 0.55)); let h = Math.atan2(a[1] - b[1], a[0] - b[0]); if (van.leg === 'stop') h = Math.atan2(out.pts[1][1] - p[1], out.pts[1][0] - p[0]);
      const za = ground(a[0], a[1]), zb = ground(b[0], b[1]), o = { type: 'van', x: p[0], y: p[1], z: van.leg === 'stop' ? ground(p[0], p[1]) : Math.max(ground(p[0], p[1]), (za + zb) / 2), h, pitch: Math.atan2(za - zb, Math.hypot(a[0] - b[0], a[1] - b[1]) || 1), dist: van.dist, off: van.leg === 'stop', s: 0.4 }, q = 0.35 + 0.45 * Math.abs(Math.cos(h)), w = 0.35 + 0.45 * Math.abs(Math.sin(h));
      return [{ o, keep: van.keep, d: p[0] + p[1], b: [p[0] - q, p[1] - w, p[0] + q, p[1] + w, o.z, o.z + 0.85] }]; }
    // carriers beyond the reach of the simulation: the next one comes in from the west and waits where the simulation will start it; a loaded one
    // drives on to the east. The simulation places its carrier at rest at xIn and ends the trip at xOut; between these it is drawn as before.
    const TK = () => K.D.truck, ghosts = []; let seen = null, lastState = '';
    // ALPHA 08C: the main road is the same in every country, so carriers out there drive on when the country around them is exchanged (copied, so nothing of the old view is kept). The van goes on only where its side road is the same: the same country with or without its regional art
    function adopt(old) { const s = old.traffic(); if (s.seen !== K.S) return; seen = K.S; lastState = s.lastState; for (const g of old.ghosts) { const n = ghost(g.kind, g.x, null); for (const k of Object.keys(g)) if (typeof g[k] !== 'function') n[k] = g[k]; ghosts.push(n); }
      const same = (a, b) => JSON.stringify(a.pts) === JSON.stringify(b.pts); if (same(old.out, out) && same(old.home, home)) for (const k of ['leg', 'd', 'v', 'wait', 'dist']) van[k] = old.van[k]; }
    function ghost(kind, x, from) { const T = TK(), t = from || {}, g = Object.assign({}, t, { kind, x, xV: from ? from.xV : 0, xA: 0, h: from ? from.h : 0, steer: 0, state: 'in', restraint: from ? from.restraint : 0, prep: from ? from.prep : 0, sz: from ? from.sz : 0, pitch: from ? from.pitch : 0, brakeLight: false, indicator: 0, speed: 0, roll: 0, load: [[], []] }), WB = T.axles[1] - T.axles[0];
      g.bedZ = () => T.bedZ - g.sz; g.pose = () => { const u = g.x + T.axles[1], c = Math.cos(g.h), s = Math.sin(g.h), F = [u, T.lane(u)], R_ = [F[0] - WB * c, F[1] - WB * s]; return { F, R: R_, B: [R_[0] - T.axles[0] * c, R_[1] - T.axles[0] * s], h: g.h, psi: Math.atan(T.laneSlope(u)), steer: 0 }; };
      g.toWorld = (a, b) => { const P = g.pose(), c = Math.cos(P.h), s = Math.sin(P.h); return [P.B[0] + a * c - b * s, P.B[1] + a * s + b * c]; }; g.toLocal = (x_, y_) => { const P = g.pose(), c = Math.cos(P.h), s = Math.sin(P.h), dx = x_ - P.B[0], dy = y_ - P.B[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
      g.items = from ? K.S.items.filter(i => i.kind === 'ingot' && i.owner === 'truck').map(i => Object.assign({}, i)) : []; return g; }
    function stepGhost(g, dt) { const T = TK(), WB = T.axles[1] - T.axles[0], goal = g.kind === 'next' ? T.xIn : 1e9, room = goal - g.x, v0 = g.xV; g.xV = clamp(Math.min(g.kind === 'next' ? T.vmax : 2.7, Math.sqrt(Math.max(0, 2 * 0.7 * room))), g.xV - 1.6 * dt, g.xV + 0.6 * dt); if (room < 0.004) { g.x = goal; g.xV = 0; } const ds = g.xV * dt, u = g.x + T.axles[1]; g.h += Math.sin(Math.atan(T.laneSlope(u + ds / 2)) - g.h) / WB * ds; g.x += ds; g.roll += ds / T.wheelR; g.speed = g.xV; g.brakeLight = g.xV < v0 - 1e-4 || !g.xV; g.pitch += (-T.pitchPerAcc * (g.xV - v0) / (dt || 1) - g.pitch) * Math.min(1, 6 * dt); }
    // is the carrier of the simulation shown by a copy that drives on?
    const handedOver = () => ghosts.some(g => g.kind === 'gone' && g.trip === truck().trips) && ['out', 'gone'].includes(truck().state);
    function stepCarriers(dt) { const t = truck(), T = TK(); if (seen !== K.S) { seen = K.S; ghosts.length = 0; lastState = ''; if (t.state === 'away') ghosts.push(ghost('next', T.xIn)); }
      if (t.state === 'out' && t.x > T.xOut - 3.6 && !handedOver()) { const g = ghost('gone', t.x, t); g.trip = t.trips; g.fresh = true; ghosts.push(g); }
      if (t.state === 'in' && lastState !== 'in') { const i = ghosts.findIndex(g => g.kind === 'next'); if (i >= 0) ghosts.splice(i, 1); }
      if ((t.state === 'stand' || t.state === 'out' || t.state === 'away') && !ghosts.some(g => g.kind === 'next')) ghosts.push(ghost('next', t.state === 'away' ? T.xIn : -21)); lastState = t.state;
      for (const g of ghosts) if (g.fresh) g.fresh = false; else stepGhost(g, dt);       // the simulation has already moved it in this step
      for (let i = ghosts.length - 1; i >= 0; i--) if (ghosts[i].x > 54) ghosts.splice(i, 1); }
    function carriers(BAY) { for (const g of ghosts) { if (!onView([X(g.x - 2, TK().mainY + 1) - 20, Y(g.x - 2, TK().mainY - 1, 1.6), X(g.x + 2, TK().mainY - 1) + 20, Y(g.x + 2, TK().mainY + 1)])) continue; for (const i of g.items) { const w = g.toWorld(i.off[0], i.off[1]); i.p = [w[0], w[1], g.bedZ() + i.off[2] + g.pitch * i.off[0]]; } BAY.carrier(Object.create(K.S, { truck: { value: g }, items: { value: g.items } }), g.roll); view.live++; } }
    function step(dt) { if (dt > 0) { stepCarriers(dt * (K.ui.pace || 1));       /* the lorry of the works keeps the pace of the works (ALPHA 08A) */ if (!still()) stepVan(dt); } }
    return { FRAMES, RECT: R, canvas: cv, frame, region, floor, vis, onView, worksVisible, terrain, stillWater, paths, standing, ensure, blit, invalidate, dispose, adopt, settled: () => !!shown && !job && !view.gaps && (!target || target.id === shown.id) /* also not while a new light is being painted behind the old one */, traffic: () => ({ seen, lastState }), memory, lakeLive, paintLive, lights, step, carriers, handedOver, things, live, van, ghosts, view, inFront, get keepFront() { return keepFront; }, set keepFront(v) { keepFront = v; }, ground, get shown() { return shown; }, get target() { return target; }, get job() { return job; }, tiles, out, home, junctionFree }; }
  const api = { create, FRAMES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFLandView = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
