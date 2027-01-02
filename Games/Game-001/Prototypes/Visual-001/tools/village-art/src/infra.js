// Phase 3: warehouse, granary, railway station, observation tower.
(function (root) {
  'use strict';
  const V = root.EFVillageKit || require('./kit.js'), Vg = root.EFVillage || require('./village.js'), { pick, hash, mul, lerp, NA, NB, NZ, TAU, dot } = V;
  const dry = c => c.region === 'arid';
  const win = (s, c, u, z, w, h, extra) => Object.assign({ s, c, u, z, w, h }, extra);
  function cover(G, c, b, ze, zr, rgb) { return dry(c) ? V.flatRoof(G, b, ze, c.pal, c.seed) : V.roof(G, b, ze, zr, 0.14, rgb || pick(c.pal.roof, c.seed, 1), c.pal.roofKind, [c.region === 'alpine' ? 'board' : 'plain', c.region === 'alpine' ? c.pal.plank : c.pal.plaster], c.seed); }
  function shell(G, c, b, floor, ze, kind, rgb) { G.cast(b[0], b[1], b[2], b[3], ze + 0.4, 0.8); V.plinth(G, b, floor, c.pal, c.seed); V.walls(G, b, floor, ze, kind, rgb, c.seed, c.pal); }
  function openings(G, c) { for (const w of c.plan.windows) V.window(G, w, c.pal, c.seed); for (const d of c.plan.doors) V.door(G, d, c.pal); }
  const goods = (G, c, x, y) => { V.crate(G, x, y, 0.28, c.pal, c.seed); V.crate(G, x + 0.31, y + 0.02, 0.24, c.pal, c.seed + 1); V.barrel(G, x - 0.28, y, c.pal); };

  // ---- warehouse: brick store with two cart doors, a loading dock with ramp in front and a hoist over the upper hatch
  Vg.add('warehouse', { phase: 3, box: [-2, -1.5, 2, 1.5], height: 3.1, provisionalHeight: 2.0, cart: true, animated: ['hoist', 'windows'],
    plan() { const body = [-1.85, -1.38, 1.55, 0.62], floor = 0.36;
      return { body, floor, ze: 1.9, zr: 2.72, doors: [{ s: 'B', c: 0.62, u: -0.95, z: floor, w: 0.92, h: 1.2, rgb: [92, 112, 104] }, { s: 'B', c: 0.62, u: 0.62, z: floor, w: 0.92, h: 1.2, rgb: [92, 112, 104] }],
        windows: [win('A', 1.55, -0.9, 0.9, 0.34, 0.4), win('A', 1.55, 0.12, 0.9, 0.34, 0.4), win('B', 0.62, -0.17, 1.0, 0.3, 0.34)], lamps: [[-0.17, 0.72, 1.62], [1.36, 0.72, 1.62]], notice: [-0.2, -0.4, 3.0] }; },
    draw(G, c) { const P = c.plan, b = P.body; V.ground(G, [-1.96, -1.46, 1.96, 1.46], c.pal.stone, 0.45);
      shell(G, c, b, P.floor, P.ze, dry(c) ? 'plaster' : 'brick', dry(c) ? c.pal.plaster : c.pal.brick);
      cover(G, c, b, P.ze, P.zr);
      for (const w of P.windows) V.window(G, w, c.pal, c.seed); for (const d of P.doors) V.door(G, Object.assign({}, d, { z: P.floor }), c.pal);
      // loading dock at cart-bed height, ramp at the side
      V.foundation(G, V.footLine([-1.85, 0.62, 1.25, 1.12], 0.03), c.pal); G.box(-1.85, 0.62, 0, 1.25, 1.12, P.floor, c.pal.stone, mul(c.pal.plank, 0.95));
      G.soft(0.3, () => { for (let x = -1.7; x < 1.2; x += 0.2) G.line([[x, 0.64, P.floor + 0.003], [x, 1.1, P.floor + 0.003]], G.col(mul(c.pal.plank, 0.7), NZ), G.lw(1.2)); });
      G.face([[1.25, 0.64, P.floor], [1.85, 0.64, 0.01], [1.85, 1.1, 0.01], [1.25, 1.1, P.floor]], mul(c.pal.plank, 0.88), [0.5, 0, 0.87]); G.face([[1.25, 1.1, 0], [1.85, 1.1, 0], [1.25, 1.1, P.floor]], mul(c.pal.stone, 0.85), NB);
      // hatch under the gable edge with hoist arm
      V.quad(G, 'A', b[2], -0.58, -0.18, 1.42, dry(c) ? 1.82 : 1.86, [56, 40, 30], 0.012); G.beam([b[2], -0.38, 1.86], [b[2] + 0.38, -0.38, 1.86], c.pal.wood, G.lw(4.4)); G.line([[b[2], -0.38, 1.55], [b[2] + 0.26, -0.38, 1.84]], G.col(c.pal.wood, NA), G.lw(3));
      goods(G, c, -1.4, 1.3); V.sack(G, 0.0, 0.95, P.floor, [214, 196, 160]); V.sack(G, 0.18, 0.9, P.floor, [202, 184, 150]); V.crate(G, 1.72, -0.2, 0.3, c.pal, c.seed + 2); },
    move(G, c) { const busy = c.active && !c.e.reducedMotion, z = busy ? 0.75 + 0.42 * Math.sin(c.t * 0.7) : 0.4, x = c.plan.body[2] + 0.34, y = -0.38;
      G.line([[x, y, 1.84], [x, y, z + 0.16]], G.col([172, 150, 110], NA), G.lw(1.4)); for (const d of [-0.11, 0.11]) G.line([[x, y, z + 0.16], [x, y + d, z + 0.08]], G.col([172, 150, 110], NA), G.lw(1.2));
      G.box(x - 0.11, y - 0.12, z - 0.14, x + 0.11, y + 0.12, z + 0.08, [186, 140, 92]); } });

  // ---- granary: timber bin raised on stone staddles (air and mice), steps up to its door
  Vg.add('granary', { phase: 3, box: [-1.2, -1.2, 1.2, 1.2], height: 2.75, provisionalHeight: 2.4, cart: true, animated: ['birds'],
    plan() { const body = [-0.92, -0.92, 0.72, 0.52], floor = 0.5; return { body, floor, ze: 1.7, zr: 2.45, doors: [{ s: 'B', c: 0.52, u: -0.1, z: floor, h: 1.08, rgb: [106, 74, 52] }], windows: [], lamps: [[0.3, 0.62, 1.35]], notice: [-0.1, -0.2, 2.8] }; },
    draw(G, c) { const P = c.plan, b = P.body; V.ground(G, [-1.16, -1.16, 1.16, 1.16], c.pal.earth, 0.5); G.cast(b[0], b[1], b[2], b[3], 2.0, 0.8);
      for (const x of [b[0] + 0.14, (b[0] + b[2]) / 2, b[2] - 0.14]) for (const y of [b[1] + 0.14, b[3] - 0.14]) { V.foundation(G, V.footLine([x - 0.1, y - 0.1, x + 0.1, y + 0.1], 0.02), c.pal); G.box(x - 0.09, y - 0.09, 0, x + 0.09, y + 0.09, 0.34, c.pal.stone); G.box(x - 0.16, y - 0.16, 0.34, x + 0.16, y + 0.16, 0.42, c.pal.stone, mul(c.pal.stone, 1.14)); }
      G.box(b[0], b[1], 0.42, b[2], b[3], P.floor, c.pal.wood);
      V.walls(G, b, P.floor, P.ze, dry(c) ? 'plaster' : 'board', dry(c) ? c.pal.plaster : c.pal.plank, c.seed, c.pal);
      for (const u of [-0.72, 0.5]) V.quad(G, 'B', b[3], u - 0.08, u + 0.08, 1.35, 1.46, [50, 36, 28], 0.01);
      cover(G, c, b, P.ze, P.zr); openings(G, Object.assign({}, c, { plan: { windows: [], doors: [] } }));
      const d = P.doors[0]; V.quad(G, 'B', d.c, d.u - 0.31, d.u + 0.31, d.z, d.z + d.h + 0.05, c.pal.trim, 0.008); V.quad(G, 'B', d.c, d.u - 0.26, d.u + 0.26, d.z, d.z + d.h, d.rgb, 0.012); V.seg(G, 'B', d.c, d.u - 0.24, d.z + 0.2, d.u + 0.24, d.z + 0.9, G.col(mul(d.rgb, 0.66), NB), G.lw(3), 0.016);
      // wooden steps, free of the floor by a gap so nothing climbs in
      for (let i = 0; i < 4; i++) { const z = P.floor - i * 0.12, y = 0.6 + i * 0.14; G.box(-0.38, y, z - 0.04, 0.18, y + 0.13, z, c.pal.plank); }
      for (const x of [-0.38, 0.18]) G.line([[x, 0.6, 0.46], [x, 1.14, 0.06]], G.col(c.pal.wood, NB), G.lw(3.4));
      V.sack(G, 0.86, 0.5, 0, [214, 196, 160]); V.sack(G, 0.9, 0.26, 0, [202, 184, 150]); V.sack(G, 0.88, 0.38, 0.2, [208, 190, 156]); V.barrel(G, -0.96, 0.92, c.pal); },
    move(G, c) { if (c.e.reducedMotion || G.K.env.dark > 0.3) return; for (let i = 0; i < 3; i++) { const x = 0.5 + i * 0.22, y = 0.85 + 0.12 * (i % 2), peck = Math.max(0, Math.sin(c.t * 2.6 + i * 2)); G.foot(x, y, 0.04, 0.04, 0.2); dot(G, [x, y, 0.06], 0.04, [118, 100, 88]); dot(G, [x + 0.045, y, 0.1 - 0.06 * peck], 0.022, [96, 84, 76]); } } });

  // ---- station: the way in is on the +b side (road or footway): entrance building at the front left, a ramp up to the platform at the
  // front right, the track behind the platform, so nobody crosses it. Without a rail line (o.env.rail) the track ends at buffer stops.
  const TRACK = { y: -0.92, gauge: 0.72, end: 2.86 };
  Vg.add('station', { phase: 3, box: [-3, -1.5, 3, 1.5], height: 3.0, provisionalHeight: 2.0, cart: true, animated: ['signal', 'clock', 'passengers', 'windows'],
    plan() { const body = [-2.5, 0.4, -0.55, 1.28], floor = 0.24;
      return { body, floor, ze: 1.7, zr: 2.3, track: TRACK, ramp: [2.1, 0.35, 2.7, 1.15], doors: [{ s: 'B', c: 1.28, u: -1.55, z: floor, w: 0.62, rgb: [62, 96, 112] }],
        windows: [win('B', 1.28, -2.16, 0.74, 0.32, 0.46), win('B', 1.28, -0.94, 0.74, 0.32, 0.46), win('A', -0.55, 0.84, 0.74, 0.3, 0.46)], chimneys: [], lamps: [[0.5, -0.18, 1.5], [2.2, -0.18, 1.5], [-1.2, 1.4, 1.35]], notice: [-1.5, 0.8, 2.75] }; },
    draw(G, c) { const P = c.plan, b = P.body, pal = c.pal, T = TRACK, rail = c.e.rail || {}, x0 = rail.west ? -3 : -T.end, x1 = rail.east ? 3 : T.end, R = P.ramp;
      V.ground(G, [-2.96, -0.35, 2.96, 1.46], pal.stone, 0.5);
      // track behind the platform: ballast, sleepers, rails
      V.ground(G, [x0, T.y - 0.52, x1, T.y + 0.52], [128, 118, 108], 1);
      G.soft(0.24, () => { for (let i = 0; i < 260; i++) dot(G, [x0 + 0.04 + hash(5, i) * (x1 - x0 - 0.08), T.y - 0.46 + hash(7, i) * 0.92, 0.012], 0.025, mul([132, 122, 112], 0.75 + 0.5 * hash(9, i))); });
      for (let x = x0 + 0.1; x < x1 - 0.05; x += 0.24) G.box(x, T.y - 0.44, 0, x + 0.1, T.y + 0.44, 0.04, [96, 70, 52]);
      for (const dy of [-T.gauge / 2, T.gauge / 2]) { G.line([[x0, T.y + dy, 0.07], [x1, T.y + dy, 0.07]], G.col([74, 70, 70], NB), G.lw(4)); G.line([[x0, T.y + dy, 0.09], [x1, T.y + dy, 0.09]], G.col([196, 200, 208], NZ), G.lw(1.8)); }
      // buffer stops where no line goes on
      for (const [x, open] of [[x0, rail.west], [x1, rail.east]]) if (!open) { for (const dy of [-T.gauge / 2, T.gauge / 2]) { G.box(x - 0.07, T.y + dy - 0.05, 0, x + 0.07, T.y + dy + 0.05, 0.38, [92, 66, 48]); }
        G.box(x - 0.05, T.y - 0.48, 0.26, x + 0.05, T.y + 0.48, 0.4, [188, 66, 52], [226, 220, 208]); }
      // signal mast at the far end, beyond the platform
      G.box(-2.82, -0.32, 0, -2.7, -0.2, 0.1, pal.stone); G.line([[-2.76, -0.26, 0.1], [-2.76, -0.26, 2.2]], G.col([92, 96, 100], NB), G.lw(5));
      // platform with its pale edge along the track
      V.foundation(G, V.footLine([-2.6, -0.42, 2.6, 0.35], 0.03), pal);
      G.box(-2.6, -0.42, 0, 2.6, 0.35, P.floor, pal.stone, mul(pal.stone, 1.12)); G.line([[-2.6, -0.38, P.floor + 0.004], [2.6, -0.38, P.floor + 0.004]], G.col([236, 232, 218], NZ), G.lw(2.6));
      // waiting roof on posts
      for (const x of [0.05, 1.3, 2.4]) G.beam([x, -0.2, P.floor], [x, -0.2, 1.62], pal.wood, G.lw(5));
      G.face([[-0.2, -0.46, 1.78], [2.6, -0.46, 1.78], [2.6, 0.3, 1.56], [-0.2, 0.3, 1.56]], dry(c) ? [190, 150, 98] : pick(pal.roof, c.seed, 1), [0, 0.27, 0.96]); G.line([[-0.2, 0.3, 1.52], [2.6, 0.3, 1.52]], G.col(pal.trim, NB), G.lw(3.4));
      // bench and luggage on the platform
      for (const x of [0.5, 1.75]) { G.box(x, -0.2, 0.38, x + 0.6, -0.04, 0.43, pal.plank); G.box(x, -0.24, 0.43, x + 0.6, -0.2, 0.66, pal.plank); for (const dx of [0.05, 0.55]) G.line([[x + dx, -0.12, P.floor], [x + dx, -0.12, 0.38]], G.col(pal.wood, NB), G.lw(3)); }
      G.box(1.38, 0.02, P.floor, 1.6, 0.16, 0.38, [140, 92, 60]); G.box(1.42, 0.03, 0.38, 1.56, 0.15, 0.48, [96, 110, 124]);
      // ramp from the road side up to the platform, with a hand rail
      G.face([[R[0], R[1], P.floor], [R[2], R[1], P.floor], [R[2], R[3], 0.01], [R[0], R[3], 0.01]], mul(pal.stone, 1.06), [0, 0.3, 0.95]); G.face([[R[2], R[1], P.floor], [R[2], R[3], 0.01], [R[2], R[1], 0]], mul(pal.stone, 0.82), NA);
      G.line([[R[2], R[1], P.floor + 0.42], [R[2], R[3], 0.43]], G.col(pal.wood, NA), G.lw(2.4)); for (const k of [0, 0.5, 1]) G.line([[R[2], lerp(R[1], R[3], k), lerp(P.floor, 0.01, k)], [R[2], lerp(R[1], R[3], k), lerp(P.floor, 0.01, k) + 0.42]], G.col(pal.wood, NA), G.lw(2.4));
      V.path(G, [(R[0] + R[2]) / 2, R[3]], [(R[0] + R[2]) / 2, 1.48], 0.56, pal, c.seed); V.path(G, [-1.55, 1.3], [-1.55, 1.48], 0.6, pal, c.seed + 1); V.path(G, [0.3, 0.4], [0.3, 1.48], 0.8, pal, c.seed + 2);     // where the world's way arrives
      // entrance building in front of the platform
      shell(G, c, b, P.floor, P.ze, dry(c) ? 'plaster' : 'timber', pick([pal.plaster, [222, 196, 144]], c.seed, 4)); cover(G, c, b, P.ze, P.zr); openings(G, c);
      V.plant(G, [-0.3, 1.36, 0], 0.16, pal, c.seed, [214, 72, 64]); V.plant(G, [-2.76, 1.22, 0], 0.18, pal, c.seed + 3); },
    move(G, c) { const P = c.plan, go = c.active;
      // signal arm: raised for a running line, level for a closed one
      const a = go ? 0.75 : 0; G.beam([-2.76, -0.26, 2.1], [-2.76 + 0.48 * Math.cos(a), -0.26, 2.1 + 0.48 * Math.sin(a)], [188, 66, 52], G.lw(6)); dot(G, [-2.76, -0.24, 2.1], 0.04, [236, 232, 218]); dot(G, [-2.76, -0.22, 1.92], 0.045, go ? [110, 200, 120] : [222, 84, 60]);
      // station clock above the entrance
      const cx = -1.55, cz = 1.55, y = P.body[3] + 0.02, t = c.t / 30; G.face(G.ring([cx, y, cz], 0.15, 'b', 14), [238, 234, 220], NB); G.line(G.ring([cx, y, cz], 0.15, 'b', 14), G.col([62, 60, 66], NB), G.lw(2.4), true);
      G.line([[cx, y + 0.01, cz], [cx + 0.11 * Math.sin(t), y + 0.01, cz + 0.11 * Math.cos(t)]], G.col([50, 46, 50], NB), G.lw(1.6)); G.line([[cx, y + 0.01, cz], [cx + 0.07 * Math.sin(t / 12), y + 0.01, cz + 0.07 * Math.cos(t / 12)]], G.col([50, 46, 50], NB), G.lw(2.2));
      // people waiting while the station works
      if (go && c.occupied > 0) for (const [i, x] of [0.35, 2.05].entries()) G.person([x, 0.14, P.floor], i ? -1 : 1, Object.assign({}, root.EFEIScale.PEOPLE[(c.seed + i) % root.EFEIScale.PEOPLE.length], { shirt: pick([[92, 120, 160], [160, 84, 70], [96, 128, 92]], c.seed, i), legs: [62, 62, 74] })); } });

  // ---- observation tower: stone foot, braced timber shaft, switchback stair, railed deck under a roof; the flag moves
  Vg.add('tower', { phase: 3, box: [-0.8, -0.8, 0.8, 0.9], height: 5.4, provisionalHeight: 5.4, animated: ['flag'],
    plan() { return { doors: [{ s: 'B', c: 0.5, u: 0, z: 0, w: 0.52 }], windows: [], lamps: [[0.52, 0.52, 3.75]], notice: [0, 0, 5.2] }; },
    draw(G, c) { const pal = c.pal, wood = pal.wood, deck = 3.4, r = z => lerp(0.62, 0.46, z / deck); V.ground(G, [-0.76, -0.76, 0.76, 0.86], pal.earth, 0.55); G.cast(-0.5, -0.5, 0.5, 0.5, 3.6, 0.6); V.path(G, [0, 0.6], [0, 0.88], 0.5, pal, c.seed);
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { V.foundation(G, V.footLine([x * 0.62 - 0.1, y * 0.62 - 0.1, x * 0.62 + 0.1, y * 0.62 + 0.1], 0.02), pal); G.box(x * 0.62 - 0.1, y * 0.62 - 0.1, 0, x * 0.62 + 0.1, y * 0.62 + 0.1, 0.24, pal.stone); }
      const leg = (x, y) => G.beam([x * r(0.24), y * r(0.24), 0.24], [x * r(deck), y * r(deck), deck], wood, G.lw(7)); leg(-1, -1);
      const brace = (p, q) => G.beam(p, q, mul(wood, 1.1), G.lw(3));
      // back bracing first, then stair, then the front faces
      for (const z of [0.3, 1.34, 2.38]) { brace([-r(z), -r(z), z], [r(z + 1), -r(z + 1), z + 1]); brace([-r(z), -r(z), z], [-r(z + 1), r(z + 1), z + 1]); }
      leg(1, -1); leg(-1, 1);
      // stair flights with landings, each step a tread the width of a person
      let z = 0; for (let f = 0; f < 4; f++) { const dir = f % 2 ? -1 : 1, steps = 7, dz = deck / 4 / steps; for (let i = 0; i < steps; i++) { const x = dir * (-0.34 + i * 0.1); z += dz; G.box(x - 0.055, -0.22, z - 0.04, x + 0.055, 0.22, z, pal.plank); }
        G.line([[dir * -0.36, 0.23, z - deck / 4 + 0.4], [dir * 0.34, 0.23, z + 0.4]], G.col(wood, NB), G.lw(2.2)); G.box(dir * 0.3 - 0.12, -0.24, z - 0.05, dir * 0.3 + 0.12, 0.24, z, pal.plank); }
      leg(1, 1); for (const zz of [1.28, 2.36]) { G.beam([-r(zz), r(zz), zz], [r(zz), r(zz), zz], wood, G.lw(4)); G.beam([r(zz), -r(zz), zz], [r(zz), r(zz), zz], wood, G.lw(4)); }
      for (const zz of [1.3, 2.38]) { brace([-r(zz), r(zz), zz], [r(zz + 0.98), r(zz + 0.98), zz + 0.98]); brace([r(zz), r(zz), zz], [r(zz + 0.98), -r(zz + 0.98), zz + 0.98]); }
      // deck, rail and roof
      G.box(-0.7, -0.7, deck, 0.7, 0.7, deck + 0.1, pal.plank);
      const posts = [[-0.66, -0.66], [0.66, -0.66], [0.66, 0.66], [-0.66, 0.66]]; for (const [x, y] of posts) G.beam([x, y, deck + 0.1], [x, y, deck + 1.16], wood, G.lw(4.4));
      for (let i = 0; i < 4; i++) { const p = posts[i], q = posts[(i + 1) % 4]; for (const h of [0.35, 0.55]) G.line([[p[0], p[1], deck + h], [q[0], q[1], deck + h]], G.col(wood, i === 1 ? NA : NB), G.lw(h > 0.5 ? 3.4 : 1.8)); }
      const roof = pick(pal.roof, c.seed, 1), top = [0, 0, 5.0], e = 4.46; for (const [p, q, n] of [[[-0.78, -0.78, e], [0.78, -0.78, e], [0, -0.6, 0.8]], [[-0.78, -0.78, e], [-0.78, 0.78, e], [-0.6, 0, 0.8]], [[0.78, -0.78, e], [0.78, 0.78, e], [0.6, 0, 0.8]], [[-0.78, 0.78, e], [0.78, 0.78, e], [0, 0.6, 0.8]]]) G.face([p, q, top], roof, n);
      G.line([[0, 0, 5.0], [0, 0, 5.38]], G.col([80, 80, 86], NB), G.lw(2.4)); },
    move(G, c) { const w = c.e.reducedMotion ? 0 : Math.sin(c.t * 3) * 0.04; G.face([[0, 0, 5.36], [0.36, w, 5.31], [0.34, -w, 5.17], [0, 0, 5.18]], [188, 70, 56], NB); } });
})(typeof globalThis !== 'undefined' ? globalThis : this);
