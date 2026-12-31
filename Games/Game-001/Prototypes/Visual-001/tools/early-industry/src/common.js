// EFEI common: what more than one building uses: ground patch with its access path, houses, lamps, smoke, chips and vehicles.
'use strict';
(function (root) {
  const Kit = root.EFEIKit, { mul, mix, hash, clamp, lerp, TAU, NA, NB, NZ } = Kit;
  // worked earth inside the plot with a soft uneven edge, and the access track towards the road (north, smaller b)
  function ground(G, D, spec, pal, opt) {
    const c = G.c, { w, d } = spec.footprint, lane = spec.access.lane, sd = D.seed, link = D.link;
    const edge = (m) => { const pts = [], n = 36; for (let i = 0; i < n; i++) { const t = i / n * TAU, ca = Math.cos(t), sa = Math.sin(t), k = 1 / Math.max(Math.abs(ca), Math.abs(sa)), r = 0.9 + 0.1 * hash(sd, i); pts.push([w / 2 + (w / 2 + m) * ca * Math.min(k, 1.22) * r, d / 2 + (d / 2 + m) * sa * Math.min(k, 1.22) * r, 0.004]); } return pts; };
    G.face(edge(0.4), mix(pal.earth, D.grass, 0.55), NZ, 0.85); G.face(edge(0.05), mix(pal.earth, D.grass, 0.18), NZ, 0.95);
    const strip = (a0, b0, a1, b1, rgb) => G.face([[a0, b0, 0.008], [a1, b0, 0.008], [a1, b1, 0.008], [a0, b1, 0.008]], rgb, NZ);
    const paved = D.stage === 3, road = paved ? [128, 126, 122] : mix(pal.earth, [112, 92, 66], 0.35);
    strip(-0.3, lane.b - lane.halfWidth, w + 0.55, lane.b + lane.halfWidth, road); 
    // the host's track, segment by segment (adapter accessOf); nothing is drawn without one
    const x = w + 0.25;
    if (link) for (let i = 1; i < link.length; i++) { const [a, b] = [link[i - 1], link[i]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * 0.3, ny = dx / l * 0.3, ex = dx / l * 0.3, ey = dy / l * 0.3;
      G.face([[a[0] - ex + nx, a[1] - ey + ny, 0.008], [b[0] + ex + nx, b[1] + ey + ny, 0.008], [b[0] + ex - nx, b[1] + ey - ny, 0.008], [a[0] - ex - nx, a[1] - ey - ny, 0.008]], road, NZ); }
    if (!paved) { for (const o of [-0.17, 0.17]) { G.line([[-0.2, lane.b + o, 0.012], [x, lane.b + o, 0.012]], G.col(mul(pal.earth, 0.66), NZ, 0.45), 4);
      if (link) for (let i = 1; i < link.length; i++) { const [a, b] = [link[i - 1], link[i]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * o, ny = dx / l * o; G.line([[a[0] + nx, a[1] + ny, 0.012], [b[0] + nx, b[1] + ny, 0.012]], G.col(mul(pal.earth, 0.66), NZ, 0.45), 4); } } }
    else { for (let a = 0; a < w; a += 0.6) G.line([[a, lane.b - lane.halfWidth, 0.012], [a, lane.b + lane.halfWidth, 0.012]], 'rgba(40,40,40,.22)', 1); G.line([[-0.3, lane.b - lane.halfWidth, 0.014], [w - 0.05, lane.b - lane.halfWidth, 0.014]], G.col([214, 180, 70], NZ, 0.9), 2.4); }
    for (const k in spec.solids) { if (k === 'face' || k === 'line' || k === 'gantry') continue; const q = spec.solids[k]; for (const [m, al] of [[0.3, 0.16], [0.17, 0.2], [0.06, 0.26]]) { const x0 = q.a0 - m, x1 = q.a1 + m, y0 = q.b0 - m, y1 = q.b1 + m, r = 0.22; G.face([[x0 + r, y0, 0.01], [x1 - r, y0, 0.01], [x1, y0 + r, 0.01], [x1, y1 - r, 0.01], [x1 - r, y1, 0.01], [x0 + r, y1, 0.01], [x0, y1 - r, 0.01], [x0, y0 + r, 0.01]], mul(pal.earth, 0.74), NZ, al); } }
    G.soft(0.3, () => { for (let i = 0; i < 90; i++) { const a = hash(sd + 1, i) * w, b = hash(sd + 2, i) * d, q = G.px([a, b, 0.012]); c.fillStyle = G.col(hash(sd + 3, i) < 0.5 ? mul(pal.earth, 0.72) : mul(pal.stone, 1.05), NZ, 0.75); c.fillRect(q[0], q[1], G.lw(3), G.lw(1.8)); } });
    snow(G, edge(0.05), 0.8);
    G.soft(0.3, () => { for (let i = 0; i < 70; i++) { const side = i % 4, t = hash(sd + 4, i), a = side === 0 ? -0.15 : side === 1 ? w + 0.75 : t * w, b = side === 2 ? -0.1 : side === 3 ? d + 0.2 : t * d, x = a + (hash(sd + 5, i) - 0.5) * 0.5, y = b + (hash(sd + 6, i) - 0.5) * 0.3; if (Math.abs(y - lane.b) < lane.halfWidth + 0.05) continue; G.line([[x - 0.04, y, 0.07], [x, y, 0.005], [x + 0.03, y - 0.01, 0.09]], G.col(mul(D.grass, 0.82), NZ), 1.6); } });
  }
  // house or shed with a gable roof along a, built from the surfaces of the regional art (same walls and roofs as the villages)
  function house(G, D, h, pal) {
    const Q = root.EFRegionalKit, K = G.K, a0 = h.a0, b0 = h.b0, a1 = h.a1, b1 = h.b1, l = (a1 - a0) / 2, dd = (b1 - b0) / 2, ze = h.ze, zr = h.zr;
    const F = Q.pen(G.c, K, { x: G.o[0] + a0 + l, y: G.o[1] + b0 + dd, z: G.o[2], axis: 'x' }, { seed: D.seed + Math.round(a0 * 31), fit: [-l, -dd, l, dd] }, {});
    const wall = h.wall || pal.wall, kind = h.kind || pal.wallKind, SA = F.side('A', l), SB = F.side('B', dd);
    F.cast([[-l, -dd, 0], [l, -dd, 0], [l, dd, 0], [-l, dd, 0], [l, dd, ze], [-l, dd, ze], [l, 0, zr], [-l, 0, zr]], 0.8); F.foot(-l, -dd, l, dd, 0.3);
    Q.surface(F, SB, SB.rect(-l, l, 0, ze), -l, l, 0, ze, kind, wall);
    const gable = [SA.p(-dd, 0), SA.p(dd, 0), SA.p(dd, ze), SA.p(0, zr), SA.p(-dd, ze)];
    Q.surface(F, SA, gable, -dd, dd, 0, zr, h.gableKind || (kind === 'log' ? 'plank' : kind), wall);
    for (const [S, u0, u1] of [[SB, -l, l], [SA, -dd, dd]]) F.poly(S.rect(u0, u1, 0, 0.13, 0.006), S.col(pal.stone));
    const DM = root.EFEIScale.DIMS;
    if (h.door != null) Q.door(F, SB, { u: h.door, z: 0.02, w: DM.door.w, h: DM.door.h, rgb: mul(pal.timber, 0.8), trim: mul(pal.timber, 1.15) });
    if (h.door != null) F.dots([SB.p(h.door + DM.door.w / 2 - 0.08, DM.door.handle, 0.02).concat(0.018)], SB.col([226, 190, 92]));
    for (const u of h.winB || []) Q.win(F, SB, { u, z: h.wz || DM.window.sill, w: DM.window.w, h: DM.window.h, k: 0.92, sh: h.shutter || null, fl: h.flowers || null });
    for (const u of h.winA || []) Q.win(F, SA, { u, z: h.wz || DM.window.sill, w: DM.window.w * 0.85, h: DM.window.h * 0.9, k: 0.7 });
    F.poly(SB.rect(-l, l, ze - 0.12, ze, 0.008), F.dark(0.24));
    if (!h.noRoof) Q.roof(F, { a0: -l, a1: l, hb: dd, ze, zr, ov: h.ov == null ? 0.14 : h.ov, oa: 0.1, rgb: h.roof || pal.roof, kind: h.roofKind || pal.roofKind, verge: mul(pal.timber, 1.2), moss: D.region === 'alpine' && D.stage === 1 });
    if (h.chimney != null && !h.noRoof) Q.chimney(F, h.chimney, -0.06, 0.09, zr - 0.2, zr + 0.3, pal.stone);
    return F;
  }
  // lamp on a post or a bracket: the light has a source that can be seen. kind 'lantern' (stage 1), 'gas', 'flood'
  function lamp(G, D, p, h) {
    const k = D.lampK, iron = [56, 58, 62];
    G.foot(p[0], p[1], 0.05, 0.05, 0.3); G.line([[p[0], p[1], 0], [p[0], p[1], h]], G.col(D.stage === 1 ? [108, 76, 50] : iron, NB), D.stage === 1 ? 3.4 : 2.8);
    G.line([[p[0], p[1], h], [p[0] + 0.14, p[1], h]], G.col(iron, NB), 2);
    const q = G.px([p[0] + 0.14, p[1], h - 0.07]), r = G.lw(D.stage === 3 ? 6 : 4.4), c = G.c;
    c.fillStyle = k > 0.05 ? 'rgba(255,' + Math.round(196 + 30 * k) + ',120,' + (0.55 + 0.45 * k).toFixed(2) + ')' : G.col([188, 196, 196], NB);
    if (D.stage === 3) c.fillRect(q[0] - r, q[1] - r * 0.55, r * 2, r * 1.1); else { c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.fill(); }
    G.line([[p[0] + 0.14 - 0.07, p[1], h - 0.01], [p[0] + 0.14 + 0.07, p[1], h - 0.01]], G.col(iron, NB), 3);
  }
  // smoke from a chimney top; strength 0..1, t: seconds of production (stops when the work stops)
  function smoke(G, p, strength, t, seed) {
    if (strength < 0.02) return; const c = G.c, env = G.K.env, wx = env.wind.vec[0] * 0.25, wy = env.wind.vec[1] * 0.25;
    for (let i = 0; i < 7; i++) { const q = ((t * 0.32 + i / 7) % 1), x = p[0] + wx * q + 0.1 * (hash(seed, i) - 0.5) * q * 3, y = p[1] + wy * q, z = p[2] + q * 1.1, P = G.px([x, y, z]);
      c.fillStyle = G.K.css(G.K.dim([208, 208, 206]), +(0.34 * strength * (1 - q) * Math.min(1, q * 6)).toFixed(3)); c.beginPath(); c.arc(P[0], P[1], G.lw(4 + 13 * q), 0, TAU); c.fill(); }
  }
  // chips, sawdust or stone splinters flying from a point; seeded, so a paused picture keeps them
  function spray(G, p, t, rgb, n, reach, dirA) {
    const c = G.c; for (let i = 0; i < n; i++) { const q = (t * 2.1 + hash(5, i)) % 1, a = (hash(6, i) - 0.3) * reach * (dirA || 1), b = (hash(7, i) - 0.5) * reach, z = p[2] + reach * (1.6 * q * (1 - q) * (0.4 + hash(8, i))) - p[2] * q * q, P = G.px([p[0] + a * q, p[1] + b * q, Math.max(0.01, z)]);
      c.fillStyle = G.col(rgb, NZ, 1 - q * 0.6); c.fillRect(P[0], P[1], G.lw(2.6), G.lw(2.6)); }
  }
  // wagon or lorry facing +a; p: rear end of the bed on the ground. Stage 1 horse, 2 steam tractor, 3 lorry. load(G) draws what lies on the bed.
  function vehicle(G, D, p, dist, moving, alpha, load) {
    if (alpha < 0.02) return; const c = G.c, x = p[0], y = p[1], stage = D.stage, phi = -dist / 0.19; c.save(); c.globalAlpha = alpha;
    const bed = stage === 3 ? [58, 98, 116] : [128, 88, 56];
    G.cast(x, y - 0.3, x + 2.3, y + 0.3, 0.3, 0.5);
    for (const a of [0.34, 1.82]) G.wheel([x + a, y - 0.27, 0.19], 0.19, phi, mul(bed, 0.7), null, 8);
    G.box(x, y - 0.27, 0.27, x + 2.24, y + 0.27, 0.36, bed);
    for (const a of [0.04, 0.72, 1.46, 2.14]) G.line([[x + a, y - 0.26, 0.36], [x + a, y - 0.26, 0.68]], G.col(mul(bed, 0.7), NB), 3);
    if (load) load(G);
    for (const a of [0.04, 0.72, 1.46, 2.14]) G.line([[x + a, y + 0.27, 0.32], [x + a, y + 0.27, 0.66]], G.col(bed, NB), 3.4);
    for (const a of [0.34, 1.82]) G.wheel([x + a, y + 0.3, 0.19], 0.19, phi, stage === 3 ? [96, 100, 106] : [150, 108, 70], stage === 3 ? [28, 28, 30] : null, 8);
    if (stage === 1) { G.line([[x + 2.24, y - 0.16, 0.34], [x + 3.05, y - 0.16, 0.52]], G.col([110, 80, 54], NB), 2.4); G.horse([x + 2.85, y, 0], dist, moving); G.line([[x + 2.24, y + 0.17, 0.34], [x + 3.05, y + 0.17, 0.52]], G.col([138, 100, 66], NB), 2.8); }
    else {
      G.line([[x + 2.24, y, 0.3], [x + 2.42, y, 0.3]], G.col([60, 60, 64], NB), 4);
      if (stage === 2) { G.wheel([x + 2.62, y - 0.24, 0.42], 0.42, phi * 0.46, [130, 60, 46]); G.box(x + 2.42, y - 0.19, 0.24, x + 3.35, y + 0.19, 0.5, [62, 96, 74]); G.box(x + 2.86, y - 0.13, 0.5, x + 3.36, y + 0.13, 0.72, [52, 80, 62]); G.line([[x + 3.2, y, 0.72], [x + 3.2, y, 1.05]], G.col([44, 44, 46], NB), 6); G.line(G.ring([x + 2.98, y + 0.15, 0.62], 0.01, 'b'), G.col([226, 190, 92], NB), 3);
        G.box(x + 2.3, y - 0.17, 0.16, x + 2.52, y + 0.17, 0.2, [60, 60, 64]); G.person([x + 2.4, y + 0.02, 0.2], { pose: 'stand', dir: [1, 0] }, D.looks[1]); G.wheel([x + 2.62, y + 0.26, 0.42], 0.42, phi * 0.46, [166, 76, 54]); G.wheel([x + 3.2, y + 0.22, 0.2], 0.2, phi * 0.95, [166, 76, 54]); if (moving) smoke(G, [x + 3.2, y, 1.1], 0.8, dist * 1.4, 3); }
      else { G.box(x + 2.38, y - 0.3, 0.26, x + 3.12, y + 0.3, 1.2, [196, 150, 62]); G.face([[x + 3.121, y - 0.24, 0.76], [x + 3.121, y + 0.24, 0.76], [x + 3.121, y + 0.24, 1.08], [x + 3.121, y - 0.24, 1.08]], [104, 140, 160], NA); G.face([[x + 2.5, y + 0.301, 0.76], [x + 3.02, y + 0.301, 0.76], [x + 3.02, y + 0.301, 1.08], [x + 2.5, y + 0.301, 1.08]], [96, 130, 150], NB); G.box(x + 3.12, y - 0.3, 0.2, x + 3.22, y + 0.3, 0.34, [66, 68, 74]); G.wheel([x + 2.76, y + 0.31, 0.19], 0.19, phi, [96, 100, 106], [28, 28, 30], 8);
        if (D.lampK > 0.05) { const q = G.px([x + 3.23, y + 0.18, 0.34]); c.fillStyle = G.hi(.95, '255,232,170'); c.beginPath(); c.arc(q[0], q[1], G.lw(3.4), 0, TAU); c.fill(); } }
    }
    c.restore();
  }
  // snow lying on a flat or sloping face, by the snow cover of the shared weather
  function snow(G, pts, k) { const a = clamp((G.K.env.snowCover || 0) * (k || 1.1), 0, 0.92); if (a > 0.03) G.poly(pts, G.K.css(G.K.dim([238, 244, 248]), +a.toFixed(2))); }
  const api = { ground, house, lamp, smoke, spray, vehicle, snow };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEICommon = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
