// EFEI sawmill: log deck, hall with open front, frame saw driven by belt and crank, engine, outfeed, board stacks and waste.
'use strict';
(function (root) {
  const Kit = root.EFEIKit, Common = root.EFEICommon, PR = root.EFEIProcess, { mul, mix, hash, lerp, TAU, NA, NB, NZ } = Kit;
  const LB = PR.LINE_B, TZ = PR.TABLE_Z, SA = PR.SAW_A, A0 = 2.0, A1 = 4.4, B0 = 1.7, B1 = 3.45, ZE = 1.72, ZR = 2.36, BELT_B = 3.78, ROD_B = 3.93, GUIDE_B = 3.88;
  const board = (G, p, len, wide, rgb) => { G.box(p[0], p[1] - wide / 2, p[2], p[0] + len, p[1] + wide / 2, p[2] + 0.065, rgb || [176, 132, 80], [190, 148, 94]); G.soft(0.4, () => { G.line([[p[0], p[1] + wide / 2, p[2] + 0.066], [p[0] + len, p[1] + wide / 2, p[2] + 0.066]], 'rgba(84,52,26,.6)', 1); }); G.soft(0.5, () => { G.line([[p[0] + 0.08, p[1], p[2] + 0.067], [p[0] + len - 0.12, p[1] + 0.01, p[2] + 0.067]], 'rgba(150,100,54,.5)', 1); }); };
  const wallOf = D => D.stage === 1 ? { rgb: D.pal.plank, brick: false } : D.stage === 2 ? { rgb: D.pal.brick, brick: true } : { rgb: [178, 184, 186], brick: false };
  const frameOf = D => D.stage === 3 ? [70, 100, 124] : D.pal.timber;

  // wall face seen from inside: along u at fixed b (axis 'a') or fixed a (axis 'b')
  function wall(G, D, axis, at, u0, u1, z0, z1, shade) {
    const W = wallOf(D), P = (u, z) => axis === 'a' ? [u, at, z] : [at, u, z], n = axis === 'a' ? NB : NA; if (u1 - u0 < 0.02 || z1 - z0 < 0.02) return;
    G.face([P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], mul(W.rgb, shade), n);
    if (G.s < 0.28) return;
    if (W.brick) for (let z = z0 + 0.09, j = 0; z < z1; z += 0.09, j++) { G.line([P(u0, z), P(u1, z)], G.hi(.2, '240,220,200'), 1); G.soft(0.55, () => { for (let u = u0 + (j % 2) * 0.09 + 0.06; u < u1; u += 0.18) G.line([P(u, z - 0.09), P(u, z)], G.hi(.16, '240,220,200'), 1); }); }
    else for (let u = u0 + 0.13, i = 0; u < u1 - 0.02; u += D.stage === 3 ? 0.1 : 0.13, i++) G.line([P(u, z0), P(u, z1)], D.stage === 3 ? 'rgba(20,34,48,.2)' : hash(31, i) < 0.5 ? 'rgba(40,22,12,.36)' : G.hi(.2, '255,224,180'), 1.3);
  }
  // ---- static part behind the delivery: nothing but the deck, so the wagon at the back is painted first and the walls cover it
  function back(G, D) {
    const pal = D.pal;
    // trampled sawdust around the hall
    for (let i = 0; i < 130; i++) { const a = 0.6 + 5.0 * hash(41, i), b = 1.2 + 3.0 * hash(42, i), q = G.px([a, b, 0.012]); G.c.fillStyle = G.col(hash(43, i) < 0.7 ? [214, 180, 122] : [120, 92, 64], NZ, 0.7); G.c.fillRect(q[0], q[1], G.lw(2.8), G.lw(1.7)); }
  }
  // walls, floor, deck bearers and engine body: kept picture, drawn over the delivery
  function walls(G, D, s) {
    const pal = D.pal, st = D.stage, fr = frameOf(D);
    G.face([[A0, B0, 0.02], [A1, B0, 0.02], [A1, B1, 0.02], [A0, B1, 0.02]], st === 3 ? [146, 148, 148] : mul(pal.plank, 0.66), NZ);
    G.soft(0.3, () => { for (let b = B0 + 0.16; b < B1; b += 0.16) G.line([[A0, b, 0.022], [A1, b, 0.022]], 'rgba(30,18,10,.3)', 1); });
    // wall along the back; the receiving end stays open (posts, braces and a tie beam only), so the log store and the infeed are in view
    wall(G, D, 'a', B0, A0, A1, 0, ZE, 0.8);
    G.box(A0 - 0.07, 2.42, 0, A0 + 0.07, 2.58, 0.07, pal.stone); G.beam([A0, 2.5, 0], [A0, 2.5, ZE], fr, 4.6); G.beam([A0, 2.5, ZE - 0.3], [A0, 2.8, ZE], fr, 2.6);
    for (const a of [2.45, 3.62]) { G.face([[a, B0 + 0.005, 0.72], [a + 0.42, B0 + 0.005, 0.72], [a + 0.42, B0 + 0.005, 1.18], [a, B0 + 0.005, 1.18]], mix([74, 98, 112], [255, 196, 112], D.lampK * 0.85), NB, 1); G.line([[a, B0 + 0.01, 0.72], [a + 0.42, B0 + 0.01, 0.72], [a + 0.42, B0 + 0.01, 1.18], [a, B0 + 0.01, 1.18]], G.col(pal.stone, NB), 2.4, true); G.line([[a + 0.21, B0 + 0.01, 0.72], [a + 0.21, B0 + 0.01, 1.18]], G.col(pal.stone, NB), 1.4); }
    // spare blades and tools on the wall
    G.soft(0.45, () => { for (let i = 0; i < 4; i++) G.line([[3.16 + i * 0.09, B0 + 0.02, 1.12], [3.16 + i * 0.09, B0 + 0.02, 0.62]], G.col([182, 190, 196], NB), 2); });
    for (const a of [A0, SA, A1]) G.beam([a, B0 + 0.03, 0], [a, B0 + 0.03, ZE], fr, 5);
    G.beam([A0, B0 + 0.03, ZE], [A1, B0 + 0.03, ZE], fr, 5); G.beam([A0, B0, ZE], [A0, B1, ZE], fr, 5); for (const a of [2.5, 3.9]) G.beam([a, B0, ZE - 0.02], [a + 0.3, B0, ZE - 0.34], fr, 2.6);
    if (st === 3) { // sawdust silo, fed by the pipe from under the saw
      const c = [5.15, 1.75]; for (const d of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) G.beam([c[0] + d[0], c[1] + d[1], 0], [c[0] + d[0], c[1] + d[1], 0.7], [90, 96, 104], 2.8);
      const ring = z => { const o = []; for (let i = 0; i < 14; i++) { const t = i / 14 * TAU; o.push([c[0] + 0.34 * Math.cos(t), c[1] + 0.34 * Math.sin(t), z]); } return o; };
      G.hullFill(ring(0.66).concat(ring(1.6)).map(G.px), G.col([150, 164, 172], NB)); G.face(ring(1.6), [186, 196, 202], NZ); G.hullFill(ring(1.6).concat([[c[0], c[1], 1.86]]).map(G.px), G.col([96, 118, 136], NZ)); G.line([[c[0] - 0.1, c[1] + 0.33, 0.7], [c[0] - 0.1, c[1] + 0.33, 1.58]], G.col([190, 198, 204], NZ), 3);
      G.line([[SA + 0.2, 2.5, 0.12], [4.6, 2.3, 0.12], [4.9, 1.95, 0.9], [5.0, 1.85, 1.66]], G.col([120, 132, 142], NB), 6); }
    // power: portable engine (1), brick boiler house (2), electric motor under a small roof (3)
    if (st === 1) { G.cast(0.6, 3.55, 1.55, 4.0, 0.7, 0.6); for (const a of [0.7, 1.15]) G.box(a, 3.5, 0, a + 0.1, 3.72, 0.22, [62, 56, 52]); G.log([0.55, 3.55, 0.45], 0.95, 0.23, 'a', 0, [66, 70, 76], [96, 100, 108]); for (const a of [0.72, 1.02, 1.32]) G.line(G.ring([a, 3.55, 0.45], 0.235, 'a', 10).slice(0, 6), G.col([186, 148, 70], NB), 2); G.line([[0.72, 3.55, 0.62], [0.72, 3.55, 1.5]], G.col([48, 48, 52], NB), 7); G.line([[0.66, 3.55, 1.5], [0.78, 3.55, 1.5]], G.col([70, 70, 76], NB), 4); }
    if (st === 2) { Common.house(G, D, { a0: 0.35, b0: 3.42, a1: 1.15, b1: 4.15, ze: 0.78, zr: 1.14, wall: pal.brick, kind: 'brick', door: -0.06, winA: [] }, pal); G.box(0.42, 3.5, 0, 0.66, 3.74, 2.2, pal.brick); G.box(0.39, 3.47, 2.16, 0.69, 3.77, 2.26, pal.stone); for (let z = 0.3; z < 2.1; z += 0.2) G.line([[0.42, 3.74, z], [0.66, 3.74, z], [0.66, 3.5, z]], G.hi(.2, '240,220,200'), 1);
      G.box(1.3, 3.46, 0, 1.6, 3.66, 0.46, pal.stone); G.box(1.36, 3.5, 0.46, 1.54, 3.64, 0.58, [66, 70, 76]); G.line([[1.0, 3.56, 0.72], [1.0, 3.56, 0.9], [1.45, 3.56, 0.9], [1.45, 3.56, 0.58]], G.col([96, 100, 108], NB), 3); }       // engine bed with the shaft bearing, steam pipe from the boiler
    if (st === 3) { G.box(0.62, 3.45, 0, 1.92, 4.12, 0.12, pal.stone); G.box(1.24, 3.5, 0.12, 1.84, 3.72, 0.6, [66, 106, 130]); for (let a = 1.32; a < 1.8; a += 0.09) G.line([[a, 3.721, 0.18], [a, 3.721, 0.54]], 'rgba(10,24,34,.45)', 1.6); G.box(1.28, 3.52, 0.6, 1.46, 3.68, 0.72, [70, 74, 80]); G.line([[0.75, 3.55, 0], [0.75, 3.55, 1.5], [1.3, 3.58, 0.72]], G.col([44, 44, 48], NB), 2.4); }
  }
  // who and what is west of the infeed wall and behind its front corner: painted before the walls, so that the wall covers it
  const west = w => w.p[0] < A0 && w.p[1] < B1;
  function outside(G, D, s) {
    const fr = frameOf(D), pal = D.pal;
    D.keep('deck', [0.5, 0.9, 0, 2.15, 2.95, 1.2], String(s.deck), G => {
    // log deck outside the infeed end
    for (const a of [0.85, 1.85]) G.box(a - 0.07, 0.98, 0, a + 0.07, 2.2, 0.1, mul(pal.timber, 0.85));
    for (const a of [0.95, 1.75]) G.beam([a, 2.15, 0.1], [a, LB - 0.16, TZ - 0.04], pal.timber, 3.2);
    for (let i = s.deck - 1; i >= 0; i--) { const q = PR.deckSlot(i); G.log([0.7, q.b, q.z], PR.SLOG_L, PR.SLOG_R, 'a', i * 2.1); }
    });
    if (s.arriving && (s.arriving.place === 'deck' || s.arriving.place === 'skid')) G.log([s.arriving.p[0] - PR.SLOG_L / 2, s.arriving.p[1], s.arriving.p[2]], PR.SLOG_L, PR.SLOG_R, 'a', s.arriving.roll);
    for (const a of [0.66, 1.9]) G.line([[a, 1.0, 0], [a, 1.0, 0.55]], G.col(fr, NB), 3.4);
    // the part of the log still outside the wall
    if (s.whole && s.whole.from < A0) G.log([s.whole.from, s.whole.b, s.whole.z], Math.min(s.whole.to, A0) - s.whole.from, PR.SLOG_R, 'a', s.whole.roll, [116, 82, 54]);
    s.workers.forEach((w, i) => { if (west(w)) G.person(w.p, Object.assign({ work: D.beat }, w), D.looks[i]); });
  }
  function live(G, D, s) {
    const pal = D.pal, st = D.stage, fr = frameOf(D), bark = [116, 82, 54];
    const person = (w, i) => { if (!west(w)) G.person(w.p, Object.assign({ work: D.beat }, w), D.looks[i]); };
    s.workers.forEach((w, i) => { if (w.p[1] < LB - 0.2) person(w, i); });
    // roller table: cross bearers, rollers turning with the feed, side rails
    const run = s.whole ? s.whole.to : s.cut ? s.cut.from : 0;
    const rollers = f => { for (let a = 0.8, i = 0; a < 5.45; a += 0.36, i++) if (Math.abs(a - SA) >= 0.18) f(a, i); };
    D.keep('table', [0.6, 2.65, 0, 5.6, 3.35, 0.45], '', G => {
      rollers((a, i) => { if (i % 3 === 0) for (const b of [LB - 0.24, LB + 0.24]) G.beam([a, b, 0], [a, b, TZ - 0.07], fr, 3.4); G.line([[a, LB - 0.24, TZ - 0.05], [a, LB + 0.24, TZ - 0.05]], G.col([120, 126, 134], NB), 6); });
      for (const b of [LB - 0.27, LB + 0.27]) G.beam([0.72, b, TZ - 0.1], [5.45, b, TZ - 0.1], fr, 3.2); });
    G.soft(0.5, () => { const phi = run * 14; rollers(a => G.line([[a + 0.03 * Math.cos(phi), LB + 0.275, TZ - 0.05 + 0.03 * Math.sin(phi)], [a, LB + 0.275, TZ - 0.05]], G.col([220, 224, 228], NB), 1.2)); });
    // sawdust under the saw and the waste heap of the bark slabs behind the line
    G.heap([SA + 0.12, 2.62, 0.02], 0.3, 0.2, 0.05 + 0.2 * s.dust, [176, 138, 88], 5, 26);
    for (let i = 0; i < 5; i++) G.log([3.7 + 0.08 * hash(51, i), 1.98 + i * 0.09, 0.05 + 0.05 * (i % 2)], 0.6 + 0.2 * hash(52, i), 0.04, 'a', i, [108, 76, 50], [182, 142, 92]);
    // the log before the saw
    if (s.whole && s.whole.to - Math.max(s.whole.from, A0) > 0.02) { const from = Math.max(s.whole.from, A0); G.log([from, s.whole.b, s.whole.z], s.whole.to - from, PR.SLOG_R, 'a', s.whole.roll, bark); }
    // frame saw: fixed uprights, sash with three blades moving with the crank
    const m = s.drive, sLo = m.sashLow, sHi = m.sashHigh - 0.02, dz = sLo - 0.2;
    G.beam([SA, 2.6, 0], [SA, 2.6, 1.36], fr, 6.4);
    for (const b of [LB - 0.32, LB + 0.32]) G.line([[SA, b, sLo], [SA, b, sHi]], G.col([96, 102, 112], NB), 3.2);
    G.beam([SA, 2.66, sLo], [SA, 3.34, sLo], [104, 110, 118], 4);
    for (const b of [LB - 0.11, LB, LB + 0.11]) { G.line([[SA, b, sLo], [SA, b, sHi]], G.col([196, 204, 212], NA), 2.2); G.soft(0.6, () => { for (let z = 0.36 + dz; z < 0.8 + dz; z += 0.08) G.line([[SA, b, z], [SA + 0.035, b, z - 0.03]], G.col([226, 232, 238], NA), 1); }); }
    G.beam([SA, 2.66, sHi], [SA, 3.34, sHi], [104, 110, 118], 5);
    // cut side: the slabs fall away, three boards go on
    if (s.cut) { const c = s.cut, len = c.to - c.from, off = s.slabs; if (len > 0.03) {
        const slab = (side) => { const b = LB + side * (0.19 + 0.34 * off), z = TZ + 0.1 - (TZ + 0.04) * off; if (off < 0.98) G.log([c.from, b, z], len * (1 - 0.3 * off), 0.075, 'a', 0, bark, [190, 150, 98]); };
        slab(-1); for (let j = 0; j < 3; j++) if (c.from < 3.6 || s.waiting.includes(j)) board(G, [c.from, LB + (j - 1) * 0.11, TZ], len, 0.092); slab(1); } }
    else for (const j of s.waiting) board(G, [4.05, LB + (1 - j) * 0.11, TZ], PR.SLOG_L, 0.092);
    G.beam([SA, 3.4, 0], [SA, 3.4, 1.36], fr, 6.4); G.beam([SA, 2.54, 1.36], [SA, 3.46, 1.36], fr, 6);
    if (s.sawing && !D.still) Common.spray(G, [SA + 0.02, LB + 0.2, TZ + 0.26], D.work, [240, 208, 146], 20, 0.3, -0.6);
    D.keep('posts', [1.8, 3.25, 0, 4.6, 3.65, ZE + 0.2], '', G => {
    // front posts of the hall
    for (const a of [A0, A1]) { G.box(a - 0.09, B1 - 0.09, 0, a + 0.09, B1 + 0.09, 0.08, pal.stone); G.beam([a, B1, 0], [a, B1, ZE], fr, 6); }
    G.beam([A0, B1, ZE], [A1, B1, ZE], fr, 6); G.beam([A0, B1, ZE - 0.34], [A0 + 0.34, B1, ZE], fr, 3); G.beam([A1, B1, ZE - 0.34], [A1 - 0.34, B1, ZE], fr, 3);
    });
    G.line([[2.62, B1, ZE], [2.62, B1, ZE - 0.17]], G.col([50, 50, 54], NB), 1.4); const lq = G.px([2.62, B1, ZE - 0.22]); G.c.fillStyle = D.lampK > 0.05 ? '#ffd490' : G.col([180, 190, 192], NB); G.c.beginPath(); G.c.arc(lq[0], lq[1], G.lw(4.2), 0, TAU); G.c.fill();
    // belt drive: flywheel of the engine, belt, pulley on the crank shaft
    const O = PR.DRIVE.shaft, rf = m.flyR, rp = m.pulleyR, cf = [m.fly[0], BELT_B, m.fly[1]], cp = [O[0], BELT_B, O[1]];
    G.line([[cf[0], 3.55, cf[2]], [cf[0], BELT_B, cf[2]]], G.col([96, 100, 108], NB), 4);
    G.wheel(cf, rf, m.flyPhi, st === 3 ? [70, 110, 136] : [150, 60, 46], [52, 48, 46], st === 3 ? 4 : 6); G.wheel(cp, rp, m.shaftPhi, [120, 124, 132], [62, 64, 70], 4); G.belt(cf, rf + 0.008, cp, rp + 0.008, m.beltRun);
    // slider-crank in front of the frame: shaft in its bearing, crank disc, rod of fixed length, lug on the sash guided by the upright
    const P3 = (q, b) => [q[0], b, q[1]];
    G.box(SA - 0.09, 3.6, 0, SA + 0.09, 3.72, O[1] - 0.04, pal.stone);
    // the crank sits at the outer end of the shaft, in front of the pulley; its crosshead runs on a post of its own
    G.box(SA - 0.08, GUIDE_B - 0.05, 0, SA + 0.08, GUIDE_B + 0.03, 0.05, pal.stone); G.beam([SA, GUIDE_B, 0], [SA, GUIDE_B, 1.04], fr, 4.4); G.beam([SA, 3.4, 1.04], [SA, GUIDE_B, 1.04], fr, 3);
    G.line([[SA, BELT_B, O[1]], [SA, ROD_B, O[1]]], G.col([96, 100, 108], NB), 5);
    G.wheel([SA, ROD_B, O[1]], m.crankR + 0.035, m.shaftPhi, [130, 64, 50], [52, 48, 46], 3);
    G.line([[SA, 3.34, m.wrist[1]], P3(m.wrist, ROD_B)], G.col([104, 110, 118], NB), 5); G.box(SA - 0.05, GUIDE_B - 0.01, m.wrist[1] - 0.07, SA + 0.05, ROD_B - 0.01, m.wrist[1] + 0.07, [72, 76, 84]);
    G.line([P3(m.pin, ROD_B), P3(m.wrist, ROD_B)], G.col([60, 64, 72], NB), 5.6); G.line([P3(m.pin, ROD_B), P3(m.wrist, ROD_B)], G.col([196, 202, 210], NB), 2.6);
    for (const q of [m.pin, m.wrist]) G.face(G.ring(P3(q, ROD_B), 0.035, 'b', 8), [214, 176, 80], NB);
    if (st === 3) { G.line([[1.3, 4.06, 0.68], [2.85, 4.06, 0.5]], G.col([226, 180, 56], NB), 2.6); for (const [a, h] of [[1.3, 0.68], [2.1, 0.59], [2.85, 0.5]]) G.line([[a, 4.06, 0], [a, 4.06, h]], G.col([226, 180, 56], NB), 2.6); }
    if (s.engine.power > 0.05 && st < 3 && !D.still) Common.smoke(G, st === 1 ? [0.72, 3.55, 1.55] : [0.54, 3.62, 2.3], s.engine.power, D.work, 9);
    else if (st < 3) Common.smoke(G, st === 1 ? [0.72, 3.55, 1.55] : [0.54, 3.62, 2.3], 0.22, D.still ? 0 : D.work, 9);
    s.workers.forEach((w, i) => { if (w.p[1] >= LB - 0.2) person(w, i); });
    // boards in the hands and on the stack in front
    for (const k of [0, 1]) for (const a of [4.75, 5.75]) G.box(a - 0.05, 3.5, 0, a + 0.05, 4.2, 0.1, mul(pal.timber, 0.8));
    const slots = []; for (let i = 0; i < s.pileBase; i++) slots.push(i); for (const i of s.pileTop) if (i >= 0) slots.push(i);
    slots.sort((p, q) => p - q); D.keep('stock', [4.45, 3.4, 0, 6.1, 4.3, 0.75], slots.join(','), G => { for (const i of slots) { const q = PR.boardSlot(i); board(G, [4.6, q.b, q.z], PR.SLOG_L, 0.16, i % 2 ? [164, 122, 74] : [184, 140, 84]); } });
    for (const b of s.boards.slice().sort((p, q) => p.p[2] - q.p[2])) board(G, b.p, b.len, 0.12);
    // collection wagon on the front lane
    for (const l of s.loaded) if (l.place === 'carried') board(G, l.p, l.len, 0.15);
    if (s.wagon) Common.vehicle(G, D, [s.wagon.p[0] - 0.4, s.wagon.p[1]], s.wagon.dist, s.wagon.moving, s.wagon.fade, H => { for (const l of s.loaded) if (l.place === 'wagon') board(H, l.p, l.len, 0.15); });
    Common.lamp(G, D, [0.2, 4.2], st === 1 ? 0.95 : 1.35);
    if (st === 3) { for (let a = 2.25; a < 4.3; a += 0.5) { G.line([[a, 3.55, 0], [a, 3.55, 0.42]], G.col([226, 180, 56], NB), 2.2); } G.line([[2.25, 3.55, 0.42], [3.95, 3.55, 0.42]], G.col([226, 180, 56], NB), 2); }
  }
  // the wagon that brings logs passes behind the hall: painted before the walls
  function behind(G, D, s) { if (s.delivery) Common.vehicle(G, D, [s.delivery.p[0], s.delivery.p[1]], s.delivery.dist, s.delivery.moving, s.delivery.fade, H => { if (s.arriving && s.arriving.place === 'delivery') H.log([s.delivery.p[0] + 0.0, s.delivery.p[1], s.arriving.p[2]], PR.SLOG_L, PR.SLOG_R, 'a', 0); }); }
  // roof and upper gable: fades away for the inspection
  function roof(G, D) {
    const pal = D.pal, st = D.stage, Q = root.EFRegionalKit, l = (A1 - A0) / 2, hb = (B1 - B0) / 2;
    const F = Q.pen(G.c, G.K, { x: G.o[0] + A0 + l, y: G.o[1] + B0 + hb, z: G.o[2], axis: 'x' }, { seed: D.seed + 7 }, {});
    const SAf = F.side('A', l), gable = [SAf.p(-hb, ZE - 0.12), SAf.p(hb, ZE - 0.12), SAf.p(hb, ZE), SAf.p(0, ZR), SAf.p(-hb, ZE)];
    Q.surface(F, SAf, gable, -hb, hb, ZE - 0.12, ZR, st === 2 ? 'brick' : 'plank', st === 3 ? [190, 196, 196] : st === 2 ? pal.brick : pal.plank);
    if (st >= 2) F.dots([SAf.p(0, ZE + 0.3, 0.01).concat(0.12)], SAf.col([60, 70, 82]));
    const rgb = st === 3 ? [96, 122, 142] : st === 2 ? [150, 76, 56] : pal.roof;
    Q.roof(F, { a0: -l, a1: l, hb, ze: ZE, zr: ZR, ov: 0.14, oa: 0.14, rgb, kind: st === 3 ? 'pantile' : st === 2 ? 'pantile' : pal.roofKind, verge: mul(st === 3 ? [190, 200, 208] : pal.timber, 1.1), moss: st === 1 && D.region === 'alpine' });
    const bm = (B0 + B1) / 2, on = (a, q, dz) => [a, lerp(B1, bm, q), lerp(ZE, ZR, q) + (dz || 0.02)];
    if (st === 3) for (const a of [2.35, 3.05, 3.75]) G.face([on(a, 0.3), on(a + 0.38, 0.3), on(a + 0.38, 0.72), on(a, 0.72)], mix([112, 150, 172], [255, 204, 128], D.lampK * 0.8), [0, 0.6, 0.8]);
    if (st === 2) { G.box(2.7, bm - 0.14, ZR - 0.06, 3.7, bm + 0.14, ZR + 0.2, pal.timber); for (let a = 2.8; a < 3.65; a += 0.14) G.line([[a, bm + 0.141, ZR], [a, bm + 0.141, ZR + 0.15]], 'rgba(20,12,8,.5)', 2); G.face([[2.62, bm - 0.22, ZR + 0.2], [3.78, bm - 0.22, ZR + 0.2], [3.78, bm + 0.22, ZR + 0.2], [2.62, bm + 0.22, ZR + 0.2]], rgb, NZ); }
    Common.snow(G, [on(A0 - 0.12, -0.14), on(A1 + 0.12, -0.14), on(A1 + 0.12, 1), on(A0 - 0.12, 1)]);
  }
  const lights = (D) => [[[2.62, B1, ZE - 0.22], 1.25, '#ffc070', 0.7], [[0.34, 4.2, D.stage === 1 ? 0.86 : 1.26], D.stage === 3 ? 2.7 : 2.0, D.stage === 3 ? '#e8f2ff' : '#ffc070', 0.68]].concat(D.inspect > 0.6 ? [[[3.83, B0 + 0.05, 0.95], 1.1, '#ffbc6a', 0.42]] : []);       // the window in the back wall only shines into an opened hall
  (root.EFEIBuildings = root.EFEIBuildings || {}).sawmill = { back, behind, outside, walls, live, roof, lights };
})(typeof globalThis !== 'undefined' ? globalThis : this);
