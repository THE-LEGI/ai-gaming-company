// EFEI stone quarry: worked rock face with benches and ramp, derrick, tipping trolley, jaw crusher, stone and spoil piles, cart.
'use strict';
(function (root) {
  const Kit = root.EFEIKit, Common = root.EFEICommon, PR = root.EFEIProcess, { mul, mix, hash, lerp, clamp, TAU, NA, NB, NZ } = Kit;
  const FB = 1.5, BLK = PR.BLOCK, MAST = PR.MAST, PIVOT = 0.3, BOOM = 2.35, TB = PR.TRACK_B, CR = { a0: 4.85, b0: 2.45, a1: 5.65, b1: 3.15 };

  // a stretch of natural rock face: a grid of corner points pushed in and out, so that every triangle catches the light differently
  function cliff(G, D, a0, a1, b, z0, z1, sd, opt) {
    const rock = D.pal.rock, n = Math.max(1, Math.round((a1 - a0) / 0.42)), rows = 3, o = opt || {};
    const top = a => o.level ? z1 : z1 - Math.max(0, 0.35 - a * 0.5) - Math.max(0, (a - 5.2) * 0.55);
    const pt = (i, j) => { const a = lerp(a0, a1, i / n), h = (i * 17 + j * 5 + sd * 31) | 0, edge = i === 0 || i === n;
      return [a + (edge ? 0 : (hash(h, 1) - 0.5) * 0.2), b + (hash(h, 2) - 0.5) * 0.2 - j * 0.035 + (j === 0 ? 0.05 : 0), Math.max(z0, lerp(z0, top(a), j / rows) + (j > 0 ? (hash(h, 3) - 0.5) * (j === rows ? 0.16 : 0.12) : 0))]; };
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const p = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], flip = hash(sd + i * 7, j) < 0.5, tris = flip ? [[p[0], p[1], p[2]], [p[0], p[2], p[3]]] : [[p[0], p[1], p[3]], [p[1], p[2], p[3]]];
      for (let t = 0; t < 2; t++) { const q = tris[t], u = [0, 1, 2].map(k => q[1][k] - q[0][k]), v = [0, 1, 2].map(k => q[2][k] - q[0][k]); let nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]; if (ny < 0) nx = -nx, ny = -ny, nz = -nz; const l = Math.hypot(nx, ny, nz) || 1;
        const tone = 0.9 + 0.2 * hash(sd + i * 3 + t, j * 11 + 2); G.face(q, mul(rock, tone), [nx / l, ny / l, nz / l]); G.line([q[0], q[1]], G.col(mul(rock, tone), [nx / l, ny / l, nz / l]), 1); }
    }
    // the ledge on top, back to the next face, with its lit front edge
    const edgePts = []; for (let i = 0; i <= n; i++) edgePts.push(pt(i, rows));
    const back = edgePts.map(p => [p[0], b - (o.ledge || 0.5), p[2] + 0.02]).reverse();
    G.face(edgePts.concat(back), mul(mix(rock, D.pal.earth, 0.18), 0.8), NZ);
    // rubble and tufts lying on the ledge
    G.soft(0.25, () => { for (let i = 0; i < (a1 - a0) * 11; i++) { const a = lerp(a0, a1, hash(sd + 13, i)), d = hash(sd + 17, i), p = pt(Math.round(hash(sd + 13, i) * n), rows), q = G.px([a, b - d * (o.ledge || 0.5) * 0.9, p[2] + 0.02]), green = hash(sd + 19, i) < 0.14; G.c.fillStyle = G.col(green ? mul(D.pal.leaf, 1.25) : mul(rock, hash(sd + 23, i) < 0.5 ? 0.66 : 1.1), NZ); G.c.fillRect(q[0], q[1], G.lw(green ? 4 : 3 + 5 * hash(sd + 29, i)), G.lw(green ? 3 : 2 + 2.6 * hash(sd + 31, i))); } });
    G.soft(0.25, () => { G.line(edgePts, G.hi(.45, '255,240,214'), 1.5); for (let i = 1; i < n; i += 2) { const p = pt(i, rows), q = pt(i, 1); G.line([p, [p[0] + 0.05, b + 0.08, (p[2] + q[2]) / 2], q], 'rgba(36,26,18,.45)', 1.5); }
      for (let j = 1; j < rows; j++) if (hash(sd, j + 40) < 0.7) { const i = Math.floor(hash(sd, j + 50) * n); G.line([pt(i, j), pt(Math.min(n, i + 2), j)], 'rgba(36,26,18,.34)', 1.3); } });
    if (!o.level) Common.snow(G, edgePts.concat(back));
  }
  // a freshly worked place: flat cut face with the grooves of earlier drill holes
  function cutFace(G, D, a0, a1, b, z0, z1, sd) {
    const rock = mul(mix(D.pal.rock, [204, 176, 140], 0.24), 1.02);
    G.face([[a0, b, z0], [a1, b, z0], [a1, b, z1], [a0, b, z1]], rock, NB);
    G.face([[a0, b, z0], [a0, FB + 0.02, z0], [a0, FB + 0.02, z1], [a0, b, z1]], mul(rock, 0.82), NA);
    G.soft(0.25, () => { for (let i = 0; i < 3; i++) { const a = a0 + 0.12 + i * 0.2 + 0.06 * hash(sd, i), zz = z0 + 0.04 + 0.22 * hash(sd + 1, i); G.line([[a, b + 0.004, z1 - 0.02], [a + 0.02, b + 0.004, zz]], 'rgba(60,46,32,.32)', 1.5); }
      G.face([[a0, b + 0.003, z0], [a0 + 0.3 + 0.2 * hash(sd, 7), b + 0.003, z0], [a0, b + 0.003, z0 + (z1 - z0) * 0.6]], mul(rock, 0.84), NB); G.face([[a1, b + 0.003, z1], [a1 - 0.32, b + 0.003, z1], [a1, b + 0.003, z1 - 0.2]], mul(rock, 1.14), NB); G.line([[a0, b + 0.004, z1], [a1, b + 0.004, z1]], G.hi(.5, '255,244,220'), 1.4); G.line([[a0, b + 0.004, z0 + 0.01], [a1, b + 0.004, z0 + 0.01]], 'rgba(30,22,16,.45)', 1.6); });
  }
  // ---- ALPHA 10F.1: the ground belongs to the quarry. variant 'hill': the face is the cut side of a real hill that goes on behind it.
  // variant 'pit': the same face stands below the surrounding ground, in an excavation with a soil edge and an entrance ramp.
  const V = PR.VARIANTS, HILL = V.hill, PIT = V.pit, sm = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
  const crest = a => 2.3 - Math.max(0, 0.35 - a * 0.5) - Math.max(0, (a - 5.2) * 0.55);
  // height of the hill: highest along the top of the face, falling to the ground behind it and on both flanks
  function hillZ(a, b) { const at = clamp(a, 0, 6.2), side = a < 0 ? sm(1 + a / HILL.side) : a > 6.2 ? sm(1 - (a - 6.2) / HILL.side) : 1;
    const along = b <= 0.05 ? sm(1 - (0.05 - b) / HILL.back) * (1 + 0.16 * Math.sin(Math.PI * clamp(-b / 2.2, 0, 1))) : a < 0 || a > 6.2 ? sm(1 - (b - 0.05) / HILL.front) : 1;
    const rough = (hash((a * 7 + 90) | 0, (b * 7 + 90) | 0) - 0.5) * 0.12, z = crest(at) * side * along; return z < 0.02 ? 0 : z + rough * Math.min(1, z); }
  function mesh(G, D, a0, a1, b0, b1) { const step = 0.46, cells = [], grass = D.grass, rock = D.pal.rock;
    for (let a = a0; a < a1 - 0.01; a += step) for (let b = b0; b < b1 - 0.01; b += step) cells.push([a, b, Math.min(a1, a + step), Math.min(b1, b + step)]);
    cells.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
    for (const [a, b, a2, b2] of cells) { const q = [[a, b, hillZ(a, b)], [a2, b, hillZ(a2, b)], [a2, b2, hillZ(a2, b2)], [a, b2, hillZ(a, b2)]]; if (q.every(p => p[2] === 0)) continue;
      for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const u = [0, 1, 2].map(k => t[1][k] - t[0][k]), v = [0, 1, 2].map(k => t[2][k] - t[0][k]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[2] < 0) n = n.map(x => -x); const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map(x => x / l);
        // rock shows where the slope is too steep for turf
        const bare = sm((0.66 - n[2]) / 0.16) + (hash((a * 13) | 0, (b * 11) | 0) > 0.93 ? 0.6 : 0), col = mul(mix(mul(grass, 0.98), rock, clamp(bare, 0, 1)), 0.95 + 0.1 * hash((a * 31 + 400) | 0, (b * 29 + 400) | 0));
        G.face(t, col, n); G.line([t[0], t[1]], G.col(col, n), 1); } } }
  // a small conifer of the hill, standing on its surface
  function fir(G, D, a, b, h) { const z = hillZ(a, b), dark = mul(D.pal.leaf, 0.72); G.line([[a, b, z], [a, b, z + h * 0.3]], G.col([84, 62, 44], NB), 2.6);
    for (let j = 0; j < 3; j++) { const zz = z + h * (0.16 + 0.24 * j), r = h * 0.26 * (1 - 0.24 * j), tip = [a, b, zz + h * 0.42]; G.face([[a - r, b + r, zz], [a, b, zz - 0.02], tip], mul(dark, 1.25), [-0.3, 0.6, 0.74]); G.face([[a + r, b - r, zz], [a, b, zz - 0.02], tip], mul(dark, 0.82), [0.7, -0.2, 0.68]); } }
  function firs(G, D, a0, a1, b0, b1, seed, n) { const list = []; for (let i = 0; i < n; i++) { const a = lerp(a0, a1, hash(seed, i)), b = lerp(b0, b1, hash(seed + 1, i)); if (hillZ(a, b) > 0.06 || hash(seed + 3, i) < 0.3) list.push([a, b, 0.55 + 0.95 * hash(seed + 2, i)]); } list.sort((p, q) => p[0] + p[1] - q[0] - q[1]); for (const t of list) fir(G, D, t[0], t[1], t[2]); }
  // layers of the stone, lighter and darker beds that run through every face of the quarry
  const strata = (G, a0, a1, b, zs) => G.soft(0.3, () => { for (const [z, i] of zs.map((z, i) => [z, i])) { const pts = []; for (let a = a0; a <= a1 + 0.01; a += 0.5) pts.push([Math.min(a, a1), b, z + 0.04 * Math.sin(a * 1.9 + i)]); G.line(pts, i % 2 ? 'rgba(255,236,205,.30)' : 'rgba(52,36,22,.38)', 2.4); } });
  // the opening of the pit and of its ramp cut, in local tiles [a0, b0, a1, b1]
  const OPEN = [[PIT.a0, PIT.b0, PIT.a1, PIT.b1], [PIT.ramp, PIT.r0, PIT.a0, PIT.r1]];
  // only what shows through the opening: below ground the surrounding earth hides the rest, above ground everything is seen
  function inPit(G, paint) { const c = G.c; c.save(); c.beginPath(); for (const [a0, b0, a1, b1] of OPEN) { [[a0, b1, 0], [a1, b1, 0], [a1, b0, 0], [a1, b0, 6], [a0, b0, 6], [a0, b1, 6]].forEach((p, i) => { const q = G.px(p); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); } c.clip(); paint(); c.restore(); }
  function pit(G, D) { const pal = D.pal, d = PIT.depth, soil = mix(pal.earth, [110, 78, 50], 0.55), floor = mul(mix(pal.rock, pal.earth, 0.3), 0.86);
    inPit(G, () => {
      for (const [a0, b0, a1, b1] of OPEN) G.face([[a0, b0, -d], [a1, b0, -d], [a1, b1, -d], [a0, b1, -d]], floor, NZ);
      // the two far sides: rock below, a band of soil and turf above
      cliff(G, D, PIT.a0, PIT.a1, PIT.b0 + 0.02, -d, -0.14, 700, { ledge: 0.01, level: true });
      G.face([[PIT.a0, PIT.b0, -d], [PIT.a0, PIT.r0, -d], [PIT.a0, PIT.r0, 0], [PIT.a0, PIT.b0, 0]], mul(pal.rock, 0.74), NA);
      G.face([[PIT.a0, PIT.b0 + 0.02, -0.16], [PIT.a1, PIT.b0 + 0.02, -0.16], [PIT.a1, PIT.b0 + 0.02, 0], [PIT.a0, PIT.b0 + 0.02, 0]], soil, NB);
      G.face([[PIT.a0 + 0.004, PIT.b0, -0.16], [PIT.a0 + 0.004, PIT.r0, -0.16], [PIT.a0 + 0.004, PIT.r0, 0], [PIT.a0 + 0.004, PIT.b0, 0]], mul(soil, 0.84), NA);
      strata(G, PIT.a0, PIT.a1, PIT.b0 + 0.06, [-0.74, -0.5, -0.28]);
      // entrance ramp: a cut that goes down from the ground to the floor, darker the deeper it is
      const run = k => [lerp(PIT.ramp, PIT.a0 + 0.3, k), -d * k];
      for (let i = 0; i < 6; i++) { const [a, z] = run(i / 6), [a2, z2] = run((i + 1) / 6); G.face([[a, PIT.r0, z], [a2, PIT.r0, z2], [a2, PIT.r1, z2], [a, PIT.r1, z]], mul(pal.earth, 0.96 - 0.055 * i), [0.33, 0, 0.94]); }
      G.face([[PIT.ramp, PIT.r0, 0], [PIT.a0 + 0.3, PIT.r0, -d], [PIT.a0, PIT.r0, 0]], mul(soil, 0.9), NB);
      strata(G, PIT.a0 - 0.7, PIT.a0, PIT.r0 + 0.02, [-0.14]);
      G.soft(0.3, () => { for (let i = 1; i < 11; i++) { const [a, z] = run(i / 11); G.line([[a, PIT.r0 + 0.08, z + 0.01], [a, PIT.r1 - 0.08, z + 0.01]], G.col(mul(pal.timber, 0.62), NZ), 1.8); } });
      G.line([[PIT.ramp, PIT.r0, 0.004], [PIT.a0, PIT.r0, 0.004]], G.col(mul(D.grass, 0.8), NZ), 3.4);
      for (let i = 0; i < 90; i++) { const q = G.px([lerp(PIT.a0 + 0.1, PIT.a1 - 0.1, hash(711, i)), lerp(PIT.b0 + 0.1, PIT.b1 - 0.1, hash(712, i)), -d + 0.012]); G.c.fillStyle = G.col(mul(pal.rock, hash(713, i) < 0.5 ? 0.8 : 1.15), NZ, 0.85); G.c.fillRect(q[0], q[1], G.lw(3.4), G.lw(2.2)); }
    });
    // the edge: turf lip, loose stones and a guard rail where people walk
    for (const [a0, b0, a1, b1] of OPEN) { G.line([[a0, b1, 0.004], [a1, b1, 0.004], [a1, b0, 0.004]], G.col(soil, NB), 3); }
    G.line([[PIT.a0, PIT.b0, 0.004], [PIT.a1, PIT.b0, 0.004]], G.col(mul(D.grass, 0.8), NZ), 3.4);
    for (let i = 0; i < 26; i++) { const along = hash(721, i), far = i % 2; G.stone([lerp(PIT.a0, PIT.a1, along) - 0.05, far ? PIT.b0 - 0.16 - 0.1 * hash(722, i) : PIT.b1 + 0.02, 0], 0.09 + 0.08 * hash(723, i), 0.09, 0.04 + 0.06 * hash(724, i), mul(pal.rock, 0.95), 730 + i); }
    for (const [from, to] of [[[PIT.a0, PIT.b0 - 0.08], [PIT.a1 + 0.08, PIT.b0 - 0.08]], [[PIT.a1 + 0.08, PIT.b0 - 0.08], [PIT.a1 + 0.08, PIT.b1 - 0.5]]]) { const n = Math.max(2, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.6));
      for (let i = 0; i <= n; i++) { const p = mix(from, to, i / n); G.line([[p[0], p[1], 0], [p[0], p[1], 0.52]], G.col(mul(pal.timber, 0.9), NB), 2.4); } G.line([[from[0], from[1], 0.52], [to[0], to[1], 0.52]], G.col(pal.timber, NB), 2.2); }
  }
  // upper benches, ramp and loose rock: fixed
  function back(G, D) {
    const pal = D.pal, st = D.stage;
    if (D.variant === 'pit') return pit(G, D);
    const hill = D.variant === 'hill';
    if (hill) { mesh(G, D, -HILL.side, 6.2 + HILL.side, -HILL.back, 0.05); mesh(G, D, -HILL.side, 0, 0.05, HILL.front); firs(G, D, -HILL.side, 6.2 + HILL.side * 0.8, -HILL.back + 0.3, -0.5, 910, 44); firs(G, D, -HILL.side, -0.35, -0.4, 1.4, 930, 9); }
    // turf and earth on top of the hill, down to its back edge
    cliff(G, D, 0, 6.2, 0.42, 0.95, 2.3, 100, { ledge: 0.42 });
    G.face([[0.1, 0.0, 2.02], [1.0, 0.0, 2.3], [5.2, 0.0, 2.3], [6.2, 0.0, 1.77], [6.2, 0.4, 1.77], [5.2, 0.4, 2.31], [1.0, 0.4, 2.31], [0.1, 0.4, 2.02]], mix(D.grass, pal.earth, 0.25), NZ);
    for (let i = 0; i < 30; i++) { const a = 0.3 + 5.6 * hash(61, i), b = 0.04 + 0.4 * hash(62, i), z = 2.3 - Math.max(0, 0.35 - a * 0.5) - Math.max(0, (a - 5.2) * 0.55), q = G.px([a, b, z]); G.c.fillStyle = G.col(mul(pal.leaf, 0.95 + 0.4 * hash(63, i)), NZ); G.c.beginPath(); G.c.ellipse(q[0], q[1] - G.lw(3), G.lw(7 + 9 * hash(64, i)), G.lw(4 + 4 * hash(65, i)), 0, 0, TAU); G.c.fill(); }
    cliff(G, D, 0, 6.2, 0.95, 0.9, 1.62, 200, { ledge: 0.55 });
    if (hill) { strata(G, 0.05, 6.15, 0.55, [1.12, 1.45, 1.9]); strata(G, 0.8, 1.5, FB + 0.06, [0.24, 0.5, 0.74]); strata(G, 3.75, 6.15, FB + 0.06, [0.24, 0.5, 0.74]);
      // the side of the cutting, then the flank of the hill that closes it on the right
      const side = []; for (let b = 0.4; b <= HILL.front + 0.01; b += 0.4) side.push([0, Math.min(b, HILL.front), Math.max(0, crest(0) * sm(1 - (Math.min(b, HILL.front) - 0.05) / HILL.front))]);
      for (let i = 1; i < side.length; i++) for (let j = 0; j < 3; j++) { const u = side[i - 1], v = side[i], at = (q, k) => [0.004 + (k % 3 ? (hash(q[1] * 40 | 0, k) - 0.5) * 0.08 : 0), q[1], q[2] * k / 3];
        G.face([at(u, j), at(v, j), at(v, j + 1)], mul(pal.rock, 0.7 + 0.22 * hash(i * 5 + j, 951)), NA); G.face([at(u, j), at(v, j + 1), at(u, j + 1)], mul(pal.rock, 0.7 + 0.22 * hash(i * 5 + j, 952)), NA); }
      G.soft(0.3, () => { for (const f of [0.28, 0.55, 0.8]) G.line(side.map(q => [0.06, q[1], q[2] * f]), f === 0.55 ? 'rgba(255,236,205,.28)' : 'rgba(52,36,22,.38)', 2.2); });
      G.line(side, G.col(mul(D.grass, 0.85), NZ), 4);
      mesh(G, D, 6.2, 6.2 + HILL.side, 0.05, HILL.front); firs(G, D, 6.5, 6.2 + HILL.side - 0.2, -0.3, 1.3, 940, 8); }
    // loose rock at the far end and crushed stone on the yard floor
    for (let i = 0; i < 9; i++) G.stone([5.55 + 0.5 * hash(71, i), 1.55 + 0.6 * hash(72, i), 0], 0.13 + 0.14 * hash(73, i), 0.14, 0.08 + 0.14 * hash(74, i), mul(pal.rock, 1.05), 300 + i);
    for (let i = 0; i < 190; i++) { const a = 0.9 + 5.1 * hash(81, i), b = 1.6 + 2.6 * hash(82, i) * hash(84, i), q = G.px([a, b, 0.012]); G.c.fillStyle = G.col(mul(pal.rock, hash(83, i) < 0.5 ? 0.86 : 1.18), NZ, 0.8); G.c.fillRect(q[0], q[1], G.lw(3.4), G.lw(2.2)); }
    // ramp up to the first bench
    const RZ = 0.95, ramp = [[0, FB, RZ], [0.8, FB, RZ], [0.8, 3.45, 0], [0, 3.45, 0]];
    G.face([[0.8, FB - 0.6, 0], [0.8, 3.45, 0], [0.8, FB, RZ], [0.8, FB - 0.6, RZ]], mul(pal.rock, 0.84), NA); G.face(ramp, mul(pal.earth, 1.02), [0, 0.45, 0.89]);
    for (let i = 1; i < 8; i++) { const b = lerp(FB, 3.45, i / 8), z = lerp(RZ, 0, i / 8); G.line([[0.05, b, z + 0.01], [0.75, b, z + 0.01]], G.col(mul(pal.timber, 0.8), NZ), 2.6); }
    for (let i = 0; i < 6; i++) G.stone([0.76 + 0.2 * hash(75, i), 1.9 + i * 0.24 + 0.1 * hash(77, i), 0], 0.07 + 0.09 * hash(78, i), 0.1, 0.03 + 0.05 * hash(76, i), mul(pal.rock, 0.9), 340 + i);       // rubble, not stored blocks
    // talus and half-buried boulders: the rock runs into the floor instead of standing on it
    for (let i = 0; i < 46; i++) { const a = 0.85 + 5.15 * hash(85, i), big = hash(86, i) > 0.82, r = big ? 0.2 : 0.06 + 0.07 * hash(87, i); G.stone([a, FB - 0.04 + (big ? 0 : 0.2 * hash(88, i)), 0], r, r * 0.8, r * (big ? 0.75 : 0.45), mul(pal.rock, 0.86 + 0.18 * hash(89, i)), 400 + i); }
    if (st >= 2) for (let j = 0; j < 4; j++) { const b0 = FB + j * 0.44; for (let h = 0; h < RZ * (1 - (b0 - FB) / 1.95) - 0.1; h += 0.16) G.box(0.8, b0 + (h * 6 % 2 ? 0.1 : 0), h, 0.9, Math.min(3.3, b0 + 0.42), h + 0.14, mul(mix(pal.stone, [180, 150, 120], 0.35), 0.95 + 0.1 * hash(j, h * 100 | 0))); }
    if (st === 3) { for (let a = 1.1; a < 5.9; a += 0.55) G.line([[a, 0.92, 1.62 - Math.max(0, (a - 5.2) * 0.55)], [a, 0.92, 2.14 - Math.max(0, (a - 5.2) * 0.55)]], G.col([226, 180, 56], NB), 2.2); G.line([[1.1, 0.92, 2.14], [5.2, 0.92, 2.14], [5.9, 0.92, 1.76]], G.col([226, 180, 56], NB), 2.2); }
  }
  // tool shed (stage 1 open lean-to, 2 timber shed, 3 site office)
  function shed(G, D) {
    const pal = D.pal, st = D.stage;
    const [hi, lo] = root.EFEIScale.LEANTO.shed;
    if (st === 1) { for (const a of [0.3, 1.2]) { G.beam([a, 3.55, 0], [a, 3.55, hi - 0.07], pal.timber, 3.6); G.beam([a, 4.15, 0], [a, 4.15, lo], pal.timber, 3.6); }
      for (let i = 0; i < 4; i++) G.line([[0.45 + i * 0.2, 3.65, 0.02], [0.48 + i * 0.2, 3.6, 0.55]], G.col([150, 112, 72], NB), 2.2), G.line([[0.43 + i * 0.2, 3.6, 0.53], [0.54 + i * 0.2, 3.6, 0.55]], G.col([92, 98, 106], NB), 4);
      G.box(0.5, 3.85, 0, 0.9, 4.05, 0.2, mul(pal.timber, 0.9));
      const roof = [[0.18, 3.45, hi], [1.34, 3.45, hi], [1.34, 4.28, lo], [0.18, 4.28, lo]]; G.face(roof, pal.roof, [0, 0.34, 0.94]); for (let a = 0.32; a < 1.3; a += 0.14) G.line([[a, 3.45, hi + 0.01], [a, 4.28, lo + 0.01]], 'rgba(30,20,14,.3)', 1.3); Common.snow(G, roof); }
    else { const h = { ...root.EFEIScale.HOUSES.shed(st), winB: [0.34], winA: [0] };
      Object.assign(h, st === 2 ? { wall: pal.plank, kind: 'plank', gableKind: 'plank' } : { wall: [196, 190, 172], kind: 'plaster', gableKind: 'plank', roof: [74, 92, 112], roofKind: 'pantile' });
      Common.house(G, D, h, pal); Common.snow(G, [[h.a0 - 0.1, 3.875, h.zr + 0.02], [h.a1 + 0.1, 3.875, h.zr + 0.02], [h.a1 + 0.1, 4.38, h.ze - 0.07], [h.a0 - 0.1, 4.38, h.ze - 0.07]]); }
  }
  function live(G, D, s) {
    const pal = D.pal, st = D.stage, timber = st === 3 ? [214, 172, 48] : pal.timber, items = [], add = (d, f) => items.push([d, f]);
    // lower face with the three working places; each keeps its own depth. Repainted only while a face is being worked back
    const deep = D.variant === 'pit', down = deep ? PIT.depth : 0, P = deep ? G.shift(-down) : G, F = deep ? G.shift(-down, -PIT.back) : G, below = paint => deep ? inPit(G, paint) : paint();
    const facePaint = G => {
    // lower face with the three working places; each keeps its own depth
    cliff(G, D, 0.8, 1.55, FB, 0, 0.95, 500, { ledge: 0.55 }); cliff(G, D, 3.71, 6.2, FB, 0, 0.95, 520, { ledge: 0.55 });
    cliff(G, D, 2.21, 2.3, FB, 0, 0.95, 530, { ledge: 0.55 }); cliff(G, D, 2.96, 3.05, FB, 0, 0.95, 540, { ledge: 0.55 });
    for (let j = 0; j < 3; j++) { const a0 = PR.SLOTS[j], a1 = a0 + BLK[0], b = FB - s.recess[j];
      // the rock left above the working place, with its ledge; below it the niche
      if (b < FB - 0.005) G.face([[a0, b, 0.004], [a1, b, 0.004], [a1, FB + 0.02, 0.004], [a0, FB + 0.02, 0.004]], mul(pal.rock, 1.2), NZ);
      cutFace(G, D, a0, a1, b, 0, BLK[2] + 0.02, 400 + j);
      cliff(G, D, a0, a1, FB - 0.02, BLK[2] + 0.06, 0.95, 410 + j, { ledge: 0.55 });
      if (b < FB - 0.05) G.face([[a0, b, BLK[2] + 0.02], [a1, b, BLK[2] + 0.02], [a1, FB - 0.02, BLK[2] + 0.08], [a0, FB - 0.02, BLK[2] + 0.08]], mul(pal.rock, 0.5), NB); }
    };
    if (deep) below(() => { cliff(F, D, PIT.a0, 1.55, FB, 0, down - 0.14, 500, { ledge: 0.55, level: true }); facePaint(F); strata(F, PIT.a0, 1.55, FB + 0.06, [0.22, 0.5, 0.72]); strata(F, 3.75, PIT.a1, FB + 0.06, [0.22, 0.5, 0.72]); });
    else D.keep('face', [0.7, 0.3, 0, 6.3, 1.6, 1.3], s.recess.map(r => r.toFixed(3)).join(','), facePaint);
    // the block of this cycle
    const bl = s.block;
    // how far the block or the hook is below the ground: all the way at the face, rising with the lift
    const out = [s.slotA, s.faceB + 0.5], over = q => Math.abs(q[0] - out[0]) < 0.02 && Math.abs(q[1] - out[1]) < 0.02;
    const sunk = !deep || !bl ? 0 : bl.place === 'face' || bl.place === 'pried' ? down : bl.place === 'hoist' && over(bl.p) ? down * (1 - clamp(bl.p[2] / 1.05, 0, 1)) : 0;
    const drawBlock = () => { const G0 = G, H = sunk > 0.001 ? G0.shift(-sunk) : G0; const paint = () => blockOn(H); sunk > 0.001 ? inPit(G0, paint) : paint(); };
    const blockOn = G => { const p = bl.p, z = p[2], k = 1 - bl.crushed; if (bl.place === 'face') { const b = p[1] + BLK[1] + 0.012;
          if (s.drill > 0.02) { for (let i = 0; i < 4; i++) { if (s.drill * 4 < i) break; const q = G.px([p[0] + 0.08 + i * 0.17, b, BLK[2] - 0.02]); G.c.fillStyle = 'rgba(30,22,18,.85)'; G.c.beginPath(); G.c.arc(q[0], q[1], G.lw(2.2), 0, TAU); G.c.fill(); G.line([[p[0] + 0.08 + i * 0.17, b, BLK[2] + 0.07], [p[0] + 0.08 + i * 0.17, b, BLK[2] - 0.01]], G.col([92, 98, 106], NB), 2.4); } }
          G.soft(0.25, () => { G.line([[p[0] + 0.01, b, 0.02], [p[0] + 0.01, b, BLK[2]], [p[0] + BLK[0] - 0.01, b, BLK[2] - 0.02], [p[0] + BLK[0] - 0.01, b, 0.02]], 'rgba(48,36,24,.45)', 1.2); });
          if (s.crack > 0.02) { const pts = [[p[0] + 0.02, b, BLK[2] - 0.02], [p[0] + 0.22, b, BLK[2] - 0.06], [p[0] + 0.4, b, BLK[2] - 0.01], [p[0] + BLK[0] - 0.02, b, BLK[2] - 0.05]]; G.line(pts.slice(0, 2 + Math.floor(s.crack * 2.6)), 'rgba(24,16,12,.9)', 1 + 2 * s.crack); G.line([[p[0] + 0.02, b, BLK[2] - 0.02], [p[0] + 0.02, b, 0.03]], 'rgba(24,16,12,.7)', 1 + s.crack); G.line([[p[0] + BLK[0] - 0.02, b, BLK[2] - 0.05], [p[0] + BLK[0] - 0.02, b, 0.03]], 'rgba(24,16,12,.7)', 1 + s.crack); } }
        else { G.stone([p[0] + BLK[0] * bl.crushed * 0.5, p[1] + BLK[1] * bl.crushed * 0.5, z - BLK[2] * bl.crushed * 0.6], BLK[0] * (0.35 + 0.65 * k), BLK[1] * (0.35 + 0.65 * k), BLK[2] * (0.35 + 0.65 * k), mul(mix(pal.rock, [204, 176, 140], 0.2), 0.98), 41);
          if (bl.crushed < 0.2 && G.s > 0.3) { G.line([[p[0] + 0.14, p[1] + BLK[1] + 0.006, z + BLK[2]], [p[0] + 0.22, p[1] + BLK[1] + 0.006, z + BLK[2] * 0.5], [p[0] + 0.18, p[1] + BLK[1] + 0.006, z + 0.03]], 'rgba(50,38,28,.55)', 1.4); G.line([[p[0] + BLK[0] + 0.004, p[1] + BLK[1] * 0.5, z + BLK[2] * 0.9], [p[0] + BLK[0] + 0.004, p[1] + BLK[1] * 0.2, z + BLK[2] * 0.35]], 'rgba(50,38,28,.5)', 1.3); } } };
    if (bl && (bl.place === 'face' || bl.place === 'pried')) add(bl.place === 'face' ? 3 : bl.p[0] + bl.p[1] + 0.3, drawBlock);
    for (const [i, w] of s.workers.entries()) add(w.p[0] + w.p[1] + 0.2, () => { const who = Object.assign({ work: D.beat }, w); if (deep && i === 0) below(() => P.person(w.p, Object.assign(who, who.aim ? { aim: who.aim } : null), D.looks[i])); else G.person(w.p, who, D.looks[i]); });
    // narrow track with the tipping trolley, rising to the crusher
    const rail = b => [[2.9, b, 0.04], [3.75, b, 0.04], [4.45, b, 0.6], [4.82, b, 0.6]];
    add(5.6, () => D.keep('track', [2.8, 3.1, 0, 4.95, 3.7, 0.8], '', G => { for (let a = 2.95; a < 4.8; a += 0.17) { const z = PR.trackZ(a) - 0.09; G.line([[a, TB - 0.19, z], [a, TB + 0.19, z]], G.col(mul(pal.timber, 0.7), NZ), 3.2); } for (const b of [TB - 0.13, TB + 0.13]) G.line(rail(b), G.col([150, 156, 164], NB), 2.6);
      for (const a of [4.45, 4.75]) G.beam([a, TB + 0.14, 0], [a, TB + 0.14, 0.52], pal.timber, 3.6); }));
    const t = s.trolley;
    const trolleyDraw = () => { const a = t.a, z = t.z - 0.06, lift = 0.16 * t.tilt; for (const d of [-0.2, 0.2]) G.wheel([a + d, TB + 0.15, z + 0.03], 0.075, -t.dist / 0.075, [96, 100, 108], [44, 44, 48], 4);
      G.box(a - 0.3, TB - 0.17, z + 0.08, a + 0.3, TB + 0.17, z + 0.13, [80, 70, 60]); G.face([[a - 0.34, TB - 0.21, z + 0.15], [a + 0.34, TB - 0.21, z + 0.15], [a + 0.34, TB + 0.21, z + 0.15 + lift], [a - 0.34, TB + 0.21, z + 0.15 + lift]], [122, 90, 62], NZ); G.line([[a - 0.34, TB + 0.21, z + 0.15 + lift], [a + 0.34, TB + 0.21, z + 0.15 + lift]], G.col([70, 72, 78], NB), 3); };
    add(t.a + TB - 0.2, trolleyDraw);
    if (bl && bl.place === 'trolley') add(t.a + TB - 0.1, drawBlock);
    // engine, drive belt and jaw crusher
    add(8.2, () => { const eg = s.engine, ex = 5.95, ez = 0.3;
      G.box(5.75, 2.5, 0, 6.15, 3.02, 0.14, [62, 56, 52]); if (st === 3) { G.box(5.82, 2.58, 0.14, 6.1, 2.96, 0.46, [66, 106, 130]); } else { G.log([5.95, 2.5, 0.34], 0.48, 0.17, 'b', 0, st === 2 ? [70, 96, 76] : [66, 70, 76], [110, 114, 122]); G.line([[5.95, 2.6, 0.5], [5.95, 2.6, st === 2 ? 1.25 : 0.95]], G.col([46, 46, 50], NB), 5); Common.smoke(G, [5.95, 2.6, st === 2 ? 1.3 : 1.0], Math.max(0.18, eg.power), D.still ? 0 : D.work, 17); }
      const C = CR; G.box(C.a0, C.b0, 0, C.a1, C.b1, 0.16, pal.stone); const body = st === 3 ? [66, 106, 130] : [98, 86, 80];
      G.box(C.a0 + 0.06, C.b0 + 0.06, 0.16, C.a1 - 0.06, C.b1 - 0.02, 0.72, body);
      // the two jaws seen through the front: the moving one swings towards the fixed one
      const sw = 0.045 * (eg.power > 0.02 ? Math.sin(eg.angle * 2.2) : 0.3), b = C.b1 - 0.015; G.face([[C.a0 + 0.12, b, 0.2], [C.a0 + 0.56, b, 0.2], [C.a0 + 0.56, b, 0.7], [C.a0 + 0.12, b, 0.7]], [30, 26, 24], NB);
      G.face([[C.a0 + 0.14, b + 0.004, 0.68], [C.a0 + 0.24, b + 0.004, 0.68], [C.a0 + 0.29, b + 0.004, 0.24], [C.a0 + 0.14, b + 0.004, 0.24]], [132, 138, 146], NB); G.face([[C.a0 + 0.54, b + 0.004, 0.68], [C.a0 + 0.44 - sw, b + 0.004, 0.68], [C.a0 + 0.33 - sw * 0.4, b + 0.004, 0.24], [C.a0 + 0.54, b + 0.004, 0.24]], [158, 164, 172], NB);
      // hopper
      const top = [[C.a0 - 0.04, C.b0 - 0.04, 1.02], [C.a1 + 0.02, C.b0 - 0.04, 1.02], [C.a1 + 0.02, C.b1 + 0.02, 1.02], [C.a0 - 0.04, C.b1 + 0.02, 1.02]];
      G.face([top[0], top[1], [C.a1 - 0.1, C.b0 + 0.1, 0.72], [C.a0 + 0.1, C.b0 + 0.1, 0.72]], mul(body, 0.55), NB);
      if (bl && (bl.place === 'hopper')) drawBlock();
      G.face([top[3], top[2], [C.a1 - 0.08, C.b1 - 0.04, 0.72], [C.a0 + 0.08, C.b1 - 0.04, 0.72]], mul(body, 1.12), NB); G.face([top[1], top[2], [C.a1 - 0.08, C.b1 - 0.04, 0.72], [C.a1 - 0.1, C.b0 + 0.1, 0.72]], body, NA); G.line(top, G.col([128, 132, 140], NZ), 2.4, true);
      // belt from the engine to the flywheel of the crusher
      const fl = [C.a1 - 0.14, C.b1 + 0.09, 0.42], pu = [ex, C.b1 + 0.09, ez];
      G.line([[fl[0], C.b1 - 0.02, fl[2]], fl], G.col([96, 100, 108], NB), 4); G.line([[pu[0], 3.0, pu[2]], pu], G.col([96, 100, 108], NB), 4);
      G.wheel(fl, 0.25, -eg.angle * 0.11 / 0.25, [150, 60, 46], [52, 48, 46], 5); G.wheel(pu, 0.11, -eg.angle, [120, 124, 132], [62, 64, 70], 4); G.belt(pu, 0.115, fl, 0.258, eg.angle * 0.11);
      if (st === 3) { G.box(C.a0 - 0.02, C.b0 - 0.02, 1.42, C.a1 + 0.04, C.b1 + 0.04, 1.5, [104, 122, 138]); for (const q of [[C.a0, C.b0], [C.a1, C.b0], [C.a0, C.b1]]) G.beam([q[0], q[1], 0.9], [q[0], q[1], 1.42], [90, 96, 104], 2.6); Common.snow(G, [[C.a0 - 0.02, C.b0 - 0.02, 1.51], [C.a1 + 0.04, C.b0 - 0.02, 1.51], [C.a1 + 0.04, C.b1 + 0.04, 1.51], [C.a0 - 0.02, C.b1 + 0.04, 1.51]]); } });
    // chute or conveyor to the stone pile
    add(8.9, () => { const from = [5.0, 3.16, 0.3], to = [4.95, 3.8, st === 1 ? 0.18 : 0.62], run = s.made * 40;
      if (st === 1) { G.face([[from[0] - 0.14, from[1], from[2]], [from[0] + 0.14, from[1], from[2]], [to[0] + 0.14, to[1], to[2]], [to[0] - 0.14, to[1], to[2]]], mul(pal.timber, 1.05), NZ); for (const d of [-0.14, 0.14]) G.line([[from[0] + d, from[1], from[2] + 0.05], [to[0] + d, to[1], to[2] + 0.05]], G.col(mul(pal.timber, 0.8), NB), 2.6); }
      else { for (const d of [-0.12, 0.12]) G.beam([to[0] + d, to[1] - 0.06, 0], [to[0] + d, to[1] - 0.06, to[2] - 0.04], [90, 96, 104], 2.6); G.face([[from[0] - 0.12, from[1], from[2]], [from[0] + 0.12, from[1], from[2]], [to[0] + 0.12, to[1], to[2]], [to[0] - 0.12, to[1], to[2]]], [48, 46, 46], NZ); for (const d of [-0.13, 0.13]) G.line([[from[0] + d, from[1], from[2] + 0.02], [to[0] + d, to[1], to[2] + 0.02]], G.col(st === 3 ? [214, 172, 48] : [110, 116, 124], NB), 2.6); G.line(G.ring(to, 0.05, 'a', 8), G.col([160, 166, 174], NB), 3, true); }
      if (s.made > 0.01 && s.made < 0.99) for (let i = 0; i < 6; i++) { const q = (run * 0.09 + i / 6) % 1; G.stone([lerp(from[0], to[0], q) - 0.05, lerp(from[1], to[1], q) - 0.04, lerp(from[2], to[2], q) + 0.02], 0.09, 0.08, 0.06, mul(pal.rock, 1.18), 600 + i); } });
    // usable stone in a bin of planks, spoil beside it (darker, finer)
    add(9.2, () => { const c = [4.95, 3.98, 0.0]; G.box(4.45, 3.62, 0, 4.52, 4.34, st === 1 ? 0.2 : 0.36, st >= 2 ? pal.stone : pal.timber);
      if (s.pile > 0.01) G.heap(c, 0.2 + 0.22 * Math.min(1, s.pile * 3), 0.16 + 0.18 * Math.min(1, s.pile * 3), 0.4 * s.pile + 0.03, mul(pal.rock, 1.03), 91, 30);
      for (let i = 0; i < Math.round(11 * s.pile); i++) G.stone([c[0] - 0.34 + 0.6 * hash(92, i), c[1] - 0.02 + 0.3 * hash(93, i), 0.02 + 0.06 * hash(94, i)], 0.13, 0.11, 0.09, mul(pal.rock, 1.06), 700 + i); });
    add(9.4, () => { G.heap([5.82, 3.72, 0], 0.3, 0.34, 0.3 * s.waste, mul(mix(pal.rock, [96, 74, 54], 0.6), 0.85), 95, 30); });
    add(5.3, () => D.keep('shed', [0, 3.3, 0, 1.6, 4.45, 2.0], '', H => shed(H, D)));
    // derrick: mast with stays, boom pivoting at its foot, rope and chain to the load
    add(s.tip[0] + s.tip[1] + 0.7, () => { const tip = s.tip, dx = tip[0] - MAST[0], dy = tip[1] - MAST[1], r = Math.hypot(dx, dy), tz = PIVOT + Math.sqrt(Math.max(0.04, BOOM * BOOM - r * r)), top = [MAST[0], MAST[1], 2.6], end = [tip[0], tip[1], tz], steel = st === 3;
      for (const g of [[2.55, 1.0, 1.55], [5.3, 1.0, 1.55]]) G.line([top, g], G.col([58, 54, 50], NB), 1.2);
      if (deep) below(() => { G.box(MAST[0] - 0.26, MAST[1] - 0.26, -down, MAST[0] + 0.3, MAST[1] + 0.3, 0, mul(pal.rock, 0.92)); strata(G, MAST[0] - 0.26, MAST[0] + 0.3, MAST[1] + 0.305, [-0.64, -0.32]); });
      G.box(MAST[0] - 0.18, MAST[1] - 0.18, 0, MAST[0] + 0.18, MAST[1] + 0.18, 0.12, pal.stone);
      G.beam([MAST[0], MAST[1], 0.1], top, timber, steel ? 5 : 7);
      if (steel) for (let z = 0.3; z < 2.4; z += 0.28) G.line([[MAST[0] - 0.07, MAST[1], z], [MAST[0] + 0.07, MAST[1], z + 0.28]], G.col([150, 118, 40], NB), 1.6);
      G.beam([MAST[0], MAST[1], PIVOT], end, steel ? timber : mul(timber, 1.1), steel ? 4.4 : 5.6);
      G.line([top, end], G.col([44, 40, 36], NB), 1.6); G.line(G.ring(end, 0.06, 'b', 8), G.col([150, 156, 164], NB), 2.2, true);
      // winch at the foot turns with the rope
      const turn = s.hookZ * 9 + r * 5; G.log([MAST[0] + 0.12, MAST[1] + 0.04, 0.34], 0.26, 0.1, 'b', turn, [96, 100, 108], [140, 146, 154]); G.line([[MAST[0] + 0.25, MAST[1] + 0.31, 0.34], [MAST[0] + 0.25 + 0.14 * Math.cos(turn), MAST[1] + 0.31, 0.34 + 0.14 * Math.sin(turn)]], G.col([70, 74, 80], NB), 2.6); G.line([[MAST[0] + 0.25, MAST[1] + 0.17, 0.38], [MAST[0] + 0.02, MAST[1], 2.5]], G.col([44, 40, 36], NB), 1.2);
      if (st === 2) { G.box(MAST[0] - 0.42, MAST[1] - 0.14, 0, MAST[0] - 0.18, MAST[1] + 0.14, 0.14, [62, 56, 52]); G.box(MAST[0] - 0.4, MAST[1] - 0.1, 0.14, MAST[0] - 0.2, MAST[1] + 0.1, 0.55, [70, 96, 76]); Common.smoke(G, [MAST[0] - 0.3, MAST[1], 0.6], 0.3, D.still ? 0 : D.work, 23); }
      if (bl && bl.place === 'hoist') drawBlock();
      const low = !deep ? 0 : bl && bl.place === 'hoist' ? sunk : Math.hypot(tip[0] - out[0] - BLK[0] / 2, tip[1] - out[1] - BLK[1] / 2) < 0.05 ? down * clamp((1.25 - s.hookZ) / (1.25 - BLK[2] - 0.22), 0, 1) : 0;
      const hook = [tip[0], tip[1], s.hookZ - low]; G.line([end, hook], G.col([40, 36, 32], NB), 1.8);
      const hw = s.hooked ? BLK[0] * 0.44 : 0.07, hh = s.hooked ? 0.22 : 0.12; for (const d of [-1, 1]) G.line([hook, [hook[0] + hw * d, hook[1], hook[2] - hh]], G.col([92, 96, 104], NB), 2.2); });
    if (s.wagon) add(10.8, () => Common.vehicle(G, D, [s.wagon.p[0], s.wagon.p[1]], s.wagon.dist, s.wagon.moving, s.wagon.fade, H => { const k = Math.round(10 * s.wagon.load); for (let i = 0; i < k; i++) H.stone([s.wagon.p[0] + 0.14 + (i % 5) * 0.4, s.wagon.p[1] - 0.2 + (i % 2) * 0.16 + (i > 4 ? 0.08 : 0), 0.36 + (i > 4 ? 0.14 : 0)], 0.3, 0.22, 0.15, mul(pal.rock, 1.2), 800 + i); }));
    add(1.2 + 3.3, () => Common.lamp(G, D, [1.0, deep ? PIT.b1 + 0.14 : 3.05], st === 1 ? 1.2 : 1.35));
    add(10.2, () => Common.lamp(G, D, [5.9, 4.15], st === 1 ? 1.2 : 1.3));
    if (st === 3) add(9.9, () => { for (let a = 1.6; a < 4.3; a += 0.55) G.line([[a, 4.3, 0], [a, 4.3, 0.52]], G.col([226, 180, 56], NB), 2.4); G.line([[1.6, 4.3, 0.52], [4.35, 4.3, 0.52]], G.col([226, 180, 56], NB), 2.2); });
    items.sort((p, q) => p[0] - q[0]); for (const it of items) it[1]();
    if (s.striking && !D.still) below(() => Common.spray(P, [s.slotA + 0.34, s.faceB + 0.04, 0.4], D.work, mul(pal.rock, 1.25), 12, 0.26, 1));
    if (s.dust > 0.02 && !D.still) below(() => dustCloud(P, [s.slotA + 0.33, s.faceB + 0.4, 0.05], s.dust));
    if (s.made > 0.02 && s.made < 0.98 && !D.still) dustCloud(G, [5.1, 2.9, 0.95], 0.5);
  }
  function dustCloud(G, p, k) { const c = G.c; for (let i = 0; i < 9; i++) { const q = G.px([p[0] + (hash(96, i) - 0.5) * 0.8 * (0.5 + k), p[1] + (hash(97, i) - 0.5) * 0.4, p[2] + hash(98, i) * 0.35 * (1.2 - k * 0.4)]); c.fillStyle = G.K.css(G.K.dim([206, 190, 166]), +(0.3 * k).toFixed(3)); c.beginPath(); c.arc(q[0], q[1], G.lw(8 + 12 * hash(99, i)), 0, TAU); c.fill(); } }
  const lights = D => [[[1.14, D.variant === 'pit' ? PIT.b1 + 0.14 : 3.05, D.stage === 1 ? 1.11 : 1.26], 2.3, '#ffc070', 0.75], [[6.04, 4.15, D.stage === 1 ? 1.11 : 1.21], D.stage === 3 ? 2.7 : 2.0, D.stage === 3 ? '#e8f2ff' : '#ffc070', 0.65]].concat(D.stage > 1 ? [[[1.05, 4.3, 0.5], 1.0, '#ffbc6a', 0.45]] : []);
  (root.EFEIBuildings = root.EFEIBuildings || {}).quarry = { back, live, lights, hillZ, crest };
})(typeof globalThis !== 'undefined' ? globalThis : this);
