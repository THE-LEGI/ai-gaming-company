// World view, loading bay (TASK-002): crane, pack tongs, ingots, carrier and runway as solid parts in depth order.
// Every part is a "unit" with the box it occupies (the same shapes mech/loadbay.js measures) and a routine that draws it. The units of a
// frame are ordered part by part: a part is drawn before another when it lies wholly behind, beside (smaller y or x) or below it. There is
// no rule for whole machines, so a stack can pass between the jaws, a jaw between two stacks and the carrier under the bridge.
'use strict';
(function (root) {
  function create(K, o) {
    const { g, P, DR, ui, col, css, poly, line, sbox, contact, shadow, glow, hotRGB, env, NX, NY, NZ, clamp, lerp, TAU } = K, LB = root.EFLoadBay, spawn = o.spawn, VZ = 60 / K.ZPX;
    const stats = { drawn: {}, units: 0, cycles: 0, ms: 0 };
    let S, D, G, list, diag = null, tf = null;
    // In the test view (ui.bayDiag) every part is filled with one flat colour that names it; nothing else is drawn.
    const CLS = ['runway', 'crane', 'rope', 'frame', 'jawHall', 'jawRoad', 'toeHall', 'toeRoad', 'wheel', 'chassis', 'bed', 'shield', 'cab', 'post', 'bar', 'pin', 'shadow'];
    // test-view colours: red and green both carry the class (green on a scrambled scale), so that a blended edge pixel between two classes is not read as a third class
    const GRN = i => 100 + (i * 37 + 11) % 97, idc = (cls, it) => { if (it) return 'rgb(250,' + (it.id >> 8 & 255) + ',' + (it.id & 255) + ')'; const i = CLS.indexOf(cls); return 'rgb(' + (20 + 12 * i) + ',' + GRN(i) + ',90)'; };
    const C_ = (rgb, n, a) => diag || col(rgb, n, a), deco = () => !diag;
    // Visibility test (TASK-002a), test only: ui.bayMark = { side: ingot id } or { toe: true } fills the road-side long face of that ingot (without its notches) or the
    // toes of the road-side jaw with one marker colour, in the normal view as well as in the test view; ui.bayOnly = { it: id } or { jaw: true } paints only that part.
    const MK = 'rgb(255,0,255)', mark = () => ui.bayMark || {};
    const hullXY = pts => { pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o_, a, b) => (a[0] - o_[0]) * (b[1] - o_[1]) - (a[1] - o_[1]) * (b[0] - o_[0]), lo = [], up = []; for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return lo.slice(0, -1).concat(up.slice(0, -1)); };
    // ---------------------------------------------------------------- solids
    const wbox = (b, rgb, opt) => { if (!diag) return sbox(g, [b[0], b[1], b[2]], [b[3], b[4], b[5]], rgb, opt);
      poly(g, [[b[3], b[1], b[2]], [b[3], b[4], b[2]], [b[3], b[4], b[5]], [b[3], b[1], b[5]]], diag); poly(g, [[b[0], b[4], b[2]], [b[3], b[4], b[2]], [b[3], b[4], b[5]], [b[0], b[4], b[5]]], diag); poly(g, [[b[0], b[1], b[5]], [b[3], b[1], b[5]], [b[3], b[4], b[5]], [b[0], b[4], b[5]]], diag); };
    // a box in the frame of the carrier; z follows the pitch of the body
    const tq = (x, y, z) => [tf.o[0] + x * tf.c - y * tf.s, tf.o[1] + x * tf.s + y * tf.c, z + tf.pitch * x];
    const tbox = (b, rgb, top) => { const c = tf.c, s = tf.s, fx = c + s > 0 ? b[3] : b[0], nx = c + s > 0 ? [c, s, 0] : [-c, -s, 0], fy = c - s > 0 ? b[4] : b[1], ny = c - s > 0 ? [-s, c, 0] : [s, -c, 0];
      poly(g, [tq(fx, b[1], b[2]), tq(fx, b[4], b[2]), tq(fx, b[4], b[5]), tq(fx, b[1], b[5])], C_(rgb, nx)); poly(g, [tq(b[0], fy, b[2]), tq(b[3], fy, b[2]), tq(b[3], fy, b[5]), tq(b[0], fy, b[5])], C_(rgb, ny)); poly(g, [tq(b[0], b[1], b[5]), tq(b[3], b[1], b[5]), tq(b[3], b[4], b[5]), tq(b[0], b[4], b[5])], C_(top || rgb, NZ)); };
    // a convex outline in the plane y-z, pushed along x from x0 to x1 (jaw arms and toes)
    const extrudeX = (pts, x0, x1, rgb) => { let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (ar < 0) pts = pts.slice().reverse();
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ny = b[1] - a[1], nz = -(b[0] - a[0]), l = Math.hypot(ny, nz) || 1; if (ny / l + VZ * nz / l > 0) poly(g, [[x0, a[0], a[1]], [x1, a[0], a[1]], [x1, b[0], b[1]], [x0, b[0], b[1]]], C_(rgb, [0, ny / l, nz / l])); }
      poly(g, pts.map(p => [x1, p[0], p[1]]), C_(rgb.map(v => v * 0.86), NX)); };
    // ---------------------------------------------------------------- one ingot: a cast block with draft, the wide face carries four lifting notches
    function ingot(it, yaw, own) { stats.drawn[it.id] = (stats.drawn[it.id] || 0) + 1; const I = D.ING, c = Math.cos(yaw), s = Math.sin(yaw), sc = K.sc, down = Math.cos(it.ang || 0) < 0;
      const hw = down ? [I.ly / 2, I.ly / 2 * I.taper] : [I.ly / 2 * I.taper, I.ly / 2], hl = down ? [I.lx / 2, I.lx / 2 - 0.012] : [I.lx / 2 - 0.012, I.lx / 2], z0 = it.p[2] - I.h / 2, z1 = it.p[2] + I.h / 2;
      const pt = (u, v, z) => [it.p[0] + u * c - v * s, it.p[1] + u * s + v * c, z], eu = c + s > 0 ? 1 : -1, ev = c - s > 0 ? 1 : -1;
      const notchQ = () => { const N = I.notch, zn = down ? [z0, z0 + N.h] : [z1 - N.h, z1], vAt = z => ev * lerp(hw[0], hw[1], (z - z0) / I.h); return [-N.x, N.x].map(k => [pt(k - N.w / 2, vAt(zn[0]), zn[0]), pt(k + N.w / 2, vAt(zn[0]), zn[0]), pt(k + N.w / 2, vAt(zn[1]), zn[1]), pt(k - N.w / 2, vAt(zn[1]), zn[1])]); };
      if (diag) { const k = diag; poly(g, [pt(eu * hl[0], -hw[0], z0), pt(eu * hl[0], hw[0], z0), pt(eu * hl[1], hw[1], z1), pt(eu * hl[1], -hw[1], z1)], k); poly(g, [pt(-hl[0], ev * hw[0], z0), pt(hl[0], ev * hw[0], z0), pt(hl[1], ev * hw[1], z1), pt(-hl[1], ev * hw[1], z1)], k); poly(g, [pt(-hl[1], -hw[1], z1), pt(hl[1], -hw[1], z1), pt(hl[1], hw[1], z1), pt(-hl[1], hw[1], z1)], k);
        if (mark().side === it.id) { poly(g, [pt(-hl[0], ev * hw[0], z0), pt(hl[0], ev * hw[0], z0), pt(hl[1], ev * hw[1], z1), pt(-hl[1], ev * hw[1], z1)], MK); for (const q of notchQ()) poly(g, q, k); } return; }
      // colour: the same rule for every owner. Cold steel is grey with a small fixed difference per casting; above 380 degrees the glow takes over
      const tone = 0.93 + 0.14 * ((it.id * 37 % 17) / 16), hot = clamp((it.T - 380) / 500, 0, 1), warm = clamp((it.T - 120) / 260, 0, 1) * (1 - hot), cold = [112 + 20 * warm, 120 - 6 * warm, 128 - 22 * warm].map(v => v * tone), em = hotRGB(it.T);
      const mix = (n, k) => { const l = K.lit(cold.map(v => v * k), n); return css([lerp(l[0], em[0] * k, hot), lerp(l[1], em[1] * k, hot), lerp(l[2], em[2] * k, hot)]); };
      const nE = [eu * c, eu * s, 0.12], nS = [-ev * s, ev * c, 0.18], end = [pt(eu * hl[0], -hw[0], z0), pt(eu * hl[0], hw[0], z0), pt(eu * hl[1], hw[1], z1), pt(eu * hl[1], -hw[1], z1)], side = [pt(-hl[0], ev * hw[0], z0), pt(hl[0], ev * hw[0], z0), pt(hl[1], ev * hw[1], z1), pt(-hl[1], ev * hw[1], z1)], top = [pt(-hl[1], -hw[1], z1), pt(hl[1], -hw[1], z1), pt(hl[1], hw[1], z1), pt(-hl[1], hw[1], z1)];
      const marked = mark().side === it.id; poly(g, end, mix(nE, 0.8)); poly(g, side, marked ? MK : mix(nS, 0.66)); poly(g, top, mix(NZ, 1));
      if (sc > 0.3) {
        // lifting notches on the visible long side: a dark recess with a lit sill
        for (const q of notchQ()) { if (marked) poly(g, q, mix(nS, 0.66)); poly(g, q, hot > 0.3 ? css(em.map(v => v * 0.42)) : 'rgba(14,16,20,.82)'); }
        // underside: the gap to whatever carries the ingot reads as a dark line; top edges catch the light
        line(g, [pt(-eu * hl[0], ev * hw[0], z0), pt(eu * hl[0], ev * hw[0], z0), pt(eu * hl[0], -ev * hw[0], z0)], 'rgba(6,8,12,' + (0.5 - 0.25 * hot).toFixed(2) + ')', Math.max(1, 1.5 * sc));
        if (sc > 0.45) { line(g, [pt(-eu * hl[1], ev * hw[1], z1), pt(eu * hl[1], ev * hw[1], z1), pt(eu * hl[1], -ev * hw[1], z1)], css(K.lit([226, 230, 234], NZ), 0.28 * (1 - hot)), Math.max(0.8, sc)); line(g, [pt(eu * hl[0], ev * hw[0], z0), pt(eu * hl[1], ev * hw[1], z1)], 'rgba(8,10,14,.32)', 1); }
        if (sc > 0.7) { const q = P(pt((it.id % 5 - 2) * 0.07, 0, z1)); g.fillStyle = 'rgba(20,22,26,' + (0.22 * (1 - hot)).toFixed(2) + ')'; g.fillRect(q[0] - 1.6 * sc, q[1] - 0.8 * sc, 3.2 * sc, 1.6 * sc); } }       // casting mark: a fixed place per ingot
      if (it.T > 520) glow(it.p, 0.55, css(em), Math.min(0.5, (it.T - 520) / 1800)); void own; }
    // the surface under a point: carrier bed, top of a stored stack, roller table, hall floor or yard
    function receiver(x, y, zMax, skip) { const TK = D.truck, tr = S.truck, I = D.ING, h = D.depot.hall, T = D.table; let best = { z: 0, kind: 'ground', clip: null };
      if (x > h.min[0] && x < h.max[0] && y > h.min[1] && y < h.max[1]) best = { z: 0.03, kind: 'floor', clip: null };
      if (Math.abs(y - T.y) < T.width / 2 && x > T.x0 - 0.3 && x < T.x1 + 0.3 && T.z <= zMax + 1e-3) best = { z: T.z, kind: 'table', clip: [[T.x0 - 0.3, T.y - T.width / 2], [T.x1 + 0.3, T.y - T.width / 2], [T.x1 + 0.3, T.y + T.width / 2], [T.x0 - 0.3, T.y + T.width / 2]] };
      if (tr.state !== 'away') { const l = tr.toLocal(x, y); if (l[0] > -1.5 && l[0] < 0.75 && Math.abs(l[1]) < TK.w / 2) { const z = tr.bedZ() + tr.pitch * l[0]; if (z <= zMax + 1e-3 && z > best.z) best = { z, kind: 'bed', clip: [[-1.5, -TK.w / 2], [0.75, -TK.w / 2], [0.75, TK.w / 2], [-1.5, TK.w / 2]].map(p => tr.toWorld(p[0], p[1])) }; } }
      for (const it of S.items) { if (it.kind !== 'ingot' || skip.indexOf(it) >= 0 || (it.owner !== 'store' && it.owner !== 'truck' && it.owner !== 'table')) continue; if (Math.abs(it.p[0] - x) < I.lx / 2 && Math.abs(it.p[1] - y) < I.ly / 2) { const z = it.p[2] + I.h / 2; if (z <= zMax + 1e-3 && z > best.z) best = { z, kind: 'ingot', clip: [[it.p[0] - I.lx / 2, it.p[1] - I.ly / 2 * I.taper], [it.p[0] + I.lx / 2, it.p[1] - I.ly / 2 * I.taper], [it.p[0] + I.lx / 2, it.p[1] + I.ly / 2 * I.taper], [it.p[0] - I.lx / 2, it.p[1] + I.ly / 2 * I.taper]] }; } }
      return best; }
    // shadow of the carried load on what is really under it; it tightens and darkens as the gap closes
    function loadShadow(load) { const I = D.ING, low = load.reduce((a, b) => a.p[2] < b.p[2] ? a : b), zb = low.p[2] - I.h / 2, r = receiver(low.p[0], low.p[1], zb, load), gap = Math.max(0, zb - r.z), LK = K.lightK, hgt = load.length * I.h;
      const b = [low.p[0] - I.lx / 2, low.p[1] - I.ly / 2, r.z, low.p[0] + I.lx / 2, low.p[1] + I.ly / 2, r.z + 0.002];
      U('shadow', b, () => { if (diag) return; const sh = z => [-LK.L[0] / LK.lz * z, -LK.L[1] / LK.lz * z], pts = []; for (const z of [gap, gap + hgt]) { const d = sh(z); for (const [ux, uy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pts.push([low.p[0] + ux * I.lx / 2 + d[0], low.p[1] + uy * I.ly / 2 + d[1]]); }
        g.save(); if (r.clip) { g.beginPath(); r.clip.forEach((p, i) => { const q = P([p[0], p[1], r.z]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.clip(); }
        const a = LK.shadowA * (0.55 + 0.45 * Math.exp(-gap / 0.3)); if (a > 0.02) poly(g, hullXY(pts).map(p => [p[0], p[1], r.z]), 'rgba(8,16,30,' + a.toFixed(3) + ')');
        const k = clamp(1 - gap / 0.14, 0, 1); if (k > 0) { const e = 0.02 + 0.05 * (1 - k); poly(g, [[b[0] - e, b[1] - e, r.z], [b[3] + e, b[1] - e, r.z], [b[3] + e, b[4] + e, r.z], [b[0] - e, b[4] + e, r.z]], 'rgba(4,8,14,' + (0.34 * k * (0.4 + 0.6 * (1 - env.dark))).toFixed(3) + ')'); }
        g.restore(); }, null, null, { recv: r.kind, gap }); }
    // ---------------------------------------------------------------- units
    const wb = (b, fr) => { if (!fr) return b; const f = LB.foot({ b, fr }); return [Math.min(f[0][0], f[1][0], f[2][0], f[3][0]), Math.min(f[0][1], f[1][1], f[2][1], f[3][1]), b[2], Math.max(f[0][0], f[1][0], f[2][0], f[3][0]), Math.max(f[0][1], f[1][1], f[2][1], f[3][1]), b[5]]; };
    function U(cls, b, draw, fr, lb, more) { const u = { cls, b, draw, fr: fr || null, lb: lb || null }; if (more) Object.assign(u, more); list.push(u); return u; }
    function runwayUnits(cut) { const Rw = D.depot.runway, st = [58, 92, 122];
      Rw.x.forEach(x => {
        G.cols.forEach(y => U('runway', [x - G.plate, y - G.plate, 0, x + G.plate, y + G.plate, Rw.z - 0.14], () => { if (deco()) contact(g, x, y, 0.16, 0.16, 0.3); wbox([x - G.plate, y - G.plate, 0, x + G.plate, y + G.plate, 0.07], [150, 148, 140]); wbox([x - G.colH, y - G.colH, 0.07, x + G.colH, y + G.colH, Rw.z - 0.14], st); }));
        for (const [ya, yb] of [[Rw.y[0] - 0.1, cut], [cut, Rw.y[1] + 0.1]]) { const b = [x - 0.06, ya, Rw.z - 0.14, x + 0.06, yb, Rw.z - 0.012]; U('runway', b, () => { wbox(b, st, { edge: 1 }); if (deco()) line(g, [[x, ya, Rw.z - 0.004], [x, yb, Rw.z - 0.004]], col([150, 156, 160], NZ), Math.max(1, 1.2 * K.sc)); }); }       // girder with the rail on top
        { const b = [x - 0.07, Rw.y[1] + 0.02, Rw.z - 0.012, x + 0.07, Rw.y[1] + 0.1, Rw.z + 0.1]; U('runway', b, () => wbox(b, [196, 160, 50])); }
        for (const bi of G.braced) { const ya = G.cols[bi] + G.colH, yb = G.cols[bi + 1] - G.colH, z0 = 0.1, z1 = Rw.z - 0.2; U('runway', [x - 0.02, ya, z0, x + 0.02, yb, z1], () => { for (const [a, b] of [[z0, z1], [z1, z0]]) poly(g, [[x, ya, a - 0.028], [x, yb, b - 0.028], [x, yb, b + 0.028], [x, ya, a + 0.028]], C_(st.map(v => v * 0.92), NX)); }); } });
      if (Rw.header) { const b = [Rw.x[0] - 0.045, Rw.y[1] - 0.04, Rw.z - 0.3, Rw.x[1] + 0.045, Rw.y[1] + 0.04, Rw.z - 0.16]; U('runway', b, () => wbox(b, st, { edge: 1 })); } }
    function craneUnits() { const Rw = D.depot.runway, CR = D.crane, cr = S.crane, cy = cr.y, gz = Rw.z, bc = [88, 112, 96], bt = [104, 128, 110], gy = CR.girder.y, tb = CR.trolleyBox;
      for (const s of [-1, 1]) { const b = [Rw.x[0] + 0.035, cy + (s < 0 ? -gy[1] : gy[0]), gz + 0.02, Rw.x[1] - 0.035, cy + (s < 0 ? -gy[0] : gy[1]), gz + CR.girder.h]; U('crane', b, () => wbox(b, bc, { top: bt, edge: 1 })); }
      Rw.x.forEach(x => { const b = [x - 0.035, cy - 0.27, gz + 0.03, x + 0.035, cy + 0.27, gz + CR.girder.h]; U('crane', b, () => { wbox(b, [70, 84, 76], { edge: 1 }); if (deco()) for (const o_ of [-0.2, 0.2]) DR.pen.wheel([x + 0.04, cy + o_, CR.wheelZ], CR.wheelR, DR.WA.craneWheel, 'x', DR.C.C2, 2, 0.7); }); });
      { const b = [cr.x - tb.hx, cy - tb.hy, CR.zT + tb.z[0], cr.x + tb.hx, cy + tb.hy, CR.zT + tb.z[1]]; U('crane', b, () => { wbox(b, [196, 160, 50], { top: [214, 180, 70], edge: 1 }); if (deco()) DR.pen.wheel([cr.x + tb.hx + 0.005, cy, CR.zT + 0.065], CR.drumR, DR.WA.craneDrum, 'x', DR.C.C2, 3, 0.9); }); } }
    function tongUnits() { const CR = D.crane, cr = S.crane, tp = LB.tong(S), t = G.tg, hk = tp.hk, steel = [78, 84, 92], yel = [200, 164, 52], sc = K.sc;
      if ((ui.faults || {}).jawShift) for (const j of tp.jaws) { j.piv = [j.piv[0], j.piv[1] + 0.07, j.piv[2]]; j.end = [j.end[0], j.end[1] + 0.07, j.end[2]]; j.tip = [j.tip[0], j.tip[1] + 0.07, j.tip[2]]; }       // test only: jaws drawn beside their true place
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const a = [cr.x + sx * t.ropeTop[0], cr.y + sy * t.ropeTop[1], CR.zT], b = [hk[0] + sx * t.ropeBot[0], hk[1] + sy * t.ropeBot[1], hk[2]];
        U('rope', [Math.min(a[0], b[0]) - 0.004, Math.min(a[1], b[1]) - 0.004, b[2], Math.max(a[0], b[0]) + 0.004, Math.max(a[1], b[1]) + 0.004, a[2]], () => { line(g, [a, b], diag || col([34, 36, 40], null), Math.max(1, 1.8 * sc)); if (deco() && sc > 0.4) { line(g, [a, b], css([206, 210, 214], 0.3), Math.max(0.6, 0.6 * sc)); DR.pen.disc(b, 0.012, col([40, 42, 46], null)); } }); }
      { const b = [hk[0] - t.beamX, hk[1] - t.beamY, hk[2] - t.frameH, hk[0] + t.beamX, hk[1] + t.beamY, hk[2]]; U('frame', b, () => wbox(b, yel, { top: [222, 188, 76], edge: 1 }), null, null, { beam: 1 }); }
      for (const sx of [-1, 1]) { const b = [hk[0] + sx * t.armX - t.armW / 2 - t.clevis, hk[1] - t.pivotY - t.armT / 2 - t.clevis, hk[2] - t.frameH, hk[0] + sx * t.armX + t.armW / 2 + t.clevis, hk[1] + t.pivotY + t.armT / 2 + t.clevis, hk[2] - 0.004]; U('frame', b, () => wbox(b, yel.map(v => v * 0.92), { edge: 1 }), null, null, { clevis: 1 }); }
      for (const j of tp.jaws) { const side = j.sgn < 0 ? 'Hall' : 'Road', dl = Math.hypot(j.end[1] - j.piv[1], j.end[2] - j.piv[2]), d = [(j.end[1] - j.piv[1]) / dl, (j.end[2] - j.piv[2]) / dl], n = [-d[1], d[0]], h = t.armT / 2;
        const arm = [[j.piv[1] - n[0] * h - d[0] * 0.02, j.piv[2] - n[1] * h - d[1] * 0.02], [j.piv[1] + n[0] * h - d[0] * 0.02, j.piv[2] + n[1] * h - d[1] * 0.02], [j.end[1] + n[0] * h, j.end[2] + n[1] * h], [j.end[1] - n[0] * h, j.end[2] - n[1] * h]];
        const toe = [[j.end[1], j.end[2]], [j.tip[1], j.tip[2]], [j.tip[1] - d[0] * t.toeH, j.tip[2] - d[1] * t.toeH], [j.end[1] - d[0] * t.toeH, j.end[2] - d[1] * t.toeH]];
        const ys = arm.concat(toe).map(p => p[0]), zs = arm.concat(toe).map(p => p[1]);
        for (const sx of [-1, 1]) { const x = hk[0] + sx * t.armX, drawArm = () => extrudeX(arm, x - t.armW / 2, x + t.armW / 2, steel), drawToe = () => { const keep = diag; if (mark().toe && j.sgn > 0) diag = MK; else if (diag) diag = idc('toe' + side); extrudeX(toe, x - t.toeW / 2, x + t.toeW / 2, [58, 62, 70]); diag = keep; };
          U('jaw' + side, [x - t.toeW / 2, Math.min.apply(null, ys), Math.min.apply(null, zs), x + t.toeW / 2, Math.max.apply(null, ys), Math.max.apply(null, zs)], () => { if (j.sgn > 0) { drawToe(); drawArm(); } else { drawArm(); drawToe(); } if (deco() && sc > 0.4) DR.pen.disc([x + t.armW / 2, j.piv[1], j.piv[2]], 0.014, col([196, 200, 204], NX)); }, null, null, { jaw: j }); }
        { const b = [hk[0] - t.armX + t.armW / 2, j.piv[1] - 0.011, j.piv[2] - 0.011, hk[0] + t.armX - t.armW / 2, j.piv[1] + 0.011, j.piv[2] + 0.011]; U('frame', b, () => wbox(b, [120, 126, 132]), null, null, { beam: 1 }); } } }
    function ingotUnits() { const I = D.ING, T = D.table; for (const it of S.items) { if (it.kind !== 'ingot') continue; const o_ = it.owner; if (!(o_ === 'store' || o_ === 'tong' || (o_ === 'table' && it.p[0] > T.x1 - 1.3))) continue;
        U('ingot', [it.p[0] - I.lx / 2, it.p[1] - I.ly / 2, it.p[2] - I.h / 2, it.p[0] + I.lx / 2, it.p[1] + I.ly / 2, it.p[2] + I.h / 2], () => { const keep = diag; if (diag) diag = idc('', it); ingot(it, 0); diag = keep; }, null, null, { it }); }
      if (S.crane.load.length) loadShadow(S.crane.load); }
    const inBay = it => it.kind === 'ingot' && (it.owner === 'store' || it.owner === 'tong' || it.owner === 'truck' || (it.owner === 'table' && it.p[0] > K.D.table.x1 - 1.3));
    function truckUnits() { const TK = D.truck, tr = S.truck, Pz = tr.pose(), z = tr.bedZ(), w = TK.w / 2, c = Math.cos(Pz.h), s = Math.sin(Pz.h), fr = { o: [Pz.B[0], Pz.B[1]], c, s }, f = { o: fr.o, c, s, pitch: tr.pitch }, sc = K.sc, I = D.ING;
      const TU = (cls, lb, draw, more) => U(cls, wb(lb, fr), () => { tf = f; draw(); }, fr, lb, more), body = [196, 120, 44], steel = [86, 92, 98], at = (dx, dy, zz) => { const q = tr.toWorld(dx, dy); return [q[0], q[1], zz + tr.pitch * dx]; };
      for (const [hub, ang, hd, ax] of [[Pz.R, DR.WA.truckRear, Pz.h, TK.axles[0]], [Pz.F, DR.WA.truckFront, Pz.psi, TK.axles[1]]]) for (const o_ of [-(w - 0.08), w - 0.08]) { const lb = [ax - TK.wheelR, o_ - 0.07, 0, ax + TK.wheelR, o_ + 0.07, Math.min(2 * TK.wheelR, z - 0.1)];       /* the top of the tyre stands in the wheel arch: the box ends under the bed, however far the springs sink */ TU('wheel', lb, () => { if (diag) tbox(lb, steel); else DR.pen.wheel([hub[0] - o_ * s, hub[1] + o_ * c, TK.wheelR], TK.wheelR, ang, hd, '#e8e2d0', 5, 1.3); }); }
      // frame rails, axle beams and leaf springs: the gap between axle and frame closes with the load
      TU('chassis', [-1.48, -0.42, TK.wheelR - 0.05, 1.45, 0.42, z - 0.1], () => { for (const ax of TK.axles) tbox([ax - 0.04, -w + 0.12, TK.wheelR - 0.04, ax + 0.04, w - 0.12, TK.wheelR + 0.04], [44, 46, 50]); for (const o_ of [-0.28, 0.28]) tbox([-1.48, o_ - 0.05, z - 0.2, 1.45, o_ + 0.05, z - 0.1], steel.map(v => v * 0.7));
        for (const ax of TK.axles) for (const o_ of [-(w - 0.2), w - 0.2]) { const zl = z - 0.1 + tr.pitch * ax, za = TK.wheelR + 0.05, pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8 * 2 - 1; pts.push([tr.toWorld(ax + u * 0.24, o_)[0], tr.toWorld(ax + u * 0.24, o_)[1], za + (zl - za) * u * u]); } line(g, pts, C_([40, 42, 46], null), Math.max(1, 2.6 * sc)); if (deco() && sc > 0.5) line(g, pts.map(p => [p[0], p[1], p[2] + 0.014]), col([96, 100, 106], null), Math.max(0.8, 1.1 * sc)); } });
      TU('bed', [-1.5, -w, z - 0.1, 0.75, w, z], () => { tbox([-1.5, -w, z - 0.1, 0.75, w, z], steel, [104, 108, 112]); if (!deco()) return;
        for (const pl of TK.places) line(g, [at(pl - 0.27, -0.15, z + 0.002), at(pl + 0.27, -0.15, z + 0.002), at(pl + 0.27, 0.15, z + 0.002), at(pl - 0.27, 0.15, z + 0.002)], col([70, 72, 76], NZ, 0.8), Math.max(1, 1.2 * sc), true);       // marked stack places
        const blink = Math.floor(S.t * 2.6) % 2 === 0; if (tr.brakeLight) for (const o_ of [-w + 0.1, w - 0.1]) DR.pen.disc(at(-1.5, o_, z - 0.05), 0.03, '#ff3b30'); if (tr.indicator && blink) DR.pen.disc(at(-1.5, tr.indicator * (w - 0.06), z - 0.05), 0.03, '#ffb020'); });
      TU('shield', [0.765, -w, z, 0.795, w, z + 0.9], () => tbox([0.765, -w, z, 0.795, w, z + 0.9], [120, 124, 126]));
      TU('cab', [0.82, -w, z - 0.12, 1.5, w, z + 0.82], () => { const cz0 = z - 0.12, cz1 = z + 0.82; tbox([0.82, -w, cz0, 1.5, w, cz1], body, body.map(v => v * 1.08)); if (!deco()) return;
        const y0 = c - s > 0 ? w : -w, n = c - s > 0 ? [-s, c, 0] : [s, -c, 0]; poly(g, [at(0.95, y0, cz0 + 0.48), at(1.42, y0, cz0 + 0.48), at(1.42, y0, cz1 - 0.08), at(0.95, y0, cz1 - 0.08)], env.dark > 0.5 ? 'rgb(64,74,84)' : col([94, 128, 146], n));
        { const q = P(at(1.16, y0, cz0 + 0.66)); g.fillStyle = 'rgba(30,28,26,.85)'; g.beginPath(); g.arc(q[0], q[1], 4.2 * sc, 0, TAU); g.fill(); g.fillRect(q[0] - 4.5 * sc, q[1] + 3 * sc, 9 * sc, 6 * sc); }
        if (c + s > 0) poly(g, [at(1.5, -w + 0.1, cz0 + 0.46), at(1.5, w - 0.1, cz0 + 0.46), at(1.5, w - 0.1, cz1 - 0.08), at(1.5, -w + 0.1, cz1 - 0.08)], col([94, 128, 146], [c, s, 0]));
        const blink = Math.floor(S.t * 2.6) % 2 === 0; if (tr.indicator && blink) DR.pen.disc(at(1.5, tr.indicator * (w - 0.06), cz0 + 0.2), 0.03, '#ffb020');
        if (env.dark > 0.4) for (const o_ of [-w + 0.14, w - 0.14]) DR.pen.disc(at(1.5, o_, cz0 + 0.18), 0.03, 'rgb(255,246,210)'); });
      const bs = LB.bars(S);
      for (const p of G.posts) { const py = LB.postY(p, G), lb = [p[0] - G.post, py - G.post, z, p[0] + G.post, py + G.post, z + p[2]], tall = p[2] > 0.5, latch = tall && p[1] < 0;
        TU('post', lb, () => { tbox(lb, tall ? [98, 104, 110] : steel); if (!deco() || !tall) return;
          if (latch) { const lock = bs.length ? bs[0].lock : 0, zp = z + p[2] + 0.1 * (1 - lock); line(g, [at(p[0], py, zp - 0.16), at(p[0], py, zp)], col([214, 218, 222], null), Math.max(1.2, 2.2 * sc)); DR.pen.disc(at(p[0], py, zp), 0.016, col(lock >= 1 ? [214, 218, 222] : [226, 190, 60], NZ)); }       // locking pin: stands proud while open, drops through both bar eyes
          else DR.pen.disc(at(p[0], py, z + p[2]), 0.018, col([40, 42, 46], NZ)); }); }
      for (const b of bs) { const ca = Math.cos(b.ang), sa = Math.sin(b.ang), h = TK.barT / 2, n = 12;
        if (b.shoe) { const pt = (u, v, zz) => at(b.hinge[0] + u * ca - v * sa, b.hinge[1] + u * sa + v * ca, zz), [u0, u1] = b.shoe.u, [z0, z1] = b.shoe.z, wn = [-(sa * c + ca * s), ca * c - sa * s], vs = wn[0] + wn[1] > 0 ? 1 : -1, wd = [ca * c - sa * s, ca * s + sa * c], ue = wd[0] + wd[1] > 0 ? u1 : u0, rgb = [92, 98, 104];       // keeper shoe: side towards the viewer, then the end towards the viewer
          TU('bar', b.shoe.box, () => { poly(g, [pt(u0, vs * h, z0), pt(u1, vs * h, z0), pt(u1, vs * h, z1), pt(u0, vs * h, z1)], C_(rgb, [vs * wn[0], vs * wn[1], 0])); poly(g, [pt(ue, -h, z0), pt(ue, h, z0), pt(ue, h, z1), pt(ue, -h, z1)], C_(rgb.map(v => v * 0.86), wd[0] + wd[1] > 0 ? [wd[0], wd[1], 0] : [-wd[0], -wd[1], 0])); }, { bar: b.i }); }
        for (let k = 0; k < n; k++) { const u0 = b.len * k / n, u1 = b.len * (k + 1) / n, q = b.boxes[k], pt = (u, v, zz) => at(b.hinge[0] + u * ca - v * sa, b.hinge[1] + u * sa + v * ca, zz), wn = [-(sa * c + ca * s), ca * c - sa * s], vs = wn[0] + wn[1] > 0 ? 1 : -1;
          TU('bar', q, () => { const rgb = [204, 168, 54]; poly(g, [pt(u0, vs * h, b.z - h), pt(u1, vs * h, b.z - h), pt(u1, vs * h, b.z + h), pt(u0, vs * h, b.z + h)], C_(rgb.map(v => v * 0.8), [vs * wn[0], vs * wn[1], 0])); poly(g, [pt(u0, -h, b.z + h), pt(u1, -h, b.z + h), pt(u1, h, b.z + h), pt(u0, h, b.z + h)], C_(rgb, NZ));
            if (k === n - 1) { const wd = [ca * c - sa * s, ca * s + sa * c]; if (wd[0] + wd[1] > 0) poly(g, [pt(u1, -h, b.z - h), pt(u1, h, b.z - h), pt(u1, h, b.z + h), pt(u1, -h, b.z + h)], C_(rgb.map(v => v * 0.9), [wd[0], wd[1], 0])); }
            if (deco() && k % 3 === 1 && sc > 0.5) poly(g, [pt(u0, -h, b.z + h + 0.001), pt(u1, -h, b.z + h + 0.001), pt(u1, h, b.z + h + 0.001), pt(u0, h, b.z + h + 0.001)], col([40, 40, 42], NZ, 0.75)); }, { bar: b.i }); } }       // black bands on the yellow bar
      for (const it of S.items) if (it.kind === 'ingot' && it.owner === 'truck') { const lb = [it.off[0] - I.lx / 2, it.off[1] - I.ly / 2, it.p[2] - I.h / 2, it.off[0] + I.lx / 2, it.off[1] + I.ly / 2, it.p[2] + I.h / 2]; TU('ingot', lb, () => { const keep = diag; if (diag) diag = idc('', it); ingot(it, Pz.h); diag = keep; }, { it }); } }
    // what lies on the road under the carrier: shadow, tyre contact, headlight pool, spray
    const here = tr => tr.state !== 'away' && !(K.land && tr === K.S.truck && K.land.handedOver());       // ALPHA 07: beyond the end of the simulated trip a copy drives on
    function truckUnder() { const TK = D.truck, tr = S.truck; if (!here(tr) || diag) return; const Pz = tr.pose(), z = tr.bedZ(), w = TK.w / 2, c = Math.cos(Pz.h), s = Math.sin(Pz.h), at = (dx, dy, zz) => { const q = tr.toWorld(dx, dy); return [q[0], q[1], zz]; };
      shadow(g, [at(-1.5, -w, 0), at(1.5, -w, 0), at(1.5, w, 0), at(-1.5, w, 0), at(-1.5, -w, z + 0.2), at(0.78, w, z + 0.2), at(1.5, w, z + 0.85), at(0.8, -w, z + 0.85)], 1);
      for (const hub of [Pz.R, Pz.F]) for (const o_ of [-(w - 0.08), w - 0.08]) contact(g, hub[0] - o_ * s, hub[1] + o_ * c, 0.2, 0.12, 0.5);
      if (env.dark > 0.4) { const a1 = at(4.6, -1.0, 0.02), a2 = at(4.6, 1.0, 0.02); g.globalCompositeOperation = 'lighter'; const q0 = P(at(1.5, 0, 0.02)), q1 = P(at(4.8, 0, 0.02)), gr = g.createLinearGradient(q0[0], q0[1], q1[0], q1[1]); gr.addColorStop(0, 'rgba(255,240,190,' + (0.2 * env.dark).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(255,240,190,0)'); poly(g, [at(1.5, -0.4, 0.02), a1, a2, at(1.5, 0.4, 0.02)], gr); g.globalCompositeOperation = 'source-over'; }
      const v = Math.abs(tr.speed || 0); if (v > 0.6 && !ui.reduceMotion) { const rp = [Pz.R[0], Pz.R[1], 0.05]; if (env.wetness > 0.3) { if (Math.random() < v * 0.5) spawn([rp[0] - 0.2 * c, rp[1] - 0.2 * s + (Math.random() - 0.5) * 0.8, 0.08], [-0.5 * v * c, -0.5 * v * s, 0.5], 'rgba(200,214,226,', 0.05, 0.5, 0.4, 'spray'); } else if (env.dust > 0.5 && Math.random() < v * 0.12) spawn(rp, [-0.2 * c, -0.2 * s, 0.15], 'rgba(170,150,120,', 0.09, 1.1, 0.2); } }
    // ---------------------------------------------------------------- order: part by part
    const EPS = 1e-4, far = (a, b) => a[3] <= b[0] + EPS || a[4] <= b[1] + EPS || a[5] <= b[2] + EPS;
    function behind(A, B) { const a = A.fr && B.fr && A.fr === B.fr ? A.lb : A.b, b = A.fr && B.fr && A.fr === B.fr ? B.lb : B.b, ab = far(a, b), ba = far(b, a); if (ab !== ba) return ab ? 1 : -1; if (ab) return 2;       // separated along two axes in opposite senses: the two can never cover each other, so no order is needed
      // a jaw and an ingot it holds: the toe reaches into the notch, so the boxes interlock. The hall-side jaw is behind the stack, the road-side jaw in front of it.
      if (A.jaw && B.it) return A.jaw.sgn < 0 ? 1 : -1; if (B.jaw && A.it) return B.jaw.sgn < 0 ? -1 : 1;
      if (A.jaw && B.clevis) return 1; if (B.jaw && A.clevis) return -1;
      // the lifting beam and the pivot pins pass through the cross arms and between the arm heads: beam and pins first, then the jaws, then the forks
      if (A.beam && (B.clevis || B.jaw)) return 1; if (B.beam && (A.clevis || A.jaw)) return -1; return 0; }       // the fork of the cross arm encloses the head of the jaw arm
    function order(us) { const n = us.length;
      for (const u of us) { const b = u.b; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { const q = P([i & 1 ? b[3] : b[0], i & 2 ? b[4] : b[1], i & 4 ? b[5] : b[2]]); if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
        u.r = [x0 - 1, y0 - 1, x1 + 1, y1 + 1]; u.d = (b[0] + b[3] + b[1] + b[4]) / 2 + (b[2] + b[5]) / 2 * VZ; u.n = 0; u.out = []; u.done = false; }
      for (let i = 0; i < n; i++) { const A = us[i]; for (let j = i + 1; j < n; j++) { const B = us[j]; if (A.r[0] >= B.r[2] || B.r[0] >= A.r[2] || A.r[1] >= B.r[3] || B.r[1] >= A.r[3]) continue; let k = behind(A, B); if (k === 2) continue; if (!k) k = A.d <= B.d ? 1 : -1; if (k > 0) { A.out.push(B); B.n++; } else { B.out.push(A); A.n++; } } }
      const ready = us.filter(u => !u.n).sort((a, b) => b.d - a.d), res = [];
      while (res.length < n) { let u = ready.pop(); if (!u) { for (const v of us) if (!v.done && (!u || v.d < u.d)) u = v; stats.cycles++; } if (u.done) continue; u.done = true; res.push(u);
        for (const v of u.out) if (!--v.n && !v.done) { let i = ready.length; while (i > 0 && ready[i - 1].d < v.d) i--; ready.splice(i, 0, v); } }
      return res; }
    // ---------------------------------------------------------------- frame
    function build(sim) { S = sim; D = S.D; G = LB.spec(D); list = []; stats.cycles = 0; const cut = D.depot.hall.max[1] + 0.12, F = ui.faults || {};
      runwayUnits(cut); craneUnits(); tongUnits(); ingotUnits(); if (here(S.truck)) truckUnits();
      const inside = [], outside = []; for (const u of list) ((u.b[1] + u.b[4]) / 2 < cut ? inside : outside).push(u); stats.units = list.length;
      let out = order(outside); const isTruck = u => !!u.fr, isTong = u => /^(jaw|frame|rope)/.test(u.cls);
      if (F.truckOnTop) out = out.filter(u => !isTruck(u)).concat(out.filter(isTruck));       // deliberately wrong orders for the tests
      if (F.tongOnTop) out = out.filter(u => !isTong(u)).concat(out.filter(isTong));
      if (F.oldOrder) { const cr = out.filter(u => !isTruck(u)); out = S.truck.state !== 'away' && S.truck.pose().B[1] < D.truck.y + 0.5 ? out.filter(isTruck).concat(cr) : cr.concat(out.filter(isTruck)); }
      return { inside: order(inside), outside: out }; }
    function paint(us) { const t0 = performance.now(), only = ui.bayOnly; for (const u of us) { if (only && !(only.it !== undefined ? u.it && u.it.id === only.it : u.jaw && u.jaw.sgn > 0)) continue; diag = ui.bayDiag ? idc(u.cls, u.it) : null; if (ui.bayDiag && u.cls === 'ingot') diag = idc('', u.it); u.draw(); } diag = null; stats.ms += performance.now() - t0; }
    // an ingot at rest anywhere else in the works is drawn by the same routine, so it does not change when the crane takes it
    function restIngot(it) { if (it.f !== undefined && it.f < 1) return false; if (Math.abs(Math.sin(it.ang || 0)) > 0.02) return false; D = K.D; S = K.S; ingot(it, 0); return true; }
    // ALPHA 07: a carrier on its own (outside the works, world/landview.js): ground shadow, then its parts in their order
    function carrier(sim, roll) { const keep = [S, list], w = [DR.WA.truckRear, DR.WA.truckFront]; S = sim; D = K.D; G = LB.spec(D); list = []; DR.WA.truckRear = DR.WA.truckFront = roll || 0; try { truckUnder(sim); truckUnits(); paint(order(list)); } finally { S = keep[0]; list = keep[1]; DR.WA.truckRear = w[0]; DR.WA.truckFront = w[1]; } }
    return { build, paint, carrier, truckUnder, restIngot, inBay, stats, CLS, idc, receiver, order };
  }
  root.EFBay = { create };
})(typeof self !== 'undefined' ? self : this);
