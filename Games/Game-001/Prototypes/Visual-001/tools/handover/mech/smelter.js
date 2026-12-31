// The inside of the furnace (ALPHA 09A): ore from the hatch to the last drop, melt, blast, flap; and the charging hopper with its feed gate. See docs/SMELTER.md.
// Part of the fixed-step simulation (sim.js calls it once per step). Every lump is a sphere that gravity moves and the contact solver of the mine (relax in sim.js)
// pushes out of steel, bed, funnel, flap and the other lumps; a lump loses its mass drop by drop, and no mass appears or disappears on the way.
'use strict';
(function (root) {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ramp = (v, to, up, down) => v < to ? Math.min(to, v + up) : Math.max(to, v - down);
  // kit: what sim.js shares: { DT, G, opt, ev, own, glide, relax, poly, hop, el, fu }
  function create(S, D, kit) {
    const { DT, G, opt, ev, own, glide, relax, poly, hop, el, fu } = kit, M = D.smelt, F = opt.faults, [CX, CY] = M.c, FL = M.flap, FN = M.funnel, CH = M.chute, HF = D.hopF, TU = HF.tube, GT = HF.gate, HB = D.planes.B.x;
    const tau = () => D.tempo[opt.speed];
    // S.smelt: see 'State of the simulation' in docs/SMELTER.md. Beyond the contract: flowing (the metal is liquid enough to be tapped), idle (seconds without anything to do), fanOn.
    const sm = S.smelt = { lumps: [], drops: [], flap: 0, flapV: 0, flapA: 0, blast: 0, blastA: 0, damper: 0, damperV: 0, bathT: M.tOre, bathZ: M.zFloor, crust: 1, bedT: M.tOre, runnerT: M.tOre, flowing: false, idle: Infinity, fanOn: false, worst: 0, pinched: 0 };
    // Faults for the tests (opt.faults, all off): flapEarly (the flap shuts as soon as it is half open, on the lump), flapHeld (it moves while the plant is held), shaftFloat (no gravity below the flap),
    // shaftGhost (lumps do not meet each other), shaftWide (tiles: the wall gives way), meltAir (ore melts cold and in flight), dropLoss (part of each drop that gets lost), coldTap (frozen metal is
    // tapped), pourFixed (every ingot starts at D.pourTemp), fanRuns (the fan never stops), heatJump (a lump is hot as soon as it lies), feedCut (the lower blade does not wait for the lump),
    // feedOpen (the upper blade stays out: nothing holds the next lump), feedBlind (the feed does not look whether there is room), hopperSprings (charging hopper without contacts).

    // ------------------------------------------------------------------ charging hopper and feed gate (before 09A: springs to prescribed places, K-051)
    const wallAt = z => HF.h0 + (HF.h1 - HF.h0) * (z - HF.z0) / (HF.z1 - HF.z0), hopSolids = [];
    { const c = HF.c, t = TU.half, x0 = TU.c[0] - t, x1 = TU.c[0] + t, y0 = TU.c[1] - t, y1 = TU.c[1] + t, cn = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (i, z) => [c[0] + cn[i][0] * wallAt(z), c[1] + cn[i][1] * wallAt(z), z], tb = (i, z) => [cn[i][0] < 0 ? x0 : x1, cn[i][1] < 0 ? y0 : y1, z];
      ['-y', '+x', '+y', '-x'].forEach((nm, i) => { const j = (i + 1) % 4;
        hopSolids.push(poly('charging hopper wall ' + nm, [at(i, HF.z0), at(j, HF.z0), at(j, HF.z1), at(i, HF.z1)], HF.mu), poly('hopper tube ' + nm, [tb(i, HF.z0), tb(j, HF.z0), tb(j, TU.mouth), tb(i, TU.mouth)], HF.mu), poly('hopper guide ' + nm, [tb(i, TU.mouth), tb(j, TU.mouth), at(j, TU.top), at(i, TU.top)], HF.mu)); });
      const rp = D.planes.A.segs[4]; if (rp) hopSolids.push(poly('return plate of the hood', [[rp[0], D.YA - 0.3, rp[1]], [rp[2], D.YA - 0.3, rp[3]], [rp[2], D.YA + 0.3, rp[3]], [rp[0], D.YA + 0.3, rp[1]]], rp[4])); }
    S.feedSolids = () => hopSolids;
    const fg = S.feedGate = { g: 0, gV: 0, gA: 0, call: 0, strokes: 0, wait: 0, nudge: 0, nudges: 0, blocked: 0, tight: 0, due: M.burst }; let called = null, still = 0, awake = 0, bridge = 0;
    const blade = (b, s, z) => ({ min: [HF.c[0] + b[0] - s, TU.c[1] - GT.y, b[2]], max: [HF.c[0] + b[1] - s, TU.c[1] + GT.y, b[3]] });
    // Poses of the feed gate, all in world tiles. The slide moves by -g * stroke along x: both blades, the side bars of the lower one, the carriage behind them with its bracket.
    // drive: the cylinder, bolted to the frame of the hopper on the side of the yard; rod: from its mouth to the bracket of the carriage.
    S.feedGatePose = () => { const s = fg.g * GT.stroke, x = HF.c[0], lo = blade(GT.lower, s), up = blade(GT.upper, F.feedOpen ? 0 : s), ca = GT.carriage, y0 = TU.c[1] - GT.y - GT.bar, y1 = TU.c[1] + GT.y + GT.bar, C = GT.cyl, ry = (C.min[1] + C.max[1]) / 2, rz = (C.min[2] + C.max[2]) / 2;
      return { lower: lo, upper: up, rod: [[C.max[0], ry, rz], [x + ca[0] - s, ry, rz]], bars: [[y0, y0 + GT.bar], [y1 - GT.bar, y1]].map(q => ({ min: [lo.max[0], q[0], GT.lower[2]], max: [x + ca[0] - s, q[1], GT.lower[3]] })),
        carriage: { min: [x + ca[0] - s, y0, GT.lower[2]], max: [x + ca[1] - s, y1, GT.upper[3]] }, bracket: { min: [x + ca[0] - s, y1, rz - 0.02], max: [x + ca[1] - s, ry + 0.02, GT.lower[3]] }, drive: { min: C.min, max: C.max } }; };
    // the lump that stands alone in the tube, at rest on the lower blade, with the next one high enough above it for the upper blade
    function seated() { let it = null; for (const a of hop.F.list) if (Math.abs(a.p[0] - TU.c[0]) < TU.half && Math.abs(a.p[1] - TU.c[1]) < TU.half) { if (a.p[2] < HF.z0 + 1.2 * a.r) { if (it) return null; it = a; } else if (a.p[2] < GT.upper[2] + 0.5 * a.r) return null; } return it && it.rest ? it : null; }
    const room = coming => F.feedBlind || (sm.lumps.length + coming < fu.d.capSolid && fu.solid + fu.drip + fu.melt + coming < M.charge);
    function feed() { if (called || fg.g !== 0 || (fg.due < 1 && !F.feedBlind)) return false; const it = F.hopperSprings ? hop.F.list.find(a => a.rest) : seated(); if (!it) return false;
      if (F.hopperSprings) { hop.F.list.splice(hop.F.list.indexOf(it), 1); release(it); return true; } called = it; fg.call = it.id; fg.strokes++; fg.due -= 1; el.feed = 1; return true; }
    function release(it) { it.plane = 'B'; it.still = 0; it.w = 0; own(it, 'flight'); }
    const clearOf = it => it.owner !== 'hopF' && (it.p[2] + it.r < GT.lower[2] - 0.003 || it.p[1] + it.r < TU.c[1] - GT.y - 0.003 || it.plane !== 'B');       // it is out of the way of the lower blade
    const low = a => a.p[2] < TU.mouth + 0.5 * a.r;       // in the mouth of the tube
    function stepHopper() {
      const L = hop.F.list, A = L.slice(); for (const it of S.items) if (it.inF && it.owner === 'flight' && it.inF !== S.n) A.push(it);       // lumps about to land on the ore in the hopper meet it here
      if (!S.hold) fg.due = Math.min(M.burst, fg.due + M.pace[opt.speed] * DT);       // the pace at which the feed gives ore out
      if (F.hopperSprings) return springs(L);
      if (called && (F.feedCut ? fg.g > 0.95 : clearOf(called))) { called = null; fg.call = 0; }
      const g0 = fg.g;
      // two lumps can bear on each other across the mouth of the tube: the upper blade nudges them (a short stroke in which the lower one stays shut)
      if (!S.hold && !called && fg.g === 0 && L.length && !L.some(low) && !F.noNudge) { bridge++; if (bridge > GT.patience && L.every(a => Math.abs(a.v[0]) + Math.abs(a.v[1]) + Math.abs(a.v[2]) < 0.25)) { fg.nudge = 1; fg.nudges++; bridge = 0; } } else bridge = 0;
      if (fg.nudge && (fg.g >= GT.nudge || L.some(low))) fg.nudge = 0; const to = called ? 1 : fg.nudge ? GT.nudge : 0;
      if (fg.g !== to || fg.gV) glide(fg, 'g', to, fg.nudge ? GT.soft : GT.rate, GT.acc); fg.wait = called && fg.g === 1 ? fg.wait + DT : 0;
      if (!A.length) return; let dx = -(fg.g - g0) * GT.stroke;
      if (dx || A.length !== awake || A.length !== L.length) still = 0; awake = A.length;
      if (still > 18) return;
      for (const it of A) { it.q = it.p; it.v[2] -= G * DT; }
      const push = () => { const P = S.feedGatePose(), boxes = [P.lower, P.upper].map((b, i) => ({ lo: b.min, hi: b.max, mu: HF.mu, d: [i && F.feedOpen ? 0 : dx, 0, 0] })); for (const it of A) { it.jn = 0; it.p = [it.q[0] + it.v[0] * DT, it.q[1] + it.v[1] * DT, it.q[2] + it.v[2] * DT]; } return relax(A, { fixed: hopSolids, boxes, eps: 1e-6, max: 60, ml: HF.muLump }).err; };
      let err = push(); if (err > 2e-4 && dx && !F.feedCut) { fg.g = g0; fg.gV = 0; fg.nudge = 0; dx = 0; fg.blocked++; err = push(); }       // a lump stands in its way: the slide stops, it does not cut
      fg.tight = Math.max(fg.tight, err);
      let vm = 0; const o = HF.open;
      for (const it of A) { const v = it.v = [(it.p[0] - it.q[0]) / DT, (it.p[1] - it.q[1]) / DT, (it.p[2] - it.q[2]) / DT]; const s = Math.max(Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2])); if (s > vm) vm = s; it.calm = s < 0.03 ? (it.calm || 0) + 1 : 0; it.rot += v[0] / it.r * DT;
        if (it.owner === 'flight') { if (it.p[2] <= o.z && it.p[0] >= o.x[0] && it.p[0] <= o.x[1] && it.p[1] >= o.y[0] && it.p[1] <= o.y[1]) { it.dest = null; it.inF = 0; L.push(it); own(it, 'hopF'); } }
        else if (it.p[2] < HF.z0) { L.splice(L.indexOf(it), 1); release(it); } }
      still = vm < 0.01 ? still + 1 : 0; const rest = still > 18; for (const it of L) { it.rest = rest || (it.calm > 3 && it.p[2] < HF.z0 + 1.2 * it.r); if (rest) it.v = [0, 0, 0]; }
    }
    // the hopper before 09A without its contacts (planted fault hopperSprings): lumps are drawn to prescribed places
    function springs(L) { L.forEach((it, i) => { const tg = HF.slots[Math.min(i, HF.slots.length - 1)]; for (let a = 0; a < 2; a++) { it.v[a] += (-90 * (it.p[a] - tg[a]) - 19 * it.v[a]) * DT; it.p[a] += it.v[a] * DT; } it.v[2] -= G * DT; it.p[2] += it.v[2] * DT; if (it.p[2] <= tg[2]) { it.p[2] = tg[2]; it.v[2] = 0; } it.rest = it.p[2] === tg[2] && Math.hypot(it.p[0] - tg[0], it.p[1] - tg[1]) < 0.006; }); }

    // ------------------------------------------------------------------ shaft: solids
    const R = M.rShaft + (F.shaftWide || 0), sg = CH.seg, oc = D.planes.C.segs[0], zAt = (q, x) => q[1] + (x - q[0]) * (q[3] - q[1]) / (q[2] - q[0]), yy = [CY - CH.half, CY + CH.half], shaftSolids = [];
    shaftSolids.push(poly('inner chute', [[sg[0], yy[0], sg[1]], [sg[2], yy[0], sg[3]], [sg[2], yy[1], sg[3]], [sg[0], yy[1], sg[1]]], sg[4]), poly('discharge chute', [[sg[0] - 0.3, yy[0], zAt(oc, sg[0] - 0.3)], [sg[0], yy[0], sg[1]], [sg[0], yy[1], sg[1]], [sg[0] - 0.3, yy[1], zAt(oc, sg[0] - 0.3)]], oc[4]));
    for (const y of yy) shaftSolids.push(poly('chute cheek', [[sg[0], y, sg[1]], [sg[2], y, sg[3]], [sg[2], y, sg[3] + CH.cheek], [sg[0], y, sg[1] + CH.cheek]], sg[4]));
    // surfaces of revolution about the axis of the shaft and the bed: nearest point into N, kind of the contact, -1 when out of reach
    const cone = { mu: M.mu.wall, near(x, y, z, r, N) { if (z < FN.z0 - r || z > FN.z1 + r) return -1; const dx = x - CX, dy = y - CY, q = Math.sqrt(dx * dx + dy * dy); if (q < FN.r0 - r || q < 1e-9) return -1;
      const a = FN.r1 - FN.r0, b = FN.z1 - FN.z0, t = ((q - FN.r0) * a + (z - FN.z0) * b) / (a * a + b * b), u = clamp(t, 0, 1), k = (FN.r0 + a * u) / q; N[0] = CX + dx * k; N[1] = CY + dy * k; N[2] = FN.z0 + b * u; if (t !== u) return 2; return (q - FN.r0) * b - (z - FN.z0) * a > 0 ? 3 : 0; } };
    const wall = { mu: M.mu.wall, near(x, y, z, r, N) { if (z > M.zTop) return -1; const dx = x - CX, dy = y - CY, q = Math.sqrt(dx * dx + dy * dy); if (q <= R - r) return -1; N[0] = CX + dx * R / q; N[1] = CY + dy * R / q; N[2] = z; return q < R ? 0 : 3; } };
    const bed = { mu: M.mu.bed, near(x, y, z, r, N) { if (z - r >= M.zBed) return -1; N[0] = x; N[1] = y; N[2] = M.zBed; return z > M.zBed ? 0 : 3; } };
    const round = [cone, wall, bed];
    // the two leaves of the flap: hinged along x at y = c -+ r, they swing down; as plates with the angle of this step
    let leafAt = -1, solids = null; const swing = g => g * FL.max;
    function leaves(g) { const a = swing(g), c = FL.r * Math.cos(a), z = FL.z - FL.r * Math.sin(a); return [-1, 1].map(s => poly('flap', [[CX - FL.r, CY + s * FL.r, FL.z], [CX + FL.r, CY + s * FL.r, FL.z], [CX + FL.r, CY + s * (FL.r - c), z], [CX - FL.r, CY + s * (FL.r - c), z]], M.mu.flap)); }
    S.flapPose = () => ({ angle: swing(sm.flap), leaves: leaves(sm.flap).map(q => q.V) });
    const shaftSet = () => { if (leafAt !== sm.flap) { leafAt = sm.flap; solids = shaftSolids.concat(leaves(leafAt)); } return solids; };

    // ------------------------------------------------------------------ the ore in the furnace
    // the lump has reached the plane of the hatch: it goes on with its place, speed and rotation, only its owner changes
    function take(it) { sm.lumps.push({ id: it.id, variant: it.variant, shape: it.shape, tint: it.tint, units: it.units, r0: it.r, r: it.r, m: 1, p: it.p.slice(), v: it.v.slice(), rot: it.rot, w: it.w || 0, T: M.tOre, at: 'chute', mu: it.mu, jn: 0, on: false, hits: 0, film: null, born: S.n }); quiet = 0; }
    const noise = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };       // a fixed number per lump and blow: it must not touch the random numbers of the mine
    let quiet = 0, flap0 = 0, early = false;
    function stepFlap() {
      // It opens for a lump that is about to reach it or lies on it, when the shaft has room and nothing stands in the way of the leaves; it shuts when the lump is below the leaves and no other is near.
      const L = sm.lumps, reach = FL.z - FL.r * Math.sin(FL.max), tip = FL.z - FL.r * Math.sin(swing(sm.flap)); let above = false, inside = false, below = false, n = 0;
      for (const l of L) { const top = l.p[2] + l.r, bot = l.p[2] - l.r; if (l.p[2] > FL.z) { if (bot < FL.z + 0.02) inside = true; if (l.at === 'funnel' || l.p[0] > sg[2] - 0.12) above = true; } else { n++; const side = Math.abs(l.p[1] - CY) < FL.r + l.r; if (top > tip - 0.002 && side) inside = true; if (top > reach + 0.002 && side) below = true; } }
      if (F.flapEarly) early = sm.flap > 0.5 || (early && sm.flap > 0); const want = early ? 0 : inside && sm.flap > 0 ? 1 : above && !below && n < fu.d.capSolid ? 1 : 0; flap0 = sm.flap;
      if (S.hold && F.flapHeld) sm.flap = 0.5 + 0.5 * Math.sin(2 * S.t); else if (sm.flap !== want || sm.flapV) glide(sm, 'flap', want, FL.rate, FL.acc);
      if (sm.flap !== flap0) quiet = 0;
    }
    function stepLumps() {
      const L = sm.lumps; if (!L.length) return; if (quiet > 24) return;
      const A = L.filter(l => l.born !== S.n); if (!A.length) return;
      for (const l of A) { l.q = l.p; if (!(F.shaftFloat && l.at !== 'chute' && l.at !== 'funnel')) l.v[2] -= G * DT; }
      const push = () => { for (const l of A) { l.jn = 0; l.p = [l.q[0] + l.v[0] * DT, l.q[1] + l.v[1] * DT, l.q[2] + l.v[2] * DT]; }
        if (F.shaftGhost) { for (const l of A) relax([l], { fixed: shaftSet(), round, eps: 1e-5, max: 30 }); return 0; } return relax(A, { fixed: shaftSet(), round, eps: 1e-5, max: 40, ml: M.mu.lump }).err; };
      let err = push(); if (err > 2e-4 && sm.flap !== flap0 && !F.flapEarly) { sm.flap = flap0; sm.flapV = 0; sm.pinched++; err = push(); }       // a lump stands in the way of a leaf: it stops
      if (err > sm.worst) sm.worst = err;
      let vm = 0;
      for (const l of A) { const v = [(l.p[0] - l.q[0]) / DT, (l.p[1] - l.q[1]) / DT, (l.p[2] - l.q[2]) / DT], e = [v[0] - l.v[0], v[1] - l.v[1], v[2] - l.v[2]], j = Math.hypot(e[0], e[1], e[2]);
        // a blow: a little of it comes back, and because the rock is not round part of it goes sideways (a fixed direction per lump and blow)
        if (j > 0.45 && l.hits < 8) { l.hits++; const a = 6.283 * noise(l.id, l.hits), k = Math.min(0.3, 0.2 * j), h = Math.hypot(e[0], e[1]) || 1, t1 = h > 1e-6 ? [-e[1] / h, e[0] / h, 0] : [1, 0, 0], n = [e[0] / j, e[1] / j, e[2] / j], t2 = [n[1] * t1[2] - n[2] * t1[1], n[2] * t1[0] - n[0] * t1[2], n[0] * t1[1] - n[1] * t1[0]]; for (let i = 0; i < 3; i++) v[i] += 0.1 * e[i] + k * (Math.cos(a) * t1[i] + Math.sin(a) * t2[i]); }
        l.v = v; const s = Math.max(Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2])); if (s > vm) vm = s;
        const roll = (Math.abs(v[0]) + Math.abs(v[1]) < 1e-3 ? 0 : (v[0] - v[1])) / l.r; l.w += (l.jn > 0 ? roll - l.w : 0) * Math.min(1, 14 * DT); l.rot += l.w * DT; }
      quiet = vm < 0.01 ? quiet + 1 : 0; if (quiet > 24) for (const l of L) { l.v = [0, 0, 0]; l.w = 0; }
      // what carries what: a lump lies on the bed, or on a lump that does
      for (const l of L) l.on = l.p[2] < FL.z && l.p[2] - l.r < M.zBed + 0.004;
      for (let k = 0, ch = true; ch && k < L.length; k++) { ch = false; for (const l of L) if (!l.on && l.p[2] < FL.z) for (const o of L) if (o.on && o.p[2] < l.p[2] - 0.15 * (o.r + l.r) && Math.hypot(o.p[0] - l.p[0], o.p[1] - l.p[1], o.p[2] - l.p[2]) < o.r + l.r + 0.004) { l.on = ch = true; break; } }
      for (const l of L) l.at = l.on ? 'bed' : l.p[2] < FL.z ? 'shaft' : l.p[0] > sg[2] || l.p[2] < sg[3] - 0.05 ? 'funnel' : 'chute';
    }
    function stepHeat() {
      const L = sm.lumps, hot = fu.heat * sm.blast, T = tau(), up = (M.tMelt - M.tOre) / M.heatTime * T * hot * DT, eat = T * hot / M.meltTime * DT; let space = fu.d.capMelt - fu.melt - fu.drip;
      for (const l of L.slice()) { if (l.at !== 'bed' && l.at !== 'shaft') continue;
        l.T = Math.min(M.tMelt, l.T + up * (l.on ? 1 : 0.25)); if (F.heatJump && l.on) l.T = M.tMelt; if (hot < 0.5 && l.T > sm.bedT) l.T -= (l.T - sm.bedT) * (1 - 2 * hot) * DT / 60;
        if (!F.meltAir && (!l.on || l.T < M.tMelt) || hot < 0.02 || space <= 1e-9) continue;
        quiet = 0; if (!l.film) sm.drops.push(l.film = { m: 0, p: under(l), v: [0, 0, 0], T: l.T, on: l.id }); const d = l.film; let dm = Math.min(eat, M.drop - d.m, l.m, space); if (l.m - dm < 0.004) dm = l.m;       // what is left of a lump goes into its last drop
        l.m -= dm; d.m += dm; space -= dm; fu.solid -= dm; fu.drip += dm; l.r = l.r0 * Math.cbrt(l.m);
        if (d.m >= M.drop - 1e-12 || l.m <= 0) { d.on = 0; l.film = null; if (l.m <= 0) L.splice(L.indexOf(l), 1); } }
    }
    const under = l => [l.p[0], l.p[1], l.p[2] - l.r];
    // The melt gathers under its lump, runs through bed and grate (slowly, and towards the hearth, which is narrower than the shaft) and falls into the bath.
    function stepDrops() {
      const hot = fu.heat * sm.blast; if (sm.drops.length) sm.drops = sm.drops.filter(d => {
        if (d.on) { const l = sm.lumps.find(q => q.id === d.on), p = under(l); d.v = [(p[0] - d.p[0]) / DT, (p[1] - d.p[1]) / DT, (p[2] - d.p[2]) / DT]; d.p = p; return true; }
        const p = d.p, v = d.v, dx = p[0] - CX, dy = p[1] - CY, q = Math.hypot(dx, dy) || 1, bedIn = p[2] > M.zGrate;
        v[2] = Math.max(v[2] - G * DT, bedIn ? -0.8 : -9); const in_ = bedIn ? 0.8 * clamp((q - M.rWell + 0.045) / 0.03, 0, 1) : 0; v[0] = -dx / q * in_; v[1] = -dy / q * in_;
        if (bedIn) { d.T += (1440 - d.T) * 2.5 * hot * DT; for (const l of sm.lumps) { const ex = p[0] - l.p[0], ey = p[1] - l.p[1], ez = p[2] - l.p[2], h = Math.hypot(ex, ey), w = l.r * l.r - ez * ez; if (w > 0 && h * h < w) { const k = Math.min(0.9, (Math.sqrt(w) - h) / DT); v[0] += (h > 1e-6 ? ex / h : 1) * k; v[1] += (h > 1e-6 ? ey / h : 0) * k; } } }       // it runs round a lump that lies in its way
        d.p = [p[0] + v[0] * DT, p[1] + v[1] * DT, p[2] + v[2] * DT];
        if (d.p[2] > sm.bathZ) return true;
        const c = fu.melt + M.lining, got = d.m * (1 - (F.dropLoss || 0)); sm.bathT = (sm.bathT * c + d.m * d.T) / (c + d.m); fu.melt += got; fu.drip -= d.m; return false; });
      if (!sm.drops.length && Math.abs(fu.drip) < 1e-9) fu.drip = 0; if (!sm.lumps.length && Math.abs(fu.solid) < 1e-9) fu.solid = 0;
    }

    // ------------------------------------------------------------------ blast, bath, temperatures
    // busy: something can be heated or melted, ore is on its way, or a mould waits for metal. The blast runs while the furnace is busy and M.linger seconds longer.
    function busy(coming, tap) { const room = fu.d.capMelt - fu.melt - fu.drip > 1e-9; return coming || tap || fu.tapped > 0 || sm.drops.length > 0 && room || sm.lumps.some(l => room || l.T < M.tMelt - 1); }
    function stepBlast(work) {
      sm.idle = work ? 0 : sm.idle + DT; const on = sm.fanOn = F.fanRuns || (!S.hold && sm.idle < M.linger), fan = M.fan;
      sm.blast = ramp(sm.blast, on ? 1 : 0, DT / fan.up, DT / fan.down); const d0 = sm.damper; sm.damper = ramp(d0, on ? 1 : 0, fan.damper * DT, fan.damper * DT); sm.damperV = (sm.damper - d0) / DT; sm.blastA += sm.blast * fan.speed * DT;
      return on;
    }
    function stepBath() {
      const hot = fu.heat * sm.blast, A = D.ambient;
      sm.bathT += (M.tBath - sm.bathT) * hot * DT / 4 - (sm.bathT - A) * (1 - 0.85 * fu.heat) * DT / 420;
      sm.bedT += (M.tMelt - 60 - sm.bedT) * hot * DT / 5 - (sm.bedT - A) * (1 - hot) * DT / 150;
      sm.runnerT += fu.inPipe > 0 ? (sm.bathT - sm.runnerT) * DT / 6 : -(sm.runnerT - A) * DT / 150;
      sm.crust = ramp(sm.crust, clamp((M.tFlow - sm.bathT) / (M.tFlow - M.tTap), 0, 1), 0.4 * DT, 0.4 * DT);
      sm.flowing = F.coldTap || (sm.flowing ? sm.bathT > M.tTap && sm.crust < 0.9 : sm.bathT > M.tFlow && sm.crust <= 0); sm.bathZ = M.level(fu.melt);
    }
    // Metal at the end of the runner: what entered it at Tin has lost a small part of its heat above the lining on the way.
    const lost = 1 - Math.exp(-0.03 * fu.pipe.length * DT); const atSpout = Tin => F.pourFixed ? D.pourTemp : Tin - (Tin - sm.runnerT) * lost;
    function step() { stepFlap(); stepLumps(); stepHeat(); stepDrops(); stepBath(); }
    return { step, take, stepHopper, feed, room, busy, stepBlast, atSpout, called: () => called ? 1 : 0, chuteX: HB };
  }
  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFSmelter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
