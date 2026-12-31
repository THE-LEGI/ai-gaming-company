// ALPHA 10F-A study, loaded before the game's page controller. Adds the three early-industry buildings to the game's own country
// (a demonstration placement: the game does not build them yet) before the site is used.
(() => {
  'use strict';

  if (!/(^|[#&])manual=1/.test(location.hash)) history.replaceState(null, '', location.href.split('#')[0] + '#' + [location.hash.slice(1), 'manual=1'].filter(Boolean).join('&'));
  const PLOTS = { forestry: { x: 4.2, y: 13.5 }, sawmill: { x: 11.3, y: 14.2 }, quarry: { x: 18.4, y: 13.5 } };
  const SPEC = EFEISpec, objs = SPEC.IDS.map(type => EFEI.object(type, Object.assign({ id: 'ei.' + type + '.study', stage: 2, region: 'alpine', access: { x: PLOTS[type].x + SPEC.BUILDINGS[type].footprint.w + 0.25, y: 12.65 } }, PLOTS[type])));
  EFEI.register();
  const taken = (x, y, m, n) => objs.some(o => { const f = SPEC.BUILDINGS[o.ei.type].footprint; return x > o.x - 0.9 && x < o.x + f.w + m && y > 12.7 && y < o.y + f.d + n; });
  const study = window.VSStudy = { objs, base: null };
  const siteCreate = EFSite.create;
  EFSite.create = (D, o) => { const site = siteCreate(D, o);
    site.trees = site.trees.filter(t => !taken(t.x, t.y, 3.6, 3.6));
    site.land.objects = site.land.objects.filter(q => !taken(q.x, q.y, 1.4, 1.2)).concat(objs);
    // what a taller tree must not cover: the works, the three plots and every building of the country
    const keep = [[-1, -1.5, 19.5, 11.8]];
    for (const q of objs) { const f = SPEC.BUILDINGS[q.ei.type].footprint; keep.push([q.x - 0.4, q.y - 0.4, q.x + f.w + 0.4, q.y + f.d + 0.4]); }
    for (const q of site.land.objects) if (['house', 'church', 'barn', 'cabin', 'windmill'].includes(q.type)) keep.push([q.x - 1.2, q.y - 1.2, q.x + 1.2, q.y + 1.2]);
    study.base = { site, trees: site.trees, shrubs: site.shrubs || [], keep }; return site; };
})();
