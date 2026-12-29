// Endless Factory - loading bay geometry (TASK-002).
// One description of the solid parts of crane, tongs, stacks, carrier, runway, portal and roller table in world coordinates.
// The renderer draws from it and the clearance check measures on it, so what is seen and what is tested are the same shapes.
// Lengths in world units (1 unit = 2 m). A solid is a box [x0, y0, z0, x1, y1, z1], either in world axes or in the frame of the
// carrier (fr = { o: [x, y], c, s }: origin on the ground under the bed reference point, turned by the heading).
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ------------------------------------------------------------------ dimensions (new design, or the values the 005 build drew)
  function spec(D) {
    const CR = D.crane, I = D.ING, TK = D.truck, Rw = D.depot.runway, legacy = !CR.tg;
    const tg = CR.tg || { beamX: 0.12, beamY: 0.01, frameH: 0.02, armX: 0, armW: 0.02, armT: 0.02, pivotY: 0, pivotDrop: 0.12, toeTip: I.ly / 2 + 0.015 - 0.045, toeH: 0.02, toeGap: 0.01, toeW: 0.02, ropeTop: [0.17, 0.12], ropeBot: [0.0935, 0.066] };
    const cols = Rw.cols || [0, 1, 2, 3, 4].map(k => Rw.y[0] + k * (Rw.y[1] - Rw.y[0]) / 4), braced = Rw.braced || [0, 3];
    const posts = TK.posts || [].concat.apply([], [-1.45, -0.84, 0, 0.72].map(x => [[x, -1, 0.34], [x, 1, 0.34]]));
    const armLen = CR.tong - tg.pivotDrop - tg.toeGap, openA = legacy ? 0 : Math.asin(CR.open / armLen);
    return { legacy, tg, cols, braced, posts, postY: TK.postY || TK.w / 2, post: TK.post || 0.015, armLen, openA, colH: Rw.col || 0.045, plate: Rw.plate || 0.1,
      girderY: CR.girder ? CR.girder.y : null, trolley: CR.trolleyBox || { hx: 0.2, hy: 0.16, z: [0, 0.12] }, gableZ: D.depot.gableZ === undefined ? D.depot.wall - 0.25 : D.depot.gableZ };
  }
  // ------------------------------------------------------------------ tongs: pose of every piece from the simulation state
  // grip 0 = open, 1 = closed on the notches. Each jaw is rigid and swings about a pin on the lifting frame (axis along x).
  function tong(S) {
    const D = S.D, CR = D.crane, I = D.ING, G = spec(D), t = G.tg, cr = S.crane, hk = cr.hook(), c = cr.claw(), a = G.openA * (1 - cr.grip), jaws = [];
    for (const sgn of [-1, 1]) {
      if (G.legacy) { const op = I.ly / 2 + 0.015 + CR.open * (1 - cr.grip); jaws.push({ sgn, piv: [hk[0], hk[1] + sgn * (op + 0.04), hk[2] - 0.12], end: [hk[0], hk[1] + sgn * op, c[2] + 0.02], tipY: hk[1] + sgn * (op - 0.045), toeZ: [c[2] + 0.01, c[2] + 0.03], ang: 0 }); continue; }
      const piv = [hk[0], hk[1] + sgn * t.pivotY, hk[2] - t.pivotDrop], end = [piv[0], piv[1] + sgn * G.armLen * Math.sin(a), piv[2] - G.armLen * Math.cos(a)];
      // the toe is a plate at the foot of the arm, reaching inwards; it turns with the jaw
      const reach = t.pivotY - t.toeTip, tip = [end[0], end[1] - sgn * reach * Math.cos(a), end[2] + reach * Math.sin(a)];
      jaws.push({ sgn, piv, end, tip, tipY: tip[1], toeZ: [Math.min(end[2], tip[2]), Math.max(end[2], tip[2]) + t.toeH], ang: a });
    }
    return { hk, c, jaws, G, grip: cr.grip, tension: cr.tension };
  }
  // ------------------------------------------------------------------ solids
  function solids(S, opt) {
    opt = opt || {}; const D = S.D, G = spec(D), CR = D.crane, I = D.ING, TK = D.truck, Rw = D.depot.runway, h = D.depot.hall, T = D.table, out = [], cr = S.crane, tr = S.truck;
    const add = (grp, id, b, fr, more) => { const o = { grp, id, b, fr: fr || null }; if (more) Object.assign(o, more); out.push(o); return o; };
    // crane runway: columns on base plates, girders, bracing, end stops, header
    Rw.x.forEach((x, k) => { const side = k ? 'near' : 'far';
      G.cols.forEach((y, i) => { add('runway', 'column ' + side + ' ' + i, [x - G.colH, y - G.colH, 0.07, x + G.colH, y + G.colH, Rw.z - 0.14]); add('runway', 'base plate ' + side + ' ' + i, [x - G.plate, y - G.plate, 0, x + G.plate, y + G.plate, 0.07]); });
      add('runway', 'girder ' + side, [x - 0.06, Rw.y[0] - 0.1, Rw.z - 0.14, x + 0.06, Rw.y[1] + 0.1, Rw.z - 0.012]); add('runway', 'end stop ' + side, [x - 0.07, Rw.y[1] + 0.02, Rw.z - 0.012, x + 0.07, Rw.y[1] + 0.1, Rw.z + 0.1]);
      for (const bi of G.braced) { const ya = G.cols[bi], yb = G.cols[bi + 1], n = 30; for (const dir of [0, 1]) for (let j = 0; j < n; j++) { const u0 = j / n, u1 = (j + 1) / n, z0 = 0.1 + (Rw.z - 0.3) * (dir ? 1 - u1 : u0), z1 = 0.1 + (Rw.z - 0.3) * (dir ? 1 - u0 : u1); add('runway', 'bracing ' + side + ' bay ' + bi, [x - 0.02, ya + (yb - ya) * u0, Math.min(z0, z1) - 0.02, x + 0.02, ya + (yb - ya) * u1, Math.max(z0, z1) + 0.02]); } } });
    if (Rw.header) add('runway', 'end header', [Rw.x[0] - 0.045, Rw.y[1] - 0.04, Rw.z - 0.3, Rw.x[1] + 0.045, Rw.y[1] + 0.04, Rw.z - 0.16]);
    // hall: gable over the crane portal, portal posts, the two walls beside the stock
    add('hall', 'gable', [h.min[0], h.max[1] - 0.04, G.gableZ, h.max[0], h.max[1], D.depot.wall + 0.3]); add('hall', 'portal post west', [h.min[0], h.max[1] - 0.14, 0, h.min[0] + 0.14, h.max[1], G.gableZ]); add('hall', 'portal post east', [h.max[0] - 0.14, h.max[1] - 0.14, 0, h.max[0], h.max[1], G.gableZ]);
    add('hall', 'east wall', [h.max[0] - 0.06, h.min[1], 0, h.max[0], h.max[1], D.depot.wall]); add('hall', 'north wall', [h.min[0], h.min[1], 0, h.max[0], h.min[1] + 0.06, D.depot.wall]);
    // roller table and its end stop
    add('table', 'roller table', [T.x0 - 0.3, T.y - T.width / 2, 0, T.x1 + 0.3, T.y + T.width / 2, T.z]); add('table', 'end stop', [T.x1 + 0.26, T.y - 0.17, T.z, T.x1 + 0.28, T.y + 0.17, T.z + 0.12]);
    // crane: bridge girder(s), trolley
    if (G.girderY) { for (const s of [-1, 1]) add('crane', 'bridge girder', [Rw.x[0] + 0.035, cr.y + (s < 0 ? -G.girderY[1] : G.girderY[0]), Rw.z + 0.02, Rw.x[1] - 0.035, cr.y + (s < 0 ? -G.girderY[0] : G.girderY[1]), Rw.z + CR.girder.h]);
      for (const x of Rw.x) add('crane', 'end carriage', [x - 0.035, cr.y - 0.27, Rw.z + 0.03, x + 0.045, cr.y + 0.27, Rw.z + CR.girder.h]); }
    else add('crane', 'bridge girder', [Rw.x[0] - 0.05, cr.y - 0.12, Rw.z, Rw.x[1] + 0.05, cr.y + 0.12, Rw.z + 0.16]);
    add('crane', 'trolley', [cr.x - G.trolley.hx, cr.y - G.trolley.hy, CR.zT + G.trolley.z[0] - (G.girderY ? 0.015 : 0), cr.x + G.trolley.hx + (G.girderY ? 0.01 : 0), cr.y + G.trolley.hy, CR.zT + G.trolley.z[1] + (G.girderY ? 0.015 : 0)]);       // with the rope drum on its end
    // tongs
    const tp = tong(S), t = G.tg, hk = tp.hk;
    add('tong', 'lifting frame', [hk[0] - t.beamX, hk[1] - t.beamY, hk[2] - t.frameH, hk[0] + t.beamX, hk[1] + t.beamY, hk[2]]);
    if (!G.legacy) for (const sx of [-1, 1]) add('tong', 'frame cross arm', [hk[0] + sx * t.armX - t.armW / 2 - t.clevis, hk[1] - t.pivotY - t.armT / 2 - t.clevis, hk[2] - t.frameH, hk[0] + sx * t.armX + t.armW / 2 + t.clevis, hk[1] + t.pivotY + t.armT / 2 + t.clevis, hk[2] - 0.004]);       // its forked ends enclose the heads of the jaw arms
    for (const j of tp.jaws) { const side = j.sgn < 0 ? 'hall-side' : 'road-side', n = G.legacy ? 1 : 14;
      for (const sx of G.legacy ? [0] : [-1, 1]) { const x = hk[0] + sx * t.armX;
        for (let k = 0; k < n; k++) { const p0 = [j.piv[1] + (j.end[1] - j.piv[1]) * k / n, j.piv[2] + (j.end[2] - j.piv[2]) * k / n], p1 = [j.piv[1] + (j.end[1] - j.piv[1]) * (k + 1) / n, j.piv[2] + (j.end[2] - j.piv[2]) * (k + 1) / n];
          add('tong', 'jaw arm ' + side, [x - t.armW / 2, Math.min(p0[0], p1[0]) - t.armT / 2, Math.min(p0[1], p1[1]), x + t.armW / 2, Math.max(p0[0], p1[0]) + t.armT / 2, Math.max(p0[1], p1[1])], null, { jaw: j.sgn }); }
        add('tong', 'jaw toe ' + side, [x - t.toeW / 2, Math.min(j.end[1], j.tipY), j.toeZ[0], x + t.toeW / 2, Math.max(j.end[1], j.tipY), j.toeZ[1]], null, { jaw: j.sgn, toe: true }); } }
    // ingots: full bounding box of each (the long side lies along x; on the carrier it turns with the bed)
    const fr = tr.state === 'away' ? null : (() => { const P = tr.pose(); return { o: [P.B[0], P.B[1]], c: Math.cos(P.h), s: Math.sin(P.h) }; })();
    const job = cr.job, own = job ? job.ids : [];
    for (const it of S.items) { if (it.kind !== 'ingot') continue; const o = it.owner; if (o !== 'store' && o !== 'tong' && o !== 'truck' && o !== 'table') continue;
      if (o === 'truck' && fr) { const z = it.p[2]; add('truckLoad', 'ingot ' + it.id, [it.off[0] - I.lx / 2, it.off[1] - I.ly / 2, z - I.h / 2, it.off[0] + I.lx / 2, it.off[1] + I.ly / 2, z + I.h / 2], fr, { it }); continue; }
      const grp = o === 'tong' ? 'tongLoad' : own.indexOf(it) >= 0 ? 'target' : o === 'store' ? 'stock' : 'tableIngot';
      add(grp, 'ingot ' + it.id, [it.p[0] - I.lx / 2, it.p[1] - I.ly / 2, it.p[2] - I.h / 2, it.p[0] + I.lx / 2, it.p[1] + I.ly / 2, it.p[2] + I.h / 2], null, { it }); }
    // carrier in its own frame
    if (fr) { const z = tr.bedZ(), w = TK.w / 2;
      add('truck', 'bed', [-1.5, -w, z - 0.1, 0.75, w, z], fr); add('truck', 'heat shield', [0.765, -w, z, 0.795, w, z + 0.9], fr); add('truck', 'cab', [0.82, -w, z - 0.12, 1.5, w, z + 0.82], fr);
      for (const ax of TK.axles) for (const s of [-1, 1]) add('truck', 'wheel', [ax - TK.wheelR, s * (w - 0.08) - 0.07, 0, ax + TK.wheelR, s * (w - 0.08) + 0.07, 2 * TK.wheelR], fr);
      for (const p of G.posts) { const y = postY(p, G); add('truck', (p[2] > 0.5 ? 'tall ' : '') + 'stanchion ' + (p[1] < 0 ? 'hall-side' : 'road-side') + ' x' + p[0], [p[0] - G.post, y - G.post, z, p[0] + G.post, y + G.post, z + p[2]], fr, { post: p }); }
      for (const b of bars(S)) { for (const q of b.boxes) add('bar', 'keeper bar ' + b.i, q, fr, { bar: b.i }); if (b.shoe) add('bar', 'keeper shoe ' + b.i, b.shoe.box, fr, { bar: b.i, shoe: true }); } }
    return out;
  }
  const postY = (p, G) => p[3] === undefined ? p[1] * G.postY : p[3];
  // ------------------------------------------------------------------ keeper bars: each swings level about a pin on a road-side post
  function bars(S) {
    const TK = S.D.truck, tr = S.truck; if (!TK.bars) return [];
    const z = tr.bedZ(), r = clamp(tr.restraint, 0, 1), q = clamp(r / 0.85, 0, 1), e = q * q * (3 - 2 * q), lock = clamp((r - 0.85) / 0.15, 0, 1);       // the bars swing first, then the locking pin drops
    return TK.bars.map((b, i) => { const dx = TK.latch[0] - b.hinge[0], dy = TK.latch[1] - b.hinge[1], len = Math.hypot(dx, dy) - TK.post, shut = Math.atan2(dy, dx); let d = shut - b.stow; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      const a = b.stow + d * e, tip = [b.hinge[0] + len * Math.cos(a), b.hinge[1] + len * Math.sin(a)], n = 12, boxes = [];
      for (let k = 0; k < n; k++) { const p0 = [b.hinge[0] + (tip[0] - b.hinge[0]) * k / n, b.hinge[1] + (tip[1] - b.hinge[1]) * k / n], p1 = [b.hinge[0] + (tip[0] - b.hinge[0]) * (k + 1) / n, b.hinge[1] + (tip[1] - b.hinge[1]) * (k + 1) / n];
        boxes.push([Math.min(p0[0], p1[0]) - TK.barT / 2 * Math.abs(Math.sin(a)), Math.min(p0[1], p1[1]) - TK.barT / 2 * Math.abs(Math.cos(a)), z + b.z - TK.barT / 2, Math.max(p0[0], p1[0]) + TK.barT / 2 * Math.abs(Math.sin(a)), Math.max(p0[1], p1[1]) + TK.barT / 2 * Math.abs(Math.cos(a)), z + b.z + TK.barT / 2]); }
      // keeper shoe: a block under the bar between two fractions of its length, down to shoeZ above the bed
      let shoe = null; if (b.shoe) { const u0 = len * b.shoe[0], u1 = len * b.shoe[1], ca = Math.cos(a), sa = Math.sin(a), h = TK.barT / 2, xs = [], ys = []; for (const u of [u0, u1]) for (const v of [-h, h]) { xs.push(b.hinge[0] + u * ca - v * sa); ys.push(b.hinge[1] + u * sa + v * ca); }
        shoe = { u: [u0, u1], z: [z + TK.shoeZ, z + b.z - h], box: [Math.min.apply(null, xs), Math.min.apply(null, ys), z + TK.shoeZ, Math.max.apply(null, xs), Math.max.apply(null, ys), z + b.z - h] }; }
      return { i, hinge: b.hinge, tip, len, ang: a, shut, z: z + b.z, boxes, shoe, low: shoe ? shoe.z[0] : z + b.z - TK.barT / 2, lock, locked: r >= 1 }; });
  }
  // ------------------------------------------------------------------ signed clearance of two solids
  // > 0: free distance (a lower bound when the nearest points are two corners); < 0: depth of penetration
  const foot = o => { const b = o.b, f = o.fr, pts = [[b[0], b[1]], [b[3], b[1]], [b[3], b[4]], [b[0], b[4]]]; return f ? pts.map(p => [f.o[0] + p[0] * f.c - p[1] * f.s, f.o[1] + p[0] * f.s + p[1] * f.c]) : pts; };
  function clearance(A, B) {
    const dz = Math.max(A.b[2] - B.b[5], B.b[2] - A.b[5]); let dxy;
    if (!A.fr && !B.fr) dxy = Math.max(A.b[0] - B.b[3], B.b[0] - A.b[3], A.b[1] - B.b[4], B.b[1] - A.b[4]);
    else { const pa = foot(A), pb = foot(B); dxy = -Infinity; for (const [p, q] of [[pa, pb], [pb, pa]]) for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1; let m = Infinity; for (const v of q) m = Math.min(m, ((v[0] - a[0]) * nx + (v[1] - a[1]) * ny) / l); dxy = Math.max(dxy, m); } }
    return dxy > 0 && dz > 0 ? Math.hypot(dxy, dz) : Math.max(dxy, dz);
  }
  const bound = o => { if (o.bb) return o.bb; const b = o.b; if (!o.fr) return (o.bb = [b[0], b[1], b[3], b[4]]); const f = foot(o); return (o.bb = [Math.min(f[0][0], f[1][0], f[2][0], f[3][0]), Math.min(f[0][1], f[1][1], f[2][1], f[3][1]), Math.max(f[0][0], f[1][0], f[2][0], f[3][0]), Math.max(f[0][1], f[1][1], f[2][1], f[3][1])]); };
  // Pairs of groups that must never touch, and the contacts that are meant (support and grip), which are reported apart.
  const PAIRS = [['tong', 'truck'], ['tong', 'bar'], ['tong', 'truckLoad'], ['tong', 'stock'], ['tong', 'tableIngot'], ['tong', 'table'], ['tong', 'runway'], ['tong', 'hall'],
    ['tongLoad', 'truck'], ['tongLoad', 'bar'], ['tongLoad', 'truckLoad'], ['tongLoad', 'stock'], ['tongLoad', 'tableIngot'], ['tongLoad', 'table'], ['tongLoad', 'runway'], ['tongLoad', 'hall'],
    ['crane', 'hall'], ['crane', 'truck'], ['crane', 'bar'], ['truck', 'runway'], ['truck', 'table'], ['truck', 'tableIngot'], ['truck', 'hall'], ['bar', 'truckLoad'], ['bar', 'runway'], ['stock', 'runway'], ['tong', 'target'], ['bar', 'truck']];
  // scan(S, acc): record the smallest clearance of every pair of parts, with the time it occurred
  function scan(S, acc, opt) {
    opt = opt || {}; const list = solids(S), by = {}; for (const o of list) (by[o.grp] = by[o.grp] || []).push(o);
    const cr = S.crane, J = cr.job, tr = S.truck, I = S.D.ING, reach = opt.reach === undefined ? 0.6 : opt.reach;
    const atTruck = J && J.kind === 'load' && (cr.ph === 'lowerDst' || cr.ph === 'transfer' || cr.ph === 'open');
    for (const [ga, gb] of PAIRS) { const la = by[ga], lb = by[gb]; if (!la || !lb) continue;
      for (const A of la) { const ba = bound(A); for (const B of lb) { const bb = bound(B); if (ba[0] - bb[2] > reach || bb[0] - ba[2] > reach || ba[1] - bb[3] > reach || bb[1] - ba[3] > reach) continue;
        let kind = 'free';
        if (ga === 'tongLoad' && gb === 'truck' && B.id === 'bed') { if (atTruck) kind = 'support'; }
        else if (ga === 'tongLoad' && gb === 'stock') { if (J && J.kind === 'store' && B.it.stack === J.stack) kind = 'support'; }
        else if (ga === 'tongLoad' && gb === 'table') { if (cr.ph === 'lift' || cr.ph === 'tension') kind = 'support'; }
        else if (ga === 'tong' && gb === 'target') kind = A.toe && B.it === J.ids[0] ? 'grip' : A.toe ? 'free' : 'beside own load';
        else if (ga === 'tong' && gb === 'table' && A.jaw) kind = 'toe over support';       // the foot of a jaw stands a toe gap above what carries the ingot
        else if (ga === 'tong' && gb === 'truck' && A.jaw && B.id === 'bed') kind = 'toe over support';
        else if (ga === 'bar' && gb === 'truck') { if (!B.post) continue; kind = B.post[2] > 0.5 ? 'hinge or latch' : 'free'; }
        if (ga === 'tong' && gb === 'stock' && A.toe && J && J.kind === 'store' && B.it.stack === J.stack && (cr.ph === 'transfer' || cr.ph === 'open' || cr.ph === 'retract' || cr.ph === 'lowerDst')) kind = 'toe over support';
        if (ga === 'tong' && gb === 'truckLoad' && tr.load.some(l => l.indexOf(B.it) >= 0 && J && l === tr.load[J.place])) kind = A.toe && B.it === tr.load[J.place][0] ? 'grip' : 'beside own load';
        if (ga === 'tong' && gb === 'stock' && J && J.kind === 'store' && B.it.stack === J.stack && !A.toe) kind = 'beside own load';
        const d = clearance(A, B), key = (kind === 'free' ? '' : kind + ': ') + A.id.replace(/ \d+$/, '').replace(/ingot.*/, 'carried stack') + ' / ' + B.id.replace(/ingot.*/, gb === 'truckLoad' ? 'stack on carrier' : gb === 'stock' ? 'stored stack' : gb === 'target' ? 'stack to lift' : 'ingot on table').replace(/ (near|far) \d+$/, ' $1');
        const r = acc[key]; if (!r || d < r.min) acc[key] = { min: d, t: S.t, kind, a: A.id, b: B.id, ph: cr.ph, truck: tr.state, pair: ga + ' / ' + gb }; } } }
    return acc;
  }
  // The solid a viewer sees at a ground point p0 = [x, y] of the picture: the view ray runs along (1, 1, VZ); the solid whose far end along
  // the ray is nearest to the viewer hides the others. Used to check the drawing order against the geometry, without the drawing code.
  const VZ = 1 / Math.sqrt(1.5);
  function rayHit(list, p0) { let best = null, bt = -Infinity;
    for (const o of list) { const b = o.b, f = o.fr; let px = p0[0], py = p0[1], dx = 1, dy = 1; if (f) { const x = p0[0] - f.o[0], y = p0[1] - f.o[1]; px = x * f.c + y * f.s; py = -x * f.s + y * f.c; dx = f.c + f.s; dy = f.c - f.s; }
      let t0 = -Infinity, t1 = Infinity, ok = true; for (const [p, d, lo, hi] of [[px, dx, b[0], b[3]], [py, dy, b[1], b[4]], [0, VZ, b[2], b[5]]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { ok = false; break; } continue; } let a = (lo - p) / d, c = (hi - p) / d; if (a > c) { const q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) { ok = false; break; } }
      if (ok && t1 > bt) { bt = t1; best = o; } }
    return best; }
  const api = { spec, tong, solids, bars, clearance, scan, PAIRS, foot, rayHit, VZ, postY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFLoadBay = api;
})(typeof self !== 'undefined' ? self : this);
