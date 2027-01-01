// Demonstration only: remembers the site and decides which special things the game may draw at all (they stay hidden until their
// place is known). Loaded before the page controller.
(function (root) {
  'use strict';
  const hash = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map(p => p.split('=')));
  const create = EFSite.create;
  EFSite.create = (D, o) => { const site = create(D, o); root.FOGScene = { hash, site }; return site; };
  root.EFMistKnown = null;       // set by the controller: (x, y) -> 0..1
  root.EFMistAt = (x, y) => !!root.EFMistKnown && root.EFMistKnown(x, y) < 0.5;
  root.EFMistHide = o => !EFMistVisibility.NATURE.includes(o.type) && root.EFMistAt(o.x, o.y);
})(window);
