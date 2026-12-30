// Countryside on the right side: windmill, van, tractor, sheep, birds, ducks, scarecrow, mailbox.
(function (root) {
  'use strict';
  const A = root.EFLandArt = root.EFLandArt || {}, TAU = Math.PI * 2, V = [0.612, 0.612, 0.5], sin = Math.sin, cos = Math.cos, NZ = [0, 0, 1];
  // ---------------------------------------------------------------- small tools
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), mul = (a, k) => a.map(v => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const sm = q => { q = q < 0 ? 0 : q > 1 ? 1 : q; return q * q * (3 - 2 * q); }, seed = o => o.s === undefined ? 0.5 : o.s, pw = (K, n) => Math.max(1, n * K.sc);
  // frame of a turned (h) and pitched (p) body standing on (x,y,z): at(along, left, up) -> world point, dir() -> world direction
  const frame = (x, y, z, h, p) => { const C = cos(h), S = sin(h), c = cos(p || 0), s = sin(p || 0), dir = (a, b, d) => [C * c * a - S * b - C * s * d, S * c * a + C * b - S * s * d, s * a + c * d]; return { dir, at: (a, b, d) => { const q = dir(a, b, d); return [x + q[0], y + q[1], z + q[2]]; } }; };
  // shadows lie on the ground at height z, whatever level K uses for its own; the engine paints some things twice, the second time with an empty contact(): then without shadows
  const bare = K => { let hit = 0; K.contact(new Proxy({}, { get: () => () => { hit = 1; }, set: () => true }), 0, 0, 1, 1, 1); return !hit; };
  const contact = (c, K, x, y, z, rx, ry, a) => { if (bare(K)) return; const q = K.P([x, y, z]); c.fillStyle = 'rgba(6,12,20,' + (a * (1 - 0.65 * (K.dusk || 0))).toFixed(3) + ')'; c.beginPath(); c.ellipse(q[0], q[1], rx * 85 * K.sc, ry * 42 * K.sc, 0, 0, TAU); c.fill(); };
  const cast = (K, pts, z) => hull(pts.map(K.shPt || (p => p))).map(p => [p[0], p[1], z + 0.004]);
  const shadow = (c, K, pts, z, k) => { const a = (K.lightK ? K.lightK.shadowA : 0) * k; if (a > 0.02 && !bare(K)) K.poly(c, cast(K, pts.map(p => [p[0], p[1], p[2] - z]), z), 'rgba(8,16,30,' + a.toFixed(3) + ')'); };       // pts in world coordinates
  // axis-aligned box of a body from a0 to a1 along its heading, b to both sides
  const turned = (o, h, a0, a1, b, H) => { const C = cos(h), S = sin(h), x = [a0 * C, a1 * C], y = [a0 * S, a1 * S], u = Math.abs(S) * b, v = Math.abs(C) * b; return [o.x + Math.min(...x) - u, o.y + Math.min(...y) - v, o.x + Math.max(...x) + u, o.y + Math.max(...y) + v, H]; };
  const spot = (c, K, F, la, lb, a) => { for (const k of [1, 0.72]) K.poly(c, Array.from({ length: 16 }, (_, i) => F.at(la * k * cos(i / 16 * TAU), lb * k * sin(i / 16 * TAU), 0.003)), 'rgba(8,16,24,' + (a * (1 - 0.6 * (K.dusk || 0))).toFixed(3) + ')'); };       // contact shadow turned with the body
  const under = (c, K, pts, a) => { if (!bare(K)) K.poly(c, pts, 'rgba(10,14,20,' + a + ')'); };       // the dark ground below a vehicle
  const segs = (c, K, list, css, w) => { c.beginPath(); for (const l of list) l.forEach((p, i) => { const q = K.P(p); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.strokeStyle = css; c.lineWidth = w; c.stroke(); };
  const U = 84.853;       // px per tile across the line of sight: a ball of radius r is a circle of radius r*U*sc
  const balls = (c, K, list, css) => { c.beginPath(); for (const b of list) { const q = K.P(b), r = Math.max(0.6, b[3] * U * K.sc); c.moveTo(q[0] + r, q[1]); c.arc(q[0], q[1], r, 0, TAU); } c.fillStyle = css; c.fill(); };
  const rod = (c, K, list, r, css) => { const e = c.lineCap, q = c.lineJoin; c.lineCap = c.lineJoin = 'round'; segs(c, K, list, css, Math.max(1, 2 * r * U * K.sc)); c.lineCap = e; c.lineJoin = q; };       // round rods
  const hull = pts => { pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = l => { const h = []; for (const p of l) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (p[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (p[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return half(pts).concat(half(pts.reverse())); };
  const polys = (c, K, list, css) => { c.beginPath(); for (const l of list) { l.forEach((p, i) => { const q = K.P(p); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); } c.fillStyle = css; c.fill(); };       // several faces of one colour in one path
  const flat = (c, lists, css) => { c.beginPath(); for (const l of lists) { l.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); } c.fillStyle = css; c.fill(); };
  // skin over rings of points (convex): only faces towards the camera, each with its own normal, on an undercoat that closes the hairlines between them.
  // Rings go upwards; for a body lying along another axis `lying` is the colour of one undercoat for the whole body.
  const loft = (c, K, R, paint, lying) => { const coat = (pts, rgb) => flat(c, [hull(pts.map(K.P))], K.col(rgb, null)); if (lying) coat([].concat(...R), lying);
    for (let i = 0; i + 1 < R.length; i++) { const a = R[i], b = R[i + 1], m = a.length, mid = [0, 0, 0]; for (const p of a.concat(b)) for (let k = 0; k < 3; k++) mid[k] += p[k] / m / 2; if (!lying && m > 4) coat(a.concat(b), paint(i, 0));
      for (let j = 0; j < m; j++) { const j2 = (j + 1) % m, q = [a[j], a[j2], b[j2], b[j]]; let n = unit(cross(sub(q[2], q[0]), sub(q[3], q[1]))); if (dot(n, sub(mix(q[0], q[2], 0.5), mid)) < 0) n = mul(n, -1); if (dot(n, V) > 0.012) K.poly(c, q, K.col(paint(i, j), n)); } } };
  // point (u,v) on the skin between ring i and i+1, side j
  const onSkin = (R, i, j, u, v) => { const a = R[i], b = R[i + 1], k = (j + 1) % a.length; return mix(mix(a[j], a[k], u), mix(b[j], b[k], u), v); };
  const disc = (F, a, b, z, r, n, axis) => { const p = []; for (let i = 0; i < n; i++) { const c = r * cos(i / n * TAU), s = r * sin(i / n * TAU); p.push(axis === 'a' ? F.at(a, b + c, z + s) : axis === 'z' ? F.at(a + c, b + s, z) : F.at(a + c, b, z + s)); } return p; };
  // wheels [along, side, radius, width of the tyre]; the camera sees the side `see` (+1 left, -1 right). All wheels of one call share their paths
  const tyres = (c, K, F, list) => flat(c, list.map(([a, b, r, w]) => hull(disc(F, a, b - w / 2, r, r, 14).concat(disc(F, a, b + w / 2, r, r, 14)).map(K.P))), K.col([46, 46, 50], null));
  const rims = (c, K, F, list, see, rgb, dist, share, plain) => { const n = F.dir(0, see, 0), all = (k, m) => list.map(([a, b, r, w]) => disc(F, a, b + see * (w / 2 + 0.002), r, r * k, m)); if (!plain) polys(c, K, all(1, 16), K.col([58, 58, 62], n)); polys(c, K, all(share, 12), K.col(rgb, n)); if (plain || K.sc < 0.42) return;
    const l = []; for (const [a, b, r, w] of list) for (let i = 0; i < 3; i++) { const t = i * TAU / 6 - dist / r, x = cos(t) * r * share * 0.8, z = sin(t) * r * share * 0.8, q = b + see * (w / 2 + 0.002); l.push([F.at(a - x, q, r - z), F.at(a + x, q, r + z)]); } segs(c, K, l, K.col(mul(rgb, 0.62), n), pw(K, 1.3)); if (list[0][2] > 0.2) polys(c, K, all(share * 0.36, 8), K.col(mul(rgb, 0.8), n)); };
  const plan = (F, a0, a1, w, ch, z) => [[a1, -w + ch], [a1, w - ch], [a1 - ch, w], [a0 + ch, w], [a0, w - ch], [a0, -w + ch], [a0 + ch, -w], [a1 - ch, -w]].map(p => F.at(p[0], p[1], z));       // sides: 0 front, 2 left, 4 rear, 6 right
  const parked = o => !!o && (o.off === true || o.dist === undefined);       // a vehicle without `dist` (or with off:true) stands parked: its lamps stay dark
  const lampOn = (K, rgb, n, warm, o) => K.css(mix(K.lit(rgb, n), warm || [255, 232, 176], parked(o) ? 0 : K.dusk || 0));

  // ---------------------------------------------------------------- 1 windmill: stone foot, plaster tower, gallery, wooden cap; the sails turn in live()
  const M = { n: 12, r0: 0.86, r1: 0.5, top: 3.2, deck: 1.3, hub: 3.6, out: 0.9, R: 2.0 };
  const mr = z => M.r0 + (M.r1 - M.r0) * z / M.top, mdir = o => o.dir === undefined ? 0.6435 : o.dir;
  const MW = [[1, 0, 2.02], [3, 0, 2.38], [2, 0.02, 2.7], [0, 0, 0.62]];       // windows: side (30 degrees each), shift, height
  const onWall = (o, j, u, z) => { const w = j * TAU / M.n, r = mr(z) * cos(Math.PI / M.n); return [o.x + cos(w) * r - sin(w) * u, o.y + sin(w) * r + cos(w) * u, o.z + z]; };
  A.windmill = {
    box: o => [o.x - 0.98, o.y - 0.98, o.x + 0.98, o.y + 1.06, 5.65],       // foot, gallery and door step; up to the tip of a sail
    draw(c, o, K) {
      const { x, y, z } = o, s = seed(o), N = M.n, fine = K.sc > 0.3, stone = [168, 156, 138], plaster = o.rgb || mix([214, 202, 176], [210, 190, 158], s), wood = o.wood || [138, 96, 64], capC = o.cap || mix([142, 80, 56], [138, 94, 66], s), doorC = o.door || [[84, 114, 104], [150, 70, 52], [70, 96, 122]][s * 2.99 | 0], tilt = (M.r0 - M.r1) / M.top;
      const pt = (j, r, h) => [x + cos((j - 0.5) * TAU / N) * r, y + sin((j - 0.5) * TAU / N) * r, z + h], nj = j => unit([cos(j * TAU / N), sin(j * TAU / N), tilt]), SEE = [-1, 4, 0, 3, 1, 2];
      const ring = (r, h) => Array.from({ length: N }, (_, j) => pt(j, r, h)), band = (z0, z1, rgb, grow) => { const q = (j, h) => pt(j, mr(h) + (grow || 0), h), J = [-1, 0, 1, 2, 3, 4, 5]; K.poly(c, J.map(j => q(j, z0)).concat(J.map(j => q(j, z1)).reverse()), K.col(rgb, null)); for (const j of SEE) K.poly(c, [q(j, z0), q(j + 1, z0), q(j + 1, z1), q(j, z1)], K.col(rgb, nj(j))); };
      // shadow of tower and cap (the sails throw theirs in live)
      contact(c, K, x + 0.03, y + 0.03, z, 1.0, 1.0, 0.34); shadow(c, K, ring(M.r0, 0).concat(ring(M.r1 + 0.1, M.top), ring(0.3, 4)), z, 0.8);
      K.prism(c, K.circle(x, y, 0.93, N * 2), z, z + 0.05, [150, 144, 130]);
      // stone foot with single stones, plaster above
      band(0.03, 1.02, stone); band(0.03, 0.14, mul(stone, 0.78));
      if (fine) for (const j of SEE) { const tone = [[], [], []]; for (let r = 0; r < 6; r++) for (let k = 0; k < 3; k++) { const h = K.hash(j * 31 + r * 7 + k, 11 + (s * 50 | 0)); if (h < 0.3) continue; const zz = 0.06 + r * 0.16, W = mr(zz) * Math.tan(Math.PI / N) * 2, u0 = -W / 2 + W * (k + (r % 2 ? 0.05 : 0.3) * h) / 3, u1 = Math.min(W / 2, u0 + W * (0.24 + 0.08 * h)); tone[h * 47 % 3 | 0].push([onWall(o, j, u0, zz), onWall(o, j, u1, zz), onWall(o, j, u1, zz + 0.12), onWall(o, j, u0, zz + 0.12)]); } tone.forEach((l, i) => polys(c, K, l, K.col([[188, 172, 148], [148, 140, 128], [172, 152, 126]][i], nj(j)))); }
      // door with a stone step, frame and lamp; one window in the foot
      const door = 2, D = (u, h) => onWall(o, door, u, h), dn = nj(door);
      { const F = frame(x, y, z, door * TAU / N); K.prism(c, [F.at(0.8, -0.24, 0), F.at(1.04, -0.24, 0), F.at(1.04, 0.24, 0), F.at(0.8, 0.24, 0)], z, z + 0.07, [170, 162, 148]); }
      K.poly(c, [D(-0.2, 0.07), D(0.2, 0.07), D(0.2, 0.74), D(0.12, 0.85), D(-0.12, 0.85), D(-0.2, 0.74)], K.col([214, 200, 172], dn)); K.poly(c, [D(-0.15, 0.07), D(0.15, 0.07), D(0.15, 0.72), D(0.08, 0.8), D(-0.08, 0.8), D(-0.15, 0.72)], K.col(doorC, dn));
      if (fine) { segs(c, K, [[D(-0.05, 0.08), D(-0.05, 0.79)], [D(0.05, 0.08), D(0.05, 0.79)]], K.col(mul(doorC, 0.68), dn), pw(K, 1.2)); balls(c, K, [D(-0.1, 0.42).concat(0.016)], K.col([214, 178, 96], null)); }
      const window_ = ([j, u, h]) => { const n = nj(j), w = 0.085, q = (a, b) => onWall(o, j, u + a, h + b); K.poly(c, [q(-w - 0.035, -0.03), q(w + 0.035, -0.03), q(w + 0.035, 0.24), q(0.05, 0.31), q(-0.05, 0.31), q(-w - 0.035, 0.24)], K.col([204, 188, 158], n)); K.poly(c, [q(-w, 0), q(w, 0), q(w, 0.21), q(0.03, 0.265), q(-0.03, 0.265), q(-w, 0.21)], lampOn(K, [78, 104, 118], n, [255, 206, 120])); if (fine) segs(c, K, [[q(0, 0), q(0, 0.265)], [q(-w, 0.13), q(w, 0.13)]], K.col([238, 226, 200], n), pw(K, 1.4)); K.line(c, [q(-w - 0.05, -0.035), q(w + 0.05, -0.035)], K.col([170, 158, 138], NZ), pw(K, 2.6)); };
      window_(MW[3]);
      { const j = 3, n = nj(j), q = (u, h, d) => { const p = onWall(o, j, u, h); return [p[0] + n[0] * d, p[1] + n[1] * d, p[2]]; }; K.line(c, [q(-0.12, 0.76, 0), q(-0.12, 0.79, 0.1), q(-0.12, 0.72, 0.1)], K.col([52, 50, 52], null), pw(K, 2.2)); balls(c, K, [q(-0.12, 0.67, 0.1).concat(0.042)], K.col([58, 56, 58], null)); balls(c, K, [q(-0.12, 0.665, 0.1).concat(0.031)], lampOn(K, [216, 200, 150], null, [255, 222, 150])); }       // lantern beside the door
      band(0.99, 1.06, [178, 110, 82], 0.02);
      // under the gallery: shade on the wall and struts
      band(1.06, M.deck, mul(plaster, 0.74)); const gr = 0.98, dk = M.deck, front = j => cos(j * TAU / N) + sin(j * TAU / N) > 0;
      segs(c, K, SEE.map(j => [pt(j, mr(0.86), 0.86), pt(j, gr - 0.06, dk - 0.05)]), K.col(mul(wood, 0.8), null), pw(K, 4));
      K.prism(c, ring(gr, 0).map(p => [p[0], p[1]]), z + dk - 0.06, z + dk, mul(wood, 0.95), mix(wood, [196, 160, 116], 0.55));
      if (fine) segs(c, K, Array.from({ length: N * 2 }, (_, j) => [pt(j / 2 + 0.5, mr(dk), dk), pt(j / 2 + 0.5, gr * (j % 2 ? 0.966 : 1), dk)]), K.col(mul(wood, 0.8), NZ), pw(K, 1));
      const rail = f => { const l = []; for (let j = 0; j < N; j++) if (front(j) === f) { l.push([pt(j, gr - 0.03, dk), pt(j, gr - 0.03, dk + 0.24), pt(j + 1, gr - 0.03, dk + 0.24), pt(j + 1, gr - 0.03, dk)]); l.push([pt(j, gr - 0.03, dk + 0.12), pt(j + 1, gr - 0.03, dk + 0.12)]); } segs(c, K, l, K.col(f ? [218, 200, 162] : [190, 172, 138], f ? V : null), pw(K, 2.2)); };
      rail(false); band(dk, M.top, plaster); band(dk, dk + 0.12, mul(plaster, 0.84));
      if (fine) for (let i = 0; i < 9; i++) { const j = i % 4, h = 1.5 + 1.5 * K.hash(i, 5 + (s * 40 | 0)), u = (K.hash(i, 6) - 0.5) * 0.16, w = 0.03 + 0.04 * K.hash(i, 8); for (let k = 0; k < 2; k++) K.poly(c, [onWall(o, j, u - w + k * 0.03, h + k * 0.05), onWall(o, j, u + w + k * 0.02, h + k * 0.05), onWall(o, j, u + w + k * 0.02, h + 0.04 + k * 0.05), onWall(o, j, u - w + k * 0.03, h + 0.04 + k * 0.05)], K.col(k ? [198, 138, 108] : [184, 122, 94], nj(j))); }       // bricks showing through
      for (let i = 0; i < 3; i++) window_(MW[i]);
      band(M.top - 0.14, M.top, mul(plaster, 0.72)); band(M.top - 0.09, M.top + 0.02, [178, 110, 82], 0.035); rail(true);
      // wooden cap like an upturned boat, turned towards the wind, with shaft and finial
      const F = frame(x, y, z + M.top, mdir(o)), oval = (a, b, h, sh) => Array.from({ length: 16 }, (_, i) => F.at(a * cos((i + 0.5) / 16 * TAU) + (sh || 0), b * sin((i + 0.5) / 16 * TAU), h)), R = [oval(0.6, 0.58, 0), oval(0.68, 0.66, 0.03), oval(0.66, 0.63, 0.1), oval(0.62, 0.52, 0.36), oval(0.54, 0.34, 0.6), oval(0.44, 0.14, 0.76), oval(0.4, 0.04, 0.8)];
      loft(c, K, R, (i, j) => i < 2 ? mul(wood, 0.72) : mul(capC, 0.92 + 0.14 * K.hash(i * 17 + j, 3)));
      if (fine) for (let i = 2; i < 6; i++) { const l = []; for (let j = 0; j < 16; j++) { const n = F.dir(cos((j + 1) / 16 * TAU), sin((j + 1) / 16 * TAU), 0.6); if (dot(n, V) > 0.05) for (const v of [0.02, 0.52]) l.push([onSkin(R, i, j, 0, v), onSkin(R, i, j, 1, v)]); } segs(c, K, l, K.col(mul(capC, 0.66), null), pw(K, 1)); }
      K.line(c, [F.at(-0.3, 0, 0.78), F.at(-0.3, 0, 1.12)], K.col([96, 82, 62], null), pw(K, 2.6)); K.poly(c, [F.at(-0.3, 0, 1.1), F.at(-0.3, -0.24, 1.05), F.at(-0.3, 0, 0.98)], K.col([172, 66, 50], F.dir(1, 0, 0))); balls(c, K, [F.at(-0.3, 0, 1.13).concat(0.032)], K.col([200, 162, 82], NZ));
      rod(c, K, [[F.at(0.5, 0, 0.4), F.at(M.out - 0.03, 0, 0.4)]], 0.055, K.col([86, 66, 50], null));
      // sacks of flour and a millstone beside the door
      const sack = (a, b, h) => { const G = frame(x, y, z, door * TAU / N), q = G.at(a, b, 0.07); contact(c, K, q[0], q[1], z, 0.1, 0.1, 0.3); balls(c, K, [q.concat(h * 0.42), G.at(a, b, 0.14).concat(h * 0.38)], K.col([168, 142, 102], null)); balls(c, K, [G.at(a + 0.02, b - 0.02, 0.15).concat(h * 0.27)], K.col([176, 152, 114], NZ)); rod(c, K, [[G.at(a, b, 0.2), G.at(a, b, 0.24)]], 0.02, K.col([150, 126, 90], null)); };
      sack(0.9, -0.36, 0.25); sack(1.0, -0.42, 0.21); sack(0.93, 0.42, 0.22);
    },
    live(g, o, K, t) {
      const F = frame(o.x, o.y, o.z + M.hub, mdir(o)), n = F.dir(1, 0, 0), s = seed(o), wood = [118, 82, 56], base = t * 0.32 * (o.speed === undefined ? 1 : o.speed) + s * TAU + 0.35, cloth = o.cloth || [208, 198, 172], fine = K.sc > 0.3;
      const S = (w, r, q) => { const c = cos(w), k = sin(w), tw = q * (0.42 - 0.13 * r); return F.at(M.out + tw, c * r - k * q, k * r + c * q); };       // point on a sail: r along the arm, q across it, twisted like a real sail
      // the shadow of the sails wanders over the grass, never over the tower itself
      if (K.lightK && K.lightK.shadowA > 0.06) { const T = frame(o.x, o.y, o.z, mdir(o)), body = (r0, z0, r1, z1) => hull(disc(T, 0, 0, z0, r0, 12, 'z').concat(disc(T, 0, 0, z1, r1, 12, 'z')).map(K.P)); g.save();
        for (const h of [body(0.94, 0, 0.98, M.deck + 0.2), body(0.7, M.deck, 0.62, M.top + 0.2), body(0.68, M.top, 0.3, M.top + 0.8)]) { g.beginPath(); g.rect(-1e5, -1e5, 2e5, 2e5); h.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.clip('evenodd'); }
        g.beginPath(); for (let i = 0; i < 4; i++) { const w = base + i * TAU / 4; cast(K, [S(w, 0.4, 0.06), S(w, 1.98, 0.08), S(w, 1.98, -0.37), S(w, 0.42, -0.31)].map(p => [p[0], p[1], p[2] - o.z]), o.z).forEach((p, j) => { const q = K.P(p); j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); }
        const q = K.P([o.x, o.y, o.z]), R = 3.3 * 85 * K.sc, gr = g.createRadialGradient(0, 0, R * 0.62, 0, 0, R), a = K.lightK.shadowA * 0.5; gr.addColorStop(0, 'rgba(8,16,30,' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(8,16,30,0)'); g.translate(q[0], q[1]); g.scale(1, 0.5); g.fillStyle = gr; g.fill(); g.restore(); }       // fades before it could reach a neighbour, over which it would lie flat
      for (let i = 0; i < 4; i++) { const w = base + i * TAU / 4, nn = unit(sub(n, mul(F.dir(0, -sin(w), cos(w)), 0.25)));
        K.poly(g, [S(w, 0.44, -0.03), S(w, 1.96, -0.03), S(w, 1.96, -0.37), S(w, 0.44, -0.31)], K.col(cloth, nn)); K.poly(g, [S(w, 1.68, -0.03), S(w, 1.84, -0.03), S(w, 1.84, -0.365), S(w, 1.68, -0.36)], K.col(o.stripe || [172, 82, 60], nn));
        const l = [[S(w, 0.42, -0.31), S(w, 1.98, -0.37)], [S(w, 0.42, -0.16), S(w, 1.98, -0.19)]], m = fine ? 9 : 4; for (let k = 0; k <= m; k++) { const r = 0.42 + 1.56 * k / m; l.push([S(w, r, 0), S(w, r, -0.31 - 0.06 * k / m)]); } segs(g, K, l, K.col(wood, nn), pw(K, 1.5));
        K.poly(g, [S(w, 0.5, 0), S(w, 1.98, 0), S(w, 1.98, 0.08), S(w, 0.5, 0.08)], K.col([150, 108, 72], nn)); }
      segs(g, K, [[S(base, -2, 0), S(base, 2, 0)], [S(base + TAU / 4, -2, 0), S(base + TAU / 4, 2, 0)]], K.col(mul(wood, 0.8), null), pw(K, 5.5));
      K.poly(g, disc(F, M.out + 0.04, 0, 0, 0.13, 10, 'a'), K.col([92, 70, 54], n)); K.poly(g, disc(F, M.out + 0.08, 0, 0, 0.065, 8, 'a'), K.col([206, 164, 84], n));
    },
    lights(o) { const l = MW.map(([j, u, h]) => { const w = j * TAU / M.n, p = onWall(o, j, u, h + 0.13); return [[p[0] + cos(w) * 0.04, p[1] + sin(w) * 0.04, p[2]], 0.5, '#ffc878', 0.36]; }); { const p = onWall(o, 3, -0.12, 0.665); l.push([[p[0], p[1] + 0.1, p[2]], 0.9, '#ffbe6a', 0.5]); } return l; }
  };

  // ---------------------------------------------------------------- 2 van: snub-nosed delivery van, any heading and pitch; all faces culled by their normal
  A.van = {
    box: o => turned(o, o.h || 0, -0.77, 0.78, 0.32, 0.78),
    live(g, o, K, t) {
      const F = frame(o.x, o.y, o.z, o.h || 0, o.pitch), red = o.rgb || [172, 54, 42], cream = o.roof || [178, 168, 144], glass = [66, 90, 106], f = dot(F.dir(1, 0, 0), V), l = dot(F.dir(0, 1, 0), V), fine = K.sc > 0.42, r = 0.135, wa = 0.46;
      const R = [plan(F, -0.72, 0.74, 0.3, 0.06, 0.12), plan(F, -0.745, 0.75, 0.31, 0.08, 0.43), plan(F, -0.735, 0.62, 0.285, 0.08, 0.66), plan(F, -0.67, 0.54, 0.23, 0.08, 0.74), plan(F, -0.52, 0.4, 0.12, 0.05, 0.775)];
      shadow(g, K, R[0].concat(R[2], R[3]), o.z, 0.75); under(g, K, plan(F, -0.7, 0.72, 0.31, 0.1, 0.004), 0.5); beam(g, K, o, F, 0.72);
      tyres(g, K, F, [[wa, 0.24, r, 0.12], [wa, -0.24, r, 0.12], [-wa, 0.24, r, 0.12], [-wa, -0.24, r, 0.12]]);
      loft(g, K, R.slice(0, 3), () => red, red); loft(g, K, R.slice(2), () => cream, cream); K.poly(g, R[4], K.col(cream, F.dir(0, 0, 1)));
      const quad = (i, j, u0, u1, v0, v1, rgb, lean) => { const P = (u, v) => onSkin(R, i, j, u, v), n = F.dir(j === 0 ? 1 : j === 4 ? -1 : 0, j === 2 ? 1 : j === 6 ? -1 : 0, 0.1); K.poly(g, [P(u0, v0), P(u1, v0), P(u1 + (lean && lean[1] || 0), v1), P(u0 + (lean && lean[0] || 0), v1)], typeof rgb === 'string' ? rgb : K.col(rgb, unit(n))); };
      // the long side the camera sees: arches, wheels, door, window, sign
      if (Math.abs(l) > 0.02) { const e = l > 0 ? 1 : -1, j = e > 0 ? 2 : 6, U_ = u => e > 0 ? u : 1 - u, n = F.dir(0, e, 0), side = (i, u0, u1, v0, v1, rgb) => quad(i, j, U_(u0), U_(u1), v0, v1, rgb);
        side(1, 0.03, 0.24, 0.12, 0.86, glass); if (fine && f < 0.02) side(1, 0.05, 0.12, 0.12, 0.86, mix(glass, [200, 220, 226], 0.35));
        const strip = [0, 1].map(v => onSkin(R, 0, j, v, 0.88)).concat([1, 0].map(v => onSkin(R, 0, j, v, 1))), round = seed(o) <= 0.5; if (e > 0) strip.reverse(); polys(g, K, [strip, round ? disc(F, -0.2, 0.312 * e, 0.42, 0.125, 16) : [[0.42, 0.12], [0.9, 0.12], [0.9, 0.8], [0.42, 0.8]].map(q => onSkin(R, 1, j, U_(q[0]), q[1]))], K.col(cream, n)); if (fine) segs(g, K, [[onSkin(R, 0, j, U_(0.27), 0.1), onSkin(R, 0, j, U_(0.27), 1), onSkin(R, 1, j, U_(0.27), 0.95)], [onSkin(R, 0, j, U_(0.2), 0.72), onSkin(R, 0, j, U_(0.25), 0.72)]], K.col(mul(red, 0.6), n), pw(K, 1.2));
        if (round) K.poly(g, disc(F, -0.2, 0.313 * e, 0.42, 0.08, 16), K.col(mul(red, 0.9), n)); else { segs(g, K, [[0.48, 0.84, 0.58], [0.54, 0.78, 0.32]].map(q => [onSkin(R, 1, j, U_(q[0]), q[2]), onSkin(R, 1, j, U_(q[1]), q[2])]), K.col(red, n), pw(K, 4)); }
        polys(g, K, [wa, -wa].map(a => disc(F, a, 0.306 * e, r, 0.172, 18).slice(0, 10)), K.col([44, 36, 36], n)); rims(g, K, F, [[wa, 0.24 * e, r, 0.124], [-wa, 0.24 * e, r, 0.124]], e, [196, 188, 168], o.dist || 0, 0.6); }
      if (f > 0.02) { const n = F.dir(1, 0, 0);       // nose: wrap-round windscreen, grille, lamps, bumper
        quad(1, 0, 0.03, 0.97, 0.1, 0.9, glass); polys(g, K, [[1, 0.12, 0.9], [7, 0.1, 0.88]].filter(q => dot(F.dir(1, q[0] < 4 ? 1 : -1, 0), V) > 0).map(([j, a, b]) => [onSkin(R, 1, j, a, 0.1), onSkin(R, 1, j, b, 0.1), onSkin(R, 1, j, b, 0.88), onSkin(R, 1, j, a, 0.88)]), K.col(mul(glass, 1.05), n)); if (fine) quad(1, 0, 0.12, 0.3, 0.12, 0.88, mix(glass, [200, 220, 226], 0.35), [0.1, 0.1]);
        quad(0, 0, 0.3, 0.7, 0.3, 0.62, cream); if (fine) segs(g, K, [0.38, 0.46, 0.54].map(v => [onSkin(R, 0, 0, 0.34, v), onSkin(R, 0, 0, 0.66, v)]), K.col([90, 60, 52], n), pw(K, 1.6));
        for (const k of [0, 1]) polys(g, K, [-0.165, 0.165].map(b => disc(F, 0.752, b, 0.31, k ? 0.04 : 0.056, 12, 'a')), k ? lampOn(K, [236, 230, 204], n, 0, o) : K.col(cream, n));
        segs(g, K, [[F.at(0.68, -0.31, 0.16), F.at(0.77, -0.25, 0.16), F.at(0.77, 0.25, 0.16), F.at(0.68, 0.31, 0.16)]], K.col([186, 184, 176], n), pw(K, 4)); }
      if (f < -0.02) { const n = F.dir(-1, 0, 0);       // back: two doors with windows, red lamps, plate, bumper
        polys(g, K, [0.08, 0.54].map(u => [onSkin(R, 1, 4, u, 0.2), onSkin(R, 1, 4, u + 0.38, 0.2), onSkin(R, 1, 4, u + 0.38, 0.84), onSkin(R, 1, 4, u, 0.84)]), K.col(glass, n)); segs(g, K, [[onSkin(R, 0, 4, 0.5, 0.12), onSkin(R, 0, 4, 0.5, 1), onSkin(R, 1, 4, 0.5, 0.92)]], K.col(mul(red, 0.58), n), pw(K, 1.4)); quad(0, 4, 0.36, 0.64, 0.22, 0.36, cream);
        polys(g, K, [0.02, 0.86].map(u => [onSkin(R, 0, 4, u, 0.45), onSkin(R, 0, 4, u + 0.12, 0.45), onSkin(R, 0, 4, u + 0.12, 0.78), onSkin(R, 0, 4, u, 0.78)]), lampOn(K, [112, 24, 26], n, [255, 92, 66], o));
        segs(g, K, [[F.at(-0.68, -0.31, 0.16), F.at(-0.76, -0.25, 0.16), F.at(-0.76, 0.25, 0.16), F.at(-0.68, 0.31, 0.16)]], K.col([186, 184, 176], n), pw(K, 4)); }
    },
    lights: o => carLights(o, 0.78, 0.165, 0.31, -0.76, 0.22, 0.31)
  };
  // head and tail lamps of a turned vehicle, as strong as the camera can see them, and a faint pool of light far enough ahead not to shine through the body
  function carLights(o, a, b, z, ra, rb, rz) { if (parked(o)) return []; const F = frame(o.x, o.y, o.z, o.h || 0, o.pitch), f = dot(F.dir(1, 0, 0), V), l = [[F.at(a + 0.75 + (f < 0 ? -1.2 * f : 0), 0, 0.02), 1.1, '#ffd890', 0.1]], q = v => sm((v + 0.06) / 0.3); for (const e of [-1, 1]) { if (q(f) > 0) l.push([F.at(a, b * e, z), 0.34, '#ffe2a0', 0.55 * q(f)]); if (q(-f) > 0) l.push([F.at(ra, rb * e, rz), 0.24, '#ff4a30', 0.6 * q(-f)]); } return l; }
  // light of the head lamps on the road: a soft long oval in the ground plane, painted before the body
  function beam(g, K, o, F, a) { const d = K.dusk || 0; if (d < 0.15 || parked(o)) return; const m = a + 0.95, p = K.P(F.at(m, 0, 0.01)), u = K.P(F.at(m + 1.05, 0, 0.01)), v = K.P(F.at(m, 0.52, 0.01)), al = k => 'rgba(255,220,150,' + (k * d).toFixed(3) + ')'; g.save(); g.transform(u[0] - p[0], u[1] - p[1], v[0] - p[0], v[1] - p[1], p[0], p[1]); const gr = g.createRadialGradient(-0.62, 0, 0, 0, 0, 1); gr.addColorStop(0, al(0.36)); gr.addColorStop(0.45, al(0.17)); gr.addColorStop(1, al(0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); }

  // ---------------------------------------------------------------- 3 tractor: far wheels, body (hood and cab in order), near wheels; hay trailer before or behind
  const box3 = (g, K, F, a0, a1, b0, b1, z0, z1, rgb, top) => { const q = z => [F.at(a1, b0, z), F.at(a1, b1, z), F.at(a0, b1, z), F.at(a0, b0, z)]; loft(g, K, [q(z0), q(z1)], () => rgb); K.poly(g, q(z1), K.col(top || rgb, F.dir(0, 0, 1))); };
  function hayTrailer(g, o, K, G) {
    const f = dot(G.dir(1, 0, 0), V) > 0, e = dot(G.dir(0, 1, 0), V) > 0 ? 1 : -1, wood = [130, 92, 62], hay = o.hay || mix([184, 148, 78], [168, 146, 88], seed(o)), ring = (a, b, z) => Array.from({ length: 8 }, (_, i) => { const c = cos((i + 0.5) / 8 * TAU), s = sin((i + 0.5) / 8 * TAU); return G.at(-0.8 + a * Math.sign(c) * Math.pow(Math.abs(c), 0.6), b * Math.sign(s) * Math.pow(Math.abs(s), 0.6), z); });
    shadow(g, K, [G.at(-1.3, -0.3, 0), G.at(-1.3, 0.3, 0), G.at(-0.28, 0.3, 0), G.at(-0.28, -0.3, 0), G.at(-1.2, -0.28, 0.66), G.at(-1.2, 0.28, 0.66), G.at(-0.4, 0.28, 0.66), G.at(-0.4, -0.28, 0.66)], o.z, 0.75); under(g, K, plan(G, -1.28, -0.32, 0.28, 0.1, 0.004), 0.42);
    tyres(g, K, G, [[-0.8, 0.25, 0.15, 0.1], [-0.8, -0.25, 0.15, 0.1]]); rims(g, K, G, [[-0.8, 0.25 * e, 0.15, 0.1]], e, o.rim || [200, 156, 66], o.dist || 0, 0.56); K.line(g, [G.at(0, 0, 0.26), G.at(-0.34, 0, 0.3)], K.col([70, 66, 64], null), pw(K, 4));
    box3(g, K, G, -1.32, -0.28, -0.3, 0.3, 0.29, 0.36, wood, mul(wood, 1.1));
    const rack = a => segs(g, K, [[G.at(a, -0.27, 0.36), G.at(a, -0.27, 0.66)], [G.at(a, 0, 0.36), G.at(a, 0, 0.66)], [G.at(a, 0.27, 0.36), G.at(a, 0.27, 0.66)], [G.at(a, -0.29, 0.52), G.at(a, 0.29, 0.52)], [G.at(a, -0.29, 0.63), G.at(a, 0.29, 0.63)]], K.col(mul(wood, 0.9), null), pw(K, 2.6));
    rack(f ? -1.3 : -0.3); const R = [ring(0.47, 0.27, 0.36), ring(0.5, 0.33, 0.5), ring(0.42, 0.26, 0.65), ring(0.24, 0.12, 0.73)]; loft(g, K, R, (i, j) => mul(hay, 0.9 + 0.16 * K.hash(i * 11 + j, 21)), hay); K.poly(g, R[3], K.col(hay, NZ));
    if (K.sc > 0.42) { const l = []; for (let i = 0; i < 22; i++) { const u = (K.hash(i, 31) - 0.5) * 0.8, b = (K.hash(i, 32) * 0.36 - 0.03) * e, z = 0.7 - 0.9 * Math.abs(b) * Math.abs(b) / 0.33 - 0.25 * u * u, d = (K.hash(i, 33) - 0.5) * 0.08; l.push([G.at(-0.8 + u, b, z), G.at(-0.8 + u + 0.05, b + d, z - 0.02)]); } segs(g, K, l, K.col([216, 184, 112], null), pw(K, 1.2)); }
    rack(f ? -0.3 : -1.3);
  }
  A.tractor = {
    box: o => { const h = o.h || 0, q = turned(o, h, -0.63, 0.64, 0.39, 1); if (o.trailer) { const p = turned({ x: o.x - 0.48 * cos(h), y: o.y - 0.48 * sin(h) }, o.th === undefined ? h : o.th, -1.35, 0, 0.32, 1); for (let i = 0; i < 4; i++) q[i] = i < 2 ? Math.min(q[i], p[i]) : Math.max(q[i], p[i]); } return q; },
    live(g, o, K, t) {
      const F = frame(o.x, o.y, o.z, o.h || 0, o.pitch), green = o.rgb || [66, 112, 62], yellow = o.rim || [200, 156, 66], cream = o.roof || [178, 168, 144], dark = [62, 64, 66], f = dot(F.dir(1, 0, 0), V), e = dot(F.dir(0, 1, 0), V) >= 0 ? 1 : -1, dist = o.dist || 0, fine = K.sc > 0.42, driver = !parked(o) || !(K.dusk > 0.5);       // a parked tractor stands without its driver at night
      const hitch = F.at(-0.48, 0, 0), G = frame(hitch[0], hitch[1], hitch[2], o.th === undefined ? o.h || 0 : o.th, o.pitch), tr = () => o.trailer && hayTrailer(g, o, K, G), RA = -0.27, RR = 0.29, FA = 0.4, FR = 0.16;
      if (f >= 0) tr();
      shadow(g, K, [F.at(-0.5, -0.36, 0), F.at(-0.5, 0.36, 0), F.at(0.6, 0.25, 0), F.at(0.6, -0.25, 0), F.at(0.58, 0.14, 0.53), F.at(0.58, -0.14, 0.53), F.at(0.06, 0.24, 0.96), F.at(0.06, -0.24, 0.96), F.at(-0.46, 0.24, 0.96), F.at(-0.46, -0.24, 0.96)], o.z, 0.75); under(g, K, plan(F, -0.5, 0.52, 0.3, 0.1, 0.004), 0.45); beam(g, K, o, F, 0.6);
      const fender = b => { const q = i => { const w = (0.03 + 0.2025 * i) * Math.PI; return [0.19, 0.385].map(d => F.at(RA + cos(w) * 0.325, b * d, RR + sin(w) * 0.325)); }, l = []; for (let i = 0; i < 4; i++) { const w = (0.03 + 0.2025 * (i + 0.5)) * Math.PI, n = F.dir(cos(w), 0, sin(w)), a = q(i), d = q(i + 1); if (dot(n, V) > 0) l.push([[a[0], a[1], d[1], d[0]], K.col(green, n)]); } segs(g, K, l.map(m => m[0].concat([m[0][0]])), K.col(green, null), 0.8); for (const m of l) K.poly(g, ...m); };       // the lines close the gaps between the plates
      const lugs = b => { if (!fine) return; const l = []; for (let i = 0; i < 14; i++) { const w = i / 14 * TAU - dist / RR, p = k => F.at(RA + cos(w) * k * RR, 0.29 * b + 0.078 * e, RR + sin(w) * k * RR); l.push([p(0.8), p(0.98)]); } segs(g, K, l, K.col([32, 32, 36], null), pw(K, 2)); };
      const wheels = b => { const rear = [RA, 0.29 * b, RR, 0.15], fore = [FA, 0.21 * b, FR, 0.09]; for (const l of f > -0.64 ? [[rear, fore]] : [[fore], [rear]]) { tyres(g, K, F, l); rims(g, K, F, l, e, yellow, dist, 0.6, b !== e); if (l.includes(rear)) { if (b === e) lugs(b); fender(b); } } };       // only from behind a rear wheel covers the front one
      const hood = () => { const R = [plan(F, -0.04, 0.58, 0.12, 0.03, 0.18), plan(F, -0.04, 0.6, 0.145, 0.03, 0.31), plan(F, -0.04, 0.61, 0.145, 0.04, 0.46), plan(F, -0.04, 0.56, 0.1, 0.04, 0.53)]; loft(g, K, R, i => i ? green : dark, green); K.poly(g, R[3], K.col(green, NZ));
        if (fine) { const j = e > 0 ? 2 : 6, U_ = u => e > 0 ? u : 1 - u; segs(g, K, [0.35, 0.5, 0.65].map(v => [onSkin(R, 1, j, U_(0.25), v), onSkin(R, 1, j, U_(0.62), v)]), K.col(mul(green, 0.55), null), pw(K, 1.8)); }
        if (f > 0.02) { const n = F.dir(1, 0, 0); K.poly(g, [onSkin(R, 1, 0, 0.18, 0.05), onSkin(R, 1, 0, 0.82, 0.05), onSkin(R, 1, 0, 0.82, 0.92), onSkin(R, 1, 0, 0.18, 0.92)], K.col(dark, n)); polys(g, K, [-0.095, 0.095].map(b => disc(F, 0.625, b, 0.42, 0.036, 10, 'a')), lampOn(K, [236, 230, 204], n, 0, o)); }
        rod(g, K, [[F.at(0.34, -0.05, 0.52), F.at(0.34, -0.05, 0.78)]], 0.02, K.col(dark, null)); rod(g, K, [[F.at(0.34, -0.05, 0.6), F.at(0.34, -0.05, 0.7)]], 0.032, K.col([120, 118, 114], null)); };
      const post = (a, b) => [F.at(a, b, 0.4), F.at(a, b, 0.92)], pc = K.col(mul(green, 0.72), null);
      const cab = () => { box3(g, K, F, -0.44, -0.04, -0.19, 0.19, 0.22, 0.42, mul(green, 0.9), dark); const far = [], near = []; for (const a of [-0.03, -0.42]) for (const b of [-0.18, 0.18]) (dot(F.dir(a + 0.22, b, 0), V) < 0 ? far : near).push(post(a, b)); segs(g, K, far, pc, pw(K, 2.6));
        const torso = () => rod(g, K, [[F.at(-0.27, 0, 0.47), F.at(-0.25, 0, 0.62)]], 0.075, K.col(o.shirt || [72, 96, 132], null)), wheel = arms => { K.line(g, disc(F, -0.08, 0, 0.55, 0.06, 8, 'a'), K.col([40, 40, 44], null), pw(K, 1.8), true); if (arms !== false) rod(g, K, [[F.at(-0.23, -0.08, 0.6), F.at(-0.1, -0.05, 0.55)], [F.at(-0.23, 0.08, 0.6), F.at(-0.1, 0.05, 0.55)]], 0.02, K.col([186, 148, 120], null)); };
        if (driver) { if (f >= 0) { torso(); wheel(); } else { wheel(); torso(); }
        balls(g, K, [F.at(-0.24, 0, 0.73).concat(0.055)], K.col([186, 148, 120], null)); K.poly(g, disc(F, -0.24, 0, 0.77, 0.1, 10, 'z'), K.col([178, 148, 88], NZ)); } else { rod(g, K, [[F.at(-0.36, -0.07, 0.56), F.at(-0.36, 0.07, 0.56)], [F.at(-0.28, -0.07, 0.45), F.at(-0.28, 0.07, 0.45)]], 0.045, K.col([104, 78, 60], null)); wheel(false); }
        segs(g, K, near, pc, pw(K, 2.6)); const R = [plan(F, -0.48, 0.05, 0.225, 0.03, 0.91), plan(F, -0.46, 0.03, 0.2, 0.03, 0.965)]; loft(g, K, R, () => cream, cream); K.poly(g, R[1], K.col(cream, NZ)); };
      wheels(-e); if (f >= 0) { cab(); hood(); } else { hood(); cab(); } wheels(e);
      if (f < -0.02) polys(g, K, [-0.29, 0.29].map(b => disc(F, -0.575, b, 0.42, 0.03, 8, 'a')), lampOn(K, [150, 36, 32], F.dir(-1, 0, 0), [255, 92, 66], o));
      if (f < 0) tr();
    },
    lights: o => carLights(o, 0.63, 0.095, 0.42, -0.59, 0.29, 0.42)
  };

  // ---------------------------------------------------------------- animals: grazing, now and then the head comes up
  // box of an animal: from the tail to the lowered head
  const beast = (o, k, a0, a1, b, h) => turned(o, o.h === undefined ? seed(o) * TAU : o.h, a0 * k, a1 * k, b * k, h * k);
  const headUp = (t, s) => sm((sin(t * 0.42 + s * 43) - 0.45) * 3.2);
  // 4 sheep: woolly body from puffs, dark face and legs
  A.sheep = {
    box: o => beast(o, (o.k || 1) * (0.88 + 0.26 * seed(o)), -0.24, 0.29, 0.15, 0.4),
    live(g, o, K, t) {
      const s = seed(o), k = (o.k || 1) * (0.88 + 0.26 * s), F = frame(o.x, o.y, o.z, o.h === undefined ? s * TAU : o.h), at = (a, b, z) => F.at(a * k, b * k, z * k), B = (a, b, z, r) => at(a, b, z).concat(r * k), up = headUp(t, s), wool = o.rgb || (s > 0.93 ? [118, 102, 92] : mix([198, 194, 184], [192, 182, 162], s)), skin = s > 0.35 && s < 0.55 ? [118, 92, 74] : [78, 70, 68], front = dot(F.dir(1, 0, 0), V) > 0;
      spot(g, K, F, 0.24 * k, 0.15 * k, 0.24);
      rod(g, K, [[at(0.1, 0.055, 0.15), at(0.1, 0.055, 0.015)], [at(0.11, -0.055, 0.15), at(0.11, -0.055, 0.015)], [at(-0.1, 0.055, 0.15), at(-0.11, 0.055, 0.015)], [at(-0.1, -0.055, 0.15), at(-0.1, -0.055, 0.015)]], 0.016 * k, K.col(mul(skin, 0.8), null));
      const nod = (1 - up) * 0.012 * sin(t * 3.1 + s * 20), sway = 0.02 * sin(t * 0.7 + s * 9), hx = 0.215 + 0.015 * up, hz = 0.07 + 0.235 * up + nod;
      const head = () => { const c = K.col(skin, null); rod(g, K, [[at(0.12, 0, 0.21), at(hx - 0.045, sway * 0.6, hz + 0.06)]], 0.062 * k, K.col(mul(wool, 0.84), null)); balls(g, K, [B(hx - 0.022, sway, hz + 0.075, 0.042)], K.col(mul(wool, 0.96), null)); rod(g, K, [[at(hx - 0.01, sway - 0.074, hz + 0.044), at(hx - 0.01, sway + 0.074, hz + 0.044)]], 0.016 * k, K.col(mul(skin, 0.86), null)); rod(g, K, [[at(hx, sway, hz + 0.038), at(hx + 0.024, sway, hz + 0.002)]], 0.04 * k, c); rod(g, K, [[at(hx + 0.034, sway - 0.01, hz - 0.018), at(hx + 0.034, sway + 0.01, hz - 0.018)]], 0.026 * k, K.col(mul(skin, 0.8), null)); };
      if (!front) head();
      const P = [[-0.12, 0, 0.21, 0.085], [-0.06, 0.05, 0.19, 0.09], [-0.06, -0.05, 0.19, 0.09], [0.03, 0.055, 0.19, 0.09], [0.03, -0.055, 0.19, 0.09], [0.1, 0.02, 0.2, 0.085], [0.1, -0.02, 0.2, 0.085], [-0.02, 0, 0.23, 0.095]];
      balls(g, K, P.map(p => B(...p)), K.col(mul(wool, 0.84), K.NY)); balls(g, K, P.map(p => B(p[0] + 0.006, p[1] * 0.8 - 0.006, p[2] + 0.035, p[3] * 0.76)), K.col(wool, null)); balls(g, K, [B(-0.07, 0, 0.275, 0.05), B(0.0, 0.01, 0.285, 0.052), B(0.06, -0.01, 0.275, 0.045)], K.col(mul(wool, 0.93), NZ));
      balls(g, K, [B(-0.205, 0, 0.21, 0.028)], K.col(mul(wool, front ? 0.86 : 0.98), null)); if (front) head();
    }
  };

  // ---------------------------------------------------------------- 5 birds: loose flock on a wide circle, wings beat and glide
  A.birds = {
    box: o => { const r = (o.r || 4) + 1; return [o.x - r, o.y - r, o.x + r, o.y + r, 5]; },
    live(g, o, K, t) {
      const s = seed(o), n = o.n || 6, r0 = o.r || 4, rgb = o.rgb || [198, 200, 198], sz = o.k || 1;
      for (let i = 0; i < n; i++) { const h1 = K.hash(i, 51 + (s * 90 | 0)), h2 = K.hash(i, 52), h3 = K.hash(i, 53), w = t * 0.62 / r0 + s * TAU - (i * 0.5 + 0.4 * h1) / r0, r = r0 + (h2 - 0.5) * 1.1 + 0.2 * sin(t * 0.3 + i), x = o.x + cos(w) * r, y = o.y + sin(w) * r, z = o.z + 3.5 + 0.7 * (h3 - 0.5) + 0.12 * sin(t * 0.8 + i * 2), F = frame(x, y, z, w + Math.PI / 2), at = (a, b, d) => F.at(a * sz, b * sz, d * sz);
        const beat = sm(0.5 + 1.2 * sin(t * 0.7 + i * 1.9)), fl = 0.15 + (0.75 * sin(t * 8.5 + i * 1.3)) * (0.25 + 0.75 * beat), z1 = 0.11 * sin(fl), z2 = z1 + 0.1 * sin(fl * 0.4 - 0.15), l1 = 0.11 * cos(fl), l2 = l1 + 0.1;
        for (const e of [-1, 1]) { const m = unit(F.dir(0, -e * sin(fl), cos(fl))); K.poly(g, [at(0.05, 0.015 * e, 0), at(0.06, l1 * e, z1), at(-0.02, l2 * e, z2), at(-0.035, l1 * e, z1), at(-0.045, 0.015 * e, 0)], K.col(mix(rgb, [150, 154, 160], 0.25), m)); }
        rod(g, K, [[at(0.075, 0, 0.005), at(-0.085, 0, 0)]], 0.017 * sz, K.col(rgb, null)); }
    }
  };


  // ---------------------------------------------------------------- 8 duck: two or three swim one behind the other on a small closed curve
  A.duck = {
    box: o => { const r = o.r || 0.5, k = 0.17 * (o.k || 1); return [o.x - r * 1.03 - k, o.y - r * 0.62 - k, o.x + r * 1.03 + k, o.y + r * 0.62 + k, 0.18 * (o.k || 1)]; },
    live(g, o, K, t) {
      const s = seed(o), n = o.n || (s > 0.5 ? 3 : 2), L = o.r || 0.5, pos = w => [o.x + cos(w) * L + 0.12 * L * sin(2 * w), o.y + sin(w) * L * 0.62], list = [];
      for (let i = 0; i < n; i++) { const w = t * 0.13 / L + s * TAU - i * 0.85 * (o.k || 1) / (L / 0.5), p = pos(w), q = pos(w + 0.05); list.push([p[0] + p[1], i, p, Math.atan2(q[1] - p[1], q[0] - p[0])]); }
      for (const [, i, p, h] of list.sort((a, b) => a[0] - b[0])) { const F = frame(p[0], p[1], o.z + 0.004 * sin(t * 2 + i), h), male = i === 0, body = male ? [168, 162, 150] : [140, 106, 74], front = dot(F.dir(1, 0, 0), V) > 0, k = (i > 1 ? 0.85 : 1) * (o.k || 1), at = (a, b, z) => F.at(a * k, b * k, z * k);
        segs(g, K, [[at(-0.34, 0.14, 0), at(0.09, 0, 0), at(-0.34, -0.14, 0)]], K.css(K.dim([226, 240, 244]), 0.4), pw(K, 1.3)); K.poly(g, disc(F, -0.01, 0, 0, 0.12 * k, 12, 'z'), 'rgba(16,40,54,.3)');
        const head = () => { rod(g, K, [[at(0.07, 0, 0.06), at(0.085, 0, 0.12)]], 0.021 * k, K.col(male ? [200, 196, 186] : mul(body, 0.95), null)); rod(g, K, [[at(0.1, 0, 0.127), at(0.145, 0, 0.118)]], 0.012 * k, K.col([204, 148, 58], null)); balls(g, K, [at(0.09, 0, 0.135).concat(0.032 * k)], K.col(male ? [44, 104, 78] : mul(body, 0.85), null)); };
        if (!front) head(); rod(g, K, [[at(-0.075, 0, 0.045), at(0.05, 0, 0.04)]], 0.05 * k, K.col(mul(body, 0.86), null)); rod(g, K, [[at(-0.1, 0, 0.06), at(-0.14, 0, 0.09)]], 0.018 * k, K.col(male ? [60, 56, 58] : mul(body, 0.8), null)); rod(g, K, [[at(-0.075, 0, 0.066), at(0.01, 0, 0.066)]], 0.034 * k, K.col(body, NZ)); if (front) head(); }
    }
  };

  // ---------------------------------------------------------------- 9 scarecrow: old coat on a cross of poles, straw hands, hat, a crow that is not afraid
  A.scarecrow = {
    box: o => [o.x - 0.2, o.y - 0.2, o.x + 0.2, o.y + 0.2, 1],
    draw(c, o, K) {
      const s = seed(o), F = frame(o.x, o.y, o.z, o.h === undefined ? 0.45 + 0.7 * s : o.h), at = F.at, coat = o.rgb || [[88, 108, 130], [142, 78, 60], [100, 112, 74]][s * 2.99 | 0], straw = K.col([196, 162, 88], null), wood = K.col([126, 92, 64], null), n = F.dir(1, 0, 0);
      contact(c, K, o.x, o.y, o.z, 0.16, 0.16, 0.4); shadow(c, K, [at(0, -0.04, 0), at(0, 0.04, 0), at(0, 0.32, 0.6), at(0, -0.32, 0.6), at(0, 0.08, 0.95), at(0, -0.08, 0.95)], o.z, 0.6);
      rod(c, K, [[at(0, 0, 0), at(0, 0, 0.7)]], 0.022, wood); rod(c, K, [[at(0, -0.37, 0.585), at(0, 0.37, 0.62)]], 0.016, wood);
      const fan = (a, b, z, db, dz, m, len) => Array.from({ length: m }, (_, i) => { const w = (i / (m - 1) - 0.5) * 1.3; return [at(a, b, z), at(a + 0.03 * sin(i * 5), b + (db * cos(w) - dz * sin(w)) * len, z + (dz * cos(w) + db * sin(w)) * len)]; });
      segs(c, K, fan(0, -0.3, 0.585, -1, -0.3, 6, 0.12).concat(fan(0, 0.3, 0.615, 1, -0.3, 6, 0.12)), straw, pw(K, 1.8)); const hem = []; for (let i = 0; i < 9; i++) hem.push([at(0.03, -0.14 + i * 0.035, 0.32), at(0.05, -0.16 + i * 0.04, 0.2 + 0.04 * K.hash(i, 71))]); segs(c, K, hem, straw, pw(K, 1.8));
      rod(c, K, [[at(0, -0.1, 0.585), at(0, -0.27, 0.57)], [at(0, 0.1, 0.595), at(0, 0.27, 0.595)]], 0.048, K.col(mul(coat, 0.92), null));
      const sq = (d, w, z) => [[d, -w], [d, w], [-d, w], [-d, -w]].map(p => at(p[0], p[1], z)), R = [sq(0.08, 0.17, 0.28), sq(0.07, 0.125, 0.48), sq(0.06, 0.13, 0.63), sq(0.03, 0.06, 0.67)]; loft(c, K, R, i => i ? coat : mul(coat, 0.94));
      if (K.sc > 0.3) { K.line(c, [at(0.082, 0, 0.29), at(0.072, 0, 0.48), at(0.062, 0, 0.62)], K.col(mul(coat, 0.6), n), pw(K, 1.4)); K.poly(c, [at(0.081, 0.05, 0.33), at(0.081, 0.12, 0.34), at(0.075, 0.115, 0.42), at(0.076, 0.045, 0.41)], K.col([206, 160, 84], n)); K.poly(c, [at(0.074, -0.1, 0.47), at(0.074, -0.04, 0.46), at(0.069, -0.045, 0.53), at(0.069, -0.1, 0.54)], K.col([190, 96, 76], n)); }
      rod(c, K, [[at(0.035, -0.055, 0.665), at(0.045, 0.055, 0.665)]], 0.03, K.col([196, 74, 56], null)); balls(c, K, [at(0, 0, 0.755).concat(0.08)], K.col([172, 148, 110], null)); balls(c, K, [at(0.02, -0.015, 0.775).concat(0.052)], K.col([186, 164, 126], null));
      const hat = [138, 100, 62]; K.poly(c, disc(F, -0.005, 0, 0.8, 0.15, 14, 'z'), K.col(hat, NZ)); loft(c, K, [disc(F, -0.01, 0, 0.8, 0.083, 10, 'z'), disc(F, -0.012, 0, 0.835, 0.077, 10, 'z')], () => [168, 66, 50]); loft(c, K, [disc(F, -0.012, 0, 0.833, 0.075, 10, 'z'), disc(F, -0.015, 0.005, 0.905, 0.06, 10, 'z')], () => mul(hat, 0.95)); K.poly(c, disc(F, -0.015, 0.005, 0.905, 0.06, 10, 'z'), K.col(hat, NZ));
      if (o.crow !== false) { const q = 0.22, z = 0.655; rod(c, K, [[at(0.02, q, z + 0.035), at(-0.05, q + 0.03, z + 0.015)]], 0.028, K.col([52, 54, 64], null)); balls(c, K, [at(0.03, q - 0.005, z + 0.075).concat(0.024)], K.col([60, 62, 74], NZ)); rod(c, K, [[at(0.045, q - 0.01, z + 0.075), at(0.085, q - 0.02, z + 0.067)]], 0.007, K.col([214, 164, 72], null)); }
    }
  };
  // ---------------------------------------------------------------- 10 mailbox: round-topped box on a post, small flag, flowers at the foot
  A.mailbox = {
    box: o => turned(o, o.h || 0, -0.16, 0.16, 0.12, 0.64),
    draw(c, o, K) {
      const s = seed(o), F = frame(o.x, o.y, o.z, o.h || 0), at = F.at, rgb = o.rgb || [[170, 58, 46], [70, 100, 128], [82, 118, 82], [172, 158, 128]][s * 3.99 | 0], e = dot(F.dir(0, 1, 0), V) >= 0 ? 1 : -1, wood = [140, 104, 72], f = dot(F.dir(1, 0, 0), V) >= 0 ? 1 : -1;
      contact(c, K, o.x, o.y, o.z, 0.13, 0.13, 0.4); shadow(c, K, [at(0, -0.02, 0), at(0, 0.02, 0), at(-0.14, 0.07, 0.4), at(-0.14, -0.07, 0.58), at(0.14, 0.07, 0.58), at(0.14, -0.07, 0.4)], o.z, 0.6);
      box3(c, K, F, -0.028, 0.028, -0.028, 0.028, 0, 0.38, wood); box3(c, K, F, -0.12, 0.12, -0.045, 0.045, 0.37, 0.395, mul(wood, 0.9));
      const arc = a => [[0.085, 0.395], [0.085, 0.49], [0.066, 0.54], [0.03, 0.57], [-0.03, 0.57], [-0.066, 0.54], [-0.085, 0.49], [-0.085, 0.395]].map(p => at(a, p[0], p[1])); loft(c, K, [arc(-0.15), arc(0.15)], () => rgb, rgb); const n = F.dir(f, 0, 0), a = 0.15 * f; K.poly(c, arc(a), K.col(mul(rgb, 0.9), n));
      if (K.sc > 0.3) { K.line(c, arc(a * 0.88).slice(0, 8), K.col(mul(rgb, 0.66), null), pw(K, 1.2)); if (f > 0) { K.line(c, [at(a, -0.03, 0.5), at(a, 0.03, 0.5)], K.col([236, 226, 200], n), pw(K, 2.4)); } }
      const fc = s < 0.25 ? [236, 200, 92] : [204, 64, 48]; K.line(c, [at(0.03, 0.09 * e, 0.45), at(0.03, 0.09 * e, 0.63)], K.col([214, 206, 186], null), pw(K, 1.6)); K.poly(c, [at(0.03, 0.09 * e, 0.635), at(-0.07, 0.09 * e, 0.635), at(-0.07, 0.09 * e, 0.575), at(0.03, 0.09 * e, 0.575)], K.col(fc, F.dir(0, e, 0)));
      const l = [], b = []; for (let i = 0; i < 12; i++) { const w = K.hash(i, 81) * TAU, r = 0.05 + 0.08 * K.hash(i, 82), x = o.x + cos(w) * r, y = o.y + sin(w) * r, h = 0.05 + 0.07 * K.hash(i, 83); l.push([[x, y, o.z], [x + 0.02 * cos(w), y + 0.02 * sin(w), o.z + h]]); if (i % 2) b.push([x + 0.02 * cos(w), y + 0.02 * sin(w), o.z + h, 0.017]); } segs(c, K, l, K.col([92, 134, 66], null), pw(K, 1.6)); balls(c, K, b, K.col(s > 0.5 ? [246, 214, 104] : [244, 236, 228], NZ));
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
