// Demonstration only: where the buildings stand. All places lie on flat, painted, free land of the test world (the works and their road in between).
(function (root) {
  'use strict';
  const GALLERY = ['timber_house', 'house', 'brick_house', 'apartment', 'farm', 'bakery', 'watermill', 'fishing_hut', 'garden', 'grain_field', 'windmill', 'warehouse', 'granary', 'station', 'tower'];
  const WET = { watermill: 'mill', fishing_hut: 'shore' };      // these stand at real water in every layout
  root.VillagePlan = function (site, hash) {
    const objects = [], views = {}, layout = hash.layout || 'world';
    const add = (type, x, y, extra) => objects.push([type, +x.toFixed(2), +y.toFixed(2), extra]);
    const clear = [];
    // 'real': the places settlement-world 10G.3 gives the original country (tests/real.cjs), those on painted land
    if (layout === 'real') {
      const R = site.land.RECT;
      for (const q of root.VillageReal || []) { const X = (q.x - q.y) * 60, Y = (q.x + q.y) * 30; if (X > R.x0 && X < R.x1 && Y > R.y0 && Y < R.y1) { add(q.type, q.x, q.y, { axis: q.axis }); clear.push([q.x - 2.5, q.y - 2.5, q.x + 4, q.y + 4]); } }
      views.real_homes = [15, 17.6, 2.4]; views.real_shore = [-1.6, 17.2, 2.6]; views.real_station = [-16, 4, 2.2]; views.village = views.real_homes;
      return { objects, views, clear };
    }
    // 'slope': two homes on uneven ground of the test world (the painted hill), seated the way the host would without levelling
    if (layout === 'slope') {
      const R = site.land.RECT, spots = [];
      for (let x = -30; x < 40; x += 0.5) for (let y = -34; y < 40; y += 0.5) { const X = (x - y) * 60, Y = (x + y) * 30; if (X < R.x0 + 500 || X > R.x1 - 500 || Y < R.y0 + 500 || Y > R.y1 - 500 || site.roadDist(x, y) < 4) continue;
        const h = []; for (let i = -1.25; i <= 1.33; i += 0.4) for (let j = -0.9; j <= 1.5; j += 0.4) { if (site.land.inWater(x + i, y + j)) h.push(99); else h.push(site.height(x + i, y + j)); } const f = Math.max(...h) - Math.min(...h); if (f > 0.22 && f < 0.3) spots.push([x, y]); }
      if (!spots.length) throw new Error('no sloped place');
      const a = spots[spots.length >> 1]; add('house', a[0], a[1]); clear.push([a[0] - 3, a[1] - 3, a[0] + 8, a[1] + 8]); views.slope = [a[0], a[1] + 0.3, 3.6];
      return { objects, views, clear, seat: true };
    }
    // the works road runs along y = 12.3 and a branch near x = 22: every parcel keeps off both
    if (layout === 'single') {
      // one building alone, so that nothing hides it
      const type = String(hash.view || 'g_house').slice(2); if (!WET[type] && GALLERY.includes(type)) { add(type, 27, 16.6, type === 'house' ? { state: { notify: 'news' } } : null); views['g_' + type] = [26.2, 16, type === 'grain_field' || type === 'station' || type === 'windmill' || type === 'tower' ? 2 : 2.7]; }
      clear.push([23, 13.5, 33, 20]);
    } else if (layout === 'gallery') {
      add('grain_field', -14, 8.2, null);
      const at = [[-10.5, 15], [-5.8, 15], [-2.9, 15], [6, 15], [12, 15], [17, 15], [27, 15], [-12.4, -9.4], [-7.4, -9.4], [-3.2, -9.4], [2.6, -9.4], [8, -9.4]];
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
    // watermill (axis 'y': its wheel side faces +y) and fishing hut: at real water that passes the placement check, nearest the wish
    const water = (x, y) => !site.land.inWater(x, y) ? null : Math.abs(y - site.river.c(x)) <= site.river.half(x) + 0.1 ? 'flowing' : 'still', R = site.land.RECT;
    const put = (type, axis, wish, x0, x1, y0, y1, state) => {
      const others = objects.map((q, i) => EFVillage.object(q[0], Object.assign({ id: 'plan.' + i, x: q[1], y: q[2] }, q[3]))), list = [];
      for (let x = x0; x <= x1; x += 0.2) for (let y = y0; y <= y1; y += 0.05) list.push([(x - wish[0]) ** 2 + (y - wish[1]) ** 2, +x.toFixed(2), +y.toFixed(2)]);
      list.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
      const world = { water, height: site.height, roadDist: site.roadDist, others };
      const at = list.find(([, x, y]) => (x - y) * 60 > R.x0 + 120 && (x + y) * 30 > R.y0 + 120 && !EFVillage.check(EFVillage.object(type, { id: 'try', x, y, axis, state }), world).length);
      if (!at) throw new Error('no place at water for ' + type);
      add(type, at[1], at[2], { axis, state }); clear.push([at[1] - 2, at[2] - 2, at[1] + 4, at[2] + 3.5]); return at.slice(1);
    };
    const m = put('watermill', 'y', [5, -4], -14, 16, -10, 0); views.mill = [m[0], m[1], 3];
    const kind = hash.shore, h = kind === 'river' ? put('fishing_hut', 'x', [9, -8], -14, 22, -16, 4, { shore: kind }) : put('fishing_hut', 'x', [1.5, 17.4], -8, 8, 11, 23, kind ? { shore: kind } : null); views.shore = [h[0] - 0.5, h[1] - 0.2, 2.8];
    return { objects, views, clear };
  };
  root.VillageGallery = GALLERY; root.VillageWet = WET;
})(window);
