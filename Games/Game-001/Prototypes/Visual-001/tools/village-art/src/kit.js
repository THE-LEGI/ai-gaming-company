// Village art: the building parts all village buildings are made of, on the pen of early-industry/src/kit.js.
// Local tiles (1 tile = 2 m), origin as the parcel footprint. Visible faces: 'A' (a = const, runs along b) and 'B' (b = const, along a).
(function (root) {
  'use strict';
  const Kit = root.EFEIKit || require('../../early-industry/src/kit.js'), { mul, mix, hash, clamp, lerp, NA, NB, NZ } = Kit, TAU = Math.PI * 2;
  const DOOR = 1.08, DOOR_W = 0.52, STOREY = 1.3;       // 2.16 m door (approved entrance), 2.6 m storey
  const REGION = {
    alpine: { wood: [128, 86, 56], plank: [166, 118, 76], plaster: [214, 202, 180], brick: [150, 84, 62], stone: [146, 138, 126], roof: [[104, 78, 62], [92, 96, 104], [120, 70, 52]], roofKind: 'shingle', earth: [146, 124, 92], leaf: [56, 104, 66], trim: [230, 222, 204], paint: [[96, 128, 112], [150, 70, 58], [84, 108, 138]] },
    lowland: { wood: [112, 80, 58], plank: [158, 114, 78], plaster: [226, 212, 182], brick: [166, 86, 60], stone: [156, 146, 130], roof: [[166, 82, 56], [146, 70, 50], [90, 94, 104]], roofKind: 'tile', earth: [140, 114, 82], leaf: [86, 132, 60], trim: [240, 234, 218], paint: [[70, 112, 96], [62, 96, 138], [170, 122, 52]] },
    arid: { wood: [142, 102, 66], plank: [182, 138, 90], plaster: [224, 188, 138], brick: [184, 112, 72], stone: [192, 166, 124], roof: [[176, 106, 66], [188, 126, 78], [160, 112, 82]], roofKind: 'flat', earth: [186, 154, 108], leaf: [126, 134, 72], trim: [238, 226, 200], paint: [[52, 128, 132], [64, 100, 150], [166, 82, 56]] }
  };
  const region = r => REGION[r] ? r : 'alpine';
  const pick = (list, seed, i) => list[Math.floor(hash(seed, i || 0) * list.length) % list.length];
  // a point on a face: s 'A' or 'B', c where the face stands, u along it, z up, e out of the wall
  const on = (s, c, u, z, e) => s === 'A' ? [c + (e || 0), u, z] : [u, c + (e || 0), z];
  const normal = s => s === 'A' ? NA : NB;
  const quad = (G, s, c, u0, u1, z0, z1, rgb, e, a) => G.face([on(s, c, u0, z0, e), on(s, c, u1, z0, e), on(s, c, u1, z1, e), on(s, c, u0, z1, e)], rgb, normal(s), a);
  const seg = (G, s, c, u0, z0, u1, z1, style, w, e) => G.line([on(s, c, u0, z0, e || 0.004), on(s, c, u1, z1, e || 0.004)], style, w);

  // the surface of one wall face; kind: log, board, brick, stone, plaster, timber
  function surface(G, s, c, u0, u1, z0, z1, kind, rgb, seed) {
    quad(G, s, c, u0, u1, z0, z1, rgb); const n = normal(s), dark = G.col(mul(rgb, 0.72), n), lite = G.col(mul(rgb, 1.14), n), W = u1 - u0, H = z1 - z0;
    if (kind === 'log') { for (let z = z0 + 0.13; z < z1; z += 0.13) { seg(G, s, c, u0, z, u1, z, dark, G.lw(2.6)); G.soft(0.3, () => seg(G, s, c, u0, z - 0.06, u1, z - 0.06, lite, G.lw(1.6))); } }
    else if (kind === 'board') G.soft(0.24, () => { for (let u = u0 + 0.12; u < u1; u += 0.12) seg(G, s, c, u, z0, u, z1, dark, G.lw(1.4)); });
    else if (kind === 'brick') { G.soft(0.3, () => { for (let z = z0 + 0.085, j = 0; z < z1; z += 0.085, j++) { seg(G, s, c, u0, z, u1, z, G.col(mix(rgb, [222, 210, 192], 0.55), n), G.lw(1)); for (let u = u0 + (j % 2 ? 0.09 : 0.18); u < u1 - 0.02; u += 0.18) seg(G, s, c, u, z - 0.085, u, z, G.col(mix(rgb, [222, 210, 192], 0.5), n), G.lw(0.9)); } });
      G.soft(0.18, () => { for (let i = 0; i < W * H * 9; i++) { const u = u0 + hash(seed, i) * (W - 0.18), z = z0 + Math.floor(hash(seed, i + 99) * (H / 0.085 - 1)) * 0.085; quad(G, s, c, u, u + 0.17, z, z + 0.08, mul(rgb, hash(seed, i + 7) < 0.5 ? 0.86 : 1.12), 0.003); } }); }
    else if (kind === 'stone') G.soft(0.18, () => { for (let z = z0, j = 0; z < z1 - 0.02; j++) { const h = Math.min(z1 - z, 0.13 + 0.05 * hash(seed, j)); for (let u = u0, i = 0; u < u1 - 0.02; i++) { const w = Math.min(u1 - u, 0.16 + 0.18 * hash(seed + j, i)); quad(G, s, c, u + 0.012, u + w - 0.012, z + 0.012, z + h - 0.012, mul(rgb, 0.86 + 0.28 * hash(seed + i, j + 3)), 0.003); u += w; } z += h; } });
    else G.soft(0.3, () => { for (let i = 0; i < W * H * 14; i++) { const u = u0 + hash(seed, i) * (W - 0.1), z = z0 + hash(seed, i + 50) * (H - 0.05); quad(G, s, c, u, u + 0.05 + 0.08 * hash(seed, i + 9), z, z + 0.025, mul(rgb, hash(seed, i + 3) < 0.5 ? 0.94 : 1.06), 0.002, 0.8); } });
  }
  // a storey: both visible faces on a stone plinth; kind 'timber': plaster with a beam frame
  function walls(G, b, z0, z1, kind, rgb, seed, pal) {
    for (const [s, c, u0, u1] of [['A', b[2], b[1], b[3]], ['B', b[3], b[0], b[2]]]) {
      surface(G, s, c, u0, u1, z0, z1, kind === 'timber' ? 'plaster' : kind, rgb, seed + (s === 'A' ? 1 : 2));
      if (kind === 'timber') { const beam = G.col(pal.wood, normal(s)), n = Math.max(2, Math.round((u1 - u0) / 0.75)), w = G.lw(4.2);
        for (let i = 0; i <= n; i++) { const u = lerp(u0 + 0.03, u1 - 0.03, i / n); seg(G, s, c, u, z0, u, z1, beam, w); }
        for (const z of [z0 + 0.03, z1 - 0.03]) seg(G, s, c, u0, z, u1, z, beam, w);
        const d = (u1 - u0 - 0.06) / n; seg(G, s, c, u0 + 0.03, z0, u0 + 0.03 + d, z1, beam, G.lw(3)); seg(G, s, c, u1 - 0.03, z0, u1 - 0.03 - d, z1, beam, G.lw(3)); }
      if (kind === 'log') for (const u of [u0, u1]) seg(G, s, c, u, z0, u, z1, G.col(mul(rgb, 0.66), normal(s)), G.lw(4));
    }
    // shade under what sits on top
    for (const [s, c, u0, u1] of [['A', b[2], b[1], b[3]], ['B', b[3], b[0], b[2]]]) quad(G, s, c, u0, u1, z1 - 0.09, z1, [30, 22, 20], 0.005, 0.18);
  }
  // foundation course: a small stone ledge round the foot of a wall, carried down to the ground where it falls away.
  // pts: the foot line on the visible sides (local [a, b]), each piece with its outward normal; G.drop(a, b): how far the ground lies below z = 0
  const LEDGE = 0.07, OUT = 0.06;
  function foundation(G, pts, pal) {
    for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l, dx / l, 0], k = Math.max(1, Math.ceil(l / 0.25));
      const at = j => [p[0] + dx * j / k, p[1] + dy * j / k], low = j => -(G.drop ? G.drop(...at(j)) : 0);
      for (let j = 0; j < k; j++) { const a = at(j), b = at(j + 1); G.face([[a[0], a[1], low(j)], [b[0], b[1], low(j + 1)], [b[0], b[1], LEDGE], [a[0], a[1], LEDGE]], mul(pal.stone, j % 2 ? 0.8 : 0.86), n);
        G.face([[a[0], a[1], LEDGE], [b[0], b[1], LEDGE], [b[0] - n[0] * OUT, b[1] - n[1] * OUT, LEDGE], [a[0] - n[0] * OUT, a[1] - n[1] * OUT, LEDGE]], mul(pal.stone, 1.12), NZ); } }
  }
  // the visible foot line of a rectangle [a0, b0, a1, b1]: along +a, then along +b (its outward normals follow from the direction)
  const footLine = (b, o) => { o = o === undefined ? OUT : o; return [[b[2] + o, b[1] - o], [b[2] + o, b[3] + o], [b[0] - o, b[3] + o]]; };
  const plinth = (G, b, h, pal, seed) => { foundation(G, footLine(b), pal); for (const [s, c, u0, u1] of [['A', b[2] + 0.02, b[1] - 0.02, b[3] + 0.02], ['B', b[3] + 0.02, b[0] - 0.02, b[2] + 0.02]]) surface(G, s, c, u0, u1, 0, h, 'stone', pal.stone, seed); G.face([[b[0] - 0.02, b[1] - 0.02, h], [b[2] + 0.02, b[1] - 0.02, h], [b[2] + 0.02, b[3] + 0.02, h], [b[0] - 0.02, b[3] + 0.02, h]], mul(pal.stone, 1.08), NZ); };

  // settled snow as the renderer reports it (kept pictures are painted anew when it starts or ends)
  const snowOn = G => G.K && G.K.env && G.K.env.snowCover > 0.05 ? Math.min(0.92, G.K.env.snowCover * 1.2) : 0;
  const snowFace = (G, pts, n) => { const a = snowOn(G); if (a) G.face(pts, [236, 241, 248], n, a); };
  // gable roof, ridge along a. b: the walls; ze eaves, zr ridge, o overhang. gable: [kind, colour] of the triangle on the A face
  function roof(G, b, ze, zr, o, rgb, kind, gable, seed) {
    const a0 = b[0] - o, a1 = b[2] + o, b0 = b[1] - o, b1 = b[3] + o, mb = (b[1] + b[3]) / 2, t = (zr - ze) / ((b[3] - b[1]) / 2), low = ze - t * o, n = Math.hypot(t, 1);
    G.face([[a0, b0, low], [a1, b0, low], [a1, mb, zr], [a0, mb, zr]], rgb, [0, -t / n, 1 / n]);
    const tri = [[b[2], b[1], ze], [b[2], b[3], ze], [b[2], mb, zr - 0.02]]; G.face(tri, gable[1], NA);
    if (gable[0] === 'board') G.soft(0.24, () => { for (let v = b[1] + 0.12; v < b[3]; v += 0.12) G.line([[b[2] + 0.004, v, ze], [b[2] + 0.004, v, zr - 0.03 - Math.abs(v - mb) * t]], G.col(mul(gable[1], 0.74), NA), G.lw(1.4)); });
    G.line([[a1, b0, low], [a1, mb, zr], [a1, b1, low]], G.col(mul(rgb, 0.62), NA), G.lw(5));
    const N = [0, t / n, 1 / n]; G.face([[a0, b1, low], [a1, b1, low], [a1, mb, zr], [a0, mb, zr]], rgb, N);
    const rows = Math.max(3, Math.round(Math.hypot(b1 - mb, zr - low) / (kind === 'thatch' ? 0.2 : 0.13)));
    for (let i = 1; i < rows; i++) { const k = i / rows, y = lerp(b1, mb, k), z = lerp(low, zr, k); G.line([[a0, y, z + 0.004], [a1, y, z + 0.004]], G.col(mul(rgb, 0.74), N), G.lw(kind === 'tile' ? 2 : 1.6));
      G.soft(0.3, () => { for (let a = a0 + (i % 2) * 0.07; a < a1 - 0.08; a += kind === 'tile' ? 0.13 : 0.18) { if (kind === 'shingle' && hash(seed + i, a * 50 | 0) < 0.4) G.face([[a, y, z + 0.005], [a + 0.12, y, z + 0.005], [a + 0.12, y - (b1 - mb) / rows, z + (zr - low) / rows], [a, y - (b1 - mb) / rows, z + (zr - low) / rows]], mul(rgb, 0.86 + 0.3 * hash(seed, i + (a * 40 | 0))), N);
        else G.line([[a, y, z + 0.006], [a, y - (b1 - mb) / rows * 0.8, z + (zr - low) / rows * 0.8]], G.col(mul(rgb, 0.8), N), G.lw(1.1)); } }); }
    // snow lies on both slopes and leaves a strip of roofing free at the eaves
    const sb = lerp(b0, mb, 0.14), sf = lerp(b1, mb, 0.14), sz = lerp(low, zr, 0.14);
    snowFace(G, [[a0, sf, sz + 0.012], [a1, sf, sz + 0.012], [a1, mb, zr + 0.012], [a0, mb, zr + 0.012]], N);
    snowFace(G, [[a0, sb, sz + 0.004], [a1, sb, sz + 0.004], [a1, mb, zr + 0.004], [a0, mb, zr + 0.004]], [0, -t / n, 1 / n]);
    G.line([[a0, mb, zr + 0.015], [a1, mb, zr + 0.015]], G.col(mul(rgb, 0.7), NZ), G.lw(5.5)); G.line([[a0, b1, low], [a1, b1, low]], G.col(mul(rgb, 0.56), NB), G.lw(3.5));
    G.line([[a0, mb, zr + 0.03], [a1, mb, zr + 0.03]], G.hi(0.22), G.lw(1.4));
    return { mb, t, at: y => zr - Math.abs(y - mb) * t };
  }
  // flat roof with a parapet (dry country)
  function flatRoof(G, b, z, pal, seed) {
    G.face([[b[0], b[1], z], [b[2], b[1], z], [b[2], b[3], z], [b[0], b[3], z]], mul(pal.plaster, 0.92), NZ);
    G.box(b[0], b[1], z, b[2], b[1] + 0.09, z + 0.14, pal.plaster); G.box(b[0], b[1], z, b[0] + 0.09, b[3], z + 0.14, pal.plaster);
    G.box(b[2] - 0.09, b[1], z, b[2], b[3], z + 0.16, pal.plaster); G.box(b[0], b[3] - 0.09, z, b[2], b[3], z + 0.16, pal.plaster);
    G.soft(0.3, () => { for (let i = 0; i < 6; i++) { const u = lerp(b[0] + 0.2, b[2] - 0.2, (i + 0.5) / 6); G.line([[u, b[3], z - 0.12], [u, b[3] + 0.09, z - 0.12]], G.col(pal.wood, NB), G.lw(4)); } });
    snowFace(G, [[b[0] + 0.1, b[1] + 0.1, z + 0.02], [b[2] - 0.1, b[1] + 0.1, z + 0.02], [b[2] - 0.1, b[3] - 0.1, z + 0.02], [b[0] + 0.1, b[3] - 0.1, z + 0.02]], NZ);
    return { at: () => z + 0.16 };
  }

  // windows and doors. A window: {s, c, u, z, w, h, curtain, shutter, flowers}; the host's light is drawn by glass() in the live layer
  function window_(G, w, pal, seed) {
    const { s, c, u, z } = w, h = w.h, u0 = u - w.w / 2, u1 = u + w.w / 2, n = normal(s);
    quad(G, s, c, u0 - 0.035, u1 + 0.035, z - 0.035, z + h + 0.035, pal.trim, 0.006); quad(G, s, c, u0, u1, z, z + h, [62, 84, 100], 0.009);
    if (w.curtain) { const cur = pick([[222, 214, 196], [176, 92, 76], [112, 132, 160], [196, 164, 92]], seed, 5); quad(G, s, c, u0, u0 + w.w * 0.28, z + h * 0.18, z + h, cur, 0.011); quad(G, s, c, u1 - w.w * 0.28, u1, z + h * 0.18, z + h, cur, 0.011); }
    seg(G, s, c, u0 + 0.01, z + h - 0.02, u1 - 0.01, z + h * 0.55, G.hi(0.3, '210,232,255'), G.lw(2.4), 0.012);
    G.soft(0.3, () => { seg(G, s, c, u, z, u, z + h, G.col(pal.trim, n), G.lw(1.6), 0.012); seg(G, s, c, u0, z + h * 0.55, u1, z + h * 0.55, G.col(pal.trim, n), G.lw(1.6), 0.012); });
    quad(G, s, c, u0 - 0.05, u1 + 0.05, z - 0.07, z - 0.035, mul(pal.trim, 0.9), 0.04);
    if (w.shutter) for (const [x0, x1] of [[u0 - 0.04 - w.w * 0.42, u0 - 0.04], [u1 + 0.04, u1 + 0.04 + w.w * 0.42]]) { quad(G, s, c, x0, x1, z - 0.02, z + h + 0.02, w.shutter, 0.014); G.soft(0.36, () => { for (let k = 1; k < 5; k++) seg(G, s, c, x0 + 0.01, z + h * k / 5, x1 - 0.01, z + h * k / 5, G.col(mul(w.shutter, 0.7), n), G.lw(1), 0.016); }); }
    if (w.flowers) G.soft(0.22, () => { quad(G, s, c, u0, u1, z - 0.14, z - 0.07, pal.wood, 0.07); for (let i = 0; i < 7; i++) { const p = on(s, c, lerp(u0 + 0.03, u1 - 0.03, i / 6), z - 0.05 + 0.02 * hash(seed, i), 0.075); dot(G, p, 0.035, mul(pal.leaf, 0.9 + 0.3 * hash(seed, i + 2))); if (i % 2 === 0) dot(G, [p[0], p[1], p[2] + 0.028], 0.02, pick([[214, 72, 64], [232, 180, 70], [214, 132, 170]], seed, 8)); } });
  }
  // the light behind a window: k 0..1 brightness
  function glass(G, w, k) { if (k <= 0) return; const u0 = w.u - w.w / 2, u1 = w.u + w.w / 2, q = (a, b, z0, z1, style) => G.poly([on(w.s, w.c, a, z0, 0.013), on(w.s, w.c, b, z0, 0.013), on(w.s, w.c, b, z1, 0.013), on(w.s, w.c, a, z1, 0.013)], style);
    q(u0, u1, w.z, w.z + w.h, 'rgba(255,190,96,' + (0.88 * k).toFixed(3) + ')'); if (w.curtain) { q(u0, u0 + w.w * 0.28, w.z + w.h * 0.18, w.z + w.h, 'rgba(176,96,58,' + (0.55 * k).toFixed(3) + ')'); q(u1 - w.w * 0.28, u1, w.z + w.h * 0.18, w.z + w.h, 'rgba(176,96,58,' + (0.55 * k).toFixed(3) + ')'); }
    G.line([on(w.s, w.c, w.u, w.z, 0.016), on(w.s, w.c, w.u, w.z + w.h, 0.016)], 'rgba(110,70,40,' + (0.8 * k).toFixed(3) + ')', G.lw(1.4)); G.line([on(w.s, w.c, u0, w.z + w.h * 0.55, 0.016), on(w.s, w.c, u1, w.z + w.h * 0.55, 0.016)], 'rgba(110,70,40,' + (0.8 * k).toFixed(3) + ')', G.lw(1.4));
  }
  // a door with frame and stone step(s) down to the ground; d: {s, c, u, z (floor), w, h, rgb}
  function door(G, d, pal) {
    const { s, c, u } = d, z = d.z || 0, w = d.w || DOOR_W, h = d.h || DOOR, rgb = d.rgb || pal.wood, steps = Math.ceil(z / 0.1 - 0.01);
    quad(G, s, c, u - w / 2 - 0.05, u + w / 2 + 0.05, z, z + h + 0.05, pal.trim, 0.008); quad(G, s, c, u - w / 2, u + w / 2, z, z + h, rgb, 0.012);
    G.soft(0.26, () => { for (let i = 1; i < (w > 0.7 ? 7 : 4); i++) { const x = u - w / 2 + w * i / (w > 0.7 ? 7 : 4); seg(G, s, c, x, z, x, z + h, G.col(mul(rgb, 0.72), normal(s)), G.lw(1.2), 0.015); } });
    if (w > 0.7) { seg(G, s, c, u, z, u, z + h, G.col(mul(rgb, 0.5), normal(s)), G.lw(2.6), 0.016); for (const x of [-1, 1]) seg(G, s, c, u + x * w * 0.48, z + 0.08, u + x * 0.04, z + h - 0.08, G.col(mul(rgb, 0.66), normal(s)), G.lw(2.4), 0.017); }
    else dot(G, on(s, c, u + w * 0.3, z + h * 0.46, 0.02), 0.022, [214, 180, 96]);
    for (let i = steps; i > 0; i--) { const zz = z * i / steps, e = 0.12 * (steps - i + 1), p = on(s, c, u - w / 2 - 0.1, 0, 0), q = on(s, c, u + w / 2 + 0.1, 0, e); G.box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), 0, Math.max(p[0], q[0]), Math.max(p[1], q[1]), zz - z / steps * 0.1, pal.stone, mul(pal.stone, 1.16)); }
  }
  function dot(G, p, r, rgb, a) { const q = G.px(p), c = G.c; c.fillStyle = G.col(rgb, NZ, a); c.beginPath(); c.arc(q[0], q[1], Math.max(0.6, r * 60 * G.s), 0, TAU); c.fill(); }
  function chimney(G, x, y, z0, z1, pal) { G.box(x - 0.11, y - 0.11, z0, x + 0.11, y + 0.11, z1, pal.brick); G.box(x - 0.14, y - 0.14, z1, x + 0.14, y + 0.14, z1 + 0.07, pal.stone); G.soft(0.3, () => { for (let z = z0 + 0.1; z < z1; z += 0.1) { G.line([[x + 0.112, y - 0.11, z], [x + 0.112, y + 0.11, z]], G.col(mul(pal.brick, 0.7), NA), G.lw(1)); G.line([[x - 0.11, y + 0.112, z], [x + 0.11, y + 0.112, z]], G.col(mul(pal.brick, 0.7), NB), G.lw(1)); } }); }
  function smoke(G, p, t, strength, seed) { if (strength <= 0) return; const c = G.c; for (let i = 0; i < 6; i++) { const u = (t * 0.16 + i / 6 + hash(seed, i) * 0.05) % 1, q = G.px([p[0] + u * u * 0.6 + 0.05 * Math.sin(t * 0.8 + i), p[1] - u * u * 0.25, p[2] + u * 1.1]), r = (0.06 + 0.2 * u) * 60 * G.s;
    c.fillStyle = G.col([206, 204, 200], NZ, 0.42 * strength * (1 - u) * Math.min(1, u * 5)); c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.fill(); } }
  function plant(G, p, r, pal, seed, bloom) { G.foot(p[0], p[1], r, r, 0.2); for (let i = 0; i < 6; i++) { const a = i * 2.4 + seed; dot(G, [p[0] + Math.cos(a) * r * 0.55 * hash(seed, i), p[1] + Math.sin(a) * r * 0.4 * hash(seed, i + 1), p[2] + r * (0.5 + 0.7 * hash(seed, i + 2))], r * 0.7, mul(pal.leaf, 0.8 + 0.35 * i / 6)); }
    if (bloom) G.soft(0.3, () => { for (let i = 0; i < 6; i++) dot(G, [p[0] + (hash(seed, i + 9) - 0.5) * r, p[1] + (hash(seed, i + 19) - 0.5) * r, p[2] + r * (0.9 + 0.7 * hash(seed, i + 5))], 0.022, bloom); }); }
  // washing on a line between two posts
  function laundry(G, a, b, t, seed, pal) { for (const p of [a, b]) G.beam([p[0], p[1], 0], [p[0], p[1], 0.86], pal.wood, G.lw(3.4));
    const at = (k, drop) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), 0.84 - 0.08 * Math.sin(Math.PI * k) - (drop || 0)];
    G.line([at(0), at(0.25), at(0.5), at(0.75), at(1)], G.col([200, 196, 188], NZ), G.lw(1.2));
    for (let i = 0; i < 4; i++) { const k = 0.12 + i * 0.2, w = 0.1 + 0.05 * hash(seed, i), len = 0.2 + 0.16 * hash(seed, i + 4), sway = 0.035 * Math.sin(t * 1.7 + i * 1.9), p = at(k), q = at(k + w), dx = -(b[1] - a[1]), dy = b[0] - a[0], l = Math.hypot(dx, dy) || 1;
      G.face([p, q, [q[0] + dx / l * sway, q[1] + dy / l * sway, q[2] - len], [p[0] + dx / l * sway, p[1] + dy / l * sway, p[2] - len]], pick([[232, 228, 216], [120, 142, 176], [184, 98, 80], [214, 190, 130]], seed, i + 11), NB); } }
  const ground = (G, b, rgb, a) => G.face([[b[0], b[1], 0.003], [b[2], b[1], 0.003], [b[2], b[3], 0.003], [b[0], b[3], 0.003]], rgb, NZ, a === undefined ? 1 : a);
  // a trodden or paved way inside the parcel, from the door to its edge
  function path(G, from, to, w, pal, seed) { const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2;
    G.face([[from[0] + nx, from[1] + ny, 0.006], [to[0] + nx, to[1] + ny, 0.006], [to[0] - nx, to[1] - ny, 0.006], [from[0] - nx, from[1] - ny, 0.006]], mix(pal.earth, pal.stone, 0.35), NZ, 0.92);
    G.soft(0.34, () => { for (let i = 0; i < l * 12; i++) { const u = (i + hash(seed, i)) / (l * 12), v = (hash(seed, i + 40) - 0.5) * 1.6; dot(G, [from[0] + dx * u + nx * v, from[1] + dy * u + ny * v, 0.008], 0.028, mul(pal.stone, 0.9 + 0.3 * hash(seed, i + 3))); } }); }
  function fence(G, pts, pal, h) { h = h || 0.42; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3));
    for (let k = 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), y = lerp(a[1], b[1], k / n); G.line([[x, y, 0], [x, y, h]], G.col(pal.wood, NB), G.lw(3)); }
    for (const z of [h * 0.45, h * 0.86]) G.line([[a[0], a[1], z], [b[0], b[1], z]], G.col(pal.plank, NB), G.lw(2.4)); } }
  function barrel(G, x, y, pal) { G.foot(x, y, 0.14, 0.14, 0.24); const ring = z => { const o = []; for (let i = 0; i < 10; i++) o.push([x + 0.12 * Math.cos(i / 10 * TAU), y + 0.12 * Math.sin(i / 10 * TAU), z]); return o; };
    G.hullFill(ring(0).concat(ring(0.3)).map(G.px), G.col(pal.plank, NB)); G.face(ring(0.3), mul(pal.plank, 0.8), NZ); G.soft(0.3, () => { G.line(ring(0.08), G.col([70, 66, 62], NB), G.lw(1.4), true); G.line(ring(0.23), G.col([70, 66, 62], NB), G.lw(1.4), true); }); }
  function crate(G, x, y, s, pal, seed) { G.foot(x, y, s, s, 0.24); G.box(x - s / 2, y - s / 2, 0, x + s / 2, y + s / 2, s, mul(pal.plank, 0.9 + 0.2 * hash(seed, 1))); G.soft(0.36, () => { G.line([[x + s / 2, y - s / 2, 0], [x + s / 2, y + s / 2, s]], G.col(pal.wood, NA), G.lw(1.6)); G.line([[x - s / 2, y + s / 2, 0], [x + s / 2, y + s / 2, s]], G.col(pal.wood, NB), G.lw(1.6)); }); }
  function sack(G, x, y, z, rgb) { rgb = mul(rgb, 0.78); G.foot(x, y, 0.1, 0.1, z ? 0 : 0.22); dot(G, [x, y, z + 0.09], 0.11, rgb); dot(G, [x, y, z + 0.17], 0.075, mul(rgb, 1.08)); dot(G, [x, y, z + 0.24], 0.03, mul(rgb, 0.7)); }

  const api = { DOOR, DOOR_W, STOREY, REGION, region, pick, on, quad, seg, surface, walls, plinth, foundation, footLine, LEDGE, roof, flatRoof, window: window_, glass, door, chimney, smoke, plant, laundry, ground, path, fence, barrel, crate, sack, dot, mul, mix, hash, clamp, lerp, TAU, NA, NB, NZ };
  root.EFVillageKit = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
