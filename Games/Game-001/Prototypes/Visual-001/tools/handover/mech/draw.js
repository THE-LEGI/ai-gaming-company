// Drawing of the machines from the state of the simulation. One geometry for every view: the blueprint (test mode) uses the wire pen
// defined here; the world view (art mode) replaces the pen functions (pen.L, pen.fill, pen.box, pen.wheel, ...) with solid, lit ones.
// Wheels are always drawn by EFDesign.wheelPoint at the angles S.wheels() gives.
'use strict';
(function (root) {
  function create(h) {
  const g = h.g, P = h.P, TAU = Math.PI * 2, EFDesign = h.design, pen = {}, WA = {}, LB = typeof module !== 'undefined' && module.exports ? require('./loadbay.js') : root.EFLoadBay; let S, D, sc = 1;
  const L = (a, b, c, d) => pen.L(a, b, c, d), fill = (a, b) => pen.fill(a, b), box = (a, b, c, d, e) => pen.box(a, b, c, d, e), wheel = (a, b, c, d, e, f, i) => pen.wheel(a, b, c, d, e, f, i), disc = (a, b, c) => pen.disc(a, b, c), lump = it => pen.lump(it), ingot = it => pen.ingot(it), hopper = (a, b) => pen.hopper(a, b);
  pen.L = (pts, col, w, close) => { g.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); if (close) g.closePath(); g.strokeStyle = col; g.lineWidth = (w || 1) * Math.max(1, Math.min(2.4, sc * 1.3)); g.stroke(); };
  pen.fill = (pts, col) => { g.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = col; g.fill(); };
  pen.box = function (a, b, col, w, f) { const c = [[a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], b[1], a[2]], [a[0], b[1], a[2]], [a[0], a[1], b[2]], [b[0], a[1], b[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]]];
    if (f) { fill([c[4], c[5], c[6], c[7]], f); fill([c[1], c[2], c[6], c[5]], f); fill([c[3], c[2], c[6], c[7]], f); }
    L([c[4], c[5], c[6], c[7]], col, w, true); L([c[1], c[2], c[3]], col, w); L([c[1], c[5]], col, w); L([c[2], c[6]], col, w); L([c[3], c[7]], col, w); if (!f) { L([c[0], c[1]], col, w * 0.5); L([c[0], c[3]], col, w * 0.5); L([c[0], c[4]], col, w * 0.5); } }
  // wheel in a vertical plane: axis 'y' = plane x-z (axle along y), axis 'x' = plane y-z
  // Every wheel is drawn by the one rule EFDesign.wheelPoint at the angle S.wheels() gives (WA). The first spoke is drawn thick and ends in a
  // white reference mark, so the direction of rotation can be read off.
  pen.wheel = function (c, r, ang, axis, col, spokes, w) { const h = axis === 'y' ? 0 : axis === 'x' ? Math.PI / 2 : axis, pt = a => EFDesign.wheelPoint(c, r, a, h), pts = []; for (let i = 0; i <= 20; i++) pts.push(pt(i / 20 * TAU)); L(pts, col, w || 1);
    for (let i = 0; i < (spokes || 0); i++) L([c, pt(ang + i * TAU / spokes)], col, i ? 0.6 : 1.5); if (spokes && r > 0.06) disc(pt(ang), 0.022, '#ffffff'); }
  pen.disc = (p, r, col) => { const q = P(p); g.beginPath(); g.arc(q[0], q[1], r * 62 * sc, 0, TAU); g.fillStyle = col; g.fill(); };
  const heat = T => { const s = [[20, [140, 152, 165]], [250, [120, 80, 80]], [500, [190, 50, 28]], [750, [255, 105, 40]], [1000, [255, 180, 70]], [1450, [255, 245, 190]]]; let i = 1; while (i < s.length - 1 && T > s[i][0]) i++; const a = s[i - 1], b = s[i], t = Math.max(0, Math.min(1, (T - a[0]) / (b[0] - a[0]))); return 'rgb(' + a[1].map((v, k) => Math.round(v + (b[1][k] - v) * t)).join(',') + ')'; };
  const ORE = ['#a9825a', '#8d6e4f', '#b08b63', '#7d6a58', '#9c7a52', '#86705c'];
  const C1 = '#7fb2de', C2 = '#f2c14e', C3 = '#4d7397', CD = '#ff5cf0';
  pen.lump = function (it) { const q = P(it.p), r = it.r * 80 * sc; g.save(); g.translate(q[0], q[1]); g.rotate(it.rot); g.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, k = 0.78 + 0.3 * (((it.variant * 7 + i * 13 + it.id * 3) % 10) / 10); i ? g.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k * 0.9) : g.moveTo(r * k, 0); } g.closePath(); g.fillStyle = ORE[it.variant]; g.fill(); g.strokeStyle = '#3b2c20'; g.lineWidth = 1; g.stroke(); g.restore(); }
  pen.ingot = function (it) {       // box 0.5 x 0.25 x 0.12, turned about the x axis by it.ang (in the mould and while it tumbles)
    const I = D.ING, c = Math.cos(it.ang || 0), s = Math.sin(it.ang || 0), f = it.f === undefined ? 1 : it.f, hh = I.h * f, pts = [];
    for (const dz of [-I.h / 2, -I.h / 2 + hh]) for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const ly = dy * I.ly / 2 * (dz > -I.h / 2 ? 1 : 0.86), lz = dz; pts.push([it.p[0] + dx * I.lx / 2, it.p[1] + ly * c + lz * s, it.p[2] - ly * s + lz * c]); }
    const col = heat(it.T); fill([pts[4], pts[5], pts[6], pts[7]], col); fill([pts[1], pts[2], pts[6], pts[5]], col); fill([pts[3], pts[2], pts[6], pts[7]], col); L([pts[4], pts[5], pts[6], pts[7]], '#1b1b1b', 0.5, true); L([pts[3], pts[2], pts[1]], '#1b1b1b', 0.5); L([pts[2], pts[6]], '#1b1b1b', 0.5);
    if (it.T > 600 && f >= 0.2) { const q = P(it.p); g.globalAlpha = Math.min(0.35, (it.T - 600) / 2400); g.beginPath(); g.arc(q[0], q[1], 26 * sc, 0, TAU); g.fillStyle = col; g.fill(); g.globalAlpha = 1; } }
  pen.hopper = function (h, col) { const q = (hw, z) => [[h.c[0] - hw, h.c[1] - hw, z], [h.c[0] + hw, h.c[1] - hw, z], [h.c[0] + hw, h.c[1] + hw, z], [h.c[0] - hw, h.c[1] + hw, z]], a = q(h.h0, h.z0), b = q(h.h1, h.z1); L(b, col, 1, true); L(a, col, 1, true); for (let i = 0; i < 4; i++) L([a[i], b[i]], col, 1); for (let i = 0; i < 4; i++) L([a[i], [a[i][0], a[i][1], 0]], C3, 0.6); }
  const seg = (pl, s, col, w) => { const P_ = D.planes[pl]; L(P_.axis === 'x' ? [[s[0], P_.y, s[1]], [s[2], P_.y, s[3]]] : [[P_.x, s[0], s[1]], [P_.x, s[2], s[3]]], col, w); };
  const trough = (pl, s, half) => { const P_ = D.planes[pl], a = P_.axis === 'x'; for (const o of [-half, half]) L(a ? [[s[0], P_.y + o, s[1]], [s[2], P_.y + o, s[3]]] : [[P_.x + o, s[0], s[1]], [P_.x + o, s[2], s[3]]], C1, 1); L(a ? [[s[0], P_.y - half, s[1]], [s[0], P_.y + half, s[1]]] : [[P_.x - half, s[0], s[1]], [P_.x + half, s[0], s[1]]], C1, 0.7); L(a ? [[s[2], P_.y - half, s[3]], [s[2], P_.y + half, s[3]]] : [[P_.x - half, s[2], s[3]], [P_.x + half, s[2], s[3]]], C1, 0.7); };
  // ---------- scene
  // The mine is drawn from the poses the simulation gives (S.drumRope, S.counterPose, S.brakePose, S.kepsPose, S.ramPose, S.bankGatePose,
  // S.cylinderPose, S.hoses, S.doorPose) and from the design; nothing here has a motion of its own.
  // part: undefined = everything (blueprint); 'engine' = the winding engine inside the engine house (with the rope up to the sheaves);
  // 'rest' = everything else. The world view draws the near walls and the roof of the engine house between the two, because the house stands
  // behind the shaft: nothing of it may be painted over headframe, cage, counterweight or ropes.
  function drawMine(part, roofZ) { const eng = part !== 'rest', rest = part !== 'engine';       // roofZ(x): height of the roof of the engine house, for part 'rest'
    const H = D.hoist, m = S.mine, C = H.cage, PM = D.plots.mine, T = D.tip, y = D.YA, top = H.deckZ, K = H.counter, GRN = '#7dff9a', ROD = '#c8d4e0';
    if (eng) { L([[PM[0], PM[1], 0], [PM[0] + 4, PM[1], 0], [PM[0] + 4, PM[1] + 4, 0], [PM[0], PM[1] + 4, 0]], C3, 0.6, true);
    box(H.house.min, H.house.max, C3, 0.7); }
    // winding engine on one axis along y: motor - coupling - gear casing with sight glass - drum with the wraps of both ropes - brake disc with its shoes
    const dz = H.drum[2], DRP = S.drumRope(), BR = S.brakePose(), wp = (c, r, a) => EFDesign.wheelPoint(c, r, a, 0);
    if (eng) {
    wheel([H.drum[0], H.drumY[0], dz], H.drumR, WA.drum, 'y', C2, 4, 1.2); wheel([H.drum[0], H.drumY[1], dz], H.drumR, WA.drum, 'y', C2, 4, 1.2); wheel([H.drum[0], H.drum[1], dz], H.drumR, WA.drum, 'y', C2, 0, 0.7); L([[H.drum[0], H.motor[1], dz], [H.drum[0], H.brake[1] + 0.1, dz]], C2, 1.2);
    box([H.motor[0] - 0.13, H.motor[1] - 0.14, dz - 0.13], [H.motor[0] + 0.13, H.motor[1] + 0.08, dz + 0.13], C2, 0.8); wheel([H.motor[0], H.motor[1] - 0.14, dz], 0.08, WA.motor, 'y', C2, 2, 0.8);
    wheel([H.motor[0], H.coupling.y, dz], H.coupling.r, WA.coupling, 'y', C2, 2, 0.8);
    box([H.gearbox[0] - 0.16, H.gearbox[1] - 0.06, dz - 0.18], [H.gearbox[0] + 0.16, H.gearbox[1] + 0.1, dz + 0.18], C2, 0.8);
    { const c = H.gearMid, sg = H.sight, zt = dz + 0.18; wheel(c, sg.r, WA.gearMid, 'y', ROD, 3, 0.6); for (let i = 0; i < sg.teeth; i++) { const a = WA.gearMid + i * TAU / sg.teeth; L([wp(c, sg.r * 0.9, a), wp(c, sg.r, a)], ROD, 0.5); }
      L([[c[0] - sg.len / 2, c[1] - sg.wid / 2, zt], [c[0] + sg.len / 2, c[1] - sg.wid / 2, zt], [c[0] + sg.len / 2, c[1] + sg.wid / 2, zt], [c[0] - sg.len / 2, c[1] + sg.wid / 2, zt]], '#ffffff', 0.8, true); }
    wheel(H.brake, BR.r, WA.brake, 'y', m.brake > 0.5 ? '#ff7a59' : C2, 3, 1.4); for (const s of BR.shoes) L([[s.x, s.y, dz - 0.15], [s.x, s.y, dz + 0.15]], '#ff7a59', 2.2);
    // rope turns on the drum; with part 'engine' also the two spans up to the sheaves (the roof is then drawn over their lower part)
    for (const r of DRP.ropes) { const pts = [], n = Math.ceil(r.wraps * 20); for (let i = n; i >= 0; i--) { const u = r.wraps * TAU * i / n, a = r.a + r.dir * u; pts.push([H.drum[0] + H.drumR * Math.cos(a), r.yLeave + r.side * H.rope.pitch * u / TAU, dz + H.drumR * Math.sin(a)]); }
      L(pts, '#e8e2d0', 0.5); if (!rest) L([r.drum, r.sheave], '#e8e2d0', 0.8); }
    }
    if (!rest) return;
    // headframe, guides of cage and counterweight, shaft collar
    const tc = [C.x, y + 0.25], lg = (bx, by) => L([[tc[0] + bx * 0.95, tc[1] + by * 0.95, 0], [tc[0] + bx * 0.6, tc[1] + by * 0.6, top]], C1, 1.2); lg(-1, -1); lg(1, -1); lg(-1, 1); lg(1, 1);
    // deck of the headframe: an open frame (ring beams, two beams over the legs), not a closed slab: cage, guides and ropes pass through it and
    // nothing under it is painted over a surface that would hide it
    { const a = [tc[0] - 0.75, tc[1] - 0.75], b = [tc[0] + 0.75, tc[1] + 0.75]; for (const z of [top, top + 0.08]) L([[a[0], a[1], z], [b[0], a[1], z], [b[0], b[1], z], [a[0], b[1], z]], C1, 1.2, true);
      for (const q of [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]]) L([[q[0], q[1], top], [q[0], q[1], top + 0.08]], C1, 1.2); for (const o of [-0.6, 0.6]) L([[tc[0] + o, a[1], top], [tc[0] + o, b[1], top]], C1, 1.2); }
    for (const gd of H.guides) L([[gd[0], gd[1], -0.3], [gd[0], gd[1], top]], C3, 0.8); for (const gd of K.guides) L([[gd[0], gd[1], -0.3], [gd[0], gd[1], top]], C3, 0.6);
    L([[H.collar.x[0], H.collar.y[0], 0], [H.collar.x[1], H.collar.y[0], 0], [H.collar.x[1], H.collar.y[1], 0], [H.collar.x[0], H.collar.y[1], 0]], '#0a1522', 1.5, true);
    // ropes: fixed end on the drum - wraps - leaving point - sheave - down to the cage hanger / the counterweight
    const cz = S.cageFloor(), CP = S.counterPose(), ax = H.sheave1[2];
    // (with part 'rest' the span starts where it comes out of the roof of the engine house)
    const out = r => { if (eng || !roofZ) return r.drum; const f = t => r.drum[2] + (r.sheave[2] - r.drum[2]) * t - roofZ(r.drum[0] + (r.sheave[0] - r.drum[0]) * t), f0 = f(0), f1 = f(1), t = f0 >= 0 || f1 <= f0 ? 0 : Math.min(1, -f0 / (f1 - f0)); return [r.drum[0] + (r.sheave[0] - r.drum[0]) * t, r.drum[1] + (r.sheave[1] - r.drum[1]) * t, r.drum[2] + (r.sheave[2] - r.drum[2]) * t]; };
    for (const r of DRP.ropes) { const sx = H.sheave1[0], run = [out(r), r.sheave], a0 = Math.atan2(r.sheave[2] - ax, r.sheave[0] - sx); for (let i = 1; i <= 8; i++) { const a = a0 - a0 * i / 8; run.push([sx + H.sheaveR * Math.cos(a), r.sheave[1], ax + H.sheaveR * Math.sin(a)]); } if (r.k !== 1) run.push(r.end); L(run, '#e8e2d0', 0.8); }       // the hanging part of the counterweight rope follows below, with the counterweight
    wheel(H.sheave1, H.sheaveR, WA.sheave1, 'y', C2, 6, 1.4); wheel(H.sheave2, H.sheaveR, WA.sheave2, 'y', C2, 6, 1.4);
    // sheave axle in three bearing trestles that stand on two bearers of the deck
    { const sx = H.sheave1[0], zb = top + 0.08, ys = [H.sheave1[1] - 0.12, (H.sheave1[1] + H.sheave2[1]) / 2, H.sheave2[1] + 0.12]; L([[sx, ys[0], ax], [sx, ys[2], ax]], C2, 1);
      for (const o of [-0.16, 0.16]) L([[sx + o, tc[1] - 0.75, zb], [sx + o, tc[1] + 0.75, zb]], C1, 1.2); for (const yy of ys) L([[sx - 0.16, yy, zb], [sx, yy, ax], [sx + 0.16, yy, zb]], C1, 1.2); }
    // bank floor, keps (housing and bolt on either side of the shaft)
    box(T.bank.min, T.bank.max, C1, 0.8);
    for (const k of S.kepsPose()) { const hs = H.keps.house; box([k.house[0] - hs[0], k.house[1] - hs[1], k.house[2] - hs[2]], [k.house[0] + hs[0], k.house[1] + hs[1], k.house[2] + hs[2]], C3, 0.6); L([k.house, k.tip], m.keps > 0.5 ? GRN : C2, 2); }
    const tp = S.tubPose();
    // cage: an open frame (floor frame, four posts, roof frame with a cross beam) and the bridle that carries it on the rope end. The far half is
    // drawn here, the near half (drawCageNear) after the tub: the tub stands inside the frame and leaves it between the posts.
    if (cz + C.h > 0) { const z0 = Math.max(0, cz), a = [C.x - 0.3, y - 0.3], b = [C.x + 0.3, y + 0.3]; if (cz >= 0) L([[a[0], a[1], cz], [b[0], a[1], cz], [b[0], b[1], cz], [a[0], b[1], cz]], C2, 1.6, true);
      for (const q of [[a[0], a[1]], [b[0], a[1]], [a[0], b[1]]]) L([[q[0], q[1], z0], [q[0], q[1], cz + C.h]], C2, 1.1); }
    // tub ram: barrel, first stage, rod, head with its pawl
    { const R = T.ram, rp = S.ramPose(), z = R.z; box([R.barrel[0], R.y - 0.05, z - 0.05], [R.barrel[1], R.y + 0.05, z + 0.05], C2, 0.8); L([[R.barrel[1], R.y, z], [rp.tubeEnd, R.y, z]], C2, 2.8); L([[rp.tubeEnd, R.y, z], [rp.headBack, R.y, z]], ROD, 1.4);
      L([[rp.headBack, R.y, z], [rp.x, R.y, z]], C2, 3.2); L([[rp.x, R.y - 0.07, z], [rp.x, R.y + 0.07, z]], C2, 1.6); L([[rp.x, R.y, z - 0.08], [rp.x, R.y, z + 0.06]], C2, 1.6);
      L([[rp.x - 0.05, R.y, z + 0.07], [rp.x + R.gap - 0.008, R.y, z + 0.03 + 0.06 * (1 - rp.pawl)], [rp.x + R.gap + 0.014, R.y, z - 0.02 + 0.06 * (1 - rp.pawl)]], rp.pawl >= 1 ? GRN : C2, 1.6); }
    // bank gate: one leaf on a post, closed across the track (along +y), open along the track (along +x)
    { const B = T.bankGate, gp = S.bankGatePose(), h = gp.hinge, t = gp.tip; L([[h[0], h[1], C.zBank], [h[0], h[1], B.z[1] + 0.04]], C3, 1); L([[h[0], h[1], B.z[0]], [t[0], t[1], B.z[0]], [t[0], t[1], B.z[1]], [h[0], h[1], B.z[1]]], gp.open >= 1 ? GRN : gp.open > 0 ? C2 : '#ff7a59', 1.4, true); L([[h[0], h[1], B.z[1]], [t[0], t[1], B.z[0]]], C3, 0.6); }
    // tippler cradle on its pivot shaft; tipping cylinder on its stand, with the two hoses from the manifold
    const cr0 = S.tubPoint({ px: T.pivot[0], pz: C.zBank, th: m.tilt }, T.cradle.end, 0), cr1 = [T.pivot[0], y, C.zBank]; for (const o of [-T.cradle.y, T.cradle.y]) L([[cr0[0], y + o, cr0[2]], [cr1[0], y + o, cr1[2]]], C1, 1.6); L([[cr0[0], y - T.cradle.y, cr0[2]], [cr0[0], y + T.cradle.y, cr0[2]]], C1, 1.2);
    { const cp = S.cylinderPose(); for (const so of T.solids) if (/cylinder stand/.test(so.name)) box(so.min, so.max, C3, 0.6); L([cp.base, cp.barrelEnd], C2, 3.4); L([cp.barrelEnd, cp.eye], ROD, 2.2); disc(cp.eye, 0.02, ROD); disc(cp.base, 0.02, C2);
      const hs = S.hoses(), f0 = hs[0].from, f1 = hs[hs.length - 1].from; box([Math.min(f0[0], f1[0]) - 0.02, f0[1] - 0.02, f0[2] - 0.05], [Math.max(f0[0], f1[0]) + 0.02, f0[1] + 0.02, f0[2]], C3, 0.6); for (const h of hs) L(h.pts, '#9aa7b3', 1.1); }
    for (const o of [-0.62, 0.62]) L([[T.pivot[0], y + o, C.zBank], [T.pivot[0], y + o, 0]], C3, 0.8);
    L([[T.pivot[0], y - 0.62, C.zBank - 0.03], [T.pivot[0], y + 0.62, C.zBank - 0.03]], C1, 1.2);
    // tub (only visible above ground): body, end door on its hinge, coupling pin, wheels
    if (tp.pz > -0.1) { const tb = (lx, lz, oy) => { const q = S.tubPoint(tp, lx, lz); q[1] += oy; return q; }, w = T.tubW / 2, TW = T.wheels, TUB = '#ffd98a';
      for (const o of [-w, w]) L([tb(-0.005, T.floor, o), tb(-0.005 - T.tubL, T.floor, o), tb(-0.005 - T.tubL, T.tubH, o), tb(-0.005, T.tubH, o)], TUB, 1.2); L([tb(-0.005 - T.tubL, T.floor, -w), tb(-0.005 - T.tubL, T.floor, w)], TUB, 1.2); L([tb(-0.005 - T.tubL, T.tubH, -w), tb(-0.005 - T.tubL, T.tubH, w)], TUB, 1.2); L([tb(-0.005, T.floor, -w), tb(-0.005, T.floor, w)], TUB, 1.2);
      const dp = S.doorPose(), hg = dp.hinge, dt = dp.tip; L([[hg[0], y - w, hg[2]], [hg[0], y + w, hg[2]]], TUB, 1); L([[hg[0], y - w, hg[2]], [dt[0], y - w, dt[2]], [dt[0], y + w, dt[2]], [hg[0], y + w, hg[2]]], TUB, 1);
      disc(tb(T.ram.pawl.pin[0], T.ram.pawl.pin[1], 0), 0.012, TUB);
      let i = 0; for (const lx of TW.lx) for (const o of [-TW.y, TW.y]) { const q = tb(lx, TW.z, o); wheel(q, TW.r, WA['tubWheel' + i++], 'y', TUB, 2, 0.7); } }
    drawCageNear();
    // counterweight and the hanging part of its rope: they travel on the near side of the cage and of the ram, so they are drawn after both;
    // the rope ends on the middle of the top face, in front of that face
    if (CP.top > 0) box([CP.x - K.w / 2, CP.y - K.w / 2, Math.max(0, CP.z)], [CP.x + K.w / 2, CP.y + K.w / 2, CP.top], '#9aa7b3', 0.8, 'rgba(120,135,150,.5)');
    { const r = DRP.ropes[1]; if (r.end[2] < r.top[2]) L([r.top, [r.end[0], r.end[1], Math.max(r.end[2], 0)]], '#e8e2d0', 0.8); }
    trough('A', D.planes.A.segs[0], 0.2); hopper(D.hopM, C1);
    { const h = D.hopM, G = h.liner, hw = z => h.h0 + (h.h1 - h.h0) * (z - h.z0) / (h.z1 - h.z0); L([[G.x, h.c[1] - hw(G.z), G.z], [G.x, h.c[1] + hw(G.z), G.z], [G.x1, h.c[1] + hw(G.top), G.top], [G.x1, h.c[1] - hw(G.top), G.top]], C1, 1, true); }       // guide plate in the foot of the hopper
    // slide gate under the hopper: the plate and its actuator rod
    { const GT = D.hopM.gate, hc = D.hopM.c, gz = D.hopM.z0 + GT.z[1], go = m.gate * GT.stroke; L([[hc[0] + GT.x[0], y + GT.y[0] - go, gz], [hc[0] + GT.x[1], y + GT.y[0] - go, gz], [hc[0] + GT.x[1], y + GT.y[1] - go, gz], [hc[0] + GT.x[0], y + GT.y[1] - go, gz]], GRN, 1.4, true); L([[hc[0], y + GT.y[0] - go, gz], [hc[0], y - 0.6, gz]], C2, 1.6); }
    trough('A', D.planes.A.segs[1], 0.17);
  }
  // near half of the cage: the post at the near corner, the roof frame with its cross beam, and the bridle from the roof beam to the rope end
  function drawCageNear() { const H = D.hoist, C = H.cage, y = D.YA, cz = S.cageFloor(), top = cz + C.h, C2_ = C2; if (top <= 0) return;
    const a = [C.x - 0.3, y - 0.3], b = [C.x + 0.3, y + 0.3], hz = top + H.rope.hanger;
    L([[b[0], b[1], Math.max(0, cz)], [b[0], b[1], top]], C2_, 1.1); L([[a[0], a[1], top], [b[0], a[1], top], [b[0], b[1], top], [a[0], b[1], top]], C2_, 1.1, true); L([[a[0], y, top], [b[0], y, top]], C2_, 1.1);
    // the last piece of the cage rope hangs in front of the far post of the frame (same screen column): it is drawn again here, after that post
    { const e = S.drumRope().ropes[0].end; if (Math.abs(e[2] - hz) < 1e-6) L([[C.x, C.y, hz], [C.x, C.y, Math.min(hz + 0.16, H.sheave1[2])]], '#e8e2d0', 0.8); }
    L([[C.x - 0.12, y, top], [C.x, C.y, hz], [C.x + 0.12, y, top]], C2_, 1.1); disc([C.x, C.y, hz], 0.014, C2_); }
  function drawBelt() {
    const B = D.belt, bl = S.belt, y = D.YA, w = B.width / 2, A = S.beltPoint(0, 0), E = S.beltPoint(B.len, 0), cA = [A[0] - B.n[0] * B.pulleyR, y, A[2] - B.n[1] * B.pulleyR], cE = [E[0] - B.n[0] * B.pulleyR, y, E[2] - B.n[1] * B.pulleyR];
    for (const l of B.legs) for (const o of [-w, w]) L([[l[0], y + o, l[1] - 0.12], [l[0], y + o, 0]], C3, 0.8);
    for (const o of [-w, w]) { const up = []; for (let s = 0; s <= B.len + 1e-9; s += B.idlerPitch / 6) { const q = S.beltPoint(Math.min(s, B.len), S.sag(s)); q[1] = y + o; up.push(q); } L(up, '#cfd8e3', 1.3); const lo = []; for (let s = 0; s <= B.len; s += B.len / 12) { const q = S.beltPoint(s, -2 * B.pulleyR - 0.03 * Math.sin(Math.PI * s / B.len)); q[1] = y + o; lo.push(q); } L(lo, '#8ea0b3', 1); }
    for (let s = (bl.travel % 0.25); s < B.len; s += 0.25) { const q = S.beltPoint(s, S.sag(s)); L([[q[0], y - w, q[2]], [q[0], y + w, q[2]]], '#5d7186', 0.6); }
    for (let s = B.idlerPitch; s < B.len - 0.05; s += B.idlerPitch) { const q = S.beltPoint(s, -B.idlerR); wheel([q[0], y + w, q[2]], B.idlerR, WA.idler, 'y', C2, 2, 0.7); }
    for (const c of [cA, cE]) { wheel([c[0], y - w, c[2]], B.pulleyR, WA.pulley, 'y', C2, 3, 1.2); wheel([c[0], y + w, c[2]], B.pulleyR, WA.pulley, 'y', C2, 3, 1.2); }
    box([B.motor[0] - 0.12, B.motor[1] - 0.1, B.motor[2] - 0.1], [B.motor[0] + 0.12, B.motor[1] + 0.22, B.motor[2] + 0.1], C2, 0.8); L([[cE[0], y + w, cE[2]], [B.motor[0], B.motor[1] - 0.1, B.motor[2]]], C2, 1.2);
    for (const o of [-w - 0.02, w + 0.02]) L([[A[0], y + o, A[2] + 0.12], [A[0] + 0.55, y + o, A[2] + 0.22]], C1, 0.8);
    // deflector hood over the charging hopper
    const s3 = D.planes.A.segs[3], s4 = D.planes.A.segs[4]; for (const o of [-0.28, 0.28]) { L([[s3[0], y + o, s3[1]], [s3[2], y + o, s3[3]], [s4[2], y + o, s4[3]]], C1, 1.3); } L([[s3[0], y - 0.28, s3[1]], [s3[0], y + 0.28, s3[1]]], C1, 1.3); L([[s3[2], y - 0.28, s3[3]], [s3[2], y + 0.28, s3[3]]], C1, 0.8);
    L([[s3[0], y - 0.28, s3[1]], [E[0] - 0.1, y - 0.28, s3[1]]], C1, 0.8); L([[s3[0], y + 0.28, s3[1]], [E[0] - 0.1, y + 0.28, s3[1]]], C1, 0.8);
  }
  // The furnace is drawn in parts, so that a renderer with solid buildings can put each part where it stands in depth (TASK-003a):
  // 'elev'   bucket elevator with its frame, boot and feed chute (west of the house, behind its south-west corner),
  // 'hopper' far faces and legs of the charging hopper (its ore and its near faces follow), 'roof' discharge chute and hatch flap above the roof,
  // 'front'  arch, tap hole and runner on the south wall, 'house' outline of the house (blueprint only). No argument: everything, in this order.
  // ALPHA 09A, only when named, for a view with solid buildings and an inside: 'arch' the arch without tap hole and runner (these are parts of the inside there,
  // world/smelter/vessel.js), 'gate', 'tube low', 'tube up', 'drive' the steps of the charging hopper with its feed gate (see feedGate).
  function drawFurnace(part) {
    const F = D.fur, fu = S.fur, E = D.elev, el = S.elev, PF = D.plots.furnace, all = !part;
    if (all || part === 'house') {
    box(F.body.min, F.body.max, C3, 0.8); const b = F.body, ry = (b.min[1] + b.max[1]) / 2; L([[b.min[0], b.min[1], F.wall], [b.min[0], ry, F.ridge], [b.min[0], b.max[1], F.wall]], C3, 0.8); L([[b.max[0], b.min[1], F.wall], [b.max[0], ry, F.ridge], [b.max[0], b.max[1], F.wall]], C3, 0.8); L([[b.min[0], ry, F.ridge], [b.max[0], ry, F.ridge]], C3, 0.8);
    box([PF[0] + 2.2, PF[1] + 1.2, F.wall + 0.4], [PF[0] + 2.9, PF[1] + 1.9, F.stack], C3, 0.8);
    { const dm = D.hatch.dormer, zt = D.hatch.z + dm.top; box([dm.x[0], dm.y[0], F.roofAt(dm.y[1])], [dm.x[1], dm.y[1], zt], C3, 0.6); }       // dormer of the charging hatch on the roof
    }
    if (all || part === 'front' || part === 'arch') {
    // arch with glow that follows the furnace heat
    const ar = [], a = F.arch; ar.push([a.x - a.w / 2, a.y, 0], [a.x - a.w / 2, a.y, a.h - a.w / 2]); for (let i = 0; i <= 10; i++) { const t = Math.PI - i * Math.PI / 10; ar.push([a.x + Math.cos(t) * a.w / 2, a.y, a.h - a.w / 2 + Math.sin(t) * a.w / 2]); } ar.push([a.x + a.w / 2, a.y, 0]);
    if (fu.heat > 0.02) fill(ar, 'rgba(255,' + Math.round(90 + 90 * fu.heat) + ',40,' + (0.12 + 0.5 * fu.heat) + ')'); L(ar, C1, 1.2);
    if (fu.heat > 0.3) for (let i = 0; i < 4; i++) { const hx = a.x - 0.5 + i * 0.33, ph = S.t * 3 + i; L([[hx + 0.03 * Math.sin(ph), a.y, a.h + 0.1], [hx + 0.03 * Math.sin(ph + 1.5), a.y, a.h + 0.35], [hx + 0.03 * Math.sin(ph + 3), a.y, a.h + 0.6]], 'rgba(255,200,150,' + 0.25 * fu.heat + ')', 0.7); }
    }
    if (all || part === 'hopper') hopper(D.hopF, C1);
    if (part === 'gate' || part === 'tube low' || part === 'tube up' || part === 'drive') feedGate(part);
    if (all || part === 'elev') {
    trough('B', D.planes.B.segs[0], 0.15); seg('B', D.planes.B.segs[1], C1, 1); seg('B', D.planes.B.segs[2], C1, 1);
    // bucket elevator: frame (far side), both strands, sprockets, drive, buckets, frame (near side)
    const rb = E.r + E.bucketOut, fr = E.frame, zt = E.zHead + fr.top, tiers = []; for (let z = fr.tiers; z < zt - 0.3; z += fr.tiers) tiers.push(z); tiers.push(zt);
    const post = (sx, sy) => { const x = E.x + sx * fr.hx, y = E.y + sy * fr.hy; L([[x, y, 0], [x, y, zt]], C1, 1.1); L([[x - 0.05, y - 0.05, 0], [x + 0.05, y - 0.05, 0], [x + 0.05, y + 0.05, 0], [x - 0.05, y + 0.05, 0]], C1, 0.7, true); };
    const tie = (a, b, z) => L([[E.x + a[0] * fr.hx, E.y + a[1] * fr.hy, z], [E.x + b[0] * fr.hx, E.y + b[1] * fr.hy, z]], C1, 0.7);
    box([E.x - rb - 0.1, E.y - 0.14, -0.1], [E.x + rb + 0.1, E.y + 0.14, E.zHead + rb + 0.12], C3, 0.6);
    post(-1, -1); post(1, -1); post(-1, 1); for (const z of tiers) { tie([-1, -1], [1, -1], z); tie([-1, -1], [-1, 1], z); }
    for (const z of [E.zHead, E.zTail]) L([[E.x, E.y - fr.hy, z], [E.x, E.y + fr.hy, z]], C1, 0.9);       // head and tail shaft in their bearings on the frame
    L([[E.x - fr.hx, E.y - fr.hy, E.zHead], [E.x + fr.hx, E.y - fr.hy, E.zHead]], C1, 0.9);
    L([[E.x - E.r, E.y, E.zTail], [E.x - E.r, E.y, E.zHead]], '#8ea0b3', 0.8); L([[E.x + E.r, E.y, E.zTail], [E.x + E.r, E.y, E.zHead]], '#8ea0b3', 0.8); wheel([E.x, E.y, E.zHead], E.r, WA.elevHead, 'y', C2, 4, 1.2); wheel([E.x, E.y, E.zTail], E.r, WA.elevHead, 'y', C2, 4, 1.2);
    // drive on a bracket of the near east post: two arms under the gear motor and a strut back to the post
    { const mx = E.motor[0], my0 = E.motor[1] + 0.16, my1 = E.motor[1] + 0.4, mz = E.motor[2] - 0.1, px = E.x + fr.hx, py = E.y + fr.hy; L([[px, py, mz], [px, my1, mz]], C1, 0.9); L([[mx + 0.1, py, mz], [mx + 0.1, my1, mz]], C1, 0.7); L([[px, py, mz - 0.3], [px, my1, mz]], C1, 0.7); }
    box([E.motor[0] - 0.1, E.motor[1] + 0.16, E.motor[2] - 0.1], [E.motor[0] + 0.1, E.motor[1] + 0.4, E.motor[2] + 0.1], C2, 0.8); L([[E.x, E.y, E.zHead], [E.motor[0], E.motor[1] + 0.16, E.zHead]], C2, 1.2);
    for (let i = 0; i < E.n; i++) { const p = S.bucketPose(i), c = Math.cos(p.a), s = Math.sin(p.a), pt = (u, v) => [p.p[0] + (-u * c + v * s) * 1, p.p[1], p.p[2] + (u * s + v * c)]; L([pt(-0.05, 0.05), pt(-0.05, -0.05), pt(0.06, -0.05), pt(0.03, 0.05)], '#ffd98a', 1.1); }
    post(1, 1); for (const z of tiers) { tie([1, -1], [1, 1], z); tie([-1, 1], [1, 1], z); }
    L([[E.x - fr.hx, E.y + fr.hy, E.zHead], [E.x + fr.hx, E.y + fr.hy, E.zHead]], C1, 0.9);
    }
    if (all || part === 'roof') {
    trough('C', D.planes.C.segs[0], 0.15); seg('C', D.planes.C.segs[1], C3, 0.8);
    const h = D.hatch, da = fu.door * 1.3; L([[h.x, h.y - 0.15, h.z - 0.05], [h.x, h.y + 0.15, h.z - 0.05], [h.x, h.y + 0.15, h.z + 0.3], [h.x, h.y - 0.15, h.z + 0.3]], C1, 1, true); L([[h.x, h.y - 0.15, h.z + 0.3], [h.x - 0.35 * Math.sin(da), h.y - 0.15, h.z + 0.3 - 0.35 * Math.cos(da)], [h.x - 0.35 * Math.sin(da), h.y + 0.15, h.z + 0.3 - 0.35 * Math.cos(da)], [h.x, h.y + 0.15, h.z + 0.3]], '#7dff9a', 1.3);
    }
    if (all || part === 'front') {
    // tap hole with stopper rod, runner with the metal that is actually in it
    const t0 = F.tapHole, t1 = F.spout; for (const o of [-0.07, 0.07]) L([[t0[0] + o, t0[1], t0[2]], [t1[0] + o, t1[1], t1[2]]], C1, 1.2); L([[t0[0], t0[1], t0[2] + 0.02 + 0.2 * fu.stopper], [t0[0], t0[1] - 0.3, t0[2] + 0.5 + 0.2 * fu.stopper]], '#7dff9a', 1.8);
    const n = fu.pipe.length; for (let i = 0; i < n; i++) { const q = fu.pipe[(fu.pi - 1 - i + 2 * n) % n]; if (q > 0) { const f0 = i / n, f1 = (i + 1) / n; L([[t0[0], t0[1] + (t1[1] - t0[1]) * f0, t0[2] + (t1[2] - t0[2]) * f0 + 0.01], [t0[0], t0[1] + (t1[1] - t0[1]) * f1, t0[2] + (t1[2] - t0[2]) * f1 + 0.01]], heat(1450), 2.6); } }
    if (fu.qOut > 0) L([t1, [t1[0], t1[1], D.cast.z + 0.03]], heat(1450), 2.2);
    for (const o of [-0.07, 0.07]) L([[t1[0] + o, t1[1], t1[2]], [t1[0] + o, t1[1], 0]], C3, 0.6);
    }
  }
  // Charging hopper with its feed gate (S.feedGatePose). In the foot of the hopper stands a square tube for one lump (D.hopF.tube), four plates slope from its mouth to the walls and carry the ore. Two blades on one
  // slide pass under the hopper and through its near wall to the carriage outside; bars join them, a bracket leads down to the rod of the cylinder, which hangs on a strap between two legs of the hopper.
  // The steps, from back to front: 'gate' what lies under the plates, the plates and the dark mouth; 'tube low' and 'tube up' the blades under and over the lump in the tube, to be seen in the mouth only
  // (the scene clips); then the ore and the near faces of the hopper; 'drive' everything that is out in front of them. Each blade and bar is cut where it leaves the near face.
  function feedGate(step) { const H = D.hopF, T = H.tube, G = S.feedGatePose(), hw = z => H.h0 + (H.h1 - H.h0) * Math.max(0, Math.min(1, (z - H.z0) / (H.z1 - H.z0))), steel = '#8ea0b3', bars = G.bars || [], piece = (a, b) => { if (b[0] - a[0] > 0.002) box(a, b, steel, 0.6); };
    const inner = b => piece(b.min, [Math.min(b.max[0], H.c[0] + hw(b.max[2])), b.max[1], b.max[2]]), outer = b => piece([Math.max(b.min[0], H.c[0] + hw(b.max[2])), b.min[1], b.min[2]], b.max), ring = (c, h, z) => [[c[0] - h, c[1] - h, z], [c[0] + h, c[1] - h, z], [c[0] + h, c[1] + h, z], [c[0] - h, c[1] + h, z]];
    if (step === 'tube low') inner(G.lower); if (step === 'tube up') inner(G.upper);
    if (step === 'gate') { bars.forEach(inner); inner(G.lower); if (!T) { inner(G.upper); return; } const a = ring(T.c, T.half, T.mouth), b = ring(H.c, hw(T.top), T.top); [0.16, 0.42, 0.42, 0.28].forEach((dark, i) => { const q = [a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]]; fill(q, C1); fill(q, 'rgba(10,16,24,' + dark + ')'); }); fill(a, 'rgba(12,14,18,.95)'); }
    if (step === 'drive') { bars.concat(G.lower, G.upper).forEach(outer); if (G.carriage) box(G.carriage.min, G.carriage.max, steel, 0.6);
      if (G.drive) { const [a, b] = [G.drive.min, G.drive.max], z = b[2], k = H.h0 + 0.22 * (H.z0 - z) / H.z0, y = H.c[1] + k; L([[H.c[0] - k, y, z], [H.c[0] + k, y, z]], C1, 1); for (const x of [a[0] + 0.04, b[0] - 0.04]) L([[x, y, z], [x, (a[1] + b[1]) / 2, z]], C1, 1); }
      L(G.rod, '#b8c4d0', 0.8); if (G.drive) box(G.drive.min, G.drive.max, C2, 0.6); if (G.bracket) box(G.bracket.min, G.bracket.max, steel, 0.6); } }
  function drawCaster() {
    const C = D.cast, cs = S.cast_, zc = C.z - C.r, M = C.mould;
    for (const o of [-0.34, 0.34]) { L([[C.x + o, C.y0, C.z - 0.02], [C.x + o, C.y1, C.z - 0.02]], '#8ea0b3', 0.8); L([[C.x + o, C.y0, zc - C.r], [C.x + o, C.y1, zc - C.r]], '#8ea0b3', 0.8); wheel([C.x + o, C.y0, zc], C.r, WA.castHead, 'x', C2, 5, 1.2); wheel([C.x + o, C.y1, zc], C.r, WA.castHead, 'x', C2, 5, 1.2); for (const yy of [C.y0, C.y0 + 1.75, C.y1]) L([[C.x + o, yy, zc], [C.x + o, yy, 0]], C3, 0.7); }
    box([C.motor[0] - 0.02, C.motor[1] - 0.12, C.motor[2] - 0.12], [C.motor[0] + 0.22, C.motor[1] + 0.12, C.motor[2] + 0.12], C2, 0.8);
    for (let j = 0; j < C.n; j++) { const p = S.mouldPose(j), c = Math.cos(p.a), s = Math.sin(p.a), pt = (dx, u, v) => [C.x + dx, p.y + u * c + v * s, p.z - u * s + v * c], hx = M.lx / 2, hy = M.ly / 2;
      for (const dx of [-hx, hx]) L([pt(dx, -hy, M.h), pt(dx, -hy * 0.8, 0), pt(dx, hy * 0.8, 0), pt(dx, hy, M.h)], '#b8c4d0', 1); L([pt(-hx, -hy * 0.8, 0), pt(hx, -hy * 0.8, 0)], '#b8c4d0', 1); L([pt(-hx, hy * 0.8, 0), pt(hx, hy * 0.8, 0)], '#b8c4d0', 1); L([pt(-hx, -hy, M.h), pt(hx, -hy, M.h)], '#b8c4d0', 0.7); L([pt(-hx, hy, M.h), pt(hx, hy, M.h)], '#b8c4d0', 0.7); }
    if (cs.spray > 0.05) for (let yy = C.spray[0]; yy <= C.spray[1]; yy += 0.5) { L([[C.x - 0.4, yy, C.z + 0.55], [C.x + 0.4, yy, C.z + 0.55]], C1, 0.8); for (let k = -1; k <= 1; k++) L([[C.x + k * 0.25, yy, C.z + 0.55], [C.x + k * 0.25 + 0.04 * Math.sin(S.t * 9 + k), yy, C.z + 0.2]], 'rgba(150,210,255,' + 0.5 * cs.spray + ')', 0.6); }
    trough('D', D.planes.D.segs[0], 0.3);
    // roller table with driven rollers
    const T = D.table, tb = S.table; for (const o of [-T.width / 2, T.width / 2]) { L([[T.x0 - 0.3, T.y + o, T.z - 0.02], [T.x1 + 0.3, T.y + o, T.z - 0.02]], C1, 1); for (let x = T.x0; x <= T.x1 + 0.3; x += 1.1) L([[x, T.y + o, T.z], [x, T.y + o, 0]], C3, 0.7); }
    for (let x = T.x0 - 0.25; x <= T.x1 + 0.27; x += T.rollerPitch) { L([[x, T.y - T.width / 2, T.z - T.rollerR], [x, T.y + T.width / 2, T.z - T.rollerR]], '#8ea0b3', 1.4); const a = WA.roller; L([[x, T.y + T.width / 2, T.z - T.rollerR], [x + T.rollerR * Math.cos(a), T.y + T.width / 2, T.z - T.rollerR + T.rollerR * Math.sin(a)]], C2, 0.9); }
    L([[T.x1 + 0.27, T.y - 0.17, T.z], [T.x1 + 0.27, T.y - 0.17, T.z + 0.12], [T.x1 + 0.27, T.y + 0.17, T.z + 0.12], [T.x1 + 0.27, T.y + 0.17, T.z]], '#ff7a59', 1.4);
    const gd = D.planes.D.segs[2]; L([[T.x0 - 0.3, gd[0], gd[1]], [T.x0 + 0.5, gd[0], gd[1]], [T.x0 + 0.5, gd[0], gd[3]], [T.x0 - 0.3, gd[0], gd[3]]], C1, 0.8, true);
  }
  function drawDepot(front) {
    const Dp = D.depot, R = Dp.runway, cr = S.crane, CR = D.crane, h = Dp.hall;
    if (!front) { box(h.min, [h.max[0], h.max[1], Dp.wall], C3, 0.7); const rx = (h.min[0] + h.max[0]) / 2; L([[h.min[0], h.min[1], Dp.wall], [rx, h.min[1], Dp.ridge], [h.max[0], h.min[1], Dp.wall]], C3, 0.7); L([[h.min[0], h.max[1], Dp.wall], [rx, h.max[1], Dp.ridge], [h.max[0], h.max[1], Dp.wall]], C3, 0.7); L([[rx, h.min[1], Dp.ridge], [rx, h.max[1], Dp.ridge]], C3, 0.7);
      for (const s of S.store.stacks) L([[s.x - 0.27, s.y - 0.14, Dp.floor], [s.x + 0.27, s.y - 0.14, Dp.floor], [s.x + 0.27, s.y + 0.14, Dp.floor], [s.x - 0.27, s.y + 0.14, Dp.floor]], '#2f4f6c', 0.6, true); return; }
    const G = LB.spec(D), t = G.tg, gy = CR.girder.y, tb = CR.trolleyBox;
    for (const x of R.x) { L([[x, R.y[0], R.z], [x, R.y[1], R.z]], C1, 1.4); for (const y of G.cols) L([[x, y, R.z], [x, y, 0]], y === G.cols[G.cols.length - 1] ? C1 : C3, y === G.cols[G.cols.length - 1] ? 1 : 0.7); }
    // double-girder bridge on end carriages, trolley between the girders, four ropes, pack tongs in their real pose
    for (const s of [-1, 1]) box([R.x[0] + 0.035, cr.y + (s < 0 ? -gy[1] : gy[0]), R.z + 0.02], [R.x[1] - 0.035, cr.y + (s < 0 ? -gy[0] : gy[1]), R.z + CR.girder.h], C2, 1.1);
    for (const x of R.x) { box([x - 0.035, cr.y - 0.27, R.z + 0.03], [x + 0.035, cr.y + 0.27, R.z + CR.girder.h], C2, 0.8); for (const o of [-0.2, 0.2]) wheel([x + 0.04, cr.y + o, CR.wheelZ], CR.wheelR, WA.craneWheel, 'x', C2, 2, 0.7); }
    box([cr.x - tb.hx, cr.y - tb.hy, CR.zT + tb.z[0]], [cr.x + tb.hx, cr.y + tb.hy, CR.zT + tb.z[1]], C2, 1.2); wheel([cr.x + tb.hx + 0.005, cr.y, CR.zT + 0.065], CR.drumR, WA.craneDrum, 'x', C2, 3, 0.9);
    const tp = LB.tong(S), hk = tp.hk; for (const sx of [-1, 1]) for (const sy of [-1, 1]) L([[cr.x + sx * t.ropeTop[0], cr.y + sy * t.ropeTop[1], CR.zT], [hk[0] + sx * t.ropeBot[0], hk[1] + sy * t.ropeBot[1], hk[2]]], '#b9c2cc', 0.7);
    box([hk[0] - t.beamX, hk[1] - t.beamY, hk[2] - t.frameH], [hk[0] + t.beamX, hk[1] + t.beamY, hk[2]], C2, 1.2);
    for (const sx of [-1, 1]) { const x = hk[0] + sx * t.armX; L([[x, hk[1] - t.pivotY, hk[2] - t.pivotDrop], [x, hk[1] + t.pivotY, hk[2] - t.pivotDrop]], C2, 1.4); for (const j of tp.jaws) L([[x, j.piv[1], j.piv[2]], [x, j.end[1], j.end[2]], [x, j.tip[1], j.tip[2]]], C2, 1.8); }       // the jaws are drawn where they are; nothing is coloured by a flag
  }
  function drawTruck() {
    const T = D.truck, tr = S.truck; if (tr.state === 'away') return; const z = tr.bedZ(), pz = dx => z + tr.pitch * dx, P_ = tr.pose(), w = T.w / 2 - 0.08, at = (dx, dy, zz) => { const q = tr.toWorld(dx, dy); return [q[0], q[1], zz]; };
    const bed = [at(-1.5, -w, pz(-1.5)), at(0.75, -w, pz(0.75)), at(0.75, w, pz(0.75)), at(-1.5, w, pz(-1.5))]; fill(bed, 'rgba(60,80,100,.55)'); L(bed, '#cfd8e3', 1.2, true);
    for (const p of T.posts) L([at(p[0], LB.postY(p, T), pz(p[0])), at(p[0], LB.postY(p, T), pz(p[0]) + p[2])], '#cfd8e3', p[2] > 0.5 ? 1.5 : 1);       // stanchions; the tall ones carry the hinges and the latch of the keeper bars
    L([at(0.78, -w, pz(0.78)), at(0.78, -w, pz(0.78) + 0.8), at(0.78, w, pz(0.78) + 0.8), at(0.78, w, pz(0.78))], '#cfd8e3', 1.4);            // heat shield behind the cab
    const cab = [[0.8, -w], [1.5, -w], [1.5, w], [0.8, w]]; L(cab.map(c => at(c[0], c[1], pz(1) - 0.15)), '#cfd8e3', 1.1, true); L(cab.map(c => at(c[0], c[1], pz(1) + 0.75)), '#cfd8e3', 1.1, true); for (const c of cab) L([at(c[0], c[1], pz(1) - 0.15), at(c[0], c[1], pz(1) + 0.75)], '#cfd8e3', 1.1);
    // keeper bars: each swings level about its hinge pin and seats in the latch of the tall hall-side stanchion
    for (const b of LB.bars(S)) { L([at(b.hinge[0], b.hinge[1], b.z), at(b.tip[0], b.tip[1], b.z)], C2, 1.6); if (b.locked) disc(at(T.latch[0], T.latch[1], b.z), 0.03, '#cfd8e3'); }
    for (const [ax, hub, ang, hd] of [[T.axles[0], P_.R, WA.truckRear, P_.h], [T.axles[1], P_.F, WA.truckFront, P_.psi]]) for (const o of [-w, w]) { const c = [hub[0] - o * Math.sin(P_.h), hub[1] + o * Math.cos(P_.h), T.wheelR]; wheel(c, T.wheelR, ang, hd, '#e8e2d0', 4, 1.3); L([c, [c[0], c[1], pz(ax) - 0.02]], C2, 1.2); }
    if (tr.brakeLight) for (const o of [-w, w]) disc(at(-1.5, o, pz(-1.5) - 0.06), 0.035, '#ff3b30'); if (tr.indicator && Math.floor(S.t * 2.5) % 2) disc(at(1.5, tr.indicator * w, pz(1.5) - 0.02), 0.035, '#ffb020'); if (S.env.dark > 0.5) disc(at(1.5, w, pz(1.5) + 0.1), 0.04, '#fff6c0');
    disc([T.stopX + 2.1, T.y - 0.75, 1.1], 0.05, tr.signal === 'green' ? '#39d353' : tr.signal === 'yellow' ? '#ffd23f' : '#ff3b30'); L([[T.stopX + 2.1, T.y - 0.75, 0], [T.stopX + 2.1, T.y - 0.75, 1.1]], C3, 1);
  }
  function bind(sim, scale) { S = sim; D = S.D; sc = scale; for (const k in WA) delete WA[k]; for (const w of S.wheels()) { WA[w.name] = w.a; if (!(w.kind in WA)) WA[w.kind] = w.a; } }
  return { pen, WA, bind, heat, seg, trough, drawMine, drawCageNear, drawBelt, drawFurnace, drawCaster, drawDepot, drawTruck, C: { C1, C2, C3, CD }, ORE };
  }
  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFDraw = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
