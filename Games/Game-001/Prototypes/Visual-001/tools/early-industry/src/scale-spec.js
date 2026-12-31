// EFEI scale: the physical sizes this module draws with (ALPHA 10A.1). 1 tile = 2 m in every direction. See WORLD_SCALE.md.
'use strict';
(function (root) {
  const M = 2, t = m => m / M;       // metres to tiles
  const DIMS = {
    adult: t(1.76), adultMin: t(1.60), adultMax: t(1.90), headsTall: 5.75,
    door: { w: t(0.96), h: t(2.16), handle: t(1.04) }, gate: { w: t(2.4), h: t(2.7) }, roomEaves: t(2.5),
    window: { sill: t(0.96), w: t(0.66), h: t(0.76) }, table: t(0.76), seat: t(0.46), stairRise: t(0.18), stairGoing: t(0.28), rail: t(1.04), lamp: t(2.4),
  };
  // parts of the body of an adult of height H (top of the head), from the ground
  const body = H => { const head = H / DIMS.headsTall; return { H, headR: head / 2, headZ: H - head / 2, chin: H - head, shoulder: H - head - 0.045 * H, hip: 0.48 * H, upperArm: 0.17 * H, foreArm: 0.20 * H }; };
  // the people of the three buildings: height factor of DIMS.adult, build (width), skin, hair
  const PEOPLE = [{ h: 1.03, build: 1.08, skin: [206, 164, 134], hair: [92, 62, 40] }, { h: 0.95, build: 0.94, skin: [224, 182, 150], hair: [176, 132, 72] }, { h: 1.07, build: 0.96, skin: [150, 108, 80], hair: [36, 28, 24] }, { h: 0.92, build: 1.1, skin: [232, 194, 164], hair: [130, 128, 124] }];
  // houses that have a door a person uses; the drawing takes its sizes from here and the checks read the same
  const HOUSES = {
    cabin: stage => ({ a0: 3.95, b0: 0.15, a1: 5.75, b1: 1.35, ze: t(2.5) + (stage > 1 ? t(0.14) : 0), zr: t(3.8) + (stage > 1 ? t(0.2) : 0), door: -0.3 }),
    shed: stage => ({ a0: 0.2, b0: 3.5, a1: 1.35, b1: 4.25, ze: t(2.5), zr: stage === 2 ? t(3.2) : t(3.4), door: -0.22 }),
    boiler: () => ({ a0: 0.35, b0: 3.42, a1: 1.15, b1: 4.15, ze: t(2.5), zr: t(3.2), door: -0.08 }),
  };
  const LEANTO = { cabin: [t(2.5), t(2.16)], shed: [t(2.6), t(2.2)] };       // high and low edge
  const api = { M, t, DIMS, body, PEOPLE, HOUSES, LEANTO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEIScale = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
