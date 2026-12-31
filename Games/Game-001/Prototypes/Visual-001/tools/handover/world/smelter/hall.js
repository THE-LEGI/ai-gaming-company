// The hall around the shaft furnace: floor, far walls, chimney foot, blast, control equipment, light (ALPHA 09A). See docs/SMELTER.md. Placeholder: the painter follows.
'use strict';
(function (root) {
  const A = root.EFSmelterArt = root.EFSmelterArt || {};
  A.hall = function create(K, H) { void K; void H; return { back(L) { void L; }, front(L) { void L; } }; };
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof globalThis !== 'undefined' ? globalThis : this);
