// Demonstration only: where the buildings stand. Gallery: one of each on a meadow; village north of the river; farm land and water.
(function (root) {
  'use strict';
  const GALLERY = ['timber_house', 'house', 'brick_house', 'apartment', 'farm', 'bakery', 'watermill', 'fishing_hut', 'garden', 'grain_field', 'windmill', 'warehouse', 'granary', 'station', 'tower'];
  // all places lie inside the painted land of the test world (x + y in -36..38, x - y in -34..24) and off the works
  root.VillagePlan = function (site, layout) {
    const objects = [], views = {};
    if (layout === 'gallery') {
      // rows of five on the meadow north of the river (where the village stands in the other layout)
      GALLERY.forEach((type, i) => { const x = -14.6 + (i % 5) * 5.4, y = -8.8 - Math.floor(i / 5) * 4.2; objects.push([type, +x.toFixed(2), +y.toFixed(2), type === 'house' ? { state: { notify: 'news' } } : null]); views['g_' + type] = [x - 0.9, y - 0.9, 2.7]; });
      views.gallery = [-4.5, -13, 0.8];
      return { objects, views, clear: [[-18, -20, 11, -6.8]] };
    }
    // village street north of the river
    const V = [['house', -11.6, -11.4, { state: { notify: 'wish' } }], ['timber_house', -8.4, -11.6], ['brick_house', -5.2, -11.4, { state: { notify: 'return' } }], ['apartment', -1.2, -11.5], ['bakery', 2.8, -11.4],
      ['timber_house', -10.8, -15.4, { state: { occupied: 0.4 } }], ['house', -7.4, -15.4], ['warehouse', -2.8, -15.8], ['brick_house', 1.6, -15.4], ['granary', 4.8, -15.4], ['garden', 6.6, -11.4], ['house', -15, -11.6]];
    for (const q of V) objects.push(q);
    views.village = [-4.5, -12.8, 1.45]; views.street = [-7.5, -11.4, 2.4];
    // fields, windmill and station south of the works road
    for (const q of [['farm', -11, 13.6], ['grain_field', -4, 14], ['grain_field', 2.5, 14], ['windmill', -16, 13], ['garden', -7.5, 16.2], ['station', 12, 13.6], ['tower', 17.5, 13], ['granary', 8, 15.5]]) objects.push(q);
    views.farm = [-6, 13.5, 1.5]; views.station = [12.5, 13, 2.2];
    // the watermill stands on the south bank of the river, its wheel towards the water; the fishing hut on the shore of the lake
    const mx = -12, my = site.river.c(mx) + site.river.half(mx) + 0.85; objects.push(['watermill', mx, +my.toFixed(2)]); views.mill = [mx, my, 3];
    objects.push(['fishing_hut', -6.6, 16.7]); views.shore = [-6, 17.5, 2.8];
    views.far = [-1, -1, 0.55];
    return { objects, views, clear: [[-18, -19, 9.4, -9], [-19, 11, 7, 17.5], [8, 11, 20, 17]] };
  };
  root.VillageGallery = GALLERY;
})(window);
