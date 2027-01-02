// Demonstration only: places the buildings into the game's own landscape (the old village placeholders make room). Invented states.
(function (root) {
  'use strict';
  const hash = Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map(p => p.split('=')));
  const BIOME = ['lowland', 'arid'].includes(hash.biome) ? hash.biome : 'alpine';
  const create = EFSite.create;
  EFSite.create = (D, opt) => { const site = create(D, Object.assign({}, opt, { biome: BIOME }));
    const plan = root.VillagePlan(site, hash), objs = plan.objects.filter(q => EFVillage.TYPES[q[0]]).map(([type, x, y, extra]) => EFVillage.object(type, Object.assign({ id: 'vl.' + type + '.' + x + '.' + y, x, y, region: BIOME, state: Object.assign({ occupied: 1, active: true }, extra && extra.state) }, extra && extra.axis ? { axis: extra.axis } : null)));
    if (plan.seat && EFVillage.seat) objs.forEach(o => EFVillage.seat(o, site.height)); else if (plan.seat) objs.forEach(o => { o.z = site.height(o.x, o.y); });
    EFVillage.register();
    const inside = (p, x, y) => x > p[0] && x < p[2] && y > p[1] && y < p[3], near = (x, y, m) => objs.some(o => { const f = EFVillage.footprint(o); return x > f[0] - m && x < f[2] + m && y > f[1] - m && y < f[3] + m; });
    site.trees = site.trees.filter(t => !near(t.x, t.y, 0.9) && !plan.clear.some(c => inside(c, t.x, t.y))); site.shrubs = (site.shrubs || []).filter(t => !near(t.x, t.y, 0.6) && !plan.clear.some(c => inside(c, t.x, t.y)));
    site.land.objects = site.land.objects.filter(q => !near(q.x, q.y, 0.7) && !(plan.clear.some(c => inside(c, q.x, q.y)) && !['streetLamp', 'bench', 'signpost'].includes(q.type)) && !['house', 'church', 'barn'].includes(q.type)).concat(objs);
    root.VillageScene = { hash, biome: BIOME, site, objs, views: plan.views }; return site; };
})(window);
