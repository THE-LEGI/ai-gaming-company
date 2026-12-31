// The inside of the furnace (ALPHA 09A): ore from the hatch to the last drop, melt, blast, flap; the feed gate below the charging hopper. See docs/SMELTER.md.
// STAND-IN with a still example state, so that the picture can be built beside it. The simulation follows and keeps the names.
'use strict';
(function (root) {
  function create(S, D) {
    const M = D.smelt, [cx, cy] = M.c, r0 = 0.085, lump = (i, x, y, z, m, T, at) => ({ id: -1 - i, variant: i % 5, r0, r: r0 * Math.cbrt(m), m, p: [x, y, z], v: [0, 0, 0], rot: i * 1.3, w: 0, T, at });
    S.smelt = { lumps: [lump(0, M.chute.seg[0] + 0.2, cy, M.chute.seg[1] - 0.02, 1, 25, 'chute'), lump(1, cx - 0.09, cy + 0.02, M.zBed + 0.075, 0.8, 900, 'bed'), lump(2, cx + 0.1, cy - 0.05, M.zBed + 0.06, 0.45, 1390, 'bed'), lump(3, cx + 0.02, cy + 0.1, M.zBed + 0.2, 1, 400, 'bed')],
      drops: [{ m: 0.1, p: [cx + 0.06, cy + 0.03, 1.5], v: [0, 0, -1], T: 1400 }], flap: 0.4, flapV: 0, blast: 1, blastA: 0, damper: 1, bathT: 1450, bathZ: M.level(7), crust: 0, bedT: 1300, runnerT: 700 };
    S.feedGate = { g: 0, gV: 0 };
    const F = D.hopF, z = F.z1 - 0.03, h = F.h0;
    S.feedGatePose = () => ({ lower: { min: [F.c[0] - h, F.c[1] - h, z - 0.14], max: [F.c[0] + h, F.c[1] + h, z - 0.12] }, upper: { min: [F.c[0] + h + 0.02, F.c[1] - h, z], max: [F.c[0] + 3 * h, F.c[1] + h, z + 0.02] }, rod: [[F.c[0] + 3 * h, F.c[1], z], [F.c[0] + 3 * h + 0.1, F.c[1], z]] });
    return { step() { S.smelt.blastA += S.hold ? 0 : 0.1; S.smelt.bathZ = M.level(S.fur.melt); } };
  }
  const api = { create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFSmelter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
