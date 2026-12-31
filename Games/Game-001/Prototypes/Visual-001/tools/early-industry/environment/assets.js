// ALPHA 10F.2 environment assets: groundwater well, deep well, irrigated forest, tree stages, harvest and regrowth, levelling and
// excavation. Drawn with the early-industry pen (kit.js). Nothing here keeps state or runs a clock: everything shown comes from
// o.env, which the host sets; the same object and state give the same picture.
(function (root) {
  'use strict';
  const Kit = root.EFEIKit || require('../src/kit.js'), { mul, mix, hash, clamp, lerp, NA, NB, NZ } = Kit, TAU = Math.PI * 2;
  const STAGES = ['planted', 'sapling', 'young', 'mature', 'full'], HOURS = [0, 8, 36, 72, 144];       // the thresholds of forest.stage(hours), 10E
  const HEIGHT = [0.14, 0.42, 0.95, 1.7, 2.4];                                                          // tiles (1 tile = 2 m)
  const stageOf = hours => { let k = 0; for (let i = 0; i < HOURS.length; i++) if (hours >= HOURS[i]) k = i; return STAGES[k]; };
  const REGION = { alpine: 'alpine', boreal: 'alpine', highland: 'alpine', lowland: 'lowland', coast: 'lowland', delta: 'lowland', steppe: 'arid', arid: 'arid' };
  const regionOf = r => REGION[r] || 'alpine';
  // footprints in local tiles [a0, b0, a1, b1] around the object's x / y; a well stands centred on water.at
  const FOOTPRINT = { well: [-0.4, -0.4, 0.4, 0.4], deepwell: [-1.0, -0.7, 1.0, 0.7] };
  const HEIGHTS = { well: 1.3, deepwell: 1.9, forest: 2.7, earthwork: 1.2 };
  const seedOf = id => { let h = 7; for (const ch of String(id)) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0; return h % 9973; };
  const done = v => v === undefined ? 1 : clamp(+v || 0, 0, 1);
  const box = o => o.type === 'env_forest' || o.type === 'env_earthwork' ? [0, 0, o.env.w, o.env.d] : FOOTPRINT[o.type.slice(4)];

  function object(kind, opt) {
    if (!['well', 'deepwell', 'forest', 'earthwork'].includes(kind)) throw new Error('unknown environment asset ' + kind);
    if (!opt || !opt.id) throw new Error('environment asset needs a stable id');
    const sized = kind === 'forest' || kind === 'earthwork';
    if (sized && !(opt.w > 0 && opt.d > 0)) throw new Error(kind + ' needs the size w, d of its parcel');
    return { type: 'env_' + kind, x: opt.x, y: opt.y, z: opt.z || 0, id: opt.id, env: Object.assign({ region: 'alpine' }, opt.state, sized ? { w: opt.w, d: opt.d } : null, { region: regionOf(opt.region || (opt.state && opt.state.region)) }) };
  }

  // ------------------------------------------------------------------ trees
  const BARK = [92, 66, 46], LEAF = { alpine: [46, 92, 66], lowland: [86, 128, 60], arid: [124, 132, 72] };
  function blob(G, p, rx, ry, rgb) { const q = G.px(p), c = G.c; c.fillStyle = G.col(rgb, NZ); c.beginPath(); c.ellipse(q[0], q[1], Math.max(0.6, rx * 60 * G.s), Math.max(0.6, ry * 60 * G.s), 0, 0, TAU); c.fill(); }
  // one tree at local [a, b]; stage: a name of STAGES; seed: its own shape
  function tree(G, a, b, stage, region, seed) {
    const k = STAGES.indexOf(stage), r = regionOf(region), h = HEIGHT[k] * (0.88 + 0.24 * hash(seed, 1)), leaf = mul(LEAF[r], 0.92 + 0.16 * hash(seed, 2)), w = Math.max(0.8, h * 3.4 * G.s);
    if (k === 0) { blob(G, [a, b, 0], 0.09, 0.045, [112, 86, 60]); G.line([[a, b, 0], [a, b, h]], G.col(leaf, NB), Math.max(1, 1.6 * G.s)); blob(G, [a, b, h], 0.028, 0.022, mul(leaf, 1.3));
      G.soft(0.5, () => G.line([[a + 0.07, b - 0.03, 0], [a + 0.07, b - 0.03, 0.2]], G.col([168, 128, 82], NB), 1.4)); return; }
    G.foot(a, b, h * 0.16, h * 0.16, 0.22);
    if (r === 'alpine') { G.line([[a, b, 0], [a, b, h * 0.7]], G.col(BARK, NB), w);
      const far = G.s < 0.3, tiers = far ? 2 : k === 1 ? 2 : k === 2 ? 3 : 4, /* far away: fewer shapes */ wide = h * (k === 4 ? 0.21 : 0.24);
      for (let j = 0; j < tiers; j++) { const z = h * (0.2 + 0.6 * j / tiers), R = wide * (1 - 0.68 * j / tiers), tip = [a, b, Math.min(h, z + h * (0.34 + 0.08 * (4 - tiers)))];
        G.face([[a - R, b + R, z], [a, b, z - h * 0.02], tip], mul(leaf, 1.2), [-0.3, 0.6, 0.74]); G.face([[a + R, b - R, z], [a, b, z - h * 0.02], tip], mul(leaf, 0.82), [0.7, -0.2, 0.68]); } return; }
    const umbrella = r === 'arid', top = umbrella ? h * 0.82 : h * 0.68;
    G.line([[a, b, 0], [a, b, top]], G.col(BARK, NB), w);
    if (umbrella) { if (k > 1) { G.line([[a, b, h * 0.45], [a - h * 0.18, b + h * 0.08, top]], G.col(BARK, NB), w * 0.55); G.line([[a, b, h * 0.5], [a + h * 0.2, b - h * 0.06, top]], G.col(BARK, NB), w * 0.55); }
      for (const [dx, dz, s] of [[-0.16, 0.0, 0.8], [0.17, 0.02, 0.85], [0, 0.1, 1]]) blob(G, [a + dx * h, b - dx * h * 0.4, top + dz * h], h * 0.22 * s, h * 0.085 * s, mul(leaf, 0.9 + 0.2 * s - 0.1));
      return; }
    const balls = G.s < 0.3 ? 2 : k === 1 ? 2 : k === 2 ? 3 : 5;
    for (let j = 0; j < balls; j++) { const t = seed + j * 2.4, R = h * (0.17 - 0.012 * j) * (balls < 4 ? 1.15 : 1), dx = j ? Math.cos(t) * h * 0.14 : 0, dz = j ? (hash(seed, 9 + j) - 0.35) * h * 0.22 : h * 0.1;
      blob(G, [a + dx, b - dx * 0.6, top + dz], R, R * 0.82, mul(leaf, 0.86 + 0.07 * j)); }
  }
  // what is left after felling; regen 0..1: seedlings and shoots coming up beside it
  function stump(G, a, b, region, seed, regen) {
    const R = 0.075 + 0.03 * hash(seed, 3), z = 0.1;
    const level = h => [...Array(10).keys()].map(i => [a + R * Math.cos(i / 10 * TAU), b + R * Math.sin(i / 10 * TAU), h]), top = level(z);
    G.foot(a, b, R, R, 0.2); G.hullFill(level(0).concat(top).map(G.px), G.col(mul(BARK, 0.9), NB));
    G.face(top, [206, 168, 112], NZ); G.soft(0.45, () => { blob(G, [a, b, z], R * 0.45, R * 0.22, [168, 126, 82]);
      for (let i = 0; i < 4; i++) blob(G, [a + (hash(seed, 20 + i) - 0.5) * 0.42, b + (hash(seed, 30 + i) - 0.5) * 0.42, 0], 0.025, 0.012, [190, 152, 100]); });
    if (regen > 0 && hash(seed, 4) < 0.35 + 0.65 * regen) tree(G, a + 0.2, b - 0.12, regen > 0.66 ? 'sapling' : 'planted', region, seed + 101);
  }
  // the earth of the ground of a parcel
  function soil(G, w, d, rgb, a) { G.face([[0, 0, 0.002], [w, 0, 0.002], [w, d, 0.002], [0, d, 0.002]], rgb, NZ, a); }

  // ------------------------------------------------------------------ irrigated forest
  // state: stage or hours; harvested (share 0..1 of the trees, felled row by row from the low corner); regen 0..1;
  //        irrigated (bool), flowing (bool), t (seconds, moves the water only while flowing)
  function plan(o) { const e = o.env, sd = seedOf(o.id), rows = Math.max(1, Math.floor((e.d - 0.4) / 0.85)), cols = Math.max(1, Math.floor((e.w - 0.7) / 0.65)), out = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const n = j * cols + i; out.push({ a: 0.55 + i * (e.w - 0.8) / cols + (hash(sd, n) - 0.5) * 0.14, b: 0.4 + j * (e.d - 0.5) / rows + (hash(sd, n + 500) - 0.5) * 0.12, row: j, seed: sd + n * 7 }); }
    return { rows, cols, trees: out }; }
  function forest(G, o) {
    const e = o.env, P = plan(o), stage = e.stage || stageOf(e.hours || 0), cut = Math.round(clamp(e.harvested || 0, 0, 1) * P.trees.length), dry = e.region === 'arid';
    soil(G, e.w, e.d, dry ? [178, 148, 104] : [128, 112, 82], 0.55);
    const pitch = (e.d - 0.5) / P.rows, channel = j => 0.4 + j * pitch + pitch * 0.46, wet = e.irrigated && e.flowing, t = wet ? e.t || 0 : 0;
    const water = b => { G.line([[0.3, b, 0.006], [e.w - 0.15, b, 0.006]], G.col([94, 74, 54], NZ), 6.5); G.line([[0.3, b, 0.01], [e.w - 0.15, b, 0.01]], G.col(wet ? [92, 140, 164] : [150, 124, 92], NZ), 3.6);
      if (wet) G.soft(0.3, () => { for (let a = 0.3 + (t * 0.35) % 0.45; a < e.w - 0.3; a += 0.45) G.line([[a, b, 0.014], [a + 0.13, b, 0.014]], G.col([214, 234, 240], NZ), 1.5); }); };
    if (e.irrigated) { G.line([[0.28, channel(0), 0.012], [0.28, channel(P.rows - 1), 0.012]], G.col(wet ? [92, 140, 164] : [150, 124, 92], NZ), 4.5);
      // head tank on posts at the low corner; its spout feeds the head channel
      for (const [x, y] of [[0.05, 0.05], [0.35, 0.05], [0.05, 0.35], [0.35, 0.35]]) G.line([[x, y, 0], [x, y, 0.45]], G.col([112, 82, 56], NB), 2.4);
      G.box(0.02, 0.02, 0.45, 0.4, 0.4, 0.72, [150, 112, 74]); G.face([[0.05, 0.05, 0.725], [0.37, 0.05, 0.725], [0.37, 0.37, 0.725], [0.05, 0.37, 0.725]], wet ? [92, 140, 164] : [74, 62, 50], NZ);
      G.line([[0.28, 0.4, 0.5], [0.28, channel(0), 0.5], [0.28, channel(0), 0.02]], G.col([96, 100, 104], NB), 2.6); }
    let n = 0;
    for (let j = 0; j < P.rows; j++) { for (const q of P.trees.slice(j * P.cols, (j + 1) * P.cols)) { if (n++ < cut) stump(G, q.a, q.b, e.region, q.seed, e.regen || 0); else tree(G, q.a, q.b, stage, e.region, q.seed); }
      if (e.irrigated) water(channel(j)); }
    return { stage, trees: P.trees.length, cut };
  }

  // ------------------------------------------------------------------ wells
  const STONE = { alpine: [150, 142, 130], lowland: [162, 92, 68], arid: [196, 168, 124] };
  function site(G, t, deep) {       // a well being dug: the shaft, the spoil beside it, a tripod with a bucket
    const R = 0.26, ring = z => { const p = []; for (let i = 0; i < 12; i++) p.push([R * Math.cos(i / 12 * TAU), R * Math.sin(i / 12 * TAU), z]); return p; };
    G.face(ring(0.004), [44, 36, 30], NZ); G.heap([0.62, -0.1, 0], 0.3, 0.26, 0.06 + 0.3 * t, [138, 106, 74], 41, 18);
    const top = [0, 0, deep ? 1.5 : 1.05]; for (const p of [[-0.36, 0.3, 0], [0.36, 0.3, 0], [0, -0.4, 0]]) G.beam(p, top, [120, 90, 60], 2.6);
    G.line([top, [0, 0, 0.2 + 0.5 * t]], G.col([60, 52, 44], NB), 1.2); G.box(-0.07, -0.07, 0.12 + 0.5 * t, 0.07, 0.07, 0.26 + 0.5 * t, [128, 96, 62]);
  }
  // state: progress 0..1 (1 = usable); drawing (bool), t: the bucket goes down and up while water is being drawn
  function well(G, o) {
    const e = o.env, p = done(e.progress); if (p < 1) return site(G, p, false);
    const stone = STONE[e.region], R = 0.3, H = 0.42, n = 14, at = (i, z, r) => [(r || R) * Math.cos(i / n * TAU), (r || R) * Math.sin(i / n * TAU), z];
    G.foot(0, 0, 0.36, 0.36, 0.3);
    for (const x of [-0.34, 0.34]) G.beam([x, 0, 0], [x, 0, 0.98], [118, 86, 58], 3.2);
    // the ring of the shaft, the far half first
    const wall = [...Array(n).keys()].sort((i, j) => (at(i + 0.5, 0)[0] + at(i + 0.5, 0)[1]) - (at(j + 0.5, 0)[0] + at(j + 0.5, 0)[1]));
    for (const i of wall) { const m = (i + 0.5) / n * TAU; G.face([at(i, 0), at(i + 1, 0), at(i + 1, H), at(i, H)], mul(stone, i % 2 ? 0.94 : 1.04), [Math.cos(m), Math.sin(m), 0]); }
    G.face([...Array(n).keys()].map(i => at(i, H)), mul(stone, 1.12), NZ); G.face([...Array(n).keys()].map(i => at(i, H + 0.002, R * 0.7)), [34, 52, 64], NZ);
    const t = e.drawing ? e.t || 0 : 0, lift = e.drawing ? 0.5 - 0.5 * Math.cos(t * 1.3) : 1, z = lerp(0.3, 0.66, lift), turn = lift * 9;
    G.line([[-0.34, 0, 0.9], [0.34, 0, 0.9]], G.col([96, 70, 48], NB), 3.4); G.line([[0.34, 0, 0.9], [0.43, 0.08 * Math.cos(turn), 0.9 + 0.08 * Math.sin(turn)]], G.col([70, 72, 76], NB), 2);
    G.line([[0, 0, 0.9], [0, 0, z + 0.1]], G.col([196, 176, 134], NB), 1.2);
    if (z > H - 0.06) { G.box(-0.075, -0.075, z - 0.05, 0.075, 0.075, z + 0.1, [132, 98, 64]); }
    // little roof on the two posts
    const roof = e.region === 'arid' ? [196, 150, 96] : e.region === 'lowland' ? [154, 80, 58] : [112, 82, 62];
    G.face([[-0.46, -0.3, 0.98], [0.46, -0.3, 0.98], [0.46, 0, 1.22], [-0.46, 0, 1.22]], mul(roof, 0.86), [0, -0.6, 0.8]);
    G.face([[-0.46, 0.3, 0.98], [0.46, 0.3, 0.98], [0.46, 0, 1.22], [-0.46, 0, 1.22]], roof, [0, 0.6, 0.8]); G.line([[-0.46, 0, 1.22], [0.46, 0, 1.22]], G.col(mul(roof, 0.7), NZ), 2.4);
  }
  // deep well: casing, walking beam on an A frame, crank wheel with belt from a small engine, pump rod into the casing, tank
  // state: progress 0..1; pumping (bool), t: beam, wheel and water move only while pumping
  function deepwell(G, o) {
    const e = o.env, p = done(e.progress); if (p < 1) return site(G, p, true);
    const phi = e.pumping ? (e.t || 0) * 2.2 : 0.6, swing = 0.2 * Math.sin(phi), timber = [120, 88, 60], iron = [72, 76, 82];
    G.box(-1.0, -0.45, 0, 0.55, 0.45, 0.07, mul(STONE[e.region], 0.92));
    // tank at the back right, filled by the spout of the pump head
    G.box(0.35, -0.68, 0.07, 0.98, -0.1, 0.52, [118, 122, 128]); G.face([[0.39, -0.64, 0.525], [0.94, -0.64, 0.525], [0.94, -0.14, 0.525], [0.39, -0.14, 0.525]], [78, 122, 148], NZ);
    // casing and pump head at a = 0.3; the beam turns on the frame at a = -0.2
    G.box(0.22, -0.08, 0.07, 0.38, 0.08, 0.46, iron);
    const pivot = [-0.2, 0, 1.2], head = [pivot[0] + 0.5 * Math.cos(swing), 0, pivot[2] + 0.5 * Math.sin(swing)], tail = [pivot[0] - 0.55 * Math.cos(swing), 0, pivot[2] - 0.55 * Math.sin(swing)];
    for (const b of [-0.22, 0.22]) { G.beam([-0.42, b, 0.07], pivot, timber, 3.6); G.beam([0.02, b, 0.07], pivot, timber, 3.6); }
    // engine, its pulley, the belt and the crank wheel that drives the tail of the beam
    const crank = [-0.72, 0.12, 0.45], pin = [crank[0] + 0.17 * Math.cos(phi), crank[1], crank[2] + 0.17 * Math.sin(phi)];
    G.box(-0.98, 0.3, 0.07, -0.62, 0.62, 0.36, [86, 108, 92]); G.line([[-0.9, 0.36, 0.36], [-0.9, 0.36, 0.66]], G.col(iron, NB), 3);
    G.belt([-0.8, 0.29, 0.22], 0.08, [crank[0], 0.29, crank[2]], 0.13, e.pumping ? (e.t || 0) * 0.4 : 0);
    G.beam([crank[0], 0, 0.07], [crank[0], 0, crank[2]], iron, 3); G.wheel(crank, 0.22, phi, [150, 62, 50], iron, 6);
    G.line([pin, tail], G.col(iron, NB), 2.4);
    G.beam(tail, head, [150, 112, 74], 5); G.line([head, [0.3, 0, 0.44]], G.col([170, 174, 180], NB), 2);
    G.line([[0.38, 0, 0.38], [0.55, -0.12, 0.62], [0.55, -0.3, 0.62]], G.col(iron, NB), 2.6);
    if (e.pumping && swing > -0.05) G.line([[0.55, -0.3, 0.61], [0.56, -0.33, 0.53]], G.col([170, 214, 232], NZ), 3);
    G.line([[0.72, 0.45, 0], [0.72, 0.45, 1.25]], G.col(iron, NB), 2.6); blob(G, [0.72, 0.45, 1.24], 0.045, 0.045, K_LAMP);
  }
  const K_LAMP = [236, 214, 160];

  // ------------------------------------------------------------------ construction ground
  // state: kind 'level' | 'excavate'; progress 0..1; active (bool), t: the workers move only while active; depth (tiles, excavate)
  function earthwork(G, o) {
    const e = o.env, p = done(e.progress === undefined ? 0 : e.progress), w = e.w, d = e.d, sd = seedOf(o.id), dig = e.kind === 'excavate',
      earth = e.region === 'arid' ? [188, 150, 102] : e.region === 'lowland' ? [128, 100, 70] : [142, 116, 82];
    const depth = dig ? (e.depth || 0.9) * p : 0;
    if (dig && depth > 0.01) { const c = G.c, rim = [[0.25, 0.25], [w - 0.25, 0.25], [w - 0.25, d - 0.25], [0.25, d - 0.25]];
      c.save(); c.beginPath(); rim.forEach((q, i) => { const s = G.px([q[0], q[1], 0]); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); c.closePath(); c.clip();
      const [a0, b0] = rim[0], [a1, b1] = rim[2];
      G.face([[a0, b0, -depth], [a1, b0, -depth], [a1, b1, -depth], [a0, b1, -depth]], mul(earth, 0.66), NZ);
      G.face([[a0, b0, -depth], [a1, b0, -depth], [a1, b0, 0], [a0, b0, 0]], mul(earth, 0.95), NB); G.face([[a0, b0, -depth], [a0, b1, -depth], [a0, b1, 0], [a0, b0, 0]], mul(earth, 0.78), NA);
      for (const f of [0.33, 0.66]) G.line([[a0, b1, -depth * f], [a0, b0, -depth * f], [a1, b0, -depth * f]], 'rgba(52,36,22,.35)', 2);
      c.restore(); G.line(rim.map(q => [q[0], q[1], 0.004]), G.col(mul(earth, 0.7), NZ), 3, true);
    } else {       // levelling: bare soil spreads strip by strip, the ground not yet worked keeps its bumps
      const front = w * p; if (front > 0.02) soil(G, front, d, earth);
      for (let i = 0; i < 16; i++) { const a = hash(sd, i) * (w - 0.3) + 0.15, b = hash(sd, i + 40) * (d - 0.3) + 0.15; if (a > front + 0.15) G.heap([a, b, 0], 0.14, 0.12, 0.09, mix(earth, [112, 132, 74], 0.4), sd + i, 6); }
      if (p > 0.02 && p < 1) G.heap([Math.min(w - 0.2, front), d * 0.5, 0], 0.14, d * 0.34, 0.16, earth, sd + 77, 16);
    }
    if (p < 1) {
      for (const [a, b] of [[0.06, 0.06], [w - 0.06, 0.06], [w - 0.06, d - 0.06], [0.06, d - 0.06]]) { G.line([[a, b, 0], [a, b, 0.42]], G.col([168, 128, 82], NB), 2.6); blob(G, [a, b, 0.42], 0.03, 0.02, [206, 74, 56]); }
      G.line([[0.06, 0.06, 0.34], [w - 0.06, 0.06, 0.34], [w - 0.06, d - 0.06, 0.34], [0.06, d - 0.06, 0.34]], G.col([196, 180, 140], NZ), 1, true);
      G.heap([w + 0.05, 0.45, 0], 0.34, 0.4, 0.05 + 0.34 * p, mul(earth, 1.05), sd + 3, 20);
    }
    if (e.active && p < 1 && root.EFEIFigure) { const SC = root.EFEIScale, t = e.t || 0, c = G.c;
      // in the pit only what shows through the opening is seen: the near edge hides the feet
      if (depth > 0.01) { c.save(); c.beginPath(); [[0.25, d - 0.25, 0], [w - 0.25, d - 0.25, 0], [w - 0.25, 0.25, 0], [w - 0.25, 0.25, 4], [0.25, 0.25, 4], [0.25, d - 0.25, 4]].forEach((q, i) => { const v = G.px(q); i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]); }); c.closePath(); c.clip(); }
      for (let i = 0; i < 2; i++) { const u = (t * 0.12 + i * 0.5) % 1, back = u > 0.5, a = (dig ? 0.5 : Math.min(w - 0.4, w * p + 0.25)) + Math.abs(u * 2 - 1) * 0.5, b = d * (0.3 + 0.4 * i), z = dig ? -depth : 0;
        G.person([a, b, z], { pose: 'walk', dist: t * 0.24 + i, dir: [back ? 1 : -1, 0] }, Object.assign({}, SC.PEOPLE[i], { shirt: i ? [62, 96, 132] : [168, 64, 50], legs: [84, 72, 60], hat: [232, 190, 60] })); }
      if (depth > 0.01) c.restore(); }
  }

  const DRAW = { well, deepwell, forest, earthwork };
  const paint = (G, o) => DRAW[o.type.slice(4)](G, o);
  function lights(o) { return o.type === 'env_deepwell' && done(o.env.progress) >= 1 ? [[[o.x + 0.72, o.y + 0.45, (o.z || 0) + 1.24], 1.6, '#ffc070', 0.7]] : []; }
  // registers the four kinds with the landscape of the existing renderer; everything is painted live, in its place in the order
  function register() {
    const A = root.EFLandArt = root.EFLandArt || {};
    for (const kind of Object.keys(DRAW)) A['env_' + kind] = {
      box: o => { const f = box(o); return [o.x + f[0] - 0.1, o.y + f[1] - 0.1, o.x + f[2] + 0.45, o.y + f[3] + 0.1, HEIGHTS[kind]]; },
      draw: () => {},
      live: (g, o, K) => { g.save(); g.lineJoin = g.lineCap = 'round'; paint(Kit.pen(K, g, [o.x, o.y, o.z || 0]), o); g.restore(); },
      liveBox: o => { const f = box(o); return [o.x + f[0] - 0.6, o.y + f[1] - 0.3, o.x + f[2] + 0.8, o.y + f[3] + 0.3, (o.z || 0) - 1, (o.z || 0) + HEIGHTS[kind]]; },
      lights };
    return Object.keys(DRAW).map(k => 'env_' + k);
  }

  const api = { object, register, paint, plan, lights, stageOf, regionOf, seedOf, tree, stump, STAGES, HOURS, HEIGHT, FOOTPRINT, HEIGHTS };
  root.EFEnvAssets = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
