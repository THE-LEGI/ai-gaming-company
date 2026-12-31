// Builds the standalone German preview (one offline HTML file) from the unchanged world sources plus this module.
//   node preview/build.cjs            -> preview/early-industry-preview.html and footprints.json
// The world sources are taken exactly as `node tools/handover/build.js --world` inlines them; nothing outside this folder is written.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const DIR = path.join(__dirname, '..'), HAND = path.join(DIR, '..', 'handover');
const SRC = ['scale-spec.js', 'figure.js', 'spec.js', 'process.js', 'kit.js', 'common.js', 'forestry.js', 'sawmill.js', 'quarry.js', 'adapter.js', 'scale.js'];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'efei-')), world = path.join(tmp, 'world.html');
cp.execFileSync(process.execPath, [path.join(HAND, 'build.js'), '--world', world]);
const page = fs.readFileSync(world, 'utf8'); fs.rmSync(tmp, { recursive: true, force: true });
const scripts = []; { const re = /<script>([\s\S]*?)<\/script>/g; let m; while ((m = re.exec(page))) scripts.push(m[1]); }
// every script of the world page except its own page controller and the registry overlay: those two are the game's user interface
const shared = scripts.filter(s => !/const \$ = id => document\.getElementById\(id\), hash = /.test(s) && !/^\s*window\.EFRegistryPack/.test(s));
if (shared.length !== scripts.length - 2) throw new Error('world page has changed: expected to drop exactly two scripts, dropped ' + (scripts.length - shared.length));
// EI_SRC / EI_OUT: build the same scene over an older state of src/ for before-and-after pictures
const own = SRC.map(f => fs.readFileSync(f.startsWith('scale') || f === 'figure.js' || !process.env.EI_SRC ? path.join(DIR, 'src', f) : path.join(process.env.EI_SRC, f), 'utf8')), ctl = fs.readFileSync(path.join(__dirname, 'ui.js'), 'utf8');
const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Endless Factory – Frühindustrie (ALPHA 10A, Vorschau)</title>
<style>
  html,body{margin:0;height:100%;background:#1b2126;color:#eef1ea;font:14px/1.35 system-ui,sans-serif;overflow:hidden}
  body{display:flex;flex-direction:column;height:100dvh}
  #cv{flex:1 1 auto;width:100%;min-height:0;touch-action:none;display:block}
  #bar{flex:0 0 auto;display:flex;gap:8px;align-items:center;padding:6px 8px;background:#242c33}
  #status{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px}
  #panel{flex:0 0 auto;max-height:38vh;overflow:auto;padding:4px 8px 10px;background:#242c33}
  .row{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0;align-items:center}
  .grp{display:inline-flex;flex-wrap:wrap;gap:2px}
  button{background:#36424c;color:#eef1ea;border:0;border-radius:5px;padding:6px 9px;font:inherit;font-size:13px;cursor:pointer}
  button.on{background:#c98a3a;color:#1b1206}
  small{color:#b9c2c6}
  body.closed #panel{display:none}
  body.shot #panel,body.shot #bar{display:none}
</style></head><body>
<canvas id="cv"></canvas>
<div id="bar"><button id="zMinus">−</button><button id="zPlus">+</button><button id="zHome">Zurück</button><div id="status"></div><button id="toggle">Bedienung</button></div>
<div id="panel">
  <div class="row" id="gBuild"></div>
  <div class="row"><span id="gStage"></span><span id="gRoof"></span></div>
  <div class="row"><span id="gMode"></span><span id="gSpeed"></span></div>
  <div class="row"><span id="gTime"></span><span id="gWeather"></span></div>
  <div class="row"><span id="gRegion"></span><span id="gCalm"></span></div>
  <div class="row"><small>Diagnose (nicht Teil der Spielansicht):</small><span id="gDiag"></span></div>
  <div class="row"><small id="numbers"></small></div>
  <div class="row"><small>Vorschau mit vorläufiger Steuerung: Betrieb, Lagerstände und Stufe werden hier vorgegeben, im Spiel liefert sie die Wirtschaft. Ziehen verschiebt, Rad oder zwei Finger zoomen.</small></div>
</div>
${shared.concat(own, [ctl]).map(s => '<script>' + s.replace(/<\/script/g, '<\\/script') + '</script>').join('\n')}
</body></html>
`;
fs.writeFileSync(process.env.EI_OUT || path.join(__dirname, 'early-industry-preview.html'), html);
if (process.env.EI_OUT) process.exit(0);
const spec = require(path.join(DIR, 'src', 'spec.js'));
fs.writeFileSync(path.join(DIR, 'footprints.json'), JSON.stringify({ generatedBy: 'preview/build.cjs from src/spec.js', status: 'provisional (ALPHA 10A)', tileMetres: spec.TILE_METRES, quarryVariants: ['hill', 'pit'].map(v => ({ variant: v, ground: require('../src/process.js').variantGround(v, spec.BUILDINGS.quarry.footprint.w, spec.BUILDINGS.quarry.footprint.d), terrain: require('../src/process.js').VARIANTS[v] })), coordinates: 'local tiles: a to the lower right (world +x), b to the lower left (world +y), z up; origin = back corner of the plot', stages: spec.STAGES, plannedStages: spec.PLANNED_STAGES, buildings: spec.BUILDINGS }, null, 1) + '\n');
const reg = require(path.join(DIR, 'src', 'registry.js'));
fs.writeFileSync(path.join(DIR, 'registry-proposal.json'), JSON.stringify({ system: 'early-industry', title: { de: 'Frühindustrie: Forstbetrieb, Sägewerk, Steinbruch', en: 'early industry: forestry, sawmill, quarry' }, version: 1, status: 'proposal (ALPHA 10A); the central registry is not changed', coordinates: 'local tiles (a, b, z) of the plot, see footprints.json', generatedBy: 'preview/build.cjs from src/registry.js', records: reg.records }, null, 1) + '\n');
console.log('preview', (html.length / 1048576).toFixed(2), 'MB, shared scripts', shared.length);
