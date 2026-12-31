// The hall around the shaft furnace: floor, far walls, chimney foot, blast, control equipment, light (ALPHA 09A). See docs/SMELTER.md. Placeholder: the painter follows.
'use strict';
(function (root) {
  const A = root.EFSmelterArt = root.EFSmelterArt || {};
  A.hall = function create(K, H, U) { void K; void H; void U; return { back(L, T) { void L; void T; }, moving(L, T) { void L; void T; }, front(L, T) { void L; void T; } }; };
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
