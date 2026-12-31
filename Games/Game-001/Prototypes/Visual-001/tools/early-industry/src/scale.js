// EFEI scale reference: a plot for checking sizes, and the door demonstration. Preview only; not part of the three buildings.
// Over an older src/ (no Kit.REAL) it draws the same scene with the sizes of ALPHA 10A, for before-and-after pictures.
'use strict';
(function (root) {
  const SC = root.EFEIScale, D0 = SC.DIMS, T = 13, W = 7, DEPTH = 5;
  const OLD = () => !root.EFEIKit.REAL;
  const dims = () => OLD() ? { door: { w: 0.36, h: 0.7, handle: 0.36 }, ze: 0.92, zr: 1.52, winZ: 0.34, rail: 0.34, lamp: 0.95 } : { door: D0.door, ze: SC.HOUSES.cabin(1).ze, zr: SC.HOUSES.cabin(1).zr, winZ: D0.window.sill, rail: D0.rail, lamp: D0.lamp };
  const HOUSE = { a0: 0.3, b0: 0.2, a1: 2.3, b1: 1.4 }, DOOR_A = 1.0;
  const sm = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
  // the door demonstration as a function of time: walk up, take the handle, door swings inward, walk in, close, and the same way out
  function demo(t) {
    const d = dims(), u = ((t % T) + T) % T, b1 = HOUSE.b1, out = 2.7, at = b1 + 0.2, in_ = 0.72;
    const keys = [[0, out], [2.2, at], [3.6, at], [5.6, in_], [7.6, in_], [9.6, at], [11.0, at], [13, out]];
    let b = keys[0][1], walking = false, dir = -1, dist = 0;
    for (let i = 1; i < keys.length; i++) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i], q = sm((u - t0) / (t1 - t0)); dist += Math.abs(v1 - v0) * q; if (u >= t0 && u <= t1) { b = v0 + (v1 - v0) * q; walking = v0 !== v1 && u > t0 && u < t1; if (v1 !== v0) dir = Math.sign(v1 - v0); } }
    if (u > 5.6 && u < 9.6) dir = u < 7.6 ? -1 : 1;
    const open = 1.75 * (sm((u - 2.7) / 0.8) - sm((u - 6.0) / 0.8) + sm((u - 7.6) / 0.8) - sm((u - 10.0) / 0.8));
    const hinge = DOOR_A - d.door.w / 2, handle = [hinge + (d.door.w - 0.08) * Math.cos(open), b1 - (d.door.w - 0.08) * Math.sin(open), d.door.handle];
    // the hand is on the handle only while the arm can really reach it
    const touching = ((u > 2.2 && u < 3.0) || (u > 10.0 && u < 11.0)) && root.EFEIFigure.rig([DOOR_A, b, 0], { pose: 'open', aim: handle }, SC.PEOPLE[0]).gap < 0.02;
    return { u, p: [DOOR_A, b, 0], pose: touching ? 'open' : walking ? 'walk' : 'stand', aim: touching ? handle : null, dir: touching ? null : [0, dir], dist, open, handle, inside: b < b1, width: d.door.w, height: d.door.h };
  }
  function doorway(G, D, m) {
    const d = dims(), b1 = HOUSE.b1, a0 = DOOR_A - d.door.w / 2, a1 = DOOR_A + d.door.w / 2, h = d.door.h, c = G.c;
    const hole = [[a0, b1, 0.01], [a1, b1, 0.01], [a1, b1, h], [a0, b1, h]];
    const clip = fn => { c.save(); c.beginPath(); hole.forEach((q, i) => { const P = G.px(q); if (i) c.lineTo(P[0], P[1]); else c.moveTo(P[0], P[1]); }); c.closePath(); c.clip(); fn(); c.restore(); };
    const person = () => G.person(m.p, { pose: m.pose, aim: m.aim, dir: m.dir, dist: m.dist, work: 0 }, D.looks[0]);
    G.face(hole, [52, 38, 30], null);
    clip(() => { G.face([[a0 - 0.3, b1 - 0.5, 0.012], [a1, b1 - 0.5, 0.012], [a1, b1, 0.012], [a0 - 0.3, b1, 0.012]], [96, 74, 54], root.EFEIKit.NZ);
      const fx = a0 + d.door.w * Math.cos(m.open), fy = b1 - d.door.w * Math.sin(m.open);       // the leaf, hinged on the left
      G.face([[a0, b1, 0.02], [fx, fy, 0.02], [fx, fy, h - 0.02], [a0, b1, h - 0.02]], [128, 90, 58], [Math.sin(m.open), Math.cos(m.open), 0]);
      for (const z of [0.18, h - 0.2]) G.line([[a0, b1, z], [fx, fy, z]], G.col([78, 54, 36], null), 1.8);
      const k = (d.door.w - 0.08) / d.door.w, q = G.px([a0 + (fx - a0) * k, b1 + (fy - b1) * k, d.door.handle]); c.fillStyle = G.col([226, 190, 92], null); c.beginPath(); c.arc(q[0], q[1], G.lw(2), 0, 6.3); c.fill();
      if (m.inside) person(); });
    G.line([[a0, b1, 0], [a0, b1, h], [a1, b1, h], [a1, b1, 0]], G.col([150, 112, 76], root.EFEIKit.NB), 3);
    if (!m.inside) person();
  }
  function scene(G, D, t) {
    const d = dims(), K = root.EFEIKit, NB = K.NB, NZ = K.NZ, C = root.EFEICommon, pal = D.pal, st = OLD() ? 0 : 1;
    G.face([[-0.2, -0.2, 0.004], [W + 0.2, -0.2, 0.004], [W + 0.2, DEPTH + 0.2, 0.004], [-0.2, DEPTH + 0.2, 0.004]], [150, 128, 98], NB);
    // house: residential entrance and window
    C.house(G, D, { ...HOUSE, ze: d.ze, zr: d.zr, winB: [0.45], winA: [0], wz: d.winZ }, pal);
    doorway(G, D, demo(t));
    // industrial entrance in a brick wall
    G.box(2.9, 0.5, 0, 4.7, 0.65, OLD() ? 1.6 : 1.75, pal.brick);
    G.face([[3.2, 0.652, 0], [4.4, 0.652, 0], [4.4, 0.652, D0.gate.h], [3.2, 0.652, D0.gate.h]], [60, 48, 40], NB);
    G.line([[3.2, 0.66, 0], [3.2, 0.66, D0.gate.h], [4.4, 0.66, D0.gate.h], [4.4, 0.66, 0]], G.col(pal.stone, NB), 3);
    // machinery: two wheels and a belt on a bed
    G.box(5.1, 0.9, 0, 6.6, 1.2, 0.18, pal.stone); for (const a of [5.4, 6.35]) G.beam([a, 1.22, 0], [a, 1.22, a < 6 ? 0.55 : 0.4], [90, 96, 104], 4);
    G.wheel([5.4, 1.3, 0.55], 0.4, -t * 1.4, [150, 60, 46], [52, 48, 46], 6); G.wheel([6.35, 1.3, 0.4], 0.17, -t * 1.4 * 0.4 / 0.17, [120, 124, 132], [62, 64, 70], 4); G.belt([5.4, 1.3, 0.55], 0.41, [6.35, 1.3, 0.4], 0.18, t * 1.4 * 0.4);
    // people of different height and build
    const clothes = D.looks;
    [[3.0, 1.9], [3.55, 1.9], [4.1, 1.9], [4.65, 1.9]].forEach((q, i) => { const look = OLD() ? clothes[i % 2] : Object.assign({}, clothes[i % 2], SC.PEOPLE[i], i === 2 ? { vest: [226, 134, 46], hat: [232, 190, 60] } : {}); G.person([q[0], q[1], 0], { pose: 'stand', dir: i === 3 ? [-0.2, -1] : [0.5, 0.8] }, look); });
    // carrying a board (walks one way with it, back without), walking, and working a lever at the machine
    const trip = (t / 5) % 2, go = trip < 1 ? trip : 2 - trip, ca = 0.55 + 1.75 * go, look = i => Object.assign({}, clothes[i % 2], OLD() ? {} : SC.PEOPLE[i]);
    const h = G.person([ca, 2.25, 0], { pose: trip < 1 ? (OLD() ? 'walk' : 'carry') : 'walk', dir: [trip < 1 ? 1 : -1, 0], dist: 1.75 * go }, look(1));
    if (trip < 1 && h) { const m = [(h[0][0] + h[1][0]) / 2, (h[0][1] + h[1][1]) / 2, (h[0][2] + h[1][2]) / 2]; G.box(m[0] - 0.05, m[1] - 0.34, m[2], m[0] + 0.05, m[1] + 0.34, m[2] + 0.05, [184, 140, 84]); }
    G.line([[5.9, 1.25, 0.18], [5.9, 1.5, 0.55]], G.col([60, 62, 68], NB), 2.8);
    G.person([5.9, 1.78, 0], { pose: 'reach', aim: [5.9, 1.5, 0.55], work: t * 2 }, look(2));
    // stairs up to a platform with a railing
    for (let i = 0; i < 6; i++) G.box(6.7 - 0.14 * (i + 1) - 0.001, 2.0, 0, 6.7 - 0.14 * i, 2.7, D0.stairRise * (6 - i), [150, 112, 76]);
    for (const a of [6.0, 6.7]) G.line([[a, 2.72, a > 6.5 ? 0.09 : 0.54], [a, 2.72, (a > 6.5 ? 0.09 : 0.54) + d.rail]], G.col([70, 100, 124], NB), 2.6); G.line([[6.0, 2.72, 0.54 + d.rail], [6.7, 2.72, 0.09 + d.rail]], G.col([70, 100, 124], NB), 2.6);
    // table, chair and a seated person
    G.person([4.05, 2.95, 0], { pose: OLD() ? 'stand' : 'sit', dir: [1, 0] }, OLD() ? clothes[1] : Object.assign({}, clothes[1], SC.PEOPLE[1]));
    for (const [a, b] of [[3.93, 2.85], [3.93, 3.08]]) G.beam([a, b, 0], [a, b, D0.seat], [110, 80, 56], 2.6); G.box(3.9, 2.83, D0.seat - 0.02, 4.14, 3.1, D0.seat + 0.015, [150, 112, 76]); G.box(3.9, 2.83, D0.seat, 3.93, 3.1, D0.seat + 0.24, [150, 112, 76]);
    for (const [a, b] of [[4.3, 2.75], [4.7, 2.75], [4.3, 3.2], [4.7, 3.2]]) G.beam([a, b, 0], [a, b, D0.table], [110, 80, 56], 2.8); G.box(4.25, 2.7, D0.table - 0.025, 4.75, 3.25, D0.table, [166, 126, 84]);
    // fence, lamp
    for (let a = 0.3; a <= 2.31; a += 0.5) G.beam([a, 3.3, 0], [a, 3.3, d.rail], pal.timber, 3); for (const z of [d.rail, d.rail * 0.55]) G.beam([0.3, 3.3, z], [2.3, 3.3, z], pal.timber, 2.4);
    C.lamp(G, D, [0.35, 2.6], d.lamp);
    // tools and common materials
    G.line([[5.2, 3.0, 0.02], [5.2, 2.9, 0.55]], G.col([150, 112, 72], NB), 2.2); G.line([[5.12, 2.9, 0.55], [5.28, 2.9, 0.55]], G.col([150, 112, 72], NB), 2.2); G.face([[5.12, 3.0, 0.02], [5.28, 3.0, 0.02], [5.27, 3.06, 0.14], [5.13, 3.06, 0.14]], [120, 126, 134], NZ);
    for (let i = 0; i < 3; i++) G.log([5.4, 3.05 + i * 0.27, 0.13], 1.1, 0.13, 'a', i);
    for (let i = 0; i < 4; i++) G.box(3.0, 3.55, i * 0.065, 4.3, 3.85, i * 0.065 + 0.055, [184, 140, 84]);
    for (let i = 0; i < 3; i++) G.stone([4.6 + i * 0.33, 3.6, 0], 0.25, 0.22, 0.18, pal.rock, 40 + i);
    // vehicle
    C.vehicle(G, Object.assign({}, D, { stage: 3 }), [0.5, 4.5], 0, false, 1);
    void st;
  }
  const LABELS = [['Erwachsener 1,76 m', [3.0, 1.9, 1.05]], ['Haustür 0,96 × 2,16 m', [0.6, 1.4, 1.2]], ['Tor 2,4 × 2,7 m', [3.8, 0.66, 1.45]], ['Tisch 0,76 m', [4.6, 3.25, 0.4]], ['Sitz 0,46 m', [3.9, 3.1, 0.2]], ['Geländer 1,04 m', [1.3, 3.3, 0.6]], ['Stufe 0,18 m', [6.6, 2.75, 0.2]], ['LKW-Kabine 2,4 m', [3.3, 4.5, 1.3]]];
  function live(g, o, K) {
    const Kit = root.EFEIKit, G = Kit.pen(K, g, [o.x, o.y, o.z || 0]), D = { seed: 11, stage: 1, pal: Kit.REGION[o.ei.region] || Kit.REGION.alpine, region: o.ei.region, lampK: K.dusk || 0, looks: [{ shirt: [168, 64, 50], legs: [70, 60, 58], hat: [98, 70, 46], h: 1, build: 1 }, { shirt: [62, 96, 132], legs: [94, 76, 58], hat: [168, 128, 72] }] };
    g.save(); g.lineJoin = g.lineCap = 'round'; scene(G, D, o.ei.work);
    if (o.ei.diag) { g.font = Math.max(10, 9 * K.sc) + 'px system-ui'; g.textAlign = 'center'; for (const [text, at] of LABELS) { const q = G.px(at), w = g.measureText(text).width + 6; g.fillStyle = 'rgba(20,26,30,.82)'; g.fillRect(q[0] - w / 2, q[1] - 12, w, 15); g.fillStyle = '#fff'; g.fillText(text, q[0], q[1] - 1); } }
    g.restore();
  }
  const spec = { footprint: { w: W, d: DEPTH }, height: 2.0 };
  function register() { (root.EFLandArt = root.EFLandArt || {}).ei_scale = { box: o => [o.x - 0.3, o.y - 0.3, o.x + W + 0.3, o.y + DEPTH + 0.3, spec.height], draw: () => {}, live, liveBox: o => [o.x - 0.3, o.y - 0.2, o.x + W + 0.3, o.y + DEPTH + 0.3, 0.02, spec.height] }; }
  const object = opt => ({ type: 'ei_scale', x: opt.x, y: opt.y, z: 0, id: 'ei.scale', ei: { type: 'scale', stage: 1, work: 0, region: opt.region || 'alpine', diag: false } });
  root.EFEIScaleScene = { register, object, spec, demo, dims, HOUSE, DOOR_A, T };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.EFEIScaleScene;
})(typeof globalThis !== 'undefined' ? globalThis : this);
