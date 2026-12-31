// EFEI kit: the shapes the three buildings are made of, in local tiles of one plot, on top of the helpers K of the renderer
// (projection, light, colour). Nothing here keeps state.
'use strict';
(function (root) {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const NA = [1, 0, 0], NB = [0, 1, 0], NZ = [0, 0, 1];
  // palettes by region: timber, plank, roof, stone, wall, earth, tree
  const REGION = {
    alpine: { timber: [132, 90, 56], plank: [164, 118, 74], roof: [112, 82, 62], roofKind: 'shingle', stone: [148, 140, 128], rock: [146, 134, 116], wall: [170, 122, 78], wallKind: 'log', brick: [158, 88, 64], earth: [150, 128, 92], tree: 'spruce', leaf: [44, 88, 64] },
    lowland: { timber: [120, 84, 58], plank: [156, 112, 76], roof: [154, 80, 58], roofKind: 'pantile', stone: [150, 140, 126], rock: [148, 132, 112], wall: [162, 92, 68], wallKind: 'brick', brick: [162, 86, 62], earth: [144, 116, 82], tree: 'broad', leaf: [82, 122, 58] },
    arid: { timber: [146, 104, 66], plank: [180, 134, 86], roof: [172, 104, 66], roofKind: 'pantile', stone: [190, 164, 122], rock: [188, 146, 100], wall: [202, 164, 116], wallKind: 'adobe', brick: [180, 112, 72], earth: [184, 152, 106], tree: 'pine', leaf: [112, 118, 66] },
  };
  // o: world place of the plot corner; z0: height of the ground there
  function pen(K, c, o) {
    const s = K.sc, W = p => [o[0] + p[0], o[1] + p[1], (o[2] || 0) + (p[2] || 0)], px = p => K.P(W(p)), col = (rgb, n, a) => K.css(K.lit(rgb, n), a), lw = w => Math.max(0.8, w * s);
    const G = { K, c, s, o, W, px, col, lw,
      // fine detail comes in softly as the picture grows (no popping); lo: the size (canvas px per design px) at which it is half there
      soft(lo, fn) { const w = clamp((s - lo * 0.8) / (lo * 0.4), 0, 1); if (w <= 0) return; if (w >= 1) return fn(); c.save(); c.globalAlpha *= w; fn(); c.restore(); },
      // a bright painted edge: it has no light of its own, so it fades with the dark
      hi(a, rgb) { return 'rgba(' + (rgb || '255,244,220') + ',' + (a * Math.max(0.05, 1 - 0.95 * K.env.dark)).toFixed(3) + ')'; },
      poly(pts, style) { c.beginPath(); for (let i = 0; i < pts.length; i++) { const q = px(pts[i]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } c.closePath(); c.fillStyle = style; c.fill(); },
      face(pts, rgb, n, a) { G.poly(pts, col(rgb, n, a)); },
      line(pts, style, w, shut) { c.beginPath(); for (let i = 0; i < pts.length; i++) { const q = px(pts[i]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } if (shut) c.closePath(); c.strokeStyle = style; c.lineWidth = lw(w); c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); },
      beam(a, b, rgb, w) { G.line([a, b], col(mul(rgb, 0.62), NB), w); G.line([[a[0], a[1], a[2] + 0.008], [b[0], b[1], b[2] + 0.008]], col(mul(rgb, 1.08), NZ), w * 0.55); },
      box(a0, b0, z0, a1, b1, z1, rgb, top, a) {
        G.face([[a1, b0, z0], [a1, b1, z0], [a1, b1, z1], [a1, b0, z1]], rgb, NA, a); G.face([[a0, b1, z0], [a1, b1, z0], [a1, b1, z1], [a0, b1, z1]], rgb, NB, a); G.face([[a0, b0, z1], [a1, b0, z1], [a1, b1, z1], [a0, b1, z1]], top || rgb, NZ, a);
        G.soft(0.42, () => { G.line([[a0, b1, z1], [a1, b1, z1], [a1, b0, z1]], G.hi(.16, '255,244,220'), 1.1), G.line([[a1, b1, z0], [a1, b1, z1]], 'rgba(20,14,10,.3)', 1.2); }); },
      // soft dark patch where something stands
      foot(a, b, ra, rb, k) { const q = px([a, b, 0]); c.fillStyle = 'rgba(14,16,14,' + ((k || 0.26) * (1 - 0.5 * K.env.dark)).toFixed(3) + ')'; c.beginPath(); c.ellipse(q[0], q[1], (ra + rb) * 42 * s, (ra + rb) * 21 * s, 0, 0, TAU); c.fill(); },
      cast(a0, b0, a1, b1, h, k) { const L = K.lightK, al = L.shadowA * (k || 0.8); if (al < 0.02) return; const pts = []; for (const p of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]) pts.push([p[0], p[1], 0], [p[0] - L.L[0] / L.lz * h, p[1] - L.L[1] / L.lz * h, 0]); G.hullFill(pts.map(px), 'rgba(8,16,30,' + al.toFixed(3) + ')'); },
      hullFill(q, style) { const h = root.EFRegionalKit.hull(q); c.beginPath(); h.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = style; c.fill(); },
      // ring of points around a centre in the plane across `axis` ('a': plane b-z, 'b': plane a-z)
      ring(p, r, axis, n) { const out = []; for (let i = 0; i < (n || 14); i++) { const t = i / (n || 14) * TAU; out.push(axis === 'a' ? [p[0], p[1] + r * Math.cos(t), p[2] + r * Math.sin(t)] : [p[0] + r * Math.cos(t), p[1], p[2] + r * Math.sin(t)]); } return out; },
      // round timber: from p (its start end) along `axis` for len; the end towards the viewer shows the rings and turns with `roll`
      log(p, len, r, axis, roll, bark, wood) {
        bark = bark || [112, 78, 52]; wood = wood || [208, 166, 108];
        const q = axis === 'a' ? [p[0] + len, p[1], p[2]] : [p[0], p[1] + len, p[2]], A = G.ring(p, r, axis, 10), B = G.ring(q, r, axis, 10);
        G.hullFill(A.concat(B).map(px), col(mul(bark, 0.86), axis === 'a' ? NB : NA));
        const up = (e, k, h) => axis === 'a' ? [e[0], e[1] + r * k, e[2] + r * h] : [e[0] + r * k, e[1], e[2] + r * h];
        G.line([up(p, 0.2, 0.72), up(q, 0.2, 0.72)], col(mul(bark, 1.28), NZ), r * 46);
        G.soft(0.36, () => { for (let i = 0; i < 3; i++) { const h = [0.25, -0.2, -0.55][i]; G.line([up(p, 0.82 - i * 0.14, h), up(q, 0.82 - i * 0.14, h)], 'rgba(34,20,12,.34)', 1.1); } });
        const n = axis === 'a' ? NA : NB; G.face(B, wood, n); G.line(B, col(mul(bark, 0.8), n), 1.6, true);
        G.soft(0.3, () => { G.line(G.ring(q, r * 0.55, axis, 10), col(mul(wood, 0.72), n), 1, true); const t = -(roll || 0) + 0.6, e = axis === 'a' ? [q[0], q[1] + r * 0.82 * Math.cos(t), q[2] + r * 0.82 * Math.sin(t)] : [q[0] + r * 0.82 * Math.cos(t), q[1], q[2] + r * 0.82 * Math.sin(t)]; G.line([q, e], col(mul(wood, 0.55), n), 1.3); });
      },
      // wheel in the plane a-z (turns about an axle along b); phi: its angle, positive = counter-clockwise seen from the viewer
      wheel(p, r, phi, rgb, rim, spokes) {
        rgb = rgb || [112, 78, 52]; G.face(G.ring(p, r, 'b', 18), rim || [46, 42, 40], NB); G.face(G.ring(p, r * 0.8, 'b', 16), mul(rgb, 0.5), NB);
        for (let i = 0; i < (spokes || 8); i++) { const t = phi + i / (spokes || 8) * TAU; G.line([p, [p[0] + r * 0.82 * Math.cos(t), p[1], p[2] + r * 0.82 * Math.sin(t)]], col(rgb, NB), r * 8); }
        G.line(G.ring(p, r * 0.84, 'b', 18), col(mul(rgb, 1.15), NB), 1.6, true); G.face(G.ring(p, r * 0.2, 'b', 10), [72, 74, 78], NB);
      },
      // flat drive belt over two pulleys with parallel axles along b; `run`: distance the belt has travelled
      belt(p, rp, q, rq, run) {
        const dx = q[0] - p[0], dz = q[2] - p[2], d = Math.hypot(dx, dz), base = Math.atan2(dz, dx), off = Math.acos(clamp((rp - rq) / d, -1, 1));
        for (const side of [1, -1]) { const t = base + side * off, a = [p[0] + rp * Math.cos(t), p[1], p[2] + rp * Math.sin(t)], b = [q[0] + rq * Math.cos(t), q[1], q[2] + rq * Math.sin(t)];
          G.line([a, b], col([74, 52, 36], NB), 3.4); const len = Math.hypot(b[0] - a[0], b[2] - a[2]), step = 0.22; for (let u = (((side * run) % step) + step) % step; u < len; u += step) { const f = u / len; const m = [lerp(a[0], b[0], f), a[1], lerp(a[2], b[2], f)], e = [lerp(a[0], b[0], Math.min(1, f + 0.05 / len)), a[1], lerp(a[2], b[2], Math.min(1, f + 0.05 / len))]; G.line([m, e], col([176, 134, 90], NB), 2.2); } }
      },
      // small pile of loose material (sawdust, gravel, spoil): a cone with grains
      heap(p, ra, rb, h, rgb, seed, grain) {
        if (h < 0.01) return; const n = 12, base = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, k = 0.85 + 0.3 * hash(seed, i); base.push([p[0] + ra * k * Math.cos(t), p[1] + rb * k * Math.sin(t), p[2]]); }
        const tip = [p[0], p[1], p[2] + h]; for (let i = 0; i < n; i++) { const a = base[i], b = base[(i + 1) % n], t = (i + 0.5) / n * TAU, nx = Math.cos(t) * h / ra, ny = Math.sin(t) * h / rb, l = Math.hypot(nx, ny, 1); if (nx + ny + 0.82 < -0.25) continue; G.face([a, b, tip], rgb, [nx / l, ny / l, 1 / l]); }
        G.soft(0.4, () => { for (let i = 0; i < (grain || 14); i++) { const u = hash(seed + 7, i), t = hash(seed + 9, i) * TAU, r = (1 - u) * 0.95, q = px([p[0] + ra * r * Math.cos(t), p[1] + rb * r * Math.sin(t), p[2] + h * u]); c.fillStyle = col(mul(rgb, hash(seed + 11, i) < 0.5 ? 0.7 : 1.22), NZ); c.fillRect(q[0], q[1], lw(2.4), lw(1.8)); } });
      },
      // irregular squared stone
      stone(p, a, b, h, rgb, seed) {
        const j = i => (hash(seed, i) - 0.5) * 0.14, x0 = p[0], y0 = p[1], z = p[2];
        const t = [[x0 + a * j(1), y0 + b * j(2), z + h * (1 + j(3))], [x0 + a * (1 + j(4)), y0 + b * j(5), z + h * (1 + j(6))], [x0 + a * (1 + j(7)), y0 + b * (1 + j(8)), z + h * (1 + j(9))], [x0 + a * j(10), y0 + b * (1 + j(11)), z + h * (1 + j(12))]];
        G.face([[x0 + a, y0, z], [x0 + a, y0 + b, z], t[2], t[1]], mul(rgb, 0.96), NA); G.face([[x0, y0 + b, z], [x0 + a, y0 + b, z], t[2], t[3]], rgb, NB); G.face(t, mul(rgb, 1.04), NZ);
        G.soft(0.36, () => { G.line([t[3], t[2], t[1]], G.hi(.28, '255,246,226'), 1), G.line([[x0 + a, y0 + b, z], t[2]], 'rgba(30,24,20,.34)', 1); });
      },
      // a person: hip 0.42, shoulder 0.72, head 0.86 tiles, as the people of the works
      person(p, w, look) {
        const x = p[0], y = p[1], z = p[2] || 0, dir = w.dir ? (() => { const l = Math.hypot(w.dir[0], w.dir[1]) || 1; return [w.dir[0] / l, w.dir[1] / l]; })() : w.aim ? (() => { const d = [w.aim[0] - x, w.aim[1] - y], l = Math.hypot(d[0], d[1]) || 1; return [d[0] / l, d[1] / l]; })() : [0.7, 0.7];
        const walk = w.pose === 'walk', ph = (w.dist || 0) / 0.36 * Math.PI, sw = walk ? Math.sin(ph) : 0, bob = walk ? 0.012 * Math.abs(sw) : 0, work = ['saw', 'chop', 'hammer', 'push', 'shovel', 'plant', 'reach'].includes(w.pose), low = w.pose === 'plant' ? 0.16 : w.pose === 'shovel' || w.pose === 'saw' ? 0.06 : 0;
        const act = w.work || 0, lean = work ? 0.07 + 0.02 * Math.sin(act) : 0, hip = [x, y, z + 0.42 + bob - low * 0.6], sh = [x + dir[0] * lean, y + dir[1] * lean, z + 0.72 + bob - low];
        G.foot(x, y, 0.1, 0.1, 0.42);
        for (const side of [-1, 1]) { const f = [x - dir[1] * 0.055 * side + dir[0] * 0.11 * sw * side, y + dir[0] * 0.055 * side + dir[1] * 0.11 * sw * side, z + (walk && sw * side > 0 ? 0.03 * Math.abs(sw) : 0)]; G.line([hip, [(hip[0] + f[0]) / 2 + dir[0] * 0.04, (hip[1] + f[1]) / 2 + dir[1] * 0.04, (hip[2] + f[2]) / 2], f], col(look.legs, NB), 4.6); }
        G.line([hip, sh], col(look.shirt, NB), 8);
        let hands;
        if (w.aim && work) { const d = [w.aim[0] - sh[0], w.aim[1] - sh[1], w.aim[2] - sh[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, r = Math.min(0.32, l), t = [sh[0] + d[0] / l * r, sh[1] + d[1] / l * r, sh[2] + d[2] / l * r], m = 0.07 * Math.sin(act);
          if (w.pose === 'saw') hands = [[t[0] + dir[0] * m, t[1] + dir[1] * m, t[2]], [t[0] + dir[0] * m, t[1] + dir[1] * m, t[2] - 0.03]]; else if (w.pose === 'chop' || w.pose === 'hammer') { const k = Math.max(0, Math.sin(act)); hands = [[t[0], t[1], t[2] + 0.34 * k], [t[0], t[1], t[2] + 0.3 * k]]; } else hands = [[t[0] - dir[1] * 0.05, t[1] + dir[0] * 0.05, t[2] + m * 0.4], [t[0] + dir[1] * 0.05, t[1] - dir[0] * 0.05, t[2]]]; }
        else if (w.pose === 'signal') hands = [[sh[0] + 0.02, sh[1], sh[2] + 0.26 + 0.03 * Math.sin(act * 0.6)], [sh[0] - 0.06, sh[1] + 0.06, sh[2] - 0.3]];
        else hands = [-1, 1].map(side => [sh[0] - dir[1] * 0.1 * side - dir[0] * 0.1 * sw * side, sh[1] + dir[0] * 0.1 * side - dir[1] * 0.1 * sw * side, sh[2] - 0.3]);
        for (const h of hands) G.line([sh, h], col(mul(look.shirt, 0.88), NB), 3.4);
        const hq = px([sh[0], sh[1], sh[2] + 0.15]); c.fillStyle = col([208, 168, 138], null); c.beginPath(); c.arc(hq[0], hq[1], lw(4.4), 0, TAU); c.fill(); c.fillStyle = col(look.hat, NZ); c.beginPath(); c.ellipse(hq[0], hq[1] - 3 * s, lw(5.4), lw(3.4), 0, Math.PI, TAU); c.fill();
        if (w.pose === 'chop' || w.pose === 'hammer') { const h = hands[0], e = [h[0] + dir[0] * 0.16, h[1] + dir[1] * 0.16, h[2] + 0.04]; G.line([h, e], col([150, 112, 72], NB), 2.4); G.line([[e[0], e[1], e[2] + 0.04], [e[0], e[1], e[2] - 0.04]], col([92, 98, 106], NB), 5); }
        if (w.pose === 'shovel' || w.pose === 'push') { const h = hands[0], e = [h[0] + dir[0] * 0.14, h[1] + dir[1] * 0.14, Math.max(z + 0.04, h[2] - 0.34)]; G.line([h, e], col([150, 112, 72], NB), 2.4); G.line([e, [e[0] + dir[0] * 0.07, e[1] + dir[1] * 0.07, e[2]]], col([96, 102, 110], NB), 4.6); }
        return hands;
      },
      // draught horse facing +a; `dist`: distance walked (legs), `moving`
      horse(p, dist, moving, alpha) {
        const x = p[0], y = p[1], coat = [128, 88, 58], dark = [66, 46, 34], ph = dist / 0.5 * Math.PI, nod = moving ? 0.02 * Math.sin(ph * 2) : 0;
        G.foot(x, y, 0.42, 0.2, 0.3);
        for (const [a, b, o] of [[-0.3, -0.11, 0], [0.28, -0.11, Math.PI], [-0.3, 0.11, Math.PI], [0.28, 0.11, 0]]) { const sw = moving ? Math.sin(ph + o) : 0, foot = [x + a + 0.14 * sw, y + b, moving ? Math.max(0, Math.cos(ph + o)) * 0.07 : 0]; G.line([[x + a, y + b, 0.5], [x + a + 0.07 * sw + (a < 0 ? -0.04 : 0.02), y + b, 0.25], foot], col(b < 0 ? dark : mul(coat, 0.8), NB), 5); G.line([foot, [foot[0] + 0.03, foot[1], foot[2]]], col([40, 32, 28], NB), 6); }
        const body = []; for (const [a, r, z] of [[-0.38, 0.13, 0.6], [-0.18, 0.18, 0.61], [0.12, 0.17, 0.6], [0.34, 0.15, 0.63]]) for (const q of G.ring([x + a, y, z], r, 'a', 8)) body.push(px(q));
        G.hullFill(body, col(coat, NB)); G.line([[x - 0.3, y + 0.05, 0.77], [x + 0.22, y + 0.05, 0.76]], col(mul(coat, 1.22), NZ), 6);
        const neck = [x + 0.34, y, 0.68], head = [x + 0.55, y, 0.98 + nod]; G.line([neck, head], col(coat, NB), 10); G.line([head, [head[0] + 0.19, y, head[2] - 0.14]], col(mul(coat, 0.92), NB), 7.4);
        G.line([[head[0], y, head[2] + 0.02], [head[0] + 0.01, y, head[2] + 0.11]], col(dark, NB), 2.6); G.line([[x + 0.34, y - 0.02, 0.82], [head[0] - 0.03, y - 0.02, head[2] + 0.04]], col(dark, NB), 4);
        G.line([[x - 0.4, y, 0.68], [x - 0.5, y + 0.02, 0.36 + (moving ? 0.03 * Math.sin(ph) : 0)]], col(dark, NB), 5);
      },
    };
    return G;
  }
  const api = { pen, REGION, mul, mix, hash, clamp, lerp, TAU, NA, NB, NZ };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEIKit = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
