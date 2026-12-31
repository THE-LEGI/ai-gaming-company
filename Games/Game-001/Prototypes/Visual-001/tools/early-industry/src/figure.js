// EFEI figure (ALPHA 10A.2): one person of real size. rig() is pure geometry (joints in tiles, testable); draw() paints it.
// Sides are fixed: sides[0] is the body's side -1, sides[1] is +1, along n = dir turned by 90 degrees. A shoulder only ever gets its own hand.
'use strict';
(function (root) {
  const SC = root.EFEIScale || require('./scale-spec.js'), TAU = Math.PI * 2;
  const add = (a, b, k) => [a[0] + b[0] * (k === undefined ? 1 : k), a[1] + b[1] * (k === undefined ? 1 : k), a[2] + b[2] * (k === undefined ? 1 : k)];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), mix = (a, b, q) => add(a, sub(b, a), q);
  // two bones from a towards b: the end is kept within reach and the joint bends towards `bend`; bone lengths never change
  function limb(a, b, l1, l2, bend) {
    let v = sub(b, a), d = len(v) || 1e-6; const u = [v[0] / d, v[1] / d, v[2] / d], D = Math.max(Math.abs(l1 - l2) + 1e-4, Math.min(l1 + l2 - 1e-4, d)), end = add(a, u, D);
    const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), dot = bend[0] * u[0] + bend[1] * u[1] + bend[2] * u[2];
    let p = add(bend, u, -dot); const pl = len(p) || 1; p = [p[0] / pl, p[1] / pl, p[2] / pl];
    return { joint: add(add(a, u, x), p, h), end };
  }
  const TWO = ['saw', 'chop', 'hammer', 'push', 'shovel', 'plant', 'reach'];
  // 'carry' with an aim is a grip on a thing that moves: the same as 'reach', while the legs may walk
  // p: the feet (sitting: under the seat), w: { pose, dir, aim, dist, work }, look: { h, build }
  function rig(p, w, look) {
    const x = p[0], y = p[1], z = p[2] || 0, B = SC.body(SC.DIMS.adult * (look.h || 1)), k = look.build || 1;
    const dir = w.dir ? (() => { const l = Math.hypot(w.dir[0], w.dir[1]) || 1; return [w.dir[0] / l, w.dir[1] / l]; })() : w.aim ? (() => { const d = [w.aim[0] - x, w.aim[1] - y], l = Math.hypot(d[0], d[1]) || 1; return [d[0] / l, d[1] / l]; })() : [0.7, 0.7];
    const n = [-dir[1], dir[0]], F = [dir[0], dir[1], 0], N = [n[0], n[1], 0], UP = [0, 0, 1];
    const pose = w.pose || 'stand', walk = pose === 'walk', sit = pose === 'sit', grip = pose === 'carry' && !!w.aim, work = (TWO.includes(pose) || grip) && !!w.aim, ph = (w.dist || 0) / 0.36 * Math.PI, sw = walk ? Math.sin(ph) : 0, bob = walk ? 0.012 * Math.abs(sw) : 0, act = w.work || 0;
    // the body bends towards a target the arms do not reach: the back tilts forward (up to 65 degrees) and the knees give
    const T = B.shoulder - B.hip, arm = B.upperArm + B.foreArm, baseZ = sit ? z + SC.DIMS.seat + 0.04 : z + B.hip + bob;
    let tilt = work ? 0.1 : walk ? 0.02 : 0;
    if (work) { const far = a => { const c = [x + dir[0] * T * Math.sin(a), y + dir[1] * T * Math.sin(a), baseZ - 0.13 * a + T * Math.cos(a)]; return Math.hypot(w.aim[0] - c[0], w.aim[1] - c[1], w.aim[2] - c[2]); };
      while (tilt < 1.12 && far(tilt) > arm * 0.9 && far(tilt + 0.04) < far(tilt)) tilt += 0.04; }
    const hipZ = baseZ - (work ? (grip || work && w.aim[2] - z < 0.35 ? 0.2 : 0.13) * tilt : 0), hip = [x, y, hipZ];
    const breathe = work ? 0.015 * Math.sin(act) : 0, lean = Math.sin(tilt + breathe);
    const chest = [x + dir[0] * T * lean, y + dir[1] * T * lean, hipZ + T * Math.cos(tilt + breathe)];
    const H = B.headZ - B.shoulder, nod = tilt * 0.45, head = [chest[0] + dir[0] * H * Math.sin(nod), chest[1] + dir[1] * H * Math.sin(nod), chest[2] + H * Math.cos(nod)];
    const sides = [-1, 1].map(side => {
      const hp = add(hip, N, 0.05 * k * side), shoulder = add(add(chest, N, 0.092 * k * side), UP, -0.025);
      let foot, knee;
      if (sit) { knee = add(add(hp, F, B.hip * 0.47), N, 0.004 * side); foot = [knee[0], knee[1], z + 0.025]; }
      else {
        // standing: one foot a little forward and the feet apart; walking: the legs swing against each other, the forward one lifts
        const f = walk || grip && w.moving ? 0.13 * (walk ? sw : Math.sin(ph)) * side : work ? (0.05 + 0.05 * tilt) * side : side > 0 ? 0.022 : -0.008;
        foot = [x + n[0] * 0.062 * k * side + dir[0] * f, y + n[1] * 0.062 * k * side + dir[1] * f, z + 0.025 + (walk && sw * side > 0 ? 0.04 * sw * side : 0)];
        const L = (B.hip - 0.02) / 2, l = limb(hp, foot, L, L, add(F, N, 0.12 * side)); knee = l.joint; foot = l.end;
      }
      return { side, hip: hp, knee, foot, shoulder };
    });
    // where each hand wants to be
    const reach = arm, hang = (s, fwd) => add(add(add(s.shoulder, N, 0.012 * s.side), F, fwd), UP, -reach * 0.955);
    let want; let contact = [];
    if (sit) want = sides.map(s => [x + n[0] * 0.075 * s.side + dir[0] * 0.21, y + n[1] * 0.075 * s.side + dir[1] * 0.21, z + SC.DIMS.table + 0.02]);
    else if (pose === 'open' && w.aim) { const at = (w.aim[0] - x) * n[0] + (w.aim[1] - y) * n[1] < -0.02 ? 0 : 1; want = sides.map((s, i) => i === at ? w.aim : hang(s, 0.012)); contact = [at]; }
    else if (pose === 'signal') want = [hang(sides[0], 0.012), add(add(sides[1].shoulder, N, 0.07), UP, 0.27 + 0.03 * Math.sin(act * 0.6))];
    else if (pose === 'carry' && !grip) want = sides.map(s => [x + dir[0] * 0.15 + n[0] * 0.095 * s.side, y + dir[1] * 0.15 + n[1] * 0.095 * s.side, hipZ + 0.1]);
    else if (work) { const m = 0.07 * Math.sin(act), q = Math.max(0, Math.sin(act));
      want = sides.map(s => { let t = add(w.aim, N, 0.045 * s.side);
        if (pose === 'saw') t = add(t, F, m); else if (pose === 'chop' || pose === 'hammer') t = add(t, UP, 0.34 * q - (s.side > 0 ? 0 : 0.04)); else t = add(t, UP, s.side > 0 ? m * 0.4 : 0);
        return t; }); contact = [0, 1]; }
    else want = sides.map(s => hang(s, walk ? -0.12 * sw * s.side + 0.015 : 0.012));       // arms swing against the legs
    let gap = 0;
    sides.forEach((s, i) => { const bend = add(add([0, 0, -0.25], N, 0.55 * s.side), F, -0.75), l = limb(s.shoulder, want[i], B.upperArm, B.foreArm, bend); s.elbow = l.joint; s.hand = l.end; if (contact.includes(i)) gap = Math.max(gap, len(sub(want[i], l.end))); });
    return { B, k, dir, n, pose, hip, chest, head, sides, gap, reach };
  }
  // paint a rig with the module's pen G. Returns the two hand points [side -1, side +1].
  function draw(G, p, w, look) {
    const R_ = rig(p, w, look), { B, k, dir, n, hip, chest, head, sides } = R_, Kit = root.EFEIKit, { NB, NZ, mul } = Kit, c = G.c, s = G.K.sc, x = p[0], y = p[1];
    const skin = look.skin || [208, 168, 138], hair = look.hair || [92, 66, 44], shirt = look.shirt, legs = look.legs, boot = [56, 42, 32];
    const R = B.headR * 73.485 * s, full = R >= 3.6, facing = dir[0] + dir[1] > -0.25, viewer = (n[0] + n[1]) > 0 ? 1 : -1;       // viewer: the side of the body nearer to us
    const P = q => G.px(q), wd = v => v * s * k, pose = R_.pose;
    const C = (rgb, m, nb) => G.col(mul(rgb, m === undefined ? 1 : m), nb === undefined ? NB : nb);
    // a soft body part: the hull around circles [point, radius in source px]
    const edged = R >= 7;       // outlines only when close: at normal zoom they hardly show and cost a second pass
    const blob = (parts, fill, edge) => {
      c.beginPath();
      const two = parts.length === 2 && (() => { const a = P(parts[0][0]), b = P(parts[1][0]), r1 = Math.max(0.45, wd(parts[0][1])), r2 = Math.max(0.45, wd(parts[1][1])), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
        if (d <= Math.abs(r1 - r2) + 0.01) { c.arc(r1 > r2 ? a[0] : b[0], r1 > r2 ? a[1] : b[1], Math.max(r1, r2), 0, TAU); return true; }
        const g = Math.atan2(dy, dx), t = Math.acos((r1 - r2) / d); c.arc(a[0], a[1], r1, g + t, g - t + TAU); c.arc(b[0], b[1], r2, g - t, g + t); return true; })();       // two circles: drawn as they are
      if (!two) {
        const pts = []; for (const [q, r] of parts) { const o = P(q), rr = Math.max(0.45, wd(r)); for (let i = 0; i < 8; i++) pts.push([o[0] + Math.cos(i / 8 * TAU) * rr, o[1] + Math.sin(i / 8 * TAU) * rr]); }
        pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
        const half = list => { const h = []; for (const q of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
        half(pts).concat(half(pts.slice().reverse())).forEach((q, i) => { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); }
      c.closePath(); c.fillStyle = fill; c.fill();
      if (edge && edged) { c.strokeStyle = edge; c.lineWidth = Math.max(0.35, 0.34 * s); c.stroke(); }
    };
    const seg = (pts, style, v) => { c.beginPath(); pts.forEach((q, i) => { const o = P(q); if (i) c.lineTo(o[0], o[1]); else c.moveTo(o[0], o[1]); }); c.strokeStyle = style; c.lineWidth = v; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
    const leg = l => { const m = l.side === viewer ? 1 : 0.84, toe = [l.foot[0] + dir[0] * 0.062, l.foot[1] + dir[1] * 0.062, l.foot[2] - 0.008];
      blob([[l.hip, 3.5], [l.knee, 2.5]], C(legs, m), C(legs, 0.7)); blob([[l.knee, 2.5], [l.foot, 1.9]], C(legs, m), C(legs, 0.7));
      blob([[[l.foot[0], l.foot[1], l.foot[2] + 0.008], 2.3], [[l.foot[0], l.foot[1], l.foot[2] - 0.012], 2.1], [toe, 1.8]], C(boot, m), C(boot, 0.6)); };
    const arm = a => { const m = a.side === viewer ? 1 : 0.8, cuff = mix(a.elbow, a.hand, 0.82);
      blob([[a.shoulder, 2.9], [a.elbow, 2.05]], C(shirt, m), C(shirt, 0.68)); blob([[a.elbow, 2.05], [cuff, 1.5]], C(shirt, m * 0.94), C(shirt, 0.68));
      blob([[cuff, 1.05], [a.hand, 1.1]], C(skin, m * 0.95));
      const down = sub(a.hand, a.elbow), l = len(down) || 1, tip = add(a.hand, down, 0.028 / l);
      blob([[a.hand, 1.55], [tip, 1.15]], C(skin, m), C(skin, 0.82));
      if (full && R > 7) { const th = add(add(a.hand, [n[0], n[1], 0], -0.018 * a.side), [dir[0], dir[1], 0], 0.014); blob([[a.hand, 0.8], [th, 0.65]], C(skin, m * 0.9), C(skin, 0.82)); } };
    const hands = () => [sides[0].hand, sides[1].hand];
    G.foot(x, y, 0.1, 0.1, 0.42);
    if (!full) {       // distant: silhouette, clothing colours, hat
      for (const l of sides) { seg([l.hip, l.knee, l.foot], C(legs, l.side === viewer ? 1 : 0.84), wd(4.6)); }
      for (const a of sides) seg([a.shoulder, a.elbow, a.hand], C(shirt, a.side === viewer ? 0.95 : 0.8), wd(3));
      seg([hip, chest], C(look.vest || shirt), wd(9.5));
      const h = P(head); c.fillStyle = G.col(facing ? skin : hair, null); c.beginPath(); c.arc(h[0], h[1], R, 0, TAU); c.fill();
      if (look.hat) { c.fillStyle = C(look.hat, 1, NZ); c.beginPath(); c.ellipse(h[0], h[1] - R * 0.45, R * 1.2, R * 0.6, 0, Math.PI, TAU); c.fill(); }
      return hands();
    }
    const far = sides[viewer > 0 ? 0 : 1], near = sides[viewer > 0 ? 1 : 0];
    leg(far); leg(near);
    const behind = !facing && !['stand', 'walk', 'signal'].includes(pose);       // hands in front of a body seen from behind
    arm(far); if (behind) arm(near);
    // torso: shoulders, a narrower waist, hips
    const [l0, l1] = sides, waist = q => add(mix(hip, chest, 0.34), [n[0], n[1], 0], 0.052 * k * q);
    blob([[l0.hip, 3.4], [l1.hip, 3.4], [waist(-1), 2.2], [waist(1), 2.2]], C(legs), C(legs, 0.7));
    const top = q => add(add(chest, [n[0], n[1], 0], 0.068 * k * q), [0, 0, 1], -0.035);
    const belt = q => add(mix(hip, chest, 0.14), [n[0], n[1], 0], 0.052 * k * q);
    blob([[top(-1), 3.6], [top(1), 3.6], [waist(-1), 2.7], [waist(1), 2.7], [belt(-1), 2.5], [belt(1), 2.5]], C(shirt), C(shirt, 0.68));
    const front = q => add(q, [dir[0], dir[1], 0], facing ? 0.035 : -0.035);
    if (look.vest) { blob([[front(add(top(-1), [0, 0, 1], -0.015)), 2.6], [front(add(top(1), [0, 0, 1], -0.015)), 2.6], [front(belt(-1)), 2.1], [front(belt(1)), 2.1]], C(look.vest), C(look.vest, 0.6));
      G.soft(0.55, () => seg([front(add(waist(-1), [0, 0, 1], 0.03)), front(add(waist(1), [0, 0, 1], 0.03))], 'rgba(236,240,230,.9)', wd(1.8))); }
    else if (look.apron && facing) { blob([[front(add(waist(-0.75), [0, 0, 1], 0.07)), 1.4], [front(add(waist(0.75), [0, 0, 1], 0.07)), 1.4], [front(add(belt(-1), [0, 0, 1], -0.12)), 1.8], [front(add(belt(1), [0, 0, 1], -0.12)), 1.8]], C(look.apron), C(look.apron, 0.6));
      for (const q of [-0.75, 0.75]) seg([front(add(waist(q), [0, 0, 1], 0.08)), add(top(q * 0.7), [0, 0, 1], 0.03)], C(look.apron, 0.75), wd(1)); }
    else for (const q of [-0.6, 0.6]) seg([front(belt(q)), front(add(top(q), [0, 0, 1], 0.02))], C([70, 50, 36]), wd(0.75));       // braces
    seg([belt(-1), belt(1)], C([60, 44, 32]), wd(1.5));
    if (!behind) arm(near);
    // neck, head, ears, hair, face, hat
    blob([[chest, 2.1], [[head[0], head[1], head[2] - B.headR * 0.8], 1.8]], C(skin, 0.86));
    if (facing) blob([[add(chest, [dir[0], dir[1], 0], 0.03), 1.2], [add(add(chest, [n[0], n[1], 0], 0.035), [0, 0, 1], 0.012), 0.9], [add(add(chest, [n[0], n[1], 0], -0.035), [0, 0, 1], 0.012), 0.9]], C(skin, 0.95));       // open collar
    const h = P(head), sx = (dir[0] - dir[1]) * R * 0.3, E = (ox, oy, rx, ry, a0, a1, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(h[0] + ox * R, h[1] + oy * R, rx * R, ry * R, 0, a0 || 0, a1 || TAU); c.fill(); };
    for (const e of [-1, 1]) if (e * sx <= 0.05 * R) E(e * 0.86, 0.08, 0.17, 0.24, 0, 0, G.col(mul(skin, 0.9), null));
    E(0, 0, 0.86, 1, 0, 0, G.col(skin, null));
    E(0, 0.32, 0.66, 0.66, 0, Math.PI, G.col(skin, null));
    if (facing) { E(-sx / R * 0.55, -0.34, 0.95, 0.74, Math.PI * 0.95, Math.PI * 2.05, C(hair)); if (Math.abs(sx) > 0.15 * R) E(-Math.sign(sx) * 0.72, -0.08, 0.17, 0.42, 0, 0, C(hair));       // sideburn on the side turned away from the nose
      G.soft(0.9, () => { const ink = G.col([52, 36, 30], null); for (const e of [-1, 1]) { E(sx / R + e * 0.3, 0.04, 0.1, 0.11, 0, 0, ink); if (R > 7) E(sx / R + e * 0.3, -0.17, 0.14, 0.035, 0, 0, G.col(mul(hair, 0.8), null)); }
        if (R > 8) { c.strokeStyle = G.col(mul(skin, 0.8), null); c.lineWidth = R * 0.06; c.beginPath(); c.moveTo(h[0] + sx * 1.25, h[1] + R * 0.08); c.lineTo(h[0] + sx * 1.55, h[1] + R * 0.34); c.lineTo(h[0] + sx * 1.15, h[1] + R * 0.37); c.stroke(); }
        c.strokeStyle = G.col([150, 90, 78], null); c.lineWidth = Math.max(0.5, R * 0.08); c.beginPath(); c.moveTo(h[0] + sx - R * 0.2, h[1] + R * 0.58); c.quadraticCurveTo(h[0] + sx, h[1] + R * 0.64, h[0] + sx + R * 0.2, h[1] + R * 0.57); c.stroke(); }); }
    else E(0, -0.04, 0.93, 0.98, 0, 0, C(hair));
    if (look.hat) { E(0, -0.46, 0.98, 0.72, Math.PI, TAU, C(look.hat, 1, NZ)); E(sx / R * 0.6, -0.46, 1.28, 0.24, 0, 0, C(look.hat, 0.9, NZ)); E(0, -0.66, 0.96, 0.16, 0, 0, C(look.hat, 0.7, NZ)); }
    // tools, held where the hands really are
    const mid = mix(sides[0].hand, sides[1].hand, 0.5);
    if (pose === 'chop' || pose === 'hammer') { const e = [mid[0] + dir[0] * 0.16, mid[1] + dir[1] * 0.16, mid[2] + 0.04]; G.line([mid, e], G.col([150, 112, 72], NB), 2.4); G.line([[e[0], e[1], e[2] + 0.04], [e[0], e[1], e[2] - 0.04]], G.col([92, 98, 106], NB), 5); }
    if (pose === 'shovel' || pose === 'push') { const e = [mid[0] + dir[0] * 0.14, mid[1] + dir[1] * 0.14, Math.max((p[2] || 0) + 0.04, mid[2] - 0.34)]; G.line([mid, e], G.col([150, 112, 72], NB), 2.4); G.line([e, [e[0] + dir[0] * 0.07, e[1] + dir[1] * 0.07, e[2]]], G.col([96, 102, 110], NB), 4.6); }
    return hands();
  }
  const api = { rig, draw, limb };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEIFigure = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
