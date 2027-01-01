// Demonstration only: where the buildings stand. All places lie on flat, painted, free land of the test world (the works and their road in between).
(function (root) {
  'use strict';
  const GALLERY = ['timber_house', 'house', 'brick_house', 'apartment', 'farm', 'bakery', 'watermill', 'fishing_hut', 'garden', 'grain_field', 'windmill', 'warehouse', 'granary', 'station', 'tower'];
  const WET = { watermill: 'mill', fishing_hut: 'shore' };      // these stand at real water in every layout
  root.VillagePlan = function (site, hash) {
    const objects = [], views = {}, layout = hash.layout || 'world';
    const add = (type, x, y, extra) => objects.push([type, +x.toFixed(2), +y.toFixed(2), extra]);
    // the watermill on the north bank (axis 'y': its wheel side faces +y), the fishing hut where the lake begins
    const mx = -12, my = site.river.c(mx) - site.river.half(mx) - 0.55; add('watermill', mx, my, { axis: 'y' }); views.mill = [mx, my, 3];
    const hx = 1.5; let hy = 12; while (hy < 22 && !site.land.inWater(hx + 0.55, hy + 0.86)) hy += 0.05; add('fishing_hut', hx, hy); views.shore = [hx - 0.5, hy - 0.2, 2.8];
    const clear = [[mx - 1, my - 1, mx + 4, my + 4], [hx - 2, hy - 1.5, hx + 4, hy + 3]];
    if (layout === 'single') {
      // one building alone, so that nothing hides it
      const type = String(hash.view || 'g_house').slice(2); if (!WET[type] && GALLERY.includes(type)) { add(type, 24, 14, type === 'house' ? { state: { notify: 'news' } } : null); views['g_' + type] = [23.2, 13.4, type === 'grain_field' || type === 'station' ? 2 : type === 'windmill' || type === 'tower' ? 2 : 2.7]; }
      clear.push([17, 10.5, 31, 19]);
    } else if (layout === 'gallery') {
      GALLERY.filter(t => !WET[t]).forEach((type, i) => add(type, -6 + (i % 7) * 6.2 + (i < 7 ? 0 : 1.5), i < 7 ? 12.8 : 17.6, null));
      views.gallery = [13, 15, 0.75];
      clear.push([-11, 10.5, 38, 20]);
    } else {
      // village on the meadow south-east of the works
      for (const q of [['house', 14, 13, { state: { notify: 'wish' } }], ['timber_house', 17.4, 12.8], ['brick_house', 20.8, 13, { state: { notify: 'return' } }], ['apartment', 25, 12.9], ['bakery', 29.2, 13], ['garden', 33, 13],
        ['timber_house', 15, 17.4, { state: { occupied: 0.4 } }], ['house', 18.6, 17.4], ['warehouse', 23.4, 17.6], ['brick_house', 27.6, 17.4], ['granary', 31.2, 17.4], ['station', 37, 13.5], ['tower', 36, 17.5]]) add(q[0], q[1], q[2], q[3]);
      // farm land to the west, between the road and the lake
      for (const q of [['farm', -7.5, 13.6], ['grain_field', -1.5, 14], ['grain_field', 4.8, 14], ['windmill', 9.4, 13], ['garden', 9.6, 16.6]]) add(q[0], q[1], q[2]);
      views.village = [23.5, 15, 1.45]; views.street = [19, 14, 2.4]; views.farm = [0.5, 14.5, 1.4]; views.station = [36.5, 14.5, 2.1];
      views.far = [12, 8, 0.5];
      clear.push([10, 11, 40.5, 20], [-12, 11, 12, 18.6]);
    }
    return { objects, views, clear };
  };
  root.VillageGallery = GALLERY; root.VillageWet = WET;
})(window);
