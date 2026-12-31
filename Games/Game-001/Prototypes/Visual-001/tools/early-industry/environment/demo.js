// Demonstration scene: the assets on a cleared meadow of the game's own world. Loaded before the page controller.
(function (root) {
  'use strict';
  const hash = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map(p => p.split('=')));
  const BIOME = ['lowland', 'arid'].includes(hash.biome) ? hash.biome : 'alpine';
  const OX = 7;       // the meadow east of the lake and the lookout
  const make = (kind, id, x, y, state, w, d) => EFEnvAssets.object(kind, { id: 'env.' + id, x: x + OX, y, w, d, region: BIOME, state });
  const objs = [
    make('well', 'well.1', 2.0, 15.4, { progress: 1, drawing: true }), make('well', 'well.2', 3.8, 15.4, { progress: 0.5 }),
    make('deepwell', 'deep.1', 6.6, 15.6, { progress: 1, pumping: true }), make('deepwell', 'deep.2', 9.8, 15.6, { progress: 0.6 }),
    ...EFEnvAssets.STAGES.map((stage, i) => make('forest', 'stage.' + stage, 1 + i * 3.4, 18, { stage }, 2.8, 2.6)),
    make('forest', 'irrigated', 1, 22, { stage: 'young', irrigated: true, flowing: true }, 4, 3),
    make('forest', 'harvest', 6, 22, { stage: 'mature', harvested: 0.6, regen: 0.8 }, 4, 3),
    make('earthwork', 'level', 11.2, 22, { kind: 'level', progress: 0.55, active: true }, 3.4, 3),
    make('earthwork', 'dig', 15.6, 22, { kind: 'excavate', progress: 0.8, active: true }, 3.2, 3)];
  EFEnvAssets.register();
  const create = EFSite.create;
  EFSite.create = (D, o) => { const site = create(D, Object.assign({}, o, { biome: BIOME }));
    const inside = (x, y) => x > 4 && x < 36 && y > 12.9 && y < 36;
    site.trees = site.trees.filter(t => !inside(t.x, t.y)); site.shrubs = (site.shrubs || []).filter(t => !inside(t.x, t.y));
    site.land.objects = site.land.objects.filter(q => !inside(q.x, q.y)).concat(objs);
    root.ENVScene = { objs, hash, biome: BIOME }; return site; };
})(window);
