// Biome profiles of the world generator (ALPHA 08B): everything that makes one kind of country different from another, as data.
// The identifiers are those of world/site.js (BIOME). Three are built; the five others of site.js are accepted and use the profile that
// site.js names for them (`like`), marked as a placeholder in the metadata. A new biome is a new entry here, or an entry with `like` and its own values.
'use strict';
(function (root) {
  const PROFILE = {
    alpine: {
      relief: { north: 6.6, south: 2.7, knoll: 0.7, rough: 1.0, shape: 'ridge', gap: [2.6, 5.5] },       // heights in tiles; gap: width of the flat meadow behind the river
      river: { half: [0.92, 1.2], wave: [0.75, 1.15], drift: 6.0, bed: 'water' },
      lake: { chance: 0.8, a: [2.5, 3.7], ratio: [0.62, 0.85], lift: 0.7 }, streams: { kind: 'brook', half: [0.24, 0.34], north: 1, south: 1, chance: 0.85 },
      rural: { roads: [0, 1], straight: 0 }, maxGrade: 0.3,
      settlements: [{ kind: 'village', n: [1, 1], houses: [6, 9], church: 1, well: 1 }, { kind: 'farm', n: [1, 2] }], fields: [2, 4], orchard: 0.4,
      landmarks: ['lookout', 'windmill', 'oak'], forest: 0.62, wood: [0.40, 0.18], clump: 6, trees: { pine: 0.6, spruce: 0.25, broadleaf: 0.15 }, gallery: 0.25, shrubs: 0.3, reeds: 0.5, rocks: 1, boulders: [4, 7], meadows: [5, 8], treeLine: 0.92,
      ground: { grass: [92, 124, 74], dry: [128, 126, 84], rock: [118, 116, 110], soil: [112, 96, 72], sand: [176, 164, 132], water: [38, 108, 118] } },
    lowland: {
      relief: { north: 1.3, south: 0.75, knoll: 0.3, rough: 0.5, shape: 'soft', gap: [4, 9] },
      river: { half: [1.45, 1.95], wave: [0.45, 0.9], drift: 5.0, bed: 'water' },
      lake: { chance: 0.55, a: [2.6, 4.2], ratio: [0.5, 0.75], lift: 0 }, streams: { kind: 'canal', half: [0.34, 0.46], north: 0, south: 1, chance: 0.95 },
      rural: { roads: [1, 2], straight: 0.6 }, maxGrade: 0.16,
      settlements: [{ kind: 'village', n: [1, 1], houses: [5, 7], church: 0.8, well: 1 }, { kind: 'farm', n: [2, 4] }], fields: [11, 17], orchard: 0.9,
      landmarks: ['windmill', 'oak', 'windmill'], forest: 0.4, wood: [0.52, 0.12], clump: 5, trees: { pine: 0.06, spruce: 0.04, broadleaf: 0.9 }, gallery: 0.75, shrubs: 0.55, reeds: 0.95, rocks: 0.15, boulders: [1, 2], meadows: [4, 7], treeLine: 9,
      ground: { grass: [96, 132, 70], dry: [132, 136, 86], rock: [110, 108, 100], soil: [104, 90, 66], sand: [170, 160, 124], water: [52, 104, 104] } },
    arid: {
      relief: { north: 4.6, south: 2.1, knoll: 0.8, rough: 0.9, shape: 'mesa', gap: [1.8, 5] },
      river: { half: [0.5, 0.75], wave: [0.7, 1.2], drift: 6.0, bed: 'seasonal' },
      lake: { chance: 0.4, a: [1.5, 2.2], ratio: [0.65, 0.85], lift: 0, oasis: true }, streams: { kind: 'wadi', half: [0.32, 0.6], north: 2, south: 1, chance: 0.8 },
      rural: { roads: [1, 1], straight: 0.2 }, maxGrade: 0.26,
      settlements: [{ kind: 'hamlet', n: [1, 2], houses: [3, 5], church: 0.3, well: 1 }, { kind: 'farm', n: [0, 1], noFields: true }], fields: [1, 4], irrigated: true, orchard: 0.3,       // irrigated: fields and orchards only on the strip beside water
      landmarks: ['lookout', 'oak'], forest: 0.03, wood: [0.62, 0.12], clump: 4, trees: { pine: 0, spruce: 0, broadleaf: 1 }, oldTree: [1.7, 2.2], gallery: 0.62, shrubs: 0.6, reeds: 0.08, rocks: 2.4, boulders: [9, 14], meadows: [0, 1], treeLine: 0.7,
      ground: { grass: [155, 142, 94], dry: [176, 150, 104], rock: [150, 118, 92], soil: [150, 122, 88], sand: [186, 164, 122], water: [70, 122, 112] } },
    boreal: { like: 'alpine' }, highland: { like: 'alpine' }, coast: { like: 'lowland' }, delta: { like: 'lowland' }, steppe: { like: 'arid' } };
  // the profile of an identifier, or null. Own values of an entry with `like` win over those of its model.
  const of = id => { const p = Object.prototype.hasOwnProperty.call(PROFILE, id) ? PROFILE[id] : null; if (!p) return null; const base = p.like ? PROFILE[p.like] : p; return Object.assign({}, base, p, { id, profile: p.like || id, placeholder: !!p.like }); };
  const api = { PROFILE, of, ids: Object.keys(PROFILE), built: Object.keys(PROFILE).filter(k => !PROFILE[k].like) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFProcGenBiomes = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
