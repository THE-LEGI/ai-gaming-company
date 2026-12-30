// Which regional drawing an object gets, and its measures (ALPHA 08D). Pure data: no canvas, no clock, no chance. The same object gives the same
// variant for ever: everything follows from its id (or its place) and the country.
//   resolve(object, context) -> { art, seed, ... } or null (then the original drawing stays)      context: { biome, wet(x, y) }  wet: tiles to open water
'use strict';
(function (root) {
  const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const text = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const seedOf = o => text(o.id || [o.type || o.kind, Math.round(o.x * 1000), Math.round(o.y * 1000)].join());
  const BIOMES = ['alpine', 'lowland', 'arid'];
  // kinds of the small things and trees of a site; everything else is the type of an object of landart
  const TYPES = { alpine: ['tree.pine', 'tree.spruce', 'tree.broadleaf', 'tree.orchard', 'shrub', 'rock', 'tuft', 'reed', 'log', 'stump', 'house', 'cabin', 'barn', 'oak', 'birch', 'bush', 'boulders', 'bench'],
    lowland: ['tree.pine', 'tree.spruce', 'tree.broadleaf', 'tree.orchard', 'shrub', 'rock', 'tuft', 'reed', 'log', 'stump', 'house', 'barn', 'oak', 'birch', 'bush', 'boulders', 'bench'],
    arid: ['tree.pine', 'tree.spruce', 'tree.broadleaf', 'tree.orchard', 'shrub', 'rock', 'tuft', 'reed', 'log', 'stump', 'house', 'cabin', 'barn', 'church', 'well', 'fence', 'oak', 'birch', 'bush', 'boulders', 'bench'] };
  const supports = (type, biome) => !!TYPES[biome] && TYPES[biome].includes(type);
  const pick = (list, q) => list[Math.min(list.length - 1, Math.floor(q * list.length))], jitter = (rgb, q, k) => rgb.map(v => v * (1 - k + 2 * k * q));

  const WALL = { adobe: [[198, 158, 112], [186, 142, 98], [210, 178, 134], [176, 130, 92], [202, 168, 128]], brick: [[164, 86, 64], [152, 78, 62], [174, 100, 74]], timber: [[134, 92, 60], [118, 80, 54], [148, 104, 68]], plaster: [[212, 202, 180], [218, 210, 194], [206, 190, 160]] };
  const ROOF = { shingle: [[112, 98, 86], [98, 88, 82], [124, 104, 84]], pantile: [[168, 88, 60], [152, 78, 56], [146, 92, 72]], slate: [[84, 92, 104], [92, 96, 102]], thatch: [[164, 140, 92], [150, 128, 86]] };
  const LEAF = { oak: [[84, 112, 52], [98, 122, 54], [74, 104, 54], [112, 122, 56]], birch: [[128, 148, 70], [142, 152, 70], [116, 142, 72]], willow: [[126, 146, 82], [116, 140, 84]], linden: [[92, 126, 58], [104, 132, 60]], apple: [[96, 126, 58], [106, 130, 62]], rowan: [[100, 124, 60], [116, 124, 58]],
    spruce: [[44, 82, 58], [38, 74, 56], [52, 88, 58]], fir: [[46, 86, 74], [42, 78, 70], [54, 92, 76]], pine: [[66, 98, 58], [74, 102, 60], [60, 92, 60]], larch: [[112, 134, 62], [124, 138, 62]], acacia: [[126, 128, 66], [116, 122, 68], [138, 132, 70]], olive: [[132, 138, 96], [122, 130, 92], [142, 142, 100]], palm: [[104, 128, 62], [116, 132, 66], [96, 120, 64]], tamarisk: [[142, 140, 92], [130, 134, 90]] };

  function tree(o, q, ctx, seed) { const b = ctx.biome, kind = o.orchard ? 'orchard' : o.kind, wet = ctx.wet ? ctx.wet(o.x, o.y) : 99; let art;
    if (b === 'alpine') art = kind === 'orchard' ? 'apple' : kind === 'spruce' ? (q(1) < 0.68 ? 'spruce' : 'fir') : kind === 'pine' ? (q(1) < 0.62 ? 'pine' : q(1) < 0.86 ? 'spruce' : 'larch') : q(1) < 0.55 ? 'birch' : 'rowan';
    else if (b === 'lowland') art = kind === 'orchard' ? 'apple' : kind === 'spruce' || kind === 'pine' ? 'pine' : wet < 1.7 ? (q(1) < 0.72 ? 'willow' : 'birch') : q(1) < 0.5 ? 'oak' : q(1) < 0.78 ? 'birch' : 'linden';
    // palms need water within reach of their roots; what stands further away is made for drought
    else art = kind === 'orchard' ? (wet < 4 && q(1) < 0.6 ? 'palm' : 'olive') : wet < 2.2 ? (q(1) < 0.66 ? 'palm' : 'tamarisk') : q(1) < 0.7 ? 'acacia' : 'olive';
    const small = o.h < 0.75, conifer = art === 'spruce' || art === 'fir' || art === 'pine' || art === 'larch', stretch = { palm: 1.22, acacia: 0.98, olive: 0.86, willow: 0.98, apple: 1.06 }[art] || 1;
    // now and then a dead or a broken one between the conifers
    if (conifer && !small && q(9) < 0.022) art = 'snag'; const h = Math.max(art === 'palm' ? 0.95 : 0.34, o.h * stretch * (0.9 + 0.2 * q(2)));
    return { art, seed, h, wide: 0.86 + 0.28 * q(3), trunk: 0.8 + 0.5 * q(4), dense: q(5), lean: (q(6) - 0.5) * (art === 'palm' ? 0.34 : 0.12), leaf: jitter(pick(LEAF[art] || LEAF.spruce, q(7)), q(8), 0.09), young: small, moves: art !== 'snag' }; }

  // subjects of the discoveries of the generator -> drawing
  const FIND = { mine_adit: 'adit', ore_cart: 'oreCart', winch_frame: 'winch', steam_boiler: 'boiler', pump_house: 'pumpHouse', field_railway: 'fieldRailway', stamp_mill: 'stampMill', dry_pump: 'dryPump', erratic_boulder: 'erratic', rock_needle: 'needle', folded_strata: 'folded', gravel_terrace: 'terrace', fossil_bank: 'fossil', balanced_rock: 'balanced', red_strata: 'strata', fossil_bed: 'fossil',
    old_oak: 'greatOak', split_oak: 'splitOak', lightning_oak: 'lightningTree', old_olive: 'greatOlive', umbrella_acacia: 'greatAcacia', lightning_tree: 'lightningTree' };
  function resolve(o, ctx) { const b = ctx && ctx.biome, type = o.type || (o.kind && 'tree.' + (o.orchard ? 'orchard' : o.kind)); if (!supports(type, b)) return null; const seed = seedOf(o), q = i => hash(seed, i * 17 + 3);
    if (type.startsWith('tree.')) return tree(o, q, ctx, seed);
    if (o.subject && FIND[o.subject] && (type === 'boulders' || type === 'oak')) { const art = FIND[o.subject], leaf = pick(LEAF[b === 'arid' ? (art === 'greatAcacia' ? 'acacia' : 'olive') : 'oak'], q(1)); return { art, seed, h: o.h || 1.2, r: o.r || 0.5, leaf, wide: 0.95 + 0.1 * q(3), trunk: 1.2 + 0.4 * q(4), dense: q(5), lean: 0, biome: b, moves: ['greatOak', 'splitOak', 'greatOlive', 'greatAcacia'].includes(art) }; }
    const v = { seed, biome: b, tone: 0.95 + 0.1 * q(1) };
    if (type === 'house') { const wet = ctx.wet ? ctx.wet(o.x, o.y) : 99;
      if (b === 'alpine') return Object.assign(v, { art: 'chalet', stoneFloor: q(2) < 0.6, wall: pick(WALL.timber, q(3)), base: pick(WALL.plaster, q(4)), roof: pick(ROOF.shingle, q(5)), shutter: pick([[84, 112, 84], [146, 72, 58], [92, 112, 128]], q(6)), flower: pick([[206, 74, 66], [224, 130, 142], [232, 176, 84]], q(7)), balcony: q(8) < 0.75, high: 0.96 + 0.12 * q(9) });
      if (b === 'lowland') { const canal = wet < 3.2, art = canal ? 'canalHouse' : q(2) < 0.62 ? 'brickFarm' : 'thatched'; return Object.assign(v, { art, wall: art === 'thatched' ? pick(WALL.plaster, q(3)) : pick(WALL.brick, q(3)), roof: art === 'thatched' ? pick(ROOF.thatch, q(5)) : pick(q(4) < 0.75 ? ROOF.pantile : ROOF.slate, q(5)), shutter: pick([[62, 104, 84], [70, 92, 122], [150, 62, 50]], q(6)), flower: pick([[214, 96, 92], [236, 190, 92], [210, 140, 180]], q(7)), dormer: q(8) < 0.6, high: 0.96 + 0.1 * q(9) }); }
      return Object.assign(v, { art: 'adobe', plan: Math.floor(q(2) * 3), wall: pick(WALL.adobe, q(3)), door: pick([[86, 124, 130], [122, 84, 54], [104, 116, 82], [142, 92, 56]], q(4)), awning: q(5) < 0.7, ladder: q(6) < 0.6, stone: q(7) < 0.26, dome: q(8) < 0.24, high: 0.94 + 0.12 * q(9) }); }
    if (type === 'cabin') return Object.assign(v, b === 'arid' ? { art: 'stoneHut', wall: [172, 142, 108] } : { art: 'logHut', wall: pick(WALL.timber, q(3)), roof: pick(ROOF.shingle, q(5)), store: true });
    if (type === 'barn') return Object.assign(v, b === 'alpine' ? { art: 'stadel', wall: pick(WALL.timber, q(3)), roof: pick(ROOF.shingle, q(5)) } : b === 'lowland' ? { art: 'lowBarn', wall: pick([[74, 70, 66], [92, 100, 78], [138, 66, 52]], q(3)), roof: pick(ROOF.pantile, q(5)) } : { art: 'adobeStore', wall: pick(WALL.adobe, q(3)), door: [118, 82, 54] });
    if (type === 'church') return Object.assign(v, { art: 'adobeChapel', wall: [222, 200, 164] }); if (type === 'well') return Object.assign(v, { art: 'aridWell' }); if (type === 'fence') return Object.assign(v, { art: 'stoneWall' });
    if (type === 'bench') return o.subject === 'viewpoint' || o.subject === 'fishing' ? Object.assign(v, { art: o.subject === 'viewpoint' ? 'viewSeat' : 'fishingSeat' }) : null;
    if (type === 'oak') { const art = b === 'arid' ? 'acacia' : b === 'alpine' ? 'rowan' : 'oak'; return { art, seed, h: o.h || 2.2, wide: 0.95 + 0.2 * q(3), trunk: 1 + 0.4 * q(4), dense: q(5), lean: 0, leaf: pick(LEAF[art], q(7)), moves: true }; }
    if (type === 'birch') { const art = b === 'arid' ? 'olive' : 'birch'; return { art, seed, h: o.h || 1.6, wide: 0.9 + 0.2 * q(3), trunk: 1, dense: q(5), lean: (q(6) - 0.5) * 0.1, leaf: pick(LEAF[art], q(7)), moves: true }; }
    if (type === 'bush' || type === 'shrub') { const art = b === 'arid' ? (q(1) < 0.5 ? 'dryBush' : q(1) < 0.8 ? 'sage' : 'succulent') : b === 'alpine' ? (q(1) < 0.45 ? 'dwarfPine' : q(1) < 0.75 ? 'alpenrose' : 'greenBush') : q(1) < 0.6 ? 'greenBush' : 'bloomBush'; return Object.assign(v, { art, r: type === 'bush' ? 0.3 : o.r || 0.25, leaf: art === 'dwarfPine' ? [58, 92, 58] : art === 'alpenrose' ? [78, 104, 62] : b === 'arid' ? pick([[138, 128, 84], [150, 132, 86], [122, 124, 88]], q(4)) : pick([[88, 118, 58], [100, 124, 60], [78, 110, 60]], q(4)), bloom: art === 'alpenrose' ? [196, 84, 104] : art === 'bloomBush' ? pick([[232, 222, 210], [214, 142, 170], [232, 196, 98]], q(5)) : null }); }
    if (type === 'boulders' || type === 'rock') return Object.assign(v, { art: type === 'boulders' ? 'outcrop' : 'stone', r: o.r || 0.5, moss: b === 'alpine' ? 0.7 : b === 'lowland' ? 0.4 : 0, rgb: b === 'arid' ? pick([[182, 132, 96], [170, 118, 86], [190, 150, 112]], q(4)) : b === 'alpine' ? pick([[132, 132, 128], [120, 122, 122], [142, 138, 130]], q(4)) : pick([[128, 124, 114], [140, 132, 118]], q(4)), strata: b === 'arid' });
    if (type === 'tuft') return Object.assign(v, { art: b === 'arid' ? 'dryGrass' : 'grass', bloom: o.flower ? pick(b === 'arid' ? [[222, 160, 92], [212, 142, 160]] : b === 'alpine' ? [[122, 122, 196], [238, 232, 214], [232, 196, 82], [206, 104, 142]] : [[206, 74, 60], [238, 232, 214], [234, 202, 88], [122, 132, 196]], q(4)) : null });
    if (type === 'reed') return Object.assign(v, { art: 'reed', cattail: q(2) < 0.45 && b !== 'alpine' }); if (type === 'log') return Object.assign(v, { art: 'log', moss: b === 'arid' ? 0 : 0.6 }); if (type === 'stump') return Object.assign(v, { art: 'stump', moss: b === 'arid' ? 0 : 0.6 });
    return null; }
  const api = { resolve, supports, TYPES, BIOMES, FIND, LEAF, WALL, ROOF, hash, seedOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFRegionalVariants = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
