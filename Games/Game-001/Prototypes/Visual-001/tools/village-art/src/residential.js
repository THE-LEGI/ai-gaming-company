// Phase 1: timber house, standard house, brick house, apartment building.
(function (root) {
  'use strict';
  const V = root.EFVillageKit || require('./kit.js'), Vg = root.EFVillage || require('./village.js'), { pick, hash, mul, NA, NB, NZ, DOOR, STOREY } = V;
  const dry = c => c.region === 'arid';
  // windows along a face: at the places given, same sill and size
  const row = (s, c, us, z, w, h, extra) => us.map((u, i) => Object.assign({ s, c, u, z, w, h, curtain: true }, extra && extra(i)));

  // ---- one family house: walls b, ground floor (floor 0.2) and a low upper floor under a gable roof
  function houseDraw(G, ctx, k) {
    const { pal, seed } = ctx, P = ctx.plan, b = P.body;
    V.ground(G, ctx.T.box, pal.earth, 0.28); G.cast(b[0], b[1], b[2], b[3], P.zr, 0.8); G.foot((b[0] + b[2]) / 2 + 0.1, (b[1] + b[3]) / 2 + 0.1, (b[2] - b[0]) * 0.62, (b[3] - b[1]) * 0.62, 0.2);
    for (const d of P.doors) V.path(G, [d.u, b[3] + 0.05], [d.u, ctx.T.box[3]], 0.5, pal, seed);
    // what stands behind the house
    if (P.tree) V.plant(G, P.tree, 0.3, pal, seed + 5);
    V.plinth(G, b, P.floor, pal, seed);
    V.walls(G, b, P.floor, P.z1, k.lower, k.lowerRgb, seed, pal);
    V.walls(G, b, P.z1, P.ze, k.upper, k.upperRgb, seed + 9, pal);
    for (const [s, c, u0, u1] of [['A', b[2], b[1], b[3]], ['B', b[3], b[0], b[2]]]) V.seg(G, s, c, u0, P.z1, u1, P.z1, G.col(pal.wood, s === 'A' ? NA : NB), G.lw(4.5));
    for (const w of P.windows.filter(w => w.attic !== true)) V.window(G, w, pal, seed);
    let r;
    if (dry(ctx)) r = V.flatRoof(G, b, P.ze, pal, seed);
    else { for (const ch of P.chimneys) V.chimney(G, ch[0], ch[1], P.ze, ch[2], pal);
      r = V.roof(G, b, P.ze, P.zr, 0.14, k.roof, pal.roofKind, [ctx.region === 'alpine' ? 'board' : 'plain', ctx.region === 'alpine' ? pal.plank : k.upperRgb], seed);
      for (const w of P.windows.filter(w => w.attic === true)) V.window(G, w, pal, seed);
      // the part of each chimney above the roof, drawn again over it
      for (const ch of P.chimneys) V.chimney(G, ch[0], ch[1], r.at(ch[1]) - 0.05, ch[2], pal); }
    if (dry(ctx)) for (const ch of P.chimneys) V.chimney(G, ch[0], ch[1], P.ze, ch[2], pal);
    for (const d of P.doors) { V.door(G, d, pal);
      // porch roof over the door on two brackets
      const z = P.floor + DOOR + 0.1, u0 = d.u - 0.4, u1 = d.u + 0.4, y = b[3]; G.face([[u0, y, z + 0.13], [u1, y, z + 0.13], [u1, y + 0.28, z], [u0, y + 0.28, z]], dry(ctx) ? [188, 150, 96] : k.roof, [0, 0.45, 0.89]);
      for (const u of [u0 + 0.05, u1 - 0.05]) G.line([[u, y, z - 0.18], [u, y + 0.24, z]], G.col(pal.wood, NB), G.lw(3)); }
    if (P.balcony) { const q = P.balcony, y = b[3]; G.box(q[0], y, q[2] - 0.05, q[1], y + 0.24, q[2], pal.wood); for (let u = q[0] + 0.03; u <= q[1]; u += 0.11) G.line([[u, y + 0.23, q[2]], [u, y + 0.23, q[2] + 0.32]], G.col(pal.plank, NB), G.lw(2.4)); G.line([[q[0], y + 0.23, q[2] + 0.32], [q[1], y + 0.23, q[2] + 0.32]], G.col(pal.wood, NB), G.lw(3));
      G.soft(0.24, () => { for (let i = 0; i < 9; i++) { const u = q[0] + 0.07 + i * (q[1] - q[0] - 0.14) / 8; V.dot(G, [u, y + 0.25, q[2] + 0.34], 0.032, mul(pal.leaf, 1 + 0.2 * hash(seed, i))); if (i % 2) V.dot(G, [u, y + 0.26, q[2] + 0.37], 0.02, [212, 70, 60]); } });
      for (const u of [q[0] + 0.08, q[1] - 0.08]) G.line([[u, y, q[2] - 0.3], [u, y + 0.2, q[2] - 0.05]], G.col(pal.wood, NB), G.lw(3)); }
    // bench, water butt and beds by the front wall
    if (P.bench) { const [x, y] = P.bench; G.box(x - 0.28, y - 0.07, 0.2, x + 0.28, y + 0.07, 0.25, pal.plank); G.box(x - 0.28, y - 0.1, 0.25, x + 0.28, y - 0.07, 0.46, pal.plank); for (const dx of [-0.24, 0.24]) G.line([[x + dx, y, 0], [x + dx, y, 0.2]], G.col(pal.wood, NB), G.lw(3.4)); }
    if (P.barrel) V.barrel(G, P.barrel[0], P.barrel[1], pal);
    for (const [i, p] of (P.plants || []).entries()) V.plant(G, [p[0], p[1], 0], 0.14, pal, seed + i, dry(ctx) ? [232, 120, 90] : pick([[214, 72, 64], [232, 180, 70], [170, 132, 214]], seed, i));
    if (P.fence) V.fence(G, P.fence, pal);
  }
  const houseMove = (G, ctx) => { const L = ctx.plan.laundry; if (L && ctx.occupied > 0) V.laundry(G, L[0], L[1], ctx.t, ctx.seed, ctx.pal); };
  const lampAt = d => [d.u + 0.36, d.c + 0.08, (d.z || 0) + 0.95];

  // ---- timber house (parcel of 'cabin')
  Vg.add('timber_house', { box: [-1.28, -0.95, 1.15, 1.0], height: 2.8, provisionalHeight: 2.3, occupants: 3, animated: ['smoke', 'windows', 'laundry'],
    plan(c) { const body = [-1.05, -0.8, 0.62, 0.5], floor = 0.2, z1 = floor + STOREY, ze = z1 + 0.36, zr = ze + 0.62, sh = pick(c.pal.paint, c.seed, 2), d = { s: 'B', c: 0.5, u: -0.52, z: floor, rgb: pick(c.pal.paint, c.seed, 3) };
      return { body, floor, z1, ze, zr, doors: [d], windows: row('B', 0.5, [0.18], floor + 0.48, 0.34, 0.46, () => ({ shutter: sh, flowers: true })).concat(row('A', 0.62, [-0.46, 0.14], floor + 0.48, 0.32, 0.46, () => ({ shutter: sh })), [{ s: 'A', c: 0.62, u: -0.15, z: ze + 0.05, w: 0.24, h: 0.24, attic: true, curtain: true }]),
        chimneys: [[-0.62, -0.35, zr + 0.18]], smoke: [[-0.62, -0.35, zr + 0.28]], lamps: [lampAt(d)], laundry: [[0.9, -0.72], [0.9, 0.3]], bench: [0.2, 0.66], barrel: [-0.98, 0.66], plants: [[0.5, 0.72], [-0.8, 0.8]], notice: [-0.2, 0.2, zr + 0.35] }; },
    draw(G, c) { houseDraw(G, c, dry(c) ? { lower: 'plaster', lowerRgb: c.pal.plaster, upper: 'board', upperRgb: c.pal.plank, roof: c.pal.roof[0] } : { lower: 'log', lowerRgb: c.pal.plank, upper: c.region === 'alpine' ? 'log' : 'board', upperRgb: mul(c.pal.plank, 0.94), roof: pick(c.pal.roof, c.seed, 1) }); }, move: houseMove });

  // ---- standard house (parcel of 'house'): plastered, timber frame above, balcony in the mountains
  Vg.add('house', { box: [-1.25, -0.9, 1.32, 1.49], height: 3.0, provisionalHeight: 2.55, occupants: 4, animated: ['smoke', 'windows', 'laundry'],
    plan(c) { const body = [-1.06, -0.74, 0.78, 0.72], floor = 0.2, z1 = floor + STOREY, ze = z1 + 0.5, zr = ze + 0.68, sh = pick(c.pal.paint, c.seed, 2), d = { s: 'B', c: 0.72, u: -0.14, z: floor, rgb: pick(c.pal.paint, c.seed, 3) };
      return { body, floor, z1, ze, zr, doors: [d], balcony: c.region === 'alpine' ? [-0.86, 0.58, z1 + 0.06] : null,
        windows: row('B', 0.72, [-0.7, 0.42], floor + 0.48, 0.34, 0.48, i => ({ shutter: sh, flowers: i === 1 })).concat(row('A', 0.78, [-0.38, 0.34], floor + 0.48, 0.34, 0.48, () => ({ shutter: sh })), row('B', 0.72, [-0.5, 0.22], z1 + 0.1, 0.28, 0.32), row('A', 0.78, [0], z1 + 0.1, 0.3, 0.32, () => ({ flowers: c.region !== 'alpine' }))),
        chimneys: [[-0.55, -0.3, zr + 0.2], [0.35, -0.3, zr + 0.06]], smoke: [[-0.55, -0.3, zr + 0.3]], lamps: [lampAt(d)], laundry: [[1.06, -0.6], [1.06, 0.56]], bench: [-0.7, 0.92], plants: [[0.6, 0.94], [0.94, 0.98], [-1.08, 0.94]], fence: [[-1.2, 1.44], [-0.55, 1.44]], notice: [-0.15, 0.2, zr + 0.4] }; },
    draw(G, c) { const wall = pick([c.pal.plaster, mul(c.pal.plaster, 1.06), [222, 196, 144], [206, 188, 170]], c.seed, 4); houseDraw(G, c, { lower: 'plaster', lowerRgb: wall, upper: dry(c) ? 'plaster' : 'timber', upperRgb: wall, roof: pick(c.pal.roof, c.seed, 1) }); V.fence(G, [[0.28, 1.44], [1.26, 1.44]], c.pal); }, move: houseMove });

  // ---- brick house (parcel of 'house')
  Vg.add('brick_house', { box: [-1.25, -0.9, 1.32, 1.49], height: 3.15, provisionalHeight: 2.55, occupants: 4, animated: ['smoke', 'windows', 'laundry'],
    plan(c) { const body = [-1.0, -0.72, 0.9, 0.66], floor = 0.24, z1 = floor + STOREY, ze = z1 + 0.68, zr = ze + 0.6, d = { s: 'B', c: 0.66, u: 0.44, z: floor, rgb: pick(c.pal.paint, c.seed, 3) };
      return { body, floor, z1, ze, zr, doors: [d], windows: row('B', 0.66, [-0.66, -0.16], floor + 0.46, 0.3, 0.54, i => ({ flowers: i === 0 })).concat(row('B', 0.66, [-0.66, -0.16, 0.44], z1 + 0.14, 0.28, 0.4), row('A', 0.9, [-0.34, 0.28], floor + 0.46, 0.3, 0.54), row('A', 0.9, [-0.34, 0.28], z1 + 0.14, 0.28, 0.4, i => ({ flowers: i === 1 }))),
        chimneys: [[-0.76, -0.24, zr + 0.22], [0.62, -0.24, zr + 0.22]], smoke: [[-0.76, -0.24, zr + 0.32], [0.62, -0.24, zr + 0.32]], lamps: [lampAt({ u: d.u - 0.72, c: d.c, z: d.z })], laundry: [[1.12, -0.62], [1.12, 0.5]], barrel: [-1.04, 0.9], plants: [[-0.5, 0.88], [1.06, 0.86]], fence: [[-1.2, 1.44], [0.08, 1.44], [0.08, 1.1]], notice: [0, 0.2, zr + 0.4] }; },
    draw(G, c) { houseDraw(G, c, { lower: 'brick', lowerRgb: mul(c.pal.brick, 0.95 + 0.12 * hash(c.seed, 6)), upper: 'brick', upperRgb: c.pal.brick, roof: pick(c.pal.roof, c.seed, 1) });
      const b = c.plan.body; for (const w of c.plan.windows) V.quad(G, w.s, w.c, w.u - w.w / 2 - 0.05, w.u + w.w / 2 + 0.05, w.z + w.h + 0.035, w.z + w.h + 0.1, c.pal.stone, 0.01); void b; }, move: houseMove });

  // ---- apartment building: three floors need more height than the provisional parcel has; two full floors and an attic floor
  Vg.add('apartment', { box: [-1.8, -1.4, 1.8, 1.4], height: 4.1, provisionalHeight: 3.6, occupants: 12, animated: ['smoke', 'windows', 'laundry'],
    plan(c) { const body = [-1.62, -1.08, 1.5, 0.86], floor = 0.24, z1 = floor + STOREY, z2 = z1 + 1.14, ze = z2 + 0.34, zr = ze + 0.78, d = { s: 'B', c: 0.86, u: -0.06, z: floor, w: 0.72, rgb: pick(c.pal.paint, c.seed, 3) };
      const us = [-1.3, -0.72, 0.6, 1.18], side = [-0.66, -0.1, 0.46];
      return { body, floor, z1, z2, ze, zr, doors: [d], windows: row('B', 0.86, us, floor + 0.46, 0.34, 0.52, i => ({ flowers: i === 2 })).concat(row('B', 0.86, us.concat(-0.06), z1 + 0.28, 0.32, 0.5, i => ({ flowers: i % 2 === 1 })), row('A', 1.5, side, floor + 0.46, 0.3, 0.52), row('A', 1.5, side, z1 + 0.28, 0.3, 0.5), row('A', 1.5, [-0.4, 0.2], ze + 0.06, 0.22, 0.26, () => ({ attic: true }))),
        chimneys: [[-1.2, -0.5, zr + 0.2], [0, -0.5, zr + 0.2], [1.1, -0.5, zr + 0.2]], smoke: [[-1.2, -0.5, zr + 0.3], [1.1, -0.5, zr + 0.3]], lamps: [lampAt({ u: d.u + 0.12, c: d.c, z: d.z }), lampAt({ u: d.u - 0.84, c: d.c, z: d.z })], bench: [-1.0, 1.06], plants: [[0.62, 1.08], [1.28, 1.1], [-1.52, 1.1]], laundry: [[1.66, -0.9], [1.66, 0.4]], notice: [-0.06, 0.2, zr + 0.4] }; },
    draw(G, c) { const P = c.plan, wall = pick([c.pal.plaster, [214, 184, 136], [196, 176, 160]], c.seed, 4);
      houseDraw(G, c, { lower: dry(c) ? 'plaster' : 'brick', lowerRgb: dry(c) ? wall : c.pal.brick, upper: 'plaster', upperRgb: wall, roof: pick(c.pal.roof, c.seed, 1) });
      for (const [s, cc, u0, u1] of [['A', P.body[2], P.body[1], P.body[3]], ['B', P.body[3], P.body[0], P.body[2]]]) V.seg(G, s, cc, u0, P.z2, u1, P.z2, G.col(c.pal.trim, s === 'A' ? NA : NB), G.lw(4)); }, move: houseMove });
})(typeof globalThis !== 'undefined' ? globalThis : this);
