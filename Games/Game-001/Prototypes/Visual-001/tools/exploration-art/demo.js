// Demonstration only: remembers the site of the game's world so the controller can look at it. Loaded before the page controller.
(function (root) {
  'use strict';
  const hash = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map(p => p.split('=')));
  const BIOME = ['lowland', 'arid'].includes(hash.biome) ? hash.biome : 'alpine';
  const create = EFSite.create;
  EFSite.create = (D, o) => { const site = create(D, Object.assign({}, o, { biome: BIOME })); root.FOGScene = { hash, biome: BIOME, site }; return site; };
})(window);
