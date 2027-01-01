// Demonstration only: where the buildings stand. All places lie on flat, painted, free land of the test world (the works and their road in between).
(function (root) {
  'use strict';
  const GALLERY = ['timber_house', 'house', 'brick_house', 'apartment', 'farm', 'bakery', 'watermill', 'fishing_hut', 'garden', 'grain_field', 'windmill', 'warehouse', 'granary', 'station', 'tower'];
  const WET = { watermill: 'mill', fishing_hut: 'shore' };      // these stand at real water in every layout
  root.VillagePlan = function (site, hash) {
    const objects = [], views = {}, layout = hash.layout || 'world';
    const add = (type, x, y, extra) => objects.push([type, +x.toFixed(2), +y.toFixed(2), extra]);
    // the watermill on the north bank (axis 'y': its wheel side faces +y), the fishing hut where the lake begins
    const bank = x => site.river.c(x) - site.river.half(x) - 0.55, uneven = x => { const y = bank(x), h = [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].filter(p => !site.land.inWater(x + p[0], y + p[1])).map(p => site.height(x + p[0], y + p[1])); return h.length ? Math.max(...h) - Math.min(...h) : 0; };
    // the first level stretch of the bank (it differs between the regions)
    const mx = [5, 6, 7, 4, 8, 9, 3, 10].find(x => uneven(x) <= 0.14) || 5, my = bank(mx); add('watermill', mx, my, { axis: 'y' }); views.mill = [mx, my, 3];
    const hx = 1.5; let hy = 12; while (hy < 22 && !site.land.inWater(hx + 0.55, hy + 0.86)) hy += 0.05; add('fishing_hut', hx, hy); views.shore = [hx - 0.5, hy - 0.2, 2.8];
    const clear = [[mx - 1, my - 1, mx + 4, my + 4], [hx - 2, hy - 1.5, hx + 4, hy + 3]];
    // the works road runs along y = 12.3 and a branch near x = 22: every parcel keeps off both
    if (layout === 'single') {
      // one building alone, so that nothing hides it
      const type = String(hash.view || 'g_house').slice(2); if (!WET[type] && GALLERY.includes(type)) { add(type, 27, 16.6, type === 'house' ? { state: { notify: 'news' } } : null); views['g_' + type] = [26.2, 16, type === 'grain_field' || type === 'station' || type === 'windmill' || type === 'tower' ? 2 : 2.7]; }
      clear.push([23, 13.5, 33, 20]);
    } else if (layout === 'gallery') {
      add('grain_field', -14, 8.2, null);
      const at = [[-10.5, 15], [-5.8, 15], [-1.4, 15], [6, 15], [12, 15], [17, 15], [27, 15], [-12.4, -9.4], [-7.4, -9.4], [-3.2, -9.4], [2.6, -9.4], [8, -9.4]];
      GALLERY.filter(t => !WET[t] && t !== 'grain_field').forEach((type, i) => add(type, at[i][0], at[i][1], null));
      views.gallery = [12, 15, 1];
      clear.push([-18, 4.8, -10.5, 11.4], [-13, 13.2, 31, 18], [-15, -11.5, 11, -7.8]);
    } else {
      // the village street south of the works road: homes, bakery and the station
      for (const q of [['house', 13.6, 15, { state: { notify: 'wish' } }], ['timber_house', 16.8, 15], ['brick_house', 19.6, 15, { state: { notify: 'return' } }], ['apartment', 25.2, 15], ['bakery', 29.2, 15], ['house', 32.6, 15, { state: { occupied: 0.4 } }], ['station', 38, 15]]) add(q[0], q[1], q[2], q[3]);
      // storage on the meadow north of the river, with the tower
      for (const q of [['warehouse', -11.9, -9.5], ['granary', -7.6, -9.4], ['brick_house', -4.6, -9.4], ['timber_house', -1.4, -9.4], ['tower', 1.6, -9.4]]) add(q[0], q[1], q[2]);
      // farm land to the west
      for (const q of [['farm', -8.6, 14.9], ['windmill', -4.4, 14.8], ['garden', 4.6, 15], ['grain_field', -14, 8.2]]) add(q[0], q[1], q[2]);
      views.village = [22, 14.5, 0.95]; views.street = [17.5, 14.8, 2.4]; views.depot = [-5, -8.6, 1.15]; views.farm = [-8.5, 11.5, 1.4]; views.station = [37, 15.5, 2.1];
      views.far = [4, 3, 0.85];
      clear.push([-15, -11.5, 6, -5.6], [10, 13.2, 41.5, 21], [-13, 13.2, 7.5, 18], [-18, 4.8, -10.5, 11.4]);
    }
    return { objects, views, clear };
  };
  root.VillageGallery = GALLERY; root.VillageWet = WET;
})(window);
