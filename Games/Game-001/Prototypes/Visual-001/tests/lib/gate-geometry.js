// Independent geometry of the three gates of the mine (TASK-003a, gate acceptance tests). Test equipment only: nothing here is used by the game.
// Everything is computed from the design (sizes, hinges, strokes) and the state of the simulation at one step; the monitors of the simulation
// (mech/monitor.js) are not used, so that the two can disagree.
//   bank gate   (Schachtsperre)    one leaf turning about a vertical hinge post between the cage landing and the tippler
//   tub door    (Entladeklappe)    plate hinged at the top edge of the discharge end of the tub
//   gate plate  (Trichterschieber) slide plate under the ore hopper, moving along -y in its guide
// Units: tiles (1 tile = 2 m), seconds, radians. Signed clearance: > 0 free space, 0 touching, < 0 depth of penetration.
(function (root) {
  'use strict';
  // ---- convex polygons in a plane: signed separation by the separating-axis test (never larger than the true distance)
  function axes(p) { const out = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l > 1e-12) out.push([dy / l, -dx / l]); } return out; }
  function sat(p, q) { let best = -Infinity; for (const n of axes(p).concat(axes(q))) { let p0 = Infinity, p1 = -Infinity, q0 = Infinity, q1 = -Infinity; for (const v of p) { const d = v[0] * n[0] + v[1] * n[1]; if (d < p0) p0 = d; if (d > p1) p1 = d; } for (const v of q) { const d = v[0] * n[0] + v[1] * n[1]; if (d < q0) q0 = d; if (d > q1) q1 = d; } best = Math.max(best, q0 - p1, p0 - q1); } return best; }
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  function segPoint(a, b, p) { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
  const zOverlap = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);

  // ---- the state the gates depend on, as plain numbers (so that two states can be interpolated for the swept test between two steps)
  function snapshot(S) {
    const m = S.mine, P = S.tubPose();
    return { n: S.n, t: S.t, ph: m.ph, stage: S.D.stages[0], speed: S.opt.speed, bankGate: m.bankGate, tubX: m.tubX, tubZ: P.pz, px: P.px, tilt: m.tilt, door: m.door, ram: m.ram, gate: m.gate, keps: m.keps, cageZ: S.cageFloor(),
      tub: m.tub.map(it => ({ id: it.id, p: it.p.slice(), r: it.r })),
      flight: S.items.filter(it => it.kind === 'ore' && it.owner === 'flight').map(it => ({ id: it.id, p: it.p.slice(), r: it.r, dest: it.dest })),
      hop: S.items.filter(it => it.kind === 'ore' && it.owner === 'hopM').map(it => ({ id: it.id, p: it.p.slice(), r: it.r })) };
  }
  const NUM = ['bankGate', 'tubX', 'tubZ', 'px', 'tilt', 'door', 'ram', 'gate', 'keps', 'cageZ'];
  function mix(a, b, u) { const o = Object.assign({}, b); for (const k of NUM) o[k] = a[k] + (b[k] - a[k]) * u; const lerp = (la, lb) => lb.map(q => { const p = la.find(x => x.id === q.id); return p ? { id: q.id, r: q.r, dest: q.dest, p: [p.p[0] + (q.p[0] - p.p[0]) * u, p.p[1] + (q.p[1] - p.p[1]) * u, p.p[2] + (q.p[2] - p.p[2]) * u] } : q; });
    o.tub = lerp(a.tub.concat(a.flight), b.tub); o.flight = lerp(a.tub.concat(a.flight, a.hop), b.flight); o.hop = lerp(a.hop.concat(a.flight), b.hop); return o; }

  // ---- bank gate -------------------------------------------------------------------------------------------------------------------------
  // Leaf: rectangle in plan from the hinge, length len, thickness thick, between the heights z[0] and z[1].
  function leafPoly(D, open) { const B = D.tip.bankGate, a = open * Math.PI / 2, ux = Math.sin(a), uy = Math.cos(a), h = B.thick / 2, nx = uy * h, ny = -ux * h, hx = B.hinge[0], hy = B.hinge[1], tx = hx + B.len * ux, ty = hy + B.len * uy;
    return [[hx + nx, hy + ny], [tx + nx, ty + ny], [tx - nx, ty - ny], [hx - nx, hy - ny]]; }
  // Everything that moves along the track, as plan rectangles with a height range: tub body with wheels, its load, its end door, the ram.
  function trackBodies(D, s) {
    const T = D.tip, YA = D.YA, c = Math.cos(s.tilt), sn = Math.sin(s.tilt), out = [];
    const W = (lx, lz) => [s.px + lx * c + lz * sn, s.tubZ - lx * sn + lz * c];
    const xs = [], zs = []; for (const q of [[-0.005 - T.tubL, 0], [-0.005, 0], [-0.005, T.tubH], [-0.005 - T.tubL, T.tubH]]) { const w = W(q[0], q[1]); xs.push(w[0]); zs.push(w[1]); }
    // wheels reach below the body by nothing (they stand on the rail at lz = 0) and beyond the side walls by nothing (tip.wheels.y + half a tread < tubW / 2)
    out.push({ id: 'tub', poly: rect(Math.min.apply(null, xs), YA - T.tubW / 2, Math.max.apply(null, xs), YA + T.tubW / 2), z: [Math.min.apply(null, zs), Math.max.apply(null, zs)] });
    // end door: from its hinge to its lower edge, with its thickness (0.005, as modelled) and a width just inside the tub
    { const hg = W(T.door.hinge[0], T.door.hinge[1]), w = s.door - s.tilt, tip = [hg[0] + T.door.len * Math.sin(w), hg[1] - T.door.len * Math.cos(w)], th = 0.005;       // the plate lies inside the hinge line; th on both sides is the safe side
      out.push({ id: 'tub door', poly: rect(Math.min(hg[0], tip[0]) - th, YA - T.tubW / 2, Math.max(hg[0], tip[0]) + th, YA + T.tubW / 2), z: [Math.min(hg[1], tip[1]), Math.max(hg[1], tip[1])] }); }
    for (const it of s.tub) out.push({ id: 'ore ' + it.id, poly: rect(it.p[0] - it.r, it.p[1] - it.r, it.p[0] + it.r, it.p[1] + it.r), z: [it.p[2] - it.r, it.p[2] + it.r] });
    for (const it of s.flight) if (it.dest === 'M') out.push({ id: 'ore ' + it.id, poly: rect(it.p[0] - it.r, it.p[1] - it.r, it.p[0] + it.r, it.p[1] + it.r), z: [it.p[2] - it.r, it.p[2] + it.r] });
    // ram: head (with the pawl fork beside it, 0.02 in front of the face) and the two stages behind it, back to the fixed barrel
    { const R = T.ram; out.push({ id: 'ram head', poly: rect(s.ram - R.head, R.y - 0.07, s.ram + 0.02, R.y + 0.07), z: [R.z - 0.05, R.z + 0.05] });
      out.push({ id: 'ram stages', poly: rect(R.barrel[1], R.y - 0.06, Math.max(R.barrel[1], s.ram - R.head), R.y + 0.06), z: [R.z - 0.06, R.z + 0.06] }); }
    return out;
  }
  // smallest signed clearance between the leaf and every body on the track whose height range reaches the leaf
  function bankGateClearance(D, s) {
    const B = D.tip.bankGate, leaf = leafPoly(D, s.bankGate); let best = { c: Infinity, id: null };
    for (const b of trackBodies(D, s)) { if (zOverlap(b.z[0], b.z[1], B.z[0], B.z[1]) <= 0) continue; const c = sat(leaf, b.poly); if (c < best.c) best = { c, id: b.id }; }
    return best;
  }
  // which bodies enter the quarter circle the leaf sweeps (plan), whatever the leaf does at that moment
  function inLeafSweep(D, s) { const B = D.tip.bankGate, out = [];
    for (const b of trackBodies(D, s)) { if (zOverlap(b.z[0], b.z[1], B.z[0], B.z[1]) <= 0) continue; const p = b.poly, x0 = Math.max(p[0][0], B.hinge[0]), y0 = Math.max(p[0][1], B.hinge[1]), x1 = p[2][0], y1 = p[2][1];
      if (x1 > x0 && y1 > y0 && Math.hypot(x0 - B.hinge[0], y0 - B.hinge[1]) < B.len + B.thick / 2) out.push(b.id.replace(/ \d+$/, '')); }
    return out; }

  // ---- end door of the tub ---------------------------------------------------------------------------------------------------------------
  // Door plate in the x-z plane: the middle plane of the plate (thickness 0.005, inside the hinge line). Lumps are spheres. Fixed steel near the discharge end: the
  // tippler chute (design planes.A, segment 0), the pivot shaft and the bank floor (design tip.solids).
  const DOOR_THICK = 0.005;       // as modelled (tools/blender/mine_geometry.py, 'tub end door'): the plate lies on the inside of the hinge line
  function doorSeg(D, s) { const T = D.tip, c = Math.cos(s.tilt), sn = Math.sin(s.tilt), hg = [s.px + T.door.hinge[0] * c + T.door.hinge[1] * sn, s.tubZ - T.door.hinge[0] * sn + T.door.hinge[1] * c], w = s.door - s.tilt,
    ox = -Math.cos(w) * DOOR_THICK / 2, oz = -Math.sin(w) * DOOR_THICK / 2;       // middle plane of the plate: half a thickness inside the hinge line
    return { a: [hg[0] + ox, hg[1] + oz], b: [hg[0] + ox + T.door.len * Math.sin(w), hg[1] + oz - T.door.len * Math.cos(w)], world: w }; }
  function doorClearance(D, s) {
    const T = D.tip, d = doorSeg(D, s), half = DOOR_THICK / 2, YA = D.YA; let ore = { c: Infinity, id: null }, fixed = { c: Infinity, id: null };
    for (const it of s.tub.concat(s.flight.filter(f => f.dest === 'M'))) { if (Math.abs(it.p[1] - YA) > T.tubW / 2 + it.r) continue; const c = segPoint(d.a, d.b, [it.p[0], it.p[2]]) - it.r - half; if (c < ore.c) ore = { c, id: 'ore ' + it.id }; }
    const A = D.planes.A.segs[0], chute = [[A[0], A[1]], [A[2], A[3]]];
    { const n = 16; for (let i = 0; i <= n; i++) { const p = [d.a[0] + (d.b[0] - d.a[0]) * i / n, d.a[1] + (d.b[1] - d.a[1]) * i / n], c = segPoint(chute[0], chute[1], p) - half; if (c < fixed.c) fixed = { c, id: 'tippler chute' }; } }
    for (const so of T.solids) { if (so.min[1] > YA + T.tubW / 2 || so.max[1] < YA - T.tubW / 2) continue; const q = rect(so.min[0], so.min[2], so.max[0], so.max[2]), dx = d.b[0] - d.a[0], dz = d.b[1] - d.a[1], l = Math.hypot(dx, dz) || 1, nx = dz / l * half, nz = -dx / l * half;
      const c = sat([[d.a[0] + nx, d.a[1] + nz], [d.b[0] + nx, d.b[1] + nz], [d.b[0] - nx, d.b[1] - nz], [d.a[0] - nx, d.a[1] - nz]], q); if (c < fixed.c) fixed = { c, id: so.name }; }
    return { ore, fixed, angle: s.door, world: d.world };
  }

  // ---- slide plate under the hopper ------------------------------------------------------------------------------------------------------
  function plateBox(D, gate) { const G = D.hopM.gate, hc = D.hopM.c, z0 = D.hopM.z0; return { min: [hc[0] + G.x[0], hc[1] + G.y[0] - G.stroke * gate, z0 + G.z[0]], max: [hc[0] + G.x[1], hc[1] + G.y[1] - G.stroke * gate, z0 + G.z[1]] }; }
  const boxSphere = (b, p, r) => { const dx = Math.max(b.min[0] - p[0], 0, p[0] - b.max[0]), dy = Math.max(b.min[1] - p[1], 0, p[1] - b.max[1]), dz = Math.max(b.min[2] - p[2], 0, p[2] - b.max[2]), d = Math.hypot(dx, dy, dz);
    if (d > 0) return d - r; return -r - Math.min(p[0] - b.min[0], b.max[0] - p[0], p[1] - b.min[1], b.max[1] - p[1], p[2] - b.min[2], b.max[2] - p[2]); };
  function plateClearance(D, s) {
    const b = plateBox(D, s.gate), hc = D.hopM.c, z0 = D.hopM.z0; let best = { c: Infinity, id: null }, below = [];
    for (const it of s.hop.concat(s.flight)) { if (Math.abs(it.p[0] - hc[0]) > 0.6 || Math.abs(it.p[1] - hc[1]) > 0.6 || Math.abs(it.p[2] - z0) > 0.5) continue; const c = boxSphere(b, it.p, it.r); if (c < best.c) best = { c, id: 'ore ' + it.id };
      if (it.p[2] < z0 + D.hopM.gate.z[0] && it.dest !== 'M') below.push(it.id); }
    return { ore: best, below };
  }
  // how much of the outlet (the square mouth of the hopper, half width h0) the plate leaves open, 0 .. 1 of the stroke direction
  const plateOpening = (D, gate) => { const G = D.hopM.gate, h0 = D.hopM.h0, edge = G.y[1] - G.stroke * gate; return Math.max(0, Math.min(1, (h0 - edge) / (2 * h0))); };

  const api = { sat, rect, segPoint, snapshot, mix, leafPoly, trackBodies, bankGateClearance, inLeafSweep, doorSeg, doorClearance, plateBox, plateClearance, plateOpening, boxSphere };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFGateGeometry = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
