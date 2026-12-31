// The playable trade page in one file. node build.cjs -> EF-Trade-Preview.html   (--check: only compares)
// The regions of a few countries are computed here from the real country (the same code as the tests) and put into the page as data.
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, f), src = f => fs.readFileSync(at(f), 'utf8');
const E = '../../economy/src/', S = '../../settlements/src/', WE = at('../../world-expansion/');
const COUNTRIES = [['original', 0, 'Ursprungsland'], ['alpine', 1, 'Bergland 1'], ['alpine', 4, 'Bergland 4 (Steinstart)'], ['lowland', 1, 'Tiefland 1'], ['arid', 8, 'Trockenland 8 (nur Gärten)'], ['arid', 2, 'Trockenland 2'], ['arid', 3, 'Trockenland 3 (ohne eigenes Holz)']];
function regions() { const K = require('../../settlement-world/tests/kit.cjs'), root = { EFSettlementWorld: K.load().X, EFWorldRegion: require('../../settlement-world/src/region.js'), EFWorldResources: require('../../settlement-world/src/resources.js'), EFWorldSites: require('../../settlement-world/src/sites.js') };
  for (const f of ['src/expand', 'src/supply', 'index']) new Function('globalThis', 'module', 'require', fs.readFileSync(WE + f + '.js', 'utf8'))(root, undefined);
  const catalog = K.game().Catalog, FP = require(WE + 'preview/build.cjs').footprints();
  return COUNTRIES.map(([biome, seed, name]) => { const c = K.country(biome, seed), W = root.EFWidened.widen({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints: FP }), region = W.region(biome); region.world = 'preview:' + biome + '-' + seed; return { id: biome + '-' + seed, name, region }; }); }
// the reference player of the tests serves as the building helper of the page
const wrap = (name, f) => 'globalThis.' + name + ' = (function () { const module = { exports: {} }; (function (module, require) {\n' + src(f) + '\n})(module, () => globalThis.EFOldPlayer); return module.exports; })();';
const FILES = [...['catalog', 'ledger', 'stores', 'production', 'transport', 'projects', 'distribution', 'world', 'insight', 'economy', 'progression', 'save'].map(f => E + f + '.js'), ...['content', 'parcels', 'land', 'people', 'auto', 'advice', 'settlements', 'text'].map(f => S + f + '.js'), '../src/trade.js', '../index.js'];
const js = [...FILES.map(src), wrap('EFOldPlayer', '../../economy/tests/player.cjs'), wrap('EFVillagePlayer', '../../settlements/tests/player.cjs'), 'globalThis.EF_REGIONS = ' + JSON.stringify(regions()) + ';', src('ui.js')].join('\n');
if (/<\/script/i.test(js)) throw new Error('script end inside a source');
const out = src('page.html').replace('/*SCRIPTS*/', () => js), file = at('EF-Trade-Preview.html');
if (process.argv[2] === '--check') { if (fs.readFileSync(file, 'utf8') !== out) { console.log('preview is not up to date'); process.exit(1); } console.log('preview is up to date'); } else { fs.writeFileSync(file, out); console.log('wrote', file, out.length); }
