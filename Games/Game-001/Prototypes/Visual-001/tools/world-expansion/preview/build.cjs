// Puts the review page into one file: the world page of the game as its own build script makes it, unchanged, the settlement and expansion modules in front of its
// start script, the look at the widened country behind it. The drawings and sizes of the early industry are read from their commit and not copied into this folder.
//   node build.cjs  ->  EF-Expandable-World.html   (--check: compares)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), S = require('../../settlement-world/tests/source.cjs'), OUT = path.join(__dirname, 'EF-Expandable-World.html');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), ART = '3e47252fa64adeed6f108bd3b3ad056d96a2920b', EI = 'Games/Game-001/Prototypes/Visual-001/tools/early-industry/';
const show = f => execFileSync('git', ['show', ART + ':' + EI + f], { cwd: __dirname, maxBuffer: 1 << 26 }).toString();
const ECO = ['catalog', 'ledger', 'stores', 'production', 'transport', 'projects', 'distribution', 'world', 'insight', 'economy', 'progression', 'save'].map(f => '../../economy/src/' + f + '.js'), SET = ['content', 'land', 'people', 'auto', 'advice', 'settlements', 'text'].map(f => '../../settlements/src/' + f + '.js'),
  OWN = ['ground', 'route', 'footprints', 'plots', 'place', 'capacity', 'text'].map(f => '../../settlement-world/src/' + f + '.js').concat('../../settlement-world/index.js', '../src/expand.js', '../src/supply.js', '../index.js');
const DRAW = ['spec', 'process', 'kit', 'common', 'forestry', 'sawmill', 'quarry', 'adapter'];
const EXAMPLES = { alpine: [6, 8, 19], lowland: [2, 5, 18], arid: [2, 5, 9] };
// One line of the adapter is changed in the page only (Claude 3's file stays as it is): it draws an access track from every building straight to the line of the
// main road, which in the wider country runs across the river and through plots. The page asks for no track. See INTEGRATION.md.
const TRACK = 'toRoad: Math.max(0.4, o.y - ROAD_EDGE)', source = n => { const t = show('src/' + n + '.js'); if (n !== 'adapter') return t; if (t.split(TRACK).length !== 2) throw new Error('adapter.js has changed: the access track line was not found once'); return t.replace(TRACK, 'toRoad: 0.4'); };
const footprints = () => JSON.parse(show('footprints.json'));
function build() { const dir = S.where().dir, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ef-ew-')), f = path.join(tmp, 'world.html'); execFileSync(process.execPath, [path.join(dir, 'tools/handover/build.js'), '--world', f], { cwd: dir }); const html = fs.readFileSync(f, 'utf8'); fs.rmSync(tmp, { recursive: true }); const START = '</script>\n<script>\n', END = '</body></html>';
  if (html.split(START).length !== 2 || html.split(END).length !== 2) throw new Error('the world page has changed: its start script or its end was not found once');
  const own = [...ECO, ...SET, ...OWN].map(read).join('\n'), art = DRAW.map(source).join('\n'), data = 'const EXAMPLES = ' + JSON.stringify(EXAMPLES) + ', FOOTPRINTS = ' + JSON.stringify(footprints()) + ';\n', ui = read('ui.js'); if (/<\/script/i.test(own + art + data + ui)) throw new Error('script end inside a source');
  const [a, b] = html.split(START), [c, d] = b.split(END); return a.replace(/<title>[^<]*<\/title>/, '<title>Endless Factory – Erweiterbare Landschaft</title>') + '</script>\n<script>' + own + START + c + '<script>' + art + '</script>' + read('page.html') + '<script>' + data + ui + '</script>' + END + d; }
module.exports = { build, footprints, EXAMPLES, OUT, ART };
if (require.main === module) { const out = build(); if (process.argv[2] === '--check') { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== out) { console.log('preview is not up to date'); process.exit(1); } console.log('preview is up to date'); } else { fs.writeFileSync(OUT, out); console.log(out.length); } }
