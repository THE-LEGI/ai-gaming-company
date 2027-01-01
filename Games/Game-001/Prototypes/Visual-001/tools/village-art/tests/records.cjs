// node tests/records.cjs : writes ASSET_MANIFEST.json (object records and footprint comparison) from the sources.
'use strict';
const path = require('path'), fs = require('fs'), src = f => path.join(__dirname, '..', 'src', f);
const ei = f => require(path.join(__dirname, '..', '..', 'early-industry', 'src', f));
globalThis.EFRegionalKit = { hull: q => q }; globalThis.EFEIScale = ei('scale-spec.js'); globalThis.EFEIFigure = ei('figure.js'); globalThis.EFEIKit = ei('kit.js');
require(src('kit.js')); const V = require(src('village.js')); ['residential.js', 'food.js', 'infra.js'].forEach(f => require(src(f)));
const FP = require('../../settlement-world/src/footprints.js'), CAT = require('../../handover/world/procgen/catalog.js');
// German name, English name, category, purpose, materials, support
const INFO = {
  timber_house: ['Holzhaus', 'timber house', 'residential', 'home', 'logs or boards, stone plinth', 'stone plinth'],
  house: ['Wohnhaus', 'standard house', 'residential', 'home', 'plaster, timber frame, stone plinth', 'stone plinth'],
  brick_house: ['Backsteinhaus', 'brick house', 'residential', 'home', 'brick, stone lintels', 'stone plinth'],
  apartment: ['Mietshaus', 'apartment building', 'residential', 'home for several households', 'brick ground floor, plaster', 'stone plinth'],
  farm: ['Bauernhof', 'farm barn', 'agriculture', 'barn, hay loft, hens', 'boards', 'stone plinth'],
  bakery: ['Bäckerei', 'bakery', 'food', 'bakes and sells bread', 'timber frame or brick, brick oven', 'stone plinth and oven base'],
  watermill: ['Wassermühle', 'watermill', 'food', 'mills with the stream', 'plaster, stone, timber wheel', 'stone footing and race wall, axle in a wall bearing'],
  fishing_hut: ['Fischerhütte', 'fishing hut', 'food', 'fishing from the jetty', 'boards', 'stone plinth, jetty on posts'],
  garden: ['Garten', 'vegetable garden', 'agriculture', 'grows vegetables', 'timber beds and fence', 'ground'],
  grain_field: ['Getreidefeld', 'grain field', 'agriculture', 'grows grain', 'earth and grain', 'ground'],
  windmill: ['Windmühle', 'windmill', 'food', 'mills with the wind', 'stone foot, plaster or brick, timber sails', 'stone foot, sail shaft in the cap'],
  warehouse: ['Lagerhaus', 'warehouse', 'storage', 'stores goods, loads carts', 'brick, loading dock', 'stone plinth and dock'],
  granary: ['Kornspeicher', 'granary', 'storage', 'stores grain dry', 'boards on staddle stones', 'six staddle stones'],
  station: ['Bahnhof', 'railway station', 'infrastructure', 'passengers and freight', 'timber frame, stone platform, steel rails', 'plinth, platform, ballast'],
  tower: ['Aussichtsturm', 'observation tower', 'infrastructure', 'lookout', 'timber on stone footings', 'four footings, braced legs']
};
const objects = Object.keys(V.TYPES).map(type => { const r = V.record(type), p = FP.size(type, CAT), i = INFO[type];
  return { id: 'village.' + type, artType: 'vl_' + type, nameDe: i[0], nameEn: i[1], category: i[2], purpose: i[3], material: i[4], support: i[5], parent: 'world', phase: r.phase, origin: 'parcel origin, on the ground', orientation: 'axis x, or y (mirrored)',
    footprintTiles: r.footprint, parcelOfClaude2: p.box.map(v => +v.toFixed(2)), heightTiles: r.height, provisionalHeightTiles: p.h, airReachTiles: r.airReach, needsWater: r.needsWater, cartAccess: r.cartAccess, occupants: r.occupants,
    entrances: r.entrances, windows: r.windows, animated: r.animated, drawingOwner: 'tools/village-art', status: 'IMPLEMENTED (isolated preview), not integrated' }; });
fs.writeFileSync(path.join(__dirname, '..', 'ASSET_MANIFEST.json'), JSON.stringify({ tileMetres: 2, objects }, null, 1) + '\n');
console.log(objects.length, 'records');
for (const o of objects) console.log(o.artType, o.footprintTiles.join(), '|', o.parcelOfClaude2.join(), '| h', o.heightTiles, 'vs', o.provisionalHeightTiles);
