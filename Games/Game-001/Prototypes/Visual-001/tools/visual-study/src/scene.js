// ALPHA 10F-A study, loaded before the game's page controller. Adds the three early-industry buildings to the game's own country
// (a demonstration placement: the game does not build them yet) before the site is used.
(() => {
  'use strict';

  if (!/(^|[#&])manual=1/.test(location.hash)) history.replaceState(null, '', location.href.split('#')[0] + '#' + [location.hash.slice(1), 'manual=1'].filter(Boolean).join('&'));
  const PLOTS = { forestry: { x: 4.2, y: 13.5 }, sawmill: { x: 11.3, y: 14.2 }, quarry: { x: 18.4, y: 13.5 } };
  // ALPHA 10F.1: the old quarry stands beside the works road as before; the two new ones own their terrain and stand further out
  const QUARRY = { old: { x: 18.4, y: 13.5 }, hill: { x: 21, y: 17.4 }, pit: { x: 21.4, y: 16.6 } };
  // 10F.1: the same scene in another biome (#biome=lowland|arid), for comparison pictures
  const BIOME = (location.hash.match(/biome=(lowland|arid)/) || [0, 'alpine'])[1];
  const SPEC = EFEISpec, make = (type, at, variant) => EFEI.object(type, Object.assign({ id: 'ei.' + type + '.' + (variant || 'study'), stage: 2, region: BIOME, variant,
    // the track leaves the plot east of the hill's flank before it turns to the road
    access: variant === 'old' || !variant ? { x: at.x + SPEC.BUILDINGS[type].footprint.w + 0.25, y: 12.65 } : { path: [[at.x + 6.45, at.y + 4.75], [at.x + 9, at.y + 4.75], [at.x + 9, 12.65]] } }, at));
  const quarries = { old: make('quarry', QUARRY.old, 'old'), hill: make('quarry', QUARRY.hill, 'hill'), pit: make('quarry', QUARRY.pit, 'pit') };
  const chosen = (location.hash.match(/quarry=(old|hill|pit)/) || [0, 'hill'])[1];
  const objs = [make('forestry', PLOTS.forestry), make('sawmill', PLOTS.sawmill), quarries[chosen]];
  EFEI.register();
  // ground kept free of trees: every plot, and for each quarry its own terrain, so that switching the quarry changes nothing else
  const areas = [...['forestry', 'sawmill'].map(t => Object.assign({ f: SPEC.BUILDINGS[t].footprint }, PLOTS[t])), ...Object.values(quarries).map(q => ({ x: q.x, y: q.y, f: SPEC.BUILDINGS.quarry.footprint, v: q.ei.variant }))];
  const taken = (x, y, m, n) => areas.some(o => { const V = EFEIProcess.VARIANTS, left = o.v === 'hill' ? V.hill.side : o.v === 'pit' ? -V.pit.ramp : 0.9, far = o.v === 'hill' ? o.y - V.hill.back - 0.4 : 12.7; return x > o.x - Math.max(0.9, left) && x < o.x + o.f.w + m && y > far && y < o.y + o.f.d + n; });
  const study = window.VSStudy = { objs, quarries, quarry: chosen, base: null };
  const siteCreate = EFSite.create;
  EFSite.create = (D, o) => { const site = siteCreate(D, Object.assign({}, o, { biome: BIOME }));
    site.trees = site.trees.filter(t => !taken(t.x, t.y, 3.6, 3.6));
    site.land.objects = site.land.objects.filter(q => !taken(q.x, q.y, 1.4, 1.2)).concat(objs);
    // what a taller tree must not cover: the works, the three plots and every building of the country
    const keep = [[-1, -1.5, 19.5, 11.8]];
    for (const q of [...objs.slice(0, 2), ...Object.values(quarries)]) { const f = SPEC.BUILDINGS[q.ei.type].footprint; keep.push([q.x - 0.4, q.y - 0.4, q.x + f.w + 0.4, q.y + f.d + 0.4]); }
    for (const q of site.land.objects) if (['house', 'church', 'barn', 'cabin', 'windmill'].includes(q.type)) keep.push([q.x - 1.2, q.y - 1.2, q.x + 1.2, q.y + 1.2]);
    study.base = { site, trees: site.trees, shrubs: site.shrubs || [], keep }; return site; };
})();
