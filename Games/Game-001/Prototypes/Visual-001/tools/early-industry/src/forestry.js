// EFEI forestry operation: cabin and workshop, standing stand, felling, skids, log stacks, travelling hoist and log wagon.
'use strict';
(function (root) {
  const Kit = root.EFEIKit, Common = root.EFEICommon, PR = root.EFEIProcess, { mul, mix, hash, lerp, TAU, NA, NB, NZ } = Kit;
  const RB = PR.LOG_R, L = PR.LOG_L, GZ = 1.6, RAIL = [2.45, 4.82], POSTS = [0.92, 3.68];

  // a conifer, pine or broadleaf tree of the stand; g: growth 0..1
  function tree(G, D, p, g, sd) {
    if (g < 0.02) return; const pal = D.pal, h = 2.25 * g, c = G.c, leaf = mul(pal.leaf, 0.94 + 0.12 * hash(sd, 3));
    G.foot(p[0], p[1], 0.36 * g, 0.36 * g, 0.3); G.line([[p[0], p[1], 0], [p[0], p[1], h * 0.62]], G.col([98, 68, 46], NB), 9 * g + 1);
    const blob = (z, rx, ry, rgb, n, rough) => { const o = G.px([p[0], p[1], z]); c.beginPath(); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU, k = 1 + (hash(sd + i, rough) - 0.5) * 0.32, x = o[0] + rx * 60 * G.s * k * Math.cos(t), y = o[1] + ry * 60 * G.s * k * Math.sin(t); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.fillStyle = G.col(rgb, n); c.fill(); };
    if (pal.tree === 'spruce') for (let j = 0; j < 5; j++) { const z = h * (0.24 + 0.15 * j), w = 0.5 * g * (1 - j * 0.14), top = [p[0], p[1], z + h * 0.24], L_ = [p[0] - w * 0.7, p[1] + w * 0.7, z], R = [p[0] + w * 0.7, p[1] - w * 0.7, z], M = [p[0] + w * 0.2, p[1] + w * 0.2, z - 0.05 * g];
      G.face([L_, M, top], mul(leaf, 1.16), [-0.4, 0.6, 0.7]); G.face([M, R, top], mul(leaf, 0.84), [0.7, 0.1, 0.5]); Common.snow(G, [[p[0] - w * 0.25, p[1] + w * 0.25, z + h * 0.11], top, [p[0] + w * 0.25, p[1] - w * 0.25, z + h * 0.11]], 0.9); }
    else if (pal.tree === 'broad') for (const [dz, r, k, ex] of [[0.6, 0.55, 0.86, 1], [0.74, 0.46, 1, 2], [0.86, 0.3, 1.18, 3]]) blob(h * dz, r * g, r * g * 0.74, mul(leaf, k), k > 1 ? NZ : NB, ex);
    else for (const [dz, r, k, ex] of [[0.66, 0.56, 0.84, 1], [0.8, 0.44, 1, 2], [0.92, 0.26, 1.16, 3]]) blob(h * dz, r * g, r * g * 0.34, mul(leaf, k), k > 1 ? NZ : NB, ex);
  }
  function stump(G, p, a) { if (a < 0.03) return; const c = G.c; c.save(); c.globalAlpha = Math.min(1, a); const z = 0.13, r = 0.13;
    const ringZ = zz => { const o = []; for (let i = 0; i < 10; i++) { const t = i / 10 * TAU; o.push([p[0] + r * Math.cos(t), p[1] + r * Math.sin(t), zz]); } return o; };
    G.hullFill(ringZ(0).concat(ringZ(z)).map(G.px), G.col([104, 74, 50], NB)); G.face(ringZ(z), [206, 166, 110], NZ); G.line(ringZ(z).map(v => [p[0] + (v[0] - p[0]) * 0.5, p[1] + (v[1] - p[1]) * 0.5, z + 0.002]), G.col([158, 116, 76], NZ), 1, true); c.restore(); }
  // the tree on its way down: rotates about the foot of the cut towards +a
  function falling(G, D, f) {
    const c = G.c, pal = D.pal, h = 2.25, t = f.angle, at = s => [f.at[0] + Math.sin(t) * h * s, f.at[1], 0.13 + Math.cos(t) * h * s];
    G.line([at(0), at(1 - 0.02)], G.col([98, 68, 46], NB), 10);
    if (f.crown > 0.02) for (let j = 4; j >= 0; j--) { const s = 0.28 + 0.15 * j, w = 0.46 * (1 - j * 0.14) * f.crown, a = G.px(at(s)), b = G.px(at(Math.min(1, s + 0.24))), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ex = -dy / l * w * 60 * G.s, ey = dx / l * w * 60 * G.s;
      c.beginPath(); c.moveTo(a[0] + ex, a[1] + ey); c.lineTo(b[0], b[1]); c.lineTo(a[0] - ex, a[1] - ey); c.closePath(); c.fillStyle = G.col(mul(pal.leaf, j % 2 ? 1.1 : 0.9), NZ); c.fill(); }
    if (f.cut > 0.02) { const m = at(0.52); G.line([[m[0], m[1] - 0.14, m[2] + 0.1], [m[0], m[1] + 0.14, m[2] - 0.1 * f.cut]], G.col([232, 196, 138], NB), 3 * f.cut); }
  }

  // ---- static part: ground details and the buildings at the back
  function back(G, D) {
    const pal = D.pal, st = D.stage;
    // the stand behind the works: painted first, so the cabin and the hoist stand in front of it
    for (const [a, b, g, sd] of [[0.5, -0.45, 0.82, 5], [1.55, -0.55, 0.98, 6], [2.55, -0.4, 0.72, 7], [3.35, -0.6, 0.9, 8], [0.2, 0.25, 0.9, 1], [2.3, 0.18, 0.95, 2], [3.2, 0.12, 0.66, 3], [-0.2, 0.95, 0.74, 4], [-0.25, 1.9, 0.88, 9]].sort((p, q) => p[0] + p[1] - q[0] - q[1])) tree(G, D, [a, b], g * (0.4 + 0.6 * D.stand), sd);
    // seedling beds: what is planted back into the stand
    for (let r = 0; r < 3; r++) { const b = 2.55 + r * 0.42; G.box(0.02, b, 0, 0.78, b + 0.26, 0.07, [104, 78, 54]); for (let i = 0; i < 4; i++) { const a = 0.12 + i * 0.18; G.face([[a - 0.06, b + 0.13, 0.07], [a + 0.06, b + 0.13, 0.07], [a, b + 0.13, 0.24 + 0.04 * hash(r, i)]], mul(pal.leaf, 1.2), NB); } if (st === 3) G.line([[0, b - 0.06, 0.2], [0.82, b - 0.06, 0.2]], G.col([150, 118, 82], NB), 1.8); }
    // worn trail from the cabin door into the stand, wood chips around the felling lane
    G.line([[4.55, 1.45, 0.01], [3.7, 2.15, 0.01], [2.4, 2.2, 0.01], [1.5, 1.8, 0.01]], G.col(mul(pal.earth, 1.14), NZ, 0.7), 9);
    for (let i = 0; i < 110; i++) { const a = 0.4 + 3.3 * hash(11, i), b = 0.5 + 2.0 * hash(13, i), q = G.px([a, b, 0.012]); G.c.fillStyle = G.col(hash(17, i) < 0.6 ? [206, 168, 114] : [112, 84, 58], NZ, 0.8); G.c.fillRect(q[0], q[1], G.lw(3), G.lw(1.7)); }
    // bearers under the stacks and the skid poles the logs roll up on
    for (const bay of PR.BAY) for (const d of [-0.34, 0.34]) G.box(bay + d - 0.06, 2.66, 0, bay + d + 0.06, 3.66, 0.09, mul(pal.timber, 0.85));
    for (const [a, a2] of [[1.45, 1.4], [2.0, 1.9], [2.7, 2.65], [3.2, 3.15]]) G.beam([a, 1.25, 0.03], [a2, 2.66, 0.08], pal.timber, 3.4);
  }
  // the cabin with what stands at its wall: a kept picture of its own, so that what lies behind it (the felled tree) is hidden by it
  function house(G, D) {
    const pal = D.pal, st = D.stage;
    // cabin (stage 1), workshop with lean-to (2), depot building with metal roof (3): always the same plot and door
    const cab = { a0: 3.95, b0: 0.15, a1: 5.75, b1: 1.35, ze: st === 1 ? 0.92 : 1.08, zr: st === 1 ? 1.52 : 1.68, door: -0.3, winB: [0.42], winA: [0], chimney: 0.45, flowers: st === 1 ? [202, 80, 70] : null, shutter: st === 1 ? [88, 110, 80] : null };
    if (st === 2) Object.assign(cab, { wall: pal.plank, kind: 'plank', gableKind: 'plank' });
    if (st === 3) Object.assign(cab, { wall: [196, 190, 172], kind: 'plaster', gableKind: 'plank', roof: [74, 92, 112], roofKind: 'pantile', chimney: null, winB: [0.18, 0.55] });
    Common.house(G, D, cab, pal);
    Common.snow(G, [[cab.a0 - 0.1, (cab.b0 + cab.b1) / 2, cab.zr + 0.02], [cab.a1 + 0.1, (cab.b0 + cab.b1) / 2, cab.zr + 0.02], [cab.a1 + 0.1, cab.b1 + 0.13, cab.ze - 0.07], [cab.a0 - 0.1, cab.b1 + 0.13, cab.ze - 0.07]]);
    // tools on the front wall: two-man saw, axes, peavey
    G.soft(0.3, () => { const b = cab.b1 + 0.02; G.line([[5.1, b, 0.78], [5.66, b, 0.7]], G.col([176, 184, 190], NB), 2.6); G.line([[5.1, b, 0.84], [5.1, b, 0.72]], G.col(pal.timber, NB), 3); G.line([[5.66, b, 0.76], [5.66, b, 0.64]], G.col(pal.timber, NB), 3); for (const a of [5.56, 5.68]) { G.line([[a, b + 0.04, 0.02], [a - 0.05, b, 0.46]], G.col([150, 112, 72], NB), 2.2); G.line([[a - 0.09, b, 0.45], [a - 0.01, b, 0.48]], G.col([110, 116, 124], NB), 4); } });
    if (st >= 2) { // open workshop lean-to beside the door with a sawhorse bench
      for (const a of [3.98, 4.5]) G.beam([a, 1.95, 0], [a, 1.95, 0.8], pal.timber, 4);
      G.face([[3.9, 1.33, 1.02], [4.62, 1.33, 1.02], [4.62, 2.05, 0.8], [3.9, 2.05, 0.8]], st === 3 ? [104, 122, 138] : pal.roof, [0, 0.29, 0.96]); for (let a = 4.02; a < 4.6; a += 0.12) G.line([[a, 1.33, 1.02], [a, 2.05, 0.8]], 'rgba(30,20,14,.25)', 1.2);
      Common.snow(G, [[3.9, 1.33, 1.04], [4.62, 1.33, 1.04], [4.62, 2.05, 0.82], [3.9, 2.05, 0.82]]); }
    // chopping block and split firewood
    G.log([4.75, 2.0, 0.1], 0.001, 0.14, 'a', 0); for (let i = 0; i < 7; i++) G.log([5.05 + (i % 4) * 0.02, 1.62 + (i % 4) * 0.14 + (i > 3 ? 0.07 : 0), 0.07 + (i > 3 ? 0.12 : 0)], 0.42, 0.065, 'a', i);
  }
  // ---- moving part, and everything it passes behind or in front of
  function live(G, D, s, cabin) {
    const pal = D.pal, st = D.stage, items = [], add = (d, f) => items.push([d, f]), timber = st === 3 ? [78, 96, 112] : pal.timber;
    // the stand
    for (const t of s.forest) { const gr = t.standing ? t.g : 0; if (t.stump > 0 || !t.standing) add(t.at[0] + t.at[1] - 0.02, () => stump(G, t.at, t.stump)); if (!t.standing && t.g > 0) add(t.at[0] + t.at[1] + 0.3, () => tree(G, D, [t.at[0] + 0.2, t.at[1] + 0.16], t.g, 40 + t.i)); else if (gr > 0) add(t.at[0] + t.at[1], () => tree(G, D, t.at, gr * D.stand, 40 + t.i)); }
    if (s.felled) add(s.felled.at[0] + s.felled.at[1] + 1.1, () => falling(G, D, s.felled));
    add(5.35, cabin);
    if (s.brush > 0) add(5.0, () => { for (let i = 0; i < 16; i++) { const a = 2.75 + 0.6 * hash(21, i), b = 2.0 + 0.35 * hash(22, i), z = 0.02 + 0.16 * hash(23, i) * s.brush; if (i / 16 > s.brush) continue; G.face([[a - 0.18, b, z], [a + 0.16, b - 0.06, z + 0.02], [a, b + 0.04, z + 0.15]], mul(pal.leaf, 0.8 + 0.4 * hash(24, i)), NZ); } });
    // logs on the ground and on the skids
    for (const l of s.logs) if (l.place === 'lane' || l.place === 'skid') add(l.p[0] + L / 2 + l.p[1], () => G.log(l.p, l.len, l.r, 'a', l.roll));
    for (const w of s.workers.map((w, i) => [w, i])) add(w[0].p[0] + w[0].p[1] + 0.05, () => G.person(w[0].p, Object.assign({ work: D.beat }, w[0]), D.looks[w[1]]));
    // engine-driven help from stage 2: a winch that pulls the logs up the skids
    if (st >= 2) add(5.9, () => { const a = 3.62, b = 2.92; G.box(a - 0.06, b - 0.2, 0, a + 0.24, b + 0.2, 0.14, [66, 62, 58]); G.log([a, b - 0.14, 0.24], 0.28, 0.09, 'b', 0, [96, 100, 108], [140, 146, 154]); G.box(a + 0.1, b - 0.12, 0.14, a + 0.34, b + 0.12, 0.38, st === 3 ? [214, 172, 48] : [70, 98, 78]); const pull = s.logs.find(l => l.place === 'skid'); if (pull) G.line([[a, b, 0.33], [pull.p[0] + L * 0.5, pull.p[1], pull.p[2] + 0.1]], G.col([54, 50, 46], NB), 1.6); });
    // stacks: what was there already, then this cycle's logs on top
    add(6.2, () => D.keep('stacks', [0.9, 2.55, 0, 3.7, 3.75, 1.0], s.base + ':' + s.logs.filter(l => l.place === 'stack').map(l => l.id), G => { for (let j = 0; j < 2; j++) { const a = PR.BAY[j] - L / 2; for (const d of [-0.02, L - 0.04]) G.line([[a + d, 2.68, 0.09], [a + d, 2.68, 0.55]], G.col(mul(timber, 0.8), NB), 3.4);
        for (let i = 0; i < s.base; i++) { const q = PR.stackSlot(i); G.log([a, q.b, q.z], L, RB, 'a', i * 1.7); }
        for (const l of s.logs) if (l.place === 'stack' && l.id === 'log' + j) G.log(l.p, l.len, l.r, 'a', l.roll);
        for (const d of [-0.02, L - 0.04]) G.line([[a + d, 3.64, 0], [a + d, 3.64, 0.45]], G.col(timber, NB), 3.6); } }));
    items.sort((p, q) => p[0] - q[0]); for (const it of items) it[1]();
    // hoist frame: posts, runway beams, then the bridge with trolley and rope
    const post = (G, a, b) => { G.foot(a, b, 0.09, 0.09, 0.3); G.box(a - 0.09, b - 0.09, 0, a + 0.09, b + 0.09, 0.06, pal.stone); G.beam([a, b, 0], [a, b, GZ], timber, 6); G.beam([a, b, GZ - 0.34], [a + (a < 2 ? 0.3 : -0.3), b, GZ], timber, 3.2); };
    D.keep('gantry.rear', [0.7, 2.3, 0, 3.9, 2.65, GZ + 0.2], '', G => { for (const a of POSTS) post(G, a, RAIL[0]); G.beam([POSTS[0] - 0.12, RAIL[0], GZ], [POSTS[1] + 0.12, RAIL[0], GZ], timber, 6); });
    const hk = s.hoist.hook, br = s.hoist.bridge;
    // the wagon passes under the frame, between the two runways
    if (s.wagon) Common.vehicle(G, D, [s.wagon.p[0], s.wagon.p[1]], s.wagon.dist, s.wagon.moving, s.wagon.fade, H => { for (const l of s.logs) if (l.place === 'wagon') H.log([l.p[0], l.p[1], l.p[2]], l.len, l.r, 'a', 0); });
    for (const l of s.logs) if (l.place === 'hoist') G.log(l.p, l.len, l.r, 'a', l.roll);
    // tongs: two arms closing around the log; open above it when empty
    const spread = s.hoist.carrying ? RB * 1.05 : RB * 1.6, top = [br, hk[1], hk[2] + 0.2];
    G.line([[br, hk[1], GZ + 0.02], top], G.col([44, 40, 36], NB), 1.8);
    for (const d of [-1, 1]) G.line([top, [br, hk[1] + spread * d, hk[2] + 0.04], [br, hk[1] + spread * 0.7 * d, hk[2] - 0.1]], G.col([70, 74, 80], NB), 3);
    G.beam([br, RAIL[0], GZ + 0.07], [br, RAIL[1], GZ + 0.07], st === 3 ? [214, 172, 48] : mul(timber, 1.14), 5.4);
    G.box(br - 0.09, hk[1] - 0.11, GZ + 0.02, br + 0.09, hk[1] + 0.11, GZ + 0.2, [72, 76, 82]); G.line(G.ring([br, hk[1] + 0.12, GZ + 0.11], 0.06, 'b', 8), G.col([168, 172, 178], NB), 1.6, true);
    D.keep('gantry.front', [0.7, 4.65, 0, 3.9, 5.0, GZ + 0.2], '', G => { for (const a of POSTS) post(G, a, RAIL[1]); G.beam([POSTS[0] - 0.12, RAIL[1], GZ], [POSTS[1] + 0.12, RAIL[1], GZ], timber, 6);
      Common.snow(G, [[POSTS[0] - 0.12, RAIL[1] - 0.05, GZ + 0.07], [POSTS[1] + 0.12, RAIL[1] - 0.05, GZ + 0.07], [POSTS[1] + 0.12, RAIL[1] + 0.05, GZ + 0.07], [POSTS[0] - 0.12, RAIL[1] + 0.05, GZ + 0.07]]); });
    Common.lamp(G, D, [3.82, 1.95], st === 1 ? 0.95 : 1.25); Common.lamp(G, D, [0.6, 4.0], st === 1 ? 0.9 : 1.3);
    if (st === 3) { for (let a = 4.15; a < 5.95; a += 0.45) { G.line([[a, 3.82, 0], [a, 3.82, 0.3]], G.col([226, 180, 56], NB), 2.6); G.line([[a, 3.82, 0.28], [Math.min(a + 0.45, 5.95), 3.82, 0.28]], G.col([226, 180, 56], NB), 2); } }
    if (s.chips && !D.still) Common.spray(G, s.chips, D.work, [226, 190, 134], 16, 0.34, 1);
    if (st === 3 && s.workers[0].pose === 'saw' && !D.still) { const h = s.chips; if (h) G.box(h[0] - 0.08, h[1] + 0.1, h[2] - 0.05, h[0] + 0.1, h[1] + 0.2, h[2] + 0.07, [214, 96, 40]); }
  }
  const lights = D => [[[3.96, 1.95, D.stage === 1 ? 0.86 : 1.16], 2.1, '#ffc070', 0.72], [[0.74, 4.0, D.stage === 1 ? 0.8 : 1.2], D.stage === 3 ? 2.7 : 2.0, D.stage === 3 ? '#e8f2ff' : '#ffc070', 0.7], [[5.6, 1.38, 0.5], 1.1, '#ffbc6a', 0.45]];
  (root.EFEIBuildings = root.EFEIBuildings || {}).forestry = { back, house, live, lights };
})(typeof globalThis !== 'undefined' ? globalThis : this);
