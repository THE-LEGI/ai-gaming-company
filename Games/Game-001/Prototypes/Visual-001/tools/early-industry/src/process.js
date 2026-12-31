// EFEI process: the production cycles as pure functions of supplied work (seconds of production) and stage.
// No clock, no random numbers, no economy: the host decides how `work` grows. Every moving thing gets its place from here,
// so Node tests can check continuity (nothing jumps) without a canvas.
'use strict';
(function (root) {
  const SPEC = root.EFEISpec || require('./spec.js');
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const sm = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
  const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1), ease = (u, a, b) => sm(seg(u, a, b)), mix = (p, q, t) => p.map((v, i) => lerp(v, q[i], t));
  // path through timed waypoints [[u, [a,b,z]], ...]; outside it stays at the ends
  function track(u, keys) { if (u <= keys[0][0]) return keys[0][1].slice(); for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], sm((u - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))); return keys[keys.length - 1][1].slice(); }
  const moving = (u, keys) => { for (let i = 1; i < keys.length; i++) if (u > keys[i - 1][0] && u < keys[i][0]) return keys[i].slice(1)[0].some((v, k) => Math.abs(v - keys[i - 1][1][k]) > 1e-6); return false; };
  const dist = keys => u => { let d = 0; for (let i = 1; i < keys.length; i++) { const a = keys[i - 1], b = keys[i]; if (u <= a[0]) break; d += Math.hypot(b[1][0] - a[1][0], b[1][1] - a[1][1]) * sm(seg(u, a[0], b[0])); } return d; };
  const worker = (u, keys, poses) => { const p = track(u, keys); let pose = moving(u, keys) ? 'walk' : 'stand', aim = null; for (const q of poses || []) if (u >= q[0] && u < q[1]) { if (pose !== 'walk' || q[2] === 'carry') pose = q[2]; aim = q[3] || null; }
    const next = track(Math.min(1, u + 0.004), keys), dir = Math.hypot(next[0] - p[0], next[1] - p[1]) > 1e-5 ? [next[0] - p[0], next[1] - p[1]] : null; return { p, pose, aim, dir, dist: dist(keys)(u) }; };
  // running angle of an engine inside one cycle: speeds up from `on` over `ramp`, runs, and runs down to `off` (mass: no sudden start)
  function spin(u, on, off, ramp) { const full = (off - on) - ramp; const x = clamp(u, on, off) - on, len = off - on; let s; if (x < ramp) s = x * x / (2 * ramp); else if (x <= len - ramp) s = x - ramp / 2; else { const y = len - x; s = full - y * y / (2 * ramp); } return s; }
  const speedOf = (u, on, off, ramp) => u <= on || u >= off ? 0 : Math.min(1, (u - on) / ramp, (off - u) / ramp);

  // ------------------------------------------------------------------ sawmill drive: ONE source for flywheel, belt, pulley, crank, rod and sash
  // a-z plane, tiles. Open belt: flywheel and pulley turn the same way; the crank is fixed on the pulley shaft.
  const DRIVE = { shaft: [3.2, 0.2], crankR: 0.1, rodL: 0.62, sashLow: 0.62, sashHigh: 0.2,
    stages: [{ fly: [1.45, 0.52], flyR: 0.4, pulleyR: 0.17 }, { fly: [1.45, 0.52], flyR: 0.4, pulleyR: 0.17 }, { fly: [1.55, 0.42], flyR: 0.2, pulleyR: 0.1 }] };
  // flyAngle: how far the flywheel has turned. Angles for drawing: positive = counter-clockwise, so running forward is negative.
  function drive(stage, flyAngle) { const d = DRIVE.stages[clamp(stage | 0, 1, 3) - 1], ratio = d.flyR / d.pulleyR, R = DRIVE.crankR, L = DRIVE.rodL, flyPhi = -flyAngle, phi = -flyAngle * ratio;
    const pin = [DRIVE.shaft[0] + R * Math.cos(phi), DRIVE.shaft[1] + R * Math.sin(phi)], wrist = [DRIVE.shaft[0], pin[1] + Math.sqrt(L * L - Math.pow(R * Math.cos(phi), 2))];       // the wrist is guided: it only moves up and down
    return { fly: d.fly, flyR: d.flyR, pulleyR: d.pulleyR, ratio, flyPhi, shaftPhi: phi, pin, wrist, rodL: L, crankR: R, beltRun: flyAngle * d.flyR, sashLow: wrist[1] - DRIVE.sashLow, sashHigh: wrist[1] + DRIVE.sashHigh }; }
  // what lies in the stores, from the host's levels alone (work in progress is never counted here)
  const STORE = { forestry: { input: () => 0, output: l => Math.round(l * 5) }, sawmill: { input: l => Math.round(l * 5), output: l => 3 * Math.round(l * 4) }, quarry: { input: () => 0, output: l => l } };
  const stored = (type, stock) => ({ input: STORE[type].input(clamp((stock && stock.input) || 0, 0, 1)), output: STORE[type].output(clamp((stock && stock.output) || 0, 0, 1)) });
  // a full destination or an empty source turns "running" into waiting, so that nothing is delivered into a full store
  function effectiveMode(type, mode, stock, orders) { if (mode !== 'running' && mode !== undefined) return mode; const s = stock || {}, o = orders || {};
    if (s.output >= 1 && o.collect === false) return 'blocked'; if (type === 'sawmill' && s.input <= 0 && o.deliver === false) return 'shortage'; return 'running'; }

  // ------------------------------------------------------------------ forestry
  const SPOTS = [[1.35, 0.75], [0.65, 1.45], [1.4, 1.95]];       // the three trees that are harvested in turn
  const BAY = [1.65, 2.9], LOG_R = 0.13, LOG_L = 1.1, BED_Z = 0.36, ROAD_B = 4.35;
  // place of the n-th log of a stack bay: rows of 4, 3, 2 lying in the grooves of the row below
  function stackSlot(n) { const rows = [4, 3, 2, 1]; let r = 0; while (r < 3 && n >= rows[r]) { n -= rows[r]; r++; } return { b: 3.5 - n * 2 * LOG_R - r * LOG_R, z: 0.09 + LOG_R + r * LOG_R * 1.74 }; }
  function forestry(u, n, stage, stock, orders) {
    const k = ((n % 3) + 3) % 3, spot = SPOTS[k], base = stored('forestry', stock).output, collect = orders.collect !== false;
    const forest = SPOTS.map((p, i) => { const age = (((n - i - 1) % 3) + 3) % 3; let g = age === 0 ? lerp(0.22, 0.62, u) : age === 1 ? lerp(0.62, 1, u) : 1; let stump = age === 0 ? 1 - sm(u) * 0.5 : age === 1 ? 0.5 * (1 - sm(u)) : 0, standing = true;
      if (i === k) { if (u >= 0.22) { standing = false; stump = 1; g = 0.22 * ease(u, 0.58, 0.66); } } return { i, at: p, g, stump, standing }; });
    const fall = seg(u, 0.22, 0.29), tip = fall * fall;       // gravity: slow at first, fast at the end
    const bounce = u > 0.29 && u < 0.31 ? Math.sin(seg(u, 0.29, 0.31) * Math.PI) * 0.035 : 0;
    const felled = u >= 0.22 && u < 0.425 ? { at: spot, angle: tip * (Math.PI / 2 - 0.055) - bounce, crown: 1 - ease(u, 0.335, 0.375), cut: ease(u, 0.375, 0.42) } : null;
    const logs = [];       // the two sections of this cycle's tree
    for (let j = 0; j < 2; j++) { if (u < 0.425) continue; const from = [spot[0] + 0.12 + j * (LOG_L + 0.01), spot[1], LOG_R], t0 = j ? 0.43 : 0.493, s = stackSlot(base), to = [BAY[j] - LOG_L / 2, s.b, s.z];
      let p = from, place = 'lane'; const q = seg(u, t0, t0 + 0.085);
      if (q > 0) { const e = sm(q), rise = sm(seg(q, 0.55, 1)); p = [lerp(from[0], to[0], e), lerp(from[1], to[1], e), lerp(from[2], to[2], rise) + 0.1 * Math.sin(Math.PI * rise) * (s.z > 0.3 ? 1 : 0)]; place = q < 1 ? 'skid' : 'stack'; }
      // the hoist takes it from the stack to the wagon; bay A first, then bay B
      const h0 = j ? 0.753 : 0.58, up = [to[0], to[1], 1.22], over = [to[0], ROAD_B, 1.22], bed = [to[0], ROAD_B, BED_Z + LOG_R];
      if (collect && u >= h0) { p = track(u, [[h0, to], [h0 + 0.028, up], [h0 + 0.062, over], [h0 + 0.092, bed]]); place = u < h0 + 0.092 ? 'hoist' : 'wagon'; }
      const rolled = Math.hypot(Math.min(p[1], to[1]) - from[1], 0) / LOG_R;
      logs.push({ id: 'log' + j, p, len: LOG_L, r: LOG_R, place, roll: place === 'lane' ? 0 : rolled });
    }
    // wagon: comes in from the west, waits under the hoist, leaves to the east with both logs
    const wagonKeys = [[0.49, [-2.6, ROAD_B, 0]], [0.575, [1.1, ROAD_B, 0]], [0.848, [1.1, ROAD_B, 0]], [1, [7.7, ROAD_B, 0]]];
    const wagon = collect && u > 0.49 && u < 1 ? { p: track(u, wagonKeys), dist: dist(wagonKeys)(u), moving: moving(u, wagonKeys), fade: fadeAt(track(u, wagonKeys)[0], SPEC.BUILDINGS.forestry) } : null;
    if (wagon && u > 0.848) for (const l of logs) l.p[0] += wagon.p[0] - 1.1;
    for (const l of logs) l.fade = l.place === 'wagon' && wagon ? wagon.fade : 1;
    // hoist bridge (travels along a) and trolley (along b), hook height
    const bridge = !collect ? BAY[0] : track(u, [[0.6, [BAY[0]]], [0.692, [BAY[0]]], [0.729, [BAY[1]]], [0.87, [BAY[1]]], [0.95, [BAY[0]]]])[0];
    const top = stackSlot(base), grabZ = top.z + LOG_R;
    let hook = !collect ? [BAY[0], top.b, 1.35] : track(u, [[0.5, [BAY[0], top.b, 1.35]], [0.54, [BAY[0], top.b, 1.35]], [0.58, [BAY[0], top.b, grabZ]], [0.608, [BAY[0], top.b, 1.22 + LOG_R]], [0.642, [BAY[0], ROAD_B, 1.22 + LOG_R]], [0.672, [BAY[0], ROAD_B, BED_Z + 2 * LOG_R]], [0.692, [BAY[0], ROAD_B, 1.35]], [0.729, [BAY[1], top.b, 1.35]], [0.753, [BAY[1], top.b, grabZ]], [0.781, [BAY[1], top.b, 1.22 + LOG_R]], [0.815, [BAY[1], ROAD_B, 1.22 + LOG_R]], [0.845, [BAY[1], ROAD_B, BED_Z + 2 * LOG_R]], [0.87, [BAY[1], ROAD_B, 1.35]], [0.95, [BAY[0], top.b, 1.35]]]);
    for (const l of logs) if (l.place === 'hoist') hook = [l.p[0] + LOG_L / 2, l.p[1], l.p[2] + LOG_R];
    const carrying = logs.some(l => l.place === 'hoist');
    const mouth = [spot[0] + 0.02, spot[1] + 0.14, 0];
    const feller = worker(u, [[0, [4.55, 1.55, 0]], [0.08, mouth], [0.22, mouth], [0.245, [spot[0] - 0.3, spot[1] + 0.45, 0]], [0.295, [spot[0] - 0.3, spot[1] + 0.45, 0]], [0.335, [spot[0] + 1.9, spot[1] + 0.34, 0]], [0.375, [spot[0] + 1.25, spot[1] + 0.34, 0]], [0.425, [spot[0] + 1.22, spot[1] + 0.34, 0]], [0.475, [3.75, 2.2, 0]], [0.555, [3.75, 2.2, 0]], [0.625, [spot[0] + 0.03, spot[1] + 0.13, 0]], [0.675, [spot[0] + 0.03, spot[1] + 0.13, 0]], [0.765, [4.55, 1.55, 0]]],
      [[0.08, 0.22, 'saw', [spot[0], spot[1], 0.3]], [0.335, 0.375, 'chop', [spot[0] + 1.5, spot[1], 0.2]], [0.375, 0.425, 'saw', [spot[0] + 1.22, spot[1], 0.2]], [0.625, 0.675, 'plant', [spot[0], spot[1], 0.2]]]);
    const helper = worker(u, [[0, [3.8, 3.0, 0]], [0.4, [3.8, 3.0, 0]], [0.43, [3.7, 2.55, 0]], [0.515, [3.7, 2.9, 0]], [0.55, [3.7, 3.0, 0]], [0.59, [3.85, 3.85, 0]], [0.84, [3.85, 3.85, 0]], [0.9, [3.8, 3.0, 0]]], [[0.43, 0.58, 'push', logs.length ? [3.4, logs[logs.length - 1].p[1], 0.4] : null]].concat(collect ? [[0.58, 0.84, 'signal', [hook[0], hook[1], hook[2]]]] : []));
    return { forest, felled, logs, wagon, hoist: { bridge, hook, carrying }, workers: [feller, helper], base,
      chips: u > 0.09 && u < 0.22 ? [spot[0], spot[1], 0.3] : u > 0.375 && u < 0.42 ? [spot[0] + 1.22, spot[1], 0.22] : null, brush: ease(u, 0.31, 0.37), notch: ease(u, 0.09, 0.22), phase: phase(u, [[0.08, 'Weg zum Baum'], [0.22, 'Fällschnitt'], [0.31, 'Baum fällt'], [0.37, 'Entasten'], [0.43, 'Ablängen'], [0.6, 'Stämme rollen'], [0.83, 'Verladen'], [1, 'Abfahrt']]) };
  }
  // transport fades only beyond the plot, on the access path
  // (a: rear end of a vehicle, 3.4 tiles long: full strength while it is at most 0.6 behind the plot and 1.5 beyond it)
  function fadeAt(a, B) { return clamp(1 - Math.max(-a - 0.6, a + 3.4 - (B.footprint.w + 1.5), 0), 0, 1); }
  const phase = (u, list) => (list.find(x => u < x[0]) || list[list.length - 1])[1];

  // ------------------------------------------------------------------ sawmill
  const LINE_B = 3.0, TABLE_Z = 0.34, SAW_A = 3.2, SLOG_L = 1.3, SLOG_R = 0.2;
  function deckSlot(i) { const rows = [3, 2, 1]; let r = 0; while (r < 2 && i >= rows[r]) { i -= rows[r]; r++; } return { b: 1.95 - i * 0.4 - r * 0.2, z: 0.1 + SLOG_R + r * 0.35 }; }
  // one smooth lift, carry and set down: an even path from hand to hand, raised by `lift` on the way
  const carried = (u, a, b, from, to, lift) => { const q = sm(seg(u, a, b)), p = mix(from, to, q); p[2] += lift * Math.sin(Math.PI * q); return p; };
  const boardSlot = i => { const layer = Math.floor(i / 3); return { b: 3.62 + (i % 3) * 0.19, z: 0.1 + layer * 0.075 }; };
  function sawmill(u, n, stage, stock, orders) {
    const have = stored('sawmill', stock), deck = have.input, pile = have.output, collect = orders.collect !== false && pile >= 3, deliver = orders.deliver !== false && deck < 5, base = collect ? pile - 3 : pile;
    const started = u > 1e-6;       // at rest nothing is in progress: what is not in a store is not there
    // the log that is sawn this cycle lies on top of the deck (place number `deck`); the delivery puts the next one there
    const top = deckSlot(deck), a0 = 1.35 - SLOG_L / 2;
    const roll = ease(u, 0.04, 0.15);
    const lift = sm(seg(u, 0.04, 0.15));
    let centre = [1.35, lerp(top.b, LINE_B, roll), lerp(top.z, TABLE_Z + SLOG_R, lift) + 0.08 * Math.sin(Math.PI * lift)];
    const feed = track(u, [[0.17, [1.35]], [0.3, [2.55]], [0.6, [3.85]], [0.67, [4.7]]])[0];
    if (u >= 0.17) centre = [feed, LINE_B, TABLE_Z + SLOG_R];
    const front = centre[0] + SLOG_L / 2, tail = centre[0] - SLOG_L / 2;
    const whole = started && (u < 0.6 || tail < SAW_A) ? { from: tail, to: Math.min(front, SAW_A), b: centre[1], z: centre[2], roll: (centre[1] - top.b) / SLOG_R } : null;
    const cut = front > SAW_A + 0.001 && u < 0.86 ? { from: Math.max(tail, SAW_A), to: front, z: TABLE_Z } : null;
    // three boards leave the outfeed one after the other, carried to the stack in front of the line
    const boards = [];
    for (let j = 0; j < 3; j++) { const t0 = 0.68 + j * 0.07, slot = boardSlot(base + j), from = [4.7 - SLOG_L / 2, LINE_B + (1 - j) * 0.11, TABLE_Z], to = [4.6, slot.b, slot.z];
      if (u < 0.6 || front <= SAW_A) continue; if (u < t0) continue; const p = carried(u, t0, t0 + 0.048, from, to, 0.22); boards.push({ id: 'board' + j, p, len: SLOG_L, place: u < t0 + 0.048 ? 'carried' : 'pile', j }); }
    // boards still lying on the outfeed
    const waiting = u >= 0.67 ? [0, 1, 2].filter(j => u < 0.68 + j * 0.07) : [];
    const carrier = boards.find(x => x.place === 'carried');
    const slabs = ease(u, 0.6, 0.68);       // the two bark slabs slide off behind the saw onto the waste pile
    // collection wagon on the front lane takes three boards off the stack while the saw works
    const lane = SPEC.BUILDINGS.sawmill.access.lane.b;
    const outKeys = [[0.06, [-2.8, lane, 0]], [0.22, [4.6, lane, 0]], [0.42, [4.6, lane, 0]], [0.56, [8.9, lane, 0]]];       // gone before the boards are stacked
    const wagon = collect && u > 0.06 && u < 0.56 ? { p: track(u, outKeys), dist: dist(outKeys)(u), moving: moving(u, outKeys), fade: fadeAt(track(u, outKeys)[0] - 0.4, SPEC.BUILDINGS.sawmill) } : null;
    const loaded = [];
    for (let j = 0; collect && j < 3; j++) { const t0 = 0.22 + j * 0.07, slot = boardSlot(pile - 1 - j), from = [4.6, slot.b, slot.z], to = [4.6, lane - 0.06 + (j - 1) * 0.16, 0.4];
      if (u < t0 || !wagon && u >= 0.56) continue; const p = carried(u, t0, t0 + 0.05, from, to, 0.4); if (wagon && u > 0.42) p[0] += wagon.p[0] - 4.6;
      loaded.push({ id: 'load' + j, p, len: SLOG_L, place: u < t0 + 0.05 ? 'carried' : 'wagon', fade: wagon ? wagon.fade : 1 }); }
    
    const loadCarry = loaded.find(x => x.place === 'carried');
    // delivery behind the deck: wagon in, the log rolls off onto the deck, wagon drives on
    const rear = SPEC.BUILDINGS.sawmill.access.rear.b;
    const inKeys = [[0.2, [-2.8, rear, 0]], [0.34, [0.7, rear, 0]], [0.48, [0.7, rear, 0]], [0.655, [8.9, rear, 0]]];
    const delivery = deliver && u > 0.2 && u < 0.655 ? { p: track(u, inKeys), dist: dist(inKeys)(u), moving: moving(u, inKeys), fade: fadeAt(track(u, inKeys)[0], SPEC.BUILDINGS.sawmill) } : null;
    let arriving = null;
    if (deliver && u > 0.2) { const q = ease(u, 0.36, 0.46), from = [1.35, rear, 0.5 + SLOG_R]; const p = delivery && u < 0.36 ? [delivery.p[0] + 0.65, rear, from[2]] : [1.35, lerp(rear, top.b, q), lerp(from[2], top.z, q) + 0.12 * Math.sin(Math.PI * q)];
      arriving = { id: 'arriving', p, len: SLOG_L, r: SLOG_R, place: u < 0.36 ? 'delivery' : u < 0.46 ? 'skid' : 'deck', roll: (p[1] - rear) / SLOG_R, fade: u < 0.36 ? delivery.fade : 1 }; }
    // engine: runs while there is a log to feed and cut
    const on = 0.12, off = 0.66, ramp = 0.07, T = SPEC.BUILDINGS.sawmill.cycleSeconds[stage - 1];
    const perCycle = spin(1, on, off, ramp) * T, angle = (n * perCycle + spin(u, on, off, ramp) * T) * 2.6;       // flywheel radians
    const power = speedOf(u, on, off, ramp), mech = drive(stage, angle);
    // the log end while it rolls onto the carriage; a board's near end (0.2 behind it) from the outfeed to the stack
    const endA = 1.35 - SLOG_L / 2 - 0.2, sb = [[0, [1.6, 2.45, 0]], [0.038, [endA, top.b, 0]]], st = [];
    for (let i = 0; i <= 10; i++) { const t = 0.04 + i * 0.011; sb.push([t, [endA, lerp(top.b, LINE_B, ease(t, 0.04, 0.15)), 0]]); }
    sb.push([0.162, [endA, 2.45, 0]], [0.22, [2.72, 2.56, 0]], [0.6, [2.72, 2.56, 0]], [0.66, [4.73, 2.9, 0]]);
    for (let j = 0; j < 3; j++) { const t0 = 0.68 + j * 0.07, slot = boardSlot(base + j), a = [4.73, LINE_B + (1 - j) * 0.11, 0], b = [5.25, slot.b, 0]; sb.push([t0, a], [t0 + 0.048, b]); st.push([t0, t0 + 0.048]); }
    sb.push([0.9, [5.75, 2.55, 0]], [1, [1.6, 2.45, 0]]);
    const boardEnd = x => [x.p[0] + SLOG_L / 2 - 0.02, x.p[1], x.p[2]];
    const sawyer = worker(u, sb, [[0.04, 0.15, 'push', [1.35 - SLOG_L / 2, centre[1], centre[2]]], [0.22, 0.6, 'reach', [2.9, 2.75, 0.65]]].concat(carrier ? st.map(q => [q[0], q[1], 'carry', boardEnd(carrier)]) : []));
    // the loader stands clear of the wagon and follows each board as far as the wagon side lets him
    const lb = [[0, [5.95, 4.3, 0]], [0.19, [5.95, 4.3, 0]]], lt = [];
    for (let j = 0; collect && j < 3; j++) { const t0 = 0.22 + j * 0.07, slot = boardSlot(pile - 1 - j), a = [5.33, Math.min(slot.b, 4.4), 0], b = [5.33, lane - 0.22 + (j - 1) * 0.16, 0]; lb.push([t0, a], [t0 + 0.05, b]); lt.push([t0, t0 + 0.05]); }
    lb.push([0.46, [5.95, 4.3, 0]]);
    const stacker = worker(u, collect ? lb : [[0, [5.95, 4.3, 0]]], loadCarry ? lt.map(q => [q[0], q[1], 'carry', boardEnd(loadCarry)]) : []);
    return { deck, deckNow: deck + (arriving && arriving.place === 'deck' ? 1 : 0), whole, cut, boards, waiting, slabs, pile, pileBase: base, pileTop: collect ? [0, 1, 2].filter(j => u < 0.22 + j * 0.07).map(j => pile - 1 - j) : [], wagon, loaded, delivery, arriving: arriving, rollIn: u < 0.04,
      engine: { angle, power }, drive: mech, sawing: power > 0.5 && front > SAW_A && tail < SAW_A, dust: ease(u, 0.3, 0.6) * (1 - ease(u, 0.88, 0.97)), workers: [sawyer, stacker],
      topLog: started && u < 0.04 ? { p: [1.35, top.b, top.z] } : null, phase: phase(u, [[0.17, 'Stamm auf den Rollgang'], [0.3, 'Vorschub'], [0.6, 'Sägen'], [0.68, 'Schwarten abwerfen'], [0.88, 'Bretter stapeln'], [1, 'Bereit']]) };
  }

  // ------------------------------------------------------------------ quarry
  // ALPHA 10F.1: the terrain that belongs to a quarry, local tiles. hill: how far it reaches behind, to the sides and forward; pit: opening, depth, ramp cut
  const VARIANTS = { hill: { back: 3.6, side: 1.9, front: 2.4 }, pit: { a0: 0.2, a1: 4.8, b0: -0.05, b1: 3.14, depth: 0.95, ramp: -2.4, r0: 0.75, r1: 1.65, back: 0.9 } };
  // ground a quarry variant needs beyond its plot, as a rectangle in local tiles [a0, b0, a1, b1] (w x d: the plot)
  const variantGround = (variant, w, d) => variant === 'hill' ? [-VARIANTS.hill.side, -VARIANTS.hill.back, w + VARIANTS.hill.side, Math.max(d, VARIANTS.hill.front)] : variant === 'pit' ? [VARIANTS.pit.ramp, VARIANTS.pit.b0 - 0.25, w, d] : [0, 0, w, d];
  const SLOTS = [1.55, 2.3, 3.05], BLOCK = [0.66, 0.42, 0.42], MAST = [3.6, 2.7], TROLLEY_A = [3.45, 4.5], TRACK_B = 3.4;
  const trackZ = a => 0.12 + 0.55 * clamp((a - 3.75) / 0.7, 0, 1);
  function quarry(u, n, stage, stock, orders) {
    const i = ((n % 3) + 3) % 3, slotA = SLOTS[i];
    // how deep the face has been worked: from the host (0..1) if it knows, else from the cycles of this preview (wraps after five rows)
    const row = stock.extraction >= 0 ? Math.min(4, Math.floor(clamp(stock.extraction, 0, 1) * 4.999)) : Math.floor(n / 3) % 5;
    const recess = SLOTS.map((a, j) => (row + (j < i ? 1 : j === i && u >= 0.24 ? ease(u, 0.24, 0.3) : 0)) * 0.11);
    const faceB = 1.5 - row * 0.11 - (orders.back || 0);       // back: in a pit the face stands further from the loading side
    const out = [slotA, faceB + 0.5, 0];       // where the pried block comes to rest (a = left edge)
    const onTrolley = [TROLLEY_A[0] - BLOCK[0] / 2, TRACK_B - BLOCK[1] / 2, trackZ(TROLLEY_A[0]) + 0.1];
    const hopper = [4.92, 2.6, 0.82];
    let p = [slotA, faceB - BLOCK[1], 0], place = 'face';
    if (u >= 0.24) { p = mix(p, out, ease(u, 0.24, 0.3)); place = 'pried'; }
    if (u >= 0.37) { const hi = 1.05; p = track(u, [[0.37, out], [0.43, [out[0], out[1], hi]], [0.49, [onTrolley[0], onTrolley[1], hi]], [0.525, onTrolley]]); place = u < 0.525 ? 'hoist' : 'trolley'; }
    const trolleyKeys = [[0.54, [TROLLEY_A[0], TRACK_B, 0]], [0.62, [TROLLEY_A[1], TRACK_B, 0]], [0.7, [TROLLEY_A[1], TRACK_B, 0]], [0.8, [TROLLEY_A[0], TRACK_B, 0]]];
    const ta = track(u, trolleyKeys)[0], trolley = { a: ta, z: trackZ(ta), tilt: ease(u, 0.62, 0.65) * (1 - ease(u, 0.67, 0.7)), dist: dist(trolleyKeys)(u) };
    if (u >= 0.54 && u < 0.625) p = [ta - BLOCK[0] / 2, TRACK_B - BLOCK[1] / 2, trackZ(ta) + 0.1];
    let crushed = 0;
    if (u >= 0.625) { const from = [onTrolley[0] + (TROLLEY_A[1] - TROLLEY_A[0]), TRACK_B - BLOCK[1] / 2, trackZ(TROLLEY_A[1]) + 0.1]; p = track(u, [[0.625, from], [0.66, hopper]]); place = 'hopper'; crushed = ease(u, 0.66, 0.8); if (crushed >= 1) place = 'gone'; }
    const block = place === 'gone' ? null : { p, size: BLOCK, place, crushed };
    // the derrick: swings over the block, lifts it, sets it on the trolley. Boom length is fixed; its reach follows from its angle.
    const rest = [3.3, TRACK_B - 0.2], grab = [out[0] + BLOCK[0] / 2, out[1] + BLOCK[1] / 2], drop = [TROLLEY_A[0], TRACK_B];
    let tip = track(u, [[0.305, rest], [0.355, grab], [0.43, grab], [0.49, drop], [0.55, drop], [0.6, rest]]);
    let hookZ = track(u, [[0.3, [1.25]], [0.355, [BLOCK[2] + 0.22]], [0.37, [BLOCK[2] + 0.22]], [0.43, [1.05 + BLOCK[2] + 0.22]], [0.49, [1.05 + BLOCK[2] + 0.22]], [0.525, [onTrolley[2] + BLOCK[2] + 0.22]], [0.55, [onTrolley[2] + BLOCK[2] + 0.22]], [0.58, [1.25]]])[0];
    if (block && place === 'hoist') { tip = [p[0] + BLOCK[0] / 2, p[1] + BLOCK[1] / 2]; hookZ = p[2] + BLOCK[2] + 0.22; }
    // stone made by the crusher and the cart that takes it away
    const made = ease(u, 0.67, 0.81), taken = orders.collect !== false ? ease(u, 0.83, 0.91) : 0;
    const base = clamp(stock.output, 0, 1), collect = orders.collect !== false;
    const lane = SPEC.BUILDINGS.quarry.access.lane.b;
    const cartKeys = [[0.63, [-2.8, lane, 0]], [0.815, [4.0, lane, 0]], [0.91, [4.0, lane, 0]], [1, [8.6, lane, 0]]];
    const wagon = collect && u > 0.63 && u < 1 ? { p: track(u, cartKeys), dist: dist(cartKeys)(u), moving: moving(u, cartKeys), load: taken, fade: fadeAt(track(u, cartKeys)[0], SPEC.BUILDINGS.quarry) } : null;
    const T = SPEC.BUILDINGS.quarry.cycleSeconds[stage - 1], on = 0.6, off = 0.84, ramp = 0.04, per = spin(1, on, off, ramp) * T;
    const engine = { angle: (n * per + spin(u, on, off, ramp) * T) * 3, power: speedOf(u, on, off, ramp) };
    const foreman = worker(u, [[0, [1.1, 2.7, 0]], [0.08, [slotA + 0.25, faceB + 0.19, 0]], [0.24, [slotA + 0.25, faceB + 0.19, 0]], [0.265, [slotA - 0.14, faceB + 0.38, 0]], [0.32, [slotA - 0.14, faceB + 0.38, 0]], [0.36, [slotA - 0.07, faceB + 0.93, 0]], [0.38, [slotA - 0.07, faceB + 0.93, 0]], [0.46, [1.1, 2.7, 0]]],
      [[0.08, 0.24, 'hammer', [slotA + 0.34, faceB, 0.45]], [0.24, 0.32, 'push', [slotA, faceB + 0.3, 0.3]], [0.33, 0.38, 'reach', [out[0], out[1] + 0.2, 0.5]]]);
    const pusher = worker(u, [[0, [2.95, 3.55, 0]], [0.54, [2.95, 3.55, 0]], [0.62, [4.0, 3.75, 0]], [0.7, [4.0, 3.75, 0]], [0.73, [3.6, 3.9, 0]], [0.82, [4.41, 4.18, 0]], [0.91, [4.41, 4.18, 0]], [0.99, [2.95, 3.55, 0]]], [[0.54, 0.66, 'push', [ta - 0.35, TRACK_B, 0.5]]].concat(collect ? [[0.83, 0.91, 'shovel', [4.54, 4.11, 0.3]]] : []));
    return { i, row, recess, faceB, block, slotA, drill: ease(u, 0.09, 0.22), crack: ease(u, 0.14, 0.24), striking: u > 0.085 && u < 0.235, tip, hookZ, hooked: place === 'hoist', trolley, engine, made, taken, pile: clamp(base + 0.22 * made - 0.22 * taken, 0, 1.3), waste: 0.6, wagon, workers: [foreman, pusher],
      dust: u > 0.24 && u < 0.33 ? Math.sin(seg(u, 0.24, 0.33) * Math.PI) : 0, phase: phase(u, [[0.08, 'Weg zur Wand'], [0.24, 'Bohren und Keilen'], [0.32, 'Block lösen'], [0.53, 'Heben'], [0.62, 'Lore zum Brecher'], [0.67, 'Aufgeben'], [0.82, 'Brechen'], [0.92, 'Verladen'], [1, 'Abfahrt']]) };
  }

  const FN = { forestry, sawmill, quarry };
  const cycleOf = (type, stage) => SPEC.BUILDINGS[type].cycleSeconds[clamp(stage | 0, 1, SPEC.MAX_STAGE) - 1];
  // state at `work` seconds of production. stock: { input: 0..1, output: 0..1 } from the host
  // orders: { deliver, collect } from the host's economy events (default: both happen); held: waiting, so no engine or tool moves
  function at(type, stage, work, stock, orders, held) { const T = cycleOf(type, stage), w = Math.max(0, +work || 0), n = Math.floor(w / T + 1e-9), u = clamp(w / T - n, 0, 1);
    const s = Object.assign({ input: 0.6, output: 0.4 }, stock); const r = FN[type](u, n, clamp(stage | 0, 1, 3), s, orders || {}); r.u = u; r.n = n; r.held = !!held;
    if (held) { if (r.engine) r.engine.power = 0; r.chips = null; r.striking = false; r.sawing = false; if (type === 'quarry') r.dust = 0; for (const q of r.workers) { q.pose = 'stand'; q.aim = null; q.dir = null; } }
    return r; }
  // how `work` grows in a mode. running goes on; paused freezes exactly there. Otherwise no new operation is started:
  //   idle, shortage: an operation in progress is finished, then it rests empty (position 0)
  //   blocked: it goes on only to the point where the material is safely supported short of the full store (holds.blocked); past that point it finishes
  function advance(type, stage, work, dt, mode) { if (mode === 'paused' || dt <= 0) return work; if (mode === 'running' || mode === undefined) return work + dt;
    const T = cycleOf(type, stage), hold = SPEC.BUILDINGS[type].holds[mode] || 0, pos = work / T - Math.floor(work / T + 1e-9); if (pos < 1e-6 || pos > 1 - 1e-6 || Math.abs(pos - hold) < 1e-6) return work; const left = pos < hold ? hold - pos : 1 - pos; return work + Math.min(dt, left * T); }
  // what a host or panel can say about a building at this moment
  function status(type, stage, work, mode) { if (mode === 'paused') return 'paused'; if (mode === 'running' || mode === undefined) return 'running'; if (!atRest(type, stage, work, mode)) return 'finishing'; const T = cycleOf(type, stage), pos = work / T - Math.floor(work / T + 1e-9); return mode === 'idle' ? 'idle' : pos > 1e-6 ? 'waiting_supported' : mode === 'blocked' ? 'waiting_output' : 'waiting_input'; }
  const atRest = (type, stage, work, mode) => mode !== 'running' && mode !== 'paused' && advance(type, stage, work, 1, mode) === work;

  // moments a host may want to hear of (look only: the resources are counted by the economy, not here)
  const MARKS = { forestry: [[0.29, 'tree_felled'], [0.65, 'seedling_planted'], [0.9, 'logs_left']], sawmill: [[0.42, 'boards_collected'], [0.46, 'log_delivered'], [0.86, 'boards_stacked']], quarry: [[0.3, 'block_freed'], [0.81, 'stone_broken'], [0.91, 'stone_loaded']] };
  function marks(type, stage, w0, w1) { const T = cycleOf(type, stage), out = []; for (let n = Math.max(0, Math.floor(w0 / T)); n <= Math.floor(w1 / T); n++) for (const [u, name] of MARKS[type]) { const w = (n + u) * T; if (w > w0 && w <= w1) out.push({ name, cycle: n, work: w }); } return out; }
  // the pose shown with reduced motion: one telling moment per cycle instead of the movement
  const POSE = { forestry: 0.66, sawmill: 0.45, quarry: 0.44 };
  const posed = (type, stage, work) => { const T = cycleOf(type, stage); return (Math.floor(work / T) + POSE[type]) * T; };

  const api = { VARIANTS, variantGround, at, advance, status, effectiveMode, stored, drive, DRIVE, atRest, cycleOf, marks, posed, MARKS, stackSlot, deckSlot, boardSlot, spin, speedOf, sm, clamp, lerp, ease, seg, SPOTS, BAY, LOG_R, LOG_L, SLOG_L, SLOG_R, LINE_B, TABLE_Z, SAW_A, BED_Z, SLOTS, BLOCK, MAST, TRACK_B, TROLLEY_A, trackZ };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEIProcess = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
