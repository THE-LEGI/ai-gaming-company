// Phase 2: farm, bakery, watermill, fishing hut, garden, grain field, windmill.
(function (root) {
  'use strict';
  const V = root.EFVillageKit || require('./kit.js'), Vg = root.EFVillage || require('./village.js'), { pick, hash, mul, mix, lerp, NA, NB, NZ, TAU, dot } = V;
  const dry = c => c.region === 'arid';
  const win = (s, c, u, z, w, h, extra) => Object.assign({ s, c, u, z, w, h }, extra);
  // roof of the region over walls b, eaves ze, ridge zr
  function cover(G, c, b, ze, zr, rgb) { return dry(c) ? V.flatRoof(G, b, ze, c.pal, c.seed) : V.roof(G, b, ze, zr, 0.14, rgb || pick(c.pal.roof, c.seed, 1), c.pal.roofKind, [c.region === 'alpine' ? 'board' : 'plain', c.region === 'alpine' ? c.pal.plank : c.pal.plaster], c.seed); }
  function shell(G, c, b, floor, ze, kind, rgb) { G.cast(b[0], b[1], b[2], b[3], ze + 0.4, 0.8); V.plinth(G, b, floor, c.pal, c.seed); V.walls(G, b, floor, ze, kind, rgb, c.seed, c.pal); }
  function openings(G, c) { for (const w of c.plan.windows) V.window(G, w, c.pal, c.seed); for (const d of c.plan.doors) V.door(G, d, c.pal); }
  const hay = (G, x, y, z, s) => { G.box(x - s, y - s * 0.7, z, x + s, y + s * 0.7, z + s, [206, 170, 84], [222, 190, 100]); G.soft(0.3, () => { for (const k of [-0.5, 0.5]) G.line([[x + k * s, y + s * 0.7, z], [x + k * s, y + s * 0.7, z + s], [x + k * s, y - s * 0.7, z + s]], G.col([150, 110, 56], NZ), G.lw(1.6)); }); };
  function hen(G, x, y, peck, rgb) { G.foot(x, y, 0.06, 0.06, 0.2); dot(G, [x, y, 0.09], 0.065, rgb); const h = [x + 0.07, y, 0.16 - 0.1 * peck]; G.line([[x + 0.02, y, 0.11], h], G.col(rgb, NB), G.lw(3)); dot(G, h, 0.032, rgb); dot(G, [h[0], h[1], h[2] + 0.035], 0.012, [200, 60, 48]); dot(G, [h[0] + 0.035, h[1], h[2] - 0.004], 0.012, [226, 160, 60]); G.line([[x - 0.06, y, 0.1], [x - 0.11, y, 0.17]], G.col(mul(rgb, 0.8), NB), G.lw(3)); }

  // ---- farm: barn with a cart-wide gate, hay loft with hoist, trough and hens (parcel of 'barn'; the yard of the parcel lies in front and stays free)
  Vg.add('farm', { phase: 2, box: [-1.68, -1.24, 1.8, 1.3], height: 3.0, provisionalHeight: 2.2, cart: true, animated: ['hens', 'windows'],
    plan() { const body = [-1.5, -1.05, 0.9, 0.62]; return { body, floor: 0.08, ze: 1.65, zr: 2.6, doors: [{ s: 'B', c: 0.62, u: -0.35, z: 0.08, w: 1.05, h: 1.24, rgb: [150, 84, 58] }, { s: 'A', c: 0.9, u: 0.22, z: 0.08, rgb: [104, 76, 54] }],
      windows: [win('B', 0.62, 0.52, 0.72, 0.28, 0.32), win('B', 0.62, -1.2, 0.72, 0.28, 0.32), win('A', 0.9, -0.6, 0.72, 0.3, 0.36)], lamps: [[0.36, 0.72, 1.4]], notice: [-0.3, 0, 2.95] }; },
    draw(G, c) { const P = c.plan, b = P.body; V.ground(G, [-1.64, -1.2, 1.76, 1.26], c.pal.earth, 0.62); V.path(G, [-0.35, 0.66], [-0.35, 1.28], 0.95, c.pal, c.seed);
      shell(G, c, b, P.floor, P.ze, dry(c) ? 'plaster' : 'board', dry(c) ? c.pal.plaster : c.region === 'lowland' ? [156, 72, 56] : c.pal.plank);
      V.seg(G, 'B', b[3], b[0], 1.42, b[2], 1.42, G.col(c.pal.trim, NB), G.lw(3));
      cover(G, c, b, P.ze, P.zr); openings(G, c);
      // loft hatch in the gable with hoist beam, rope and hook
      const z = dry(c) ? 1.12 : 1.72, y = dry(c) ? -0.1 : -0.21; V.quad(G, 'A', b[2], y - 0.2, y + 0.2, z, z + (dry(c) ? 0.38 : 0.42), [60, 42, 32], 0.012); V.quad(G, 'A', b[2], y - 0.2, y - 0.02, z + 0.02, z + 0.16, [214, 180, 92], 0.016);
      const top = dry(c) ? 1.62 : 2.26; G.beam([b[2], y, top], [b[2] + 0.34, y, top], c.pal.wood, G.lw(4)); G.line([[b[2] + 0.3, y, top], [b[2] + 0.3, y, 0.9]], G.col([172, 150, 110], NA), G.lw(1.4)); dot(G, [b[2] + 0.3, y, 0.88], 0.028, [90, 92, 96]);
      // hay under a small pent roof at the gable, water trough
      for (const [x, y2, z2] of [[1.22, -0.8, 0], [1.22, -0.45, 0], [1.24, -0.63, 0.24]]) hay(G, x, y2, z2, 0.2);
      G.box(1.15, 0.6, 0, 1.55, 0.86, 0.2, c.pal.plank); G.face([[1.18, 0.63, 0.19], [1.52, 0.63, 0.19], [1.52, 0.83, 0.19], [1.18, 0.83, 0.19]], [100, 150, 170], NZ);
      V.barrel(G, -1.5, 0.86, c.pal); V.fence(G, [[0.75, 1.18], [1.72, 1.18], [1.72, -1.0]], c.pal, 0.34); },
    move(G, c) { for (let i = 0; i < 4; i++) { const t = c.t * 0.6 + i * 1.9, k = c.active && !c.e.reducedMotion ? 1 : 0; hen(G, 0.3 + (i % 3) * 0.38 + k * 0.1 * Math.sin(t * 0.7 + i), 0.85 + (i % 2) * 0.22, k * Math.max(0, Math.sin(t * 3 + i)), [[226, 218, 204], [166, 104, 62], [232, 226, 214], [120, 84, 60]][i]); } } });

  // ---- bakery: shop window with bread, awning, domed stone oven with its own chimney
  Vg.add('bakery', { phase: 2, box: [-1.3, -1.2, 1.3, 1.2], height: 2.8, provisionalHeight: 2.4, animated: ['smoke', 'oven glow', 'windows'],
    plan() { const body = [-1.15, -1.0, 0.42, 0.42]; return { body, floor: 0.2, ze: 1.72, zr: 2.38, doors: [{ s: 'B', c: 0.42, u: -0.72, z: 0.2, rgb: [128, 78, 52] }],
      windows: [win('B', 0.42, -0.02, 0.56, 0.62, 0.56), win('A', 0.42, -0.58, 0.68, 0.3, 0.42, { curtain: true }), win('A', 0.42, 0.02, 0.68, 0.3, 0.42, { curtain: true })], chimneys: [[-0.75, -0.55]], smoke: [[0.9, -0.5, 1.7]], lamps: [[-0.36, 0.5, 1.15]], notice: [-0.35, -0.3, 2.75] }; },
    draw(G, c) { const P = c.plan, b = P.body, wall = pick([c.pal.plaster, [226, 196, 140], [214, 204, 190]], c.seed, 4); V.ground(G, [-1.26, -1.16, 1.26, 1.16], c.pal.stone, 0.4); V.path(G, [-0.72, 0.46], [-0.72, 1.18], 0.5, c.pal, c.seed);
      shell(G, c, b, P.floor, P.ze, dry(c) ? 'plaster' : c.region === 'lowland' ? 'brick' : 'timber', c.region === 'lowland' ? c.pal.brick : wall);
      cover(G, c, b, P.ze, P.zr); openings(G, c);
      // loaves behind the shop window
      for (let i = 0; i < 5; i++) dot(G, [-0.26 + i * 0.12, 0.45, 0.66], 0.05, [208, 146, 74]);
      // striped awning on two brackets
      for (let i = 0; i < 6; i++) { const u0 = -0.38 + i * 0.12, col = i % 2 ? [232, 224, 206] : [172, 72, 58]; G.face([[u0, 0.42, 1.38], [u0 + 0.12, 0.42, 1.38], [u0 + 0.12, 0.72, 1.2], [u0, 0.72, 1.2]], col, [0, 0.5, 0.87]); G.face([[u0, 0.72, 1.2], [u0 + 0.12, 0.72, 1.2], [u0 + 0.12, 0.72, 1.14], [u0, 0.72, 1.14]], mul(col, 0.9), NB); }
      // hanging sign with a pretzel
      G.beam([-1.08, 0.42, 1.55], [-1.08, 0.72, 1.55], c.pal.wood, G.lw(3)); G.face([[-1.22, 0.68, 1.22], [-0.94, 0.68, 1.22], [-0.94, 0.68, 1.5], [-1.22, 0.68, 1.5]], [92, 62, 44], NB); for (const dx of [-0.055, 0.055]) G.line(G.ring([-1.08 + dx, 0.69, 1.37], 0.055, 'b', 12), G.col([232, 174, 84], NB), G.lw(3), true);
      // bench with bread basket
      G.box(-0.4, 0.62, 0.24, 0.2, 0.84, 0.3, c.pal.plank); for (const x of [-0.36, 0.16]) G.line([[x, 0.8, 0], [x, 0.8, 0.24]], G.col(c.pal.wood, NB), G.lw(3)); for (let i = 0; i < 4; i++) dot(G, [-0.3 + i * 0.13, 0.73, 0.34], 0.048, mul([208, 146, 74], 0.9 + 0.2 * hash(c.seed, i)));
      // oven: stone base, brick dome, mouth to the front, chimney; split wood beside it
      G.cast(0.55, -0.85, 1.2, -0.1, 0.8, 0.6); G.box(0.55, -0.85, 0, 1.2, -0.1, 0.42, c.pal.stone);
      const dome = []; for (let j = 0; j <= 3; j++) { const k = Math.cos(j / 3 * 1.35), ring = []; for (let i = 0; i < 12; i++) ring.push([0.875 + 0.33 * k * Math.cos(i / 12 * TAU), -0.475 + 0.37 * k * Math.sin(i / 12 * TAU), 0.42 + 0.4 * Math.sin(j / 3 * 1.35)]); dome.push(ring); }
      for (let j = 0; j < 3; j++) G.hullFill(dome[j].concat(dome[j + 1]).map(G.px), G.col(mul(c.pal.brick, 0.92 + j * 0.09), NB));
      G.box(0.84, -0.58, 0.8, 0.98, -0.44, 1.55, c.pal.brick); G.box(0.82, -0.6, 1.55, 1.0, -0.42, 1.62, c.pal.stone);
      V.quad(G, 'B', -0.1, 0.74, 1.02, 0.44, 0.66, [46, 30, 24], 0.004);
      for (let i = 0; i < 9; i++) G.log([0.62 + (i % 3) * 0.16 + (i > 5 ? 0.08 : 0), 0.18, 0.06 + Math.floor(i / 3) * 0.11], 0.3, 0.055, 'b', 0, c.pal.wood, c.pal.plank);
      V.sack(G, 1.02, 0.78, 0, [214, 196, 160]); V.sack(G, 0.82, 0.86, 0, [202, 184, 150]); },
    move(G, c) { const dark = G.K.env.dark; if (!c.active) return; const f = c.e.reducedMotion ? 0 : Math.sin(c.t * 7) * 0.5 + Math.sin(c.t * 11.3) * 0.5; V.quad(G, 'B', -0.1, 0.76, 1.0, 0.45, 0.6 + 0.02 * f, [255, 150 + 30 * f, 60], 0.008, 0.55 + 0.35 * dark); } });

  // ---- watermill: mill house on a stone footing, undershot wheel at the +a side in the running water (placed with axis 'y' on the north bank)
  const WHEEL = { a: 0.82, b: 0, z: 0.52, r: 0.8, w: 0.3 };
  Vg.add('watermill', { phase: 2, box: [-1.3, -1.3, 1.3, 1.3], height: 3.05, provisionalHeight: 2.4, needs: 'flowing', animated: ['water wheel', 'foam', 'windows'],
    plan() { const body = [-1.15, -0.85, 0.42, 0.75]; return { body, floor: 0.28, ze: 1.9, zr: 2.62, water: [WHEEL.a, WHEEL.b], doors: [{ s: 'B', c: 0.75, u: -0.72, z: 0.28, rgb: [112, 78, 54] }],
      windows: [win('B', 0.75, -0.08, 0.72, 0.32, 0.42), win('B', 0.75, -0.72, 1.46, 0.26, 0.3), win('B', 0.75, -0.08, 1.46, 0.26, 0.3)], chimneys: [], lamps: [[-0.34, 0.84, 1.25]], notice: [-0.35, 0, 3.0] }; },
    draw(G, c) { const P = c.plan, b = P.body; V.ground(G, [-1.26, -1.26, 0.45, 1.26], c.pal.earth, 0.6); V.path(G, [-0.72, 0.8], [-0.72, 1.28], 0.5, c.pal, c.seed);
      // stone race wall between house and water
      V.surface(G, 'A', 0.5, -1.2, 1.2, -0.3, 0.16, 'stone', mul(c.pal.stone, 0.9), c.seed + 4); G.face([[0.38, -1.2, 0.16], [0.5, -1.2, 0.16], [0.5, 1.2, 0.16], [0.38, 1.2, 0.16]], c.pal.stone, NZ);
      shell(G, c, b, P.floor, P.ze, dry(c) ? 'plaster' : 'timber', c.pal.plaster); V.surface(G, 'A', b[2], b[1], b[3], P.floor, 0.95, 'stone', c.pal.stone, c.seed + 8);
      cover(G, c, b, P.ze, P.zr); openings(G, c);
      // axle bearing on the wall and on a post in the race
      G.box(0.42, -0.12, 0.42, 0.56, 0.12, 0.62, c.pal.wood);
      V.sack(G, -1.1, 0.98, 0, [214, 196, 160]); V.sack(G, -0.9, 1.06, 0, [202, 184, 150]); V.crate(G, 0.14, 0.98, 0.24, c.pal, c.seed);
      // millstone leaning at the wall
      G.face(G.ring([0.2, 0.8, 0.52], 0.2, 'b', 14), mul(c.pal.stone, 1.05), NB); G.face(G.ring([0.2, 0.81, 0.52], 0.05, 'b', 8), [60, 54, 50], NB); },
    move(G, c) { const W = WHEEL, phi = c.active && !c.e.reducedMotion ? c.t * 0.75 : 0.2, rim = (a, r) => G.ring([a, W.b, W.z], r, 'a', 20), wood = mul(c.pal.wood, 1.08);
      // far rim, paddles, near rim: the wheel stands in the plane along the stream
      G.line(rim(W.a - W.w / 2, W.r), G.col(mul(wood, 0.7), NA), G.lw(6), true); G.line(rim(W.a - W.w / 2, W.r * 0.78), G.col(mul(wood, 0.6), NA), G.lw(3), true);
      for (let i = 0; i < 14; i++) { const t = phi + i / 14 * TAU, p = (a, r) => [a, W.b + r * Math.cos(t), W.z + r * Math.sin(t)]; G.face([p(W.a - W.w / 2, W.r * 0.8), p(W.a + W.w / 2, W.r * 0.8), p(W.a + W.w / 2, W.r), p(W.a - W.w / 2, W.r)], mul(c.pal.plank, 0.8 + 0.3 * Math.max(0, Math.sin(t))), NZ); }
      for (let i = 0; i < 6; i++) { const t = phi + i / 6 * TAU; G.line([[W.a + W.w / 2, W.b, W.z], [W.a + W.w / 2, W.b + W.r * 0.9 * Math.cos(t), W.z + W.r * 0.9 * Math.sin(t)]], G.col(wood, NA), G.lw(5)); }
      G.line(rim(W.a + W.w / 2, W.r), G.col(wood, NA), G.lw(6), true); G.line([[0.45, W.b, W.z], [W.a + W.w / 2 + 0.1, W.b, W.z]], G.col([78, 80, 86], NB), G.lw(8)); dot(G, [W.a + W.w / 2 + 0.1, W.b, W.z], 0.07, [96, 98, 104]);
      // the water hides the lower part of the wheel; foam where the paddles leave it
      G.face([[0.52, -0.95, -0.14], [1.18, -0.95, -0.14], [1.18, 0.95, -0.14], [0.52, 0.95, -0.14]], [74, 150, 178], NZ, 0.5);
      for (let i = 0; i < 12; i++) { const k = (i / 12 + (c.active && !c.e.reducedMotion ? c.t * 0.5 : 0)) % 1; dot(G, [0.68 + 0.4 * hash(c.seed, i), -0.6 + 1.4 * k, -0.12], 0.03 + 0.05 * (1 - k), [226, 242, 246]); } } });

  // ---- fishing hut: on the bank, its jetty and boat reaching the still water in front (+b)
  Vg.add('fishing_hut', { phase: 2, box: [-1, -1, 1, 1], height: 2.1, provisionalHeight: 1.6, needs: 'still', animated: ['boat', 'smoke', 'windows'],
    plan() { const body = [-0.82, -0.92, 0.24, -0.08]; return { body, floor: 0.16, ze: 1.4, zr: 1.88, water: [0.55, 0.86], doors: [{ s: 'B', c: -0.08, u: -0.06, z: 0.16, rgb: [86, 106, 116] }],
      windows: [win('B', -0.08, -0.56, 0.62, 0.28, 0.34), win('A', 0.24, -0.5, 0.62, 0.3, 0.34)], smoke: [[-0.6, -0.65, 2.0]], lamps: [[0.3, 0.02, 1.05]], notice: [-0.3, -0.5, 2.25] }; },
    draw(G, c) { const P = c.plan, b = P.body; V.ground(G, [-0.98, -0.98, 0.98, 0.2], c.pal.earth, 0.5);
      shell(G, c, b, P.floor, P.ze, dry(c) ? 'plaster' : 'board', dry(c) ? c.pal.plaster : c.region === 'lowland' ? [98, 118, 118] : c.pal.plank);
      V.chimney(G, -0.6, -0.65, 1.4, 1.9, c.pal); cover(G, c, b, P.ze, P.zr); openings(G, c);
      // trodden way from the -a edge past the door to the boardwalk: dry ground, nothing stands on it
      V.path(G, [-0.98, 0.05], [0.36, 0.05], 0.18, c.pal, c.seed);
      // boardwalk down to the jetty, posts reaching into the water; a net store on dry ground has racks there instead
      const kind = c.e.shore || 'lake';
      if (kind === 'store') { for (const y of [0.52, 0.86]) { for (const x of [-0.6, 0.6]) G.line([[x, y, 0], [x, y, 0.62]], G.col(c.pal.wood, NB), G.lw(3)); G.line([[-0.6, y, 0.62], [0.6, y, 0.62]], G.col(c.pal.wood, NB), G.lw(2.4));
          for (let i = 0; i < 7; i++) { const x = -0.5 + i * 0.165; G.line([[x, y, 0.62], [x, y, 0.42]], 'rgba(90,80,66,.8)', G.lw(1)); dot(G, [x, y, 0.38], 0.04, [168, 170, 168]); } } }
      else { const end = kind === 'lake' ? 0.94 : 0.82;
        for (const x of [0.4, 0.74]) for (const y of kind === 'lake' ? [0.24, 0.62, 0.96] : [0.66, 0.82]) G.line([[x, y, -0.28], [x, y, 0.1]], G.col(mul(c.pal.wood, 0.8), NB), G.lw(5));
        for (let y = 0.02; y < end; y += 0.115) G.box(0.34, y, 0.08, 0.8, y + 0.1, 0.12, mul(c.pal.plank, 0.9 + 0.18 * hash(c.seed, y * 40 | 0)));
        G.line([[0.36, end - 0.02, 0.12], [0.36, end - 0.02, 0.36]], G.col(c.pal.wood, NB), G.lw(5)); }
      // net drying on a rail and rods at the wall
      for (const x of [0.48, 0.92]) G.line([[x, -0.72, 0], [x, -0.72, 0.8]], G.col(c.pal.wood, NB), G.lw(3)); G.line([[0.48, -0.72, 0.8], [0.92, -0.72, 0.8]], G.col(c.pal.wood, NB), G.lw(3));
      for (let i = 0; i <= 5; i++) { const x = 0.48 + i * 0.088; G.line([[x, -0.72, 0.8], [x + 0.05, -0.7, 0.24]], 'rgba(86,96,92,.8)', G.lw(1)); G.line([[0.48, -0.72, 0.78 - i * 0.11], [0.92, -0.72, 0.74 - i * 0.1]], 'rgba(86,96,92,.6)', G.lw(1)); }
      for (const y of [-0.34, -0.26]) G.line([[0.34, y, 0], [0.25, y + 0.03, 1.2]], G.col([160, 128, 84], NB), G.lw(1.6));
      V.barrel(G, 0.74, -0.34, c.pal); V.crate(G, 0.5, -0.24, 0.2, c.pal, c.seed); for (let i = 0; i < 3; i++) dot(G, [0.46 + i * 0.05, -0.22, 0.22], 0.03, [178, 192, 200]); },
    move(G, c) { const kind = c.e.shore || 'lake'; if (kind === 'store') return;
      // the boat: lengthwise out from the bank on a lake shore with room, else along the bank
      const along = kind !== 'lake', bob = c.e.reducedMotion ? 0 : 0.02 * Math.sin(c.t * 1.4), cx = along ? -0.08 : -0.12, cy = along ? 0.83 : 0.6;
      const put = (u, v, z) => along ? [cx + v, cy - u * 0.75, z] : [cx + u, cy + v, z];
      const ring = [[-0.22, -0.28, 0.02], [0, -0.42, 0.04], [0.2, -0.28, 0.02], [0.2, 0.24, 0.02], [0, 0.38, 0.04], [-0.22, 0.24, 0.02]], hull = ring.map(p => put(p[0], p[1], p[2] + bob - 0.08));
      G.face(hull, [120, 76, 52], NB); G.face(ring.map(p => put(p[0] * 0.78, p[1] * 0.82, p[2] + bob - 0.01)), [168, 122, 82], NZ); G.line(hull.concat([hull[0]]).map(p => [p[0], p[1], p[2] + 0.07]), G.col([92, 58, 42], NZ), G.lw(3.4));
      G.line([put(-0.18, 0, 0.04 + bob), put(0.16, 0, 0.04 + bob)], G.col(c.pal.plank, NZ), G.lw(4)); G.line([put(0.14, along ? 0.34 : 0.1, 0.02 + bob), [0.36, along ? 0.8 : 0.92, 0.3]], G.col([190, 170, 130], NB), G.lw(1.2)); } });

  // ---- garden: raised vegetable beds inside a low fence with a gate
  Vg.add('garden', { phase: 2, box: [-1.5, -1.5, 1.5, 1.5], height: 1.15, provisionalHeight: 0.4, animated: ['butterflies'],
    plan() { return { doors: [], notice: [0, 0, 1.2] }; },
    draw(G, c) { const pal = c.pal, wood = pal.plank; V.ground(G, [-1.44, -1.44, 1.44, 1.44], mix(pal.earth, pal.leaf, 0.25), 0.85); V.path(G, [0, -1.3], [0, 1.48], 0.3, pal, c.seed);
      V.fence(G, [[-1.42, 1.42], [-1.42, -1.42], [1.42, -1.42]], pal, 0.36);
      const beds = [[-1.22, -1.2], [0.28, -1.2], [-1.22, -0.28], [0.28, -0.28], [-1.22, 0.64], [0.28, 0.64]];
      beds.forEach(([x, y], k) => { G.box(x, y, 0, x + 0.94, y + 0.64, 0.12, wood, mul(pal.earth, 0.66)); const kind = (k + c.seed) % 4;
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const p = [x + 0.14 + i * 0.22, y + 0.13 + j * 0.19, 0.12], h = hash(c.seed + k, i * 5 + j);
          if (kind === 0) { dot(G, [p[0], p[1], p[2] + 0.04], 0.065 + 0.02 * h, mul(pal.leaf, 1.05 + 0.2 * h)); dot(G, [p[0], p[1], p[2] + 0.07], 0.035, mul(pal.leaf, 1.4)); }
          else if (kind === 1) { for (const dx of [-0.04, 0, 0.04]) G.line([p, [p[0] + dx, p[1], p[2] + 0.14 + 0.04 * h]], G.col(mul(pal.leaf, 0.9 + 0.3 * h), NB), G.lw(1.6)); dot(G, [p[0], p[1], p[2] + 0.01], 0.022, [224, 128, 52]); }
          else if (kind === 2) { dot(G, [p[0], p[1], p[2] + 0.07], 0.06, mul(pal.leaf, 0.85 + 0.2 * h)); if (h > 0.4) dot(G, [p[0] + 0.03, p[1] + 0.03, p[2] + 0.05], 0.026, [204, 62, 48]); }
          else if (i % 2 === 0 && j === 1) { G.line([p, [p[0], p[1], 0.62]], G.col(pal.wood, NB), G.lw(2.2)); for (let z = 0.2; z < 0.6; z += 0.1) dot(G, [p[0] + 0.035 * Math.sin(z * 31), p[1], z], 0.045, mul(pal.leaf, 0.9 + z * 0.4)); } } });
      V.barrel(G, 1.22, 1.16, pal); G.box(-1.3, 1.14, 0, -1.1, 1.34, 0.14, [110, 130, 134]); G.line([[-1.1, 1.24, 0.08], [-0.98, 1.24, 0.18]], G.col([110, 130, 134], NB), G.lw(2.4));
      V.fence(G, [[1.42, -1.42], [1.42, 1.42], [0.24, 1.42]], pal, 0.36); V.fence(G, [[-0.24, 1.42], [-1.42, 1.42]], pal, 0.36); },
    move(G, c) { if (c.e.reducedMotion || G.K.env.dark > 0.3) return; for (let i = 0; i < 2; i++) { const t = c.t * 0.5 + i * 3.1, p = [Math.sin(t) * 0.8, Math.sin(t * 1.7 + i) * 0.8, 0.55 + 0.15 * Math.sin(t * 5)], w = 0.03 + 0.025 * Math.abs(Math.sin(c.t * 9 + i)); for (const s of [-1, 1]) dot(G, [p[0] + s * w, p[1], p[2]], 0.02, i ? [236, 196, 72] : [236, 236, 230]); } } });

  // ---- grain field: rows of grain; the host gives the growth 0 (sown) .. 1 (ripe)
  const growth = c => c.e.growth === undefined ? 1 : V.clamp(c.e.growth, 0, 1);
  Vg.add('grain_field', { phase: 2, box: [-3, -3, 3, 3], height: 0.85, provisionalHeight: 0.5, animated: ['wind over the ears'],
    plan() { return { doors: [], notice: [0, 0, 1.0] }; },
    draw(G, c) { const pal = c.pal, g = growth(c), ripe = V.clamp((g - 0.55) / 0.4, 0, 1), stalk = mix(mul(pal.leaf, 1.25), [212, 170, 78], ripe), soil = mul(pal.earth, 0.82);
      V.ground(G, [-2.92, -2.92, 2.92, 2.92], soil, 0.96);
      for (let y = -2.74, j = 0; y < 2.8; y += 0.23, j++) { G.line([[-2.84, y + 0.11, 0.01], [2.84, y + 0.11, 0.01]], G.col(mul(soil, 0.78), NZ, 0.7), G.lw(2.4));
        if (g < 0.08) continue; const h = 0.06 + 0.3 * g * (0.94 + 0.12 * hash(c.seed, j));
        G.face([[-2.82, y, h * 0.55], [2.82, y, h * 0.55], [2.82, y + 0.08, h * 0.55], [-2.82, y + 0.08, h * 0.55]], mul(stalk, 0.86), NZ, 0.92);
        for (let x = -2.82 + hash(c.seed, j) * 0.1, i = 0; x < 2.82; x += 0.11, i++) { const k = hash(c.seed + j, i), top = [x + 0.03 * (k - 0.5), y + 0.04, h * (0.86 + 0.3 * k)]; G.line([[x, y + 0.04, 0], top], G.col(mul(stalk, 0.82 + 0.34 * k), NB), G.lw(2)); if (ripe > 0.4) G.soft(0.3, () => dot(G, top, 0.024, mul([232, 192, 96], 0.9 + 0.2 * k))); } }
      // sheaves and a marker post at the front corner when ripe
      for (const [x, y] of [[2.55, 2.55], [2.2, 2.7]]) if (ripe > 0.8) { G.foot(x, y, 0.16, 0.16, 0.26); for (let i = -3; i <= 3; i++) G.line([[x + i * 0.035, y, 0], [x + i * 0.012, y, 0.34], [x + i * 0.04, y, 0.56]], G.col(mul([220, 178, 84], 0.9 + 0.05 * i), NB), G.lw(2.6)); G.line([[x - 0.07, y + 0.01, 0.34], [x + 0.07, y + 0.01, 0.34]], G.col([140, 96, 50], NB), G.lw(3)); }
      G.line([[-2.86, 2.86, 0], [-2.86, 2.86, 0.6]], G.col(pal.wood, NB), G.lw(4)); },
    move(G, c) { if (growth(c) < 0.3 || c.e.reducedMotion) return; for (let i = 0; i < 3; i++) { const k = (c.t * 0.09 + i / 3) % 1, x = -2.6 + 5.2 * k, al = 0.16 * Math.sin(Math.PI * k), z = 0.36 * growth(c); G.face([[x - 0.3, -2.6, z], [x + 0.05, -2.6, z], [x + 0.25, 2.6, z], [x - 0.1, 2.6, z]], [255, 236, 170], NZ, al); } } });

  // ---- windmill: tapered tower with gallery door, turning cap and four sails before the front (+b); the sails reach over the parcel edge in the air only
  const HUB = { x: 0, y: 0.92, z: 3.45, r: 1.72 };
  Vg.add('windmill', { phase: 2, box: [-0.98, -0.98, 0.98, 1.06], height: 5.3, provisionalHeight: 5.65, cart: true, reach: 0.85, animated: ['sails', 'windows'],
    plan() { return { doors: [{ s: 'A', c: 0.74, u: 0.04, z: 0.2, rgb: [118, 80, 54] }], windows: [win('B', 0.72, -0.18, 1.25, 0.24, 0.32), win('A', 0.63, -0.05, 2.15, 0.22, 0.3)], lamps: [[0.82, 0.42, 1.1]], notice: [0, 0, 4.9] }; },
    draw(G, c) { const pal = c.pal, wall = dry(c) ? [232, 214, 184] : c.region === 'lowland' ? pal.brick : pal.plaster, n = 8, ring = (r, z) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n * TAU; return [r * Math.cos(t), r * Math.sin(t), z]; });
      V.ground(G, [-0.94, -0.94, 0.94, 1.02], pal.earth, 0.55); G.cast(-0.7, -0.7, 0.7, 0.7, 3.4, 0.7); G.foot(0.1, 0.1, 0.85, 0.85, 0.22); V.foundation(G, [6.5, 7.5, 0.5, 1.5, 2.5].map(k => ring(0.93, 0)[Math.floor(k)]), pal);
      const band = (r0, z0, r1, z1, rgb) => { const A = ring(r0, z0), B = ring(r1, z1); for (let i = 0; i < n; i++) { const j = (i + 1) % n, t = (i + 1) / n * TAU, nx = Math.cos(t), ny = Math.sin(t); if (nx + ny > -0.2) G.face([A[i], A[j], B[j], B[i]], rgb, [nx, ny, 0]); } };
      band(0.88, 0, 0.84, 0.75, pal.stone); G.face(ring(0.84, 0.75), pal.stone, NZ); band(0.8, 0.75, 0.62, 3.05, wall);
      G.soft(0.3, () => { for (let z = 0.16; z < 0.75; z += 0.18) G.line(ring(0.88 - z * 0.05, z).slice(6).concat(ring(0.88 - z * 0.05, z).slice(0, 4)), 'rgba(40,30,24,.3)', G.lw(1.4)); for (let z = 1.0; z < 3.0; z += 0.22) { const r = 0.8 - (z - 0.75) * 0.078, q = ring(r, z); G.line(q.slice(6).concat(q.slice(0, 4)), 'rgba(40,30,24,.18)', G.lw(1)); } });
      for (const w of c.plan.windows) V.window(G, w, pal, c.seed); for (const d of c.plan.doors) V.door(G, d, pal);
      band(0.68, 3.05, 0.68, 3.2, pal.wood); G.face(ring(0.68, 3.2), pal.plank, NZ);
      const cap = pick(pal.roof, c.seed, 1); band(0.72, 3.2, 0.52, 3.72, cap); band(0.52, 3.72, 0.06, 4.1, mul(cap, 1.08)); dot(G, [0, 0, 4.12], 0.06, pal.stone);
      G.box(-0.14, 0.45, 3.32, 0.14, 0.78, 3.6, pal.wood);
      V.sack(G, -0.5, 0.86, 0, [214, 196, 160]); V.sack(G, 0.86, -0.3, 0, [202, 184, 150]); },
    move(G, c) { const phi = c.active && !c.e.reducedMotion ? c.t * 0.55 : 0.5, H = HUB, sail = c.region === 'arid' ? [224, 206, 170] : [232, 224, 204];
      G.line([[0, 0.7, H.z], [0, H.y + 0.04, H.z]], G.col([78, 80, 86], NA), G.lw(9));
      for (let k = 0; k < 4; k++) { const t = phi + k * TAU / 4, dx = Math.cos(t), dz = Math.sin(t), px = -dz, pz = dx, at = (r, s) => [H.x + dx * r + px * s, H.y, H.z + dz * r + pz * s];
        G.face([at(0.4, 0.04), at(H.r, 0.04), at(H.r, 0.4), at(0.4, 0.34)], sail, NB, 0.92);
        for (let r = 0.4; r <= H.r + 0.01; r += 0.22) G.line([at(r, 0), at(r, 0.4 * Math.min(1, 0.8 + r * 0.12))], G.col(c.pal.wood, NB), G.lw(1.8));
        G.line([at(0.4, 0.2), at(H.r, 0.22)], G.col(c.pal.wood, NB), G.lw(1.4)); G.beam(at(0, 0), at(H.r + 0.03, 0), c.pal.wood, G.lw(4.4)); }
      dot(G, [H.x, H.y + 0.04, H.z], 0.1, [92, 94, 100]); } });
})(typeof globalThis !== 'undefined' ? globalThis : this);
