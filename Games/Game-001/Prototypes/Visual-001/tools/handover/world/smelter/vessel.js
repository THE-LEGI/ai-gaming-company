// The shaft furnace in section with everything that belongs to the melt (ALPHA 09A). See docs/SMELTER.md. Placeholder: the painter follows.
'use strict';
(function (root) {
  const A = root.EFSmelterArt = root.EFSmelterArt || {};
  // K: the core of the picture (projection, light, pen); H: helpers of the scene; T: colours by stage. L: the look (stage, parts).
  A.vessel = function create(K, H, U) { void K; void H; void U; return { far(L) { void L; }, inner(L) { void L; }, near(L) { void L; }, charge(L) { void L; }, tap(L) { void L; }, runner(L) { void L; } }; };
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
