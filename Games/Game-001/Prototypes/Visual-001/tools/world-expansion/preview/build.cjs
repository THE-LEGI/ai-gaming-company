// Puts the review page into one file: the world page of the game as its own build script makes it, unchanged, the settlement and expansion modules in front of its
// start script, the look at the widened country behind it. The drawings and sizes of the early industry are read from their commit and not copied into this folder.
//   node build.cjs  ->  EF-Expandable-World.html   (--check: compares)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), S = require('../../settlement-world/tests/source.cjs'), OUT = path.join(__dirname, 'EF-Expandable-World.html');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), ART = '167990d547bb37645e69b8d99631b67c7d25fa3d', EI = 'Games/Game-001/Prototypes/Visual-001/tools/early-industry/';
const show = f => execFileSync('git', ['show', ART + ':' + EI + f], { cwd: __dirname, maxBuffer: 1 << 26 }).toString();
const ECO = ['catalog', 'ledger', 'stores', 'production', 'transport', 'projects', 'distribution', 'world', 'insight', 'economy', 'progression', 'save'].map(f => '../../economy/src/' + f + '.js'), SET = ['content', 'parcels', 'land', 'people', 'auto', 'advice', 'settlements', 'text'].map(f => '../../settlements/src/' + f + '.js'),
  OWN = ['ground', 'route', 'footprints', 'plots', 'place', 'capacity', 'text'].map(f => '../../settlement-world/src/' + f + '.js').concat('../../settlement-world/index.js', '../src/expand.js', '../src/supply.js', '../index.js');
const DRAW = ['scale-spec', 'figure', 'spec', 'process', 'kit', 'common', 'forestry', 'sawmill', 'quarry', 'adapter'];
const EXAMPLES = { alpine: [6, 8, 19], lowland: [2, 5, 18], arid: [2, 5, 9] };
const footprints = () => JSON.parse(show('footprints.json'));
function build() { const dir = S.where().dir, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ef-ew-')), f = path.join(tmp, 'world.html'); execFileSync(process.execPath, [path.join(dir, 'tools/handover/build.js'), '--world', f], { cwd: dir }); const html = fs.readFileSync(f, 'utf8'); fs.rmSync(tmp, { recursive: true }); const START = '</script>\n<script>\n', END = '</body></html>';
  if (html.split(START).length !== 2 || html.split(END).length !== 2) throw new Error('the world page has changed: its start script or its end was not found once');
  const own = [...ECO, ...SET, ...OWN].map(read).join('\n'), art = DRAW.map(n => show('src/' + n + '.js')).join('\n'), data = 'const EXAMPLES = ' + JSON.stringify(EXAMPLES) + ', FOOTPRINTS = ' + JSON.stringify(footprints()) + ';\n', ui = read('ui.js'); if (/<\/script/i.test(own + art + data + ui)) throw new Error('script end inside a source');
  const [a, b] = html.split(START), [c, d] = b.split(END); return a.replace(/<title>[^<]*<\/title>/, '<title>Endless Factory – Erweiterbare Landschaft</title>') + '</script>\n<script>' + own + START + c + '<script>' + art + '</script>' + read('page.html') + '<script>' + data + ui + '</script>' + END + d; }
module.exports = { build, footprints, EXAMPLES, OUT, ART };
if (require.main === module) { const out = build(); if (process.argv[2] === '--check') { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== out) { console.log('preview is not up to date'); process.exit(1); } console.log('preview is up to date'); } else { fs.writeFileSync(OUT, out); console.log(out.length); } }
