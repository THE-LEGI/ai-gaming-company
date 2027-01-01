// node demo/build.cjs -> demo/demo.html (offline): the game's world page as tools/handover/build.js makes it, plus these sources.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ART = path.join(__dirname, '..'), EI = path.join(ART, '..', 'early-industry', 'src'), HAND = path.join(ART, '..', 'handover');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vl-')), world = path.join(tmp, 'world.html');
cp.execFileSync(process.execPath, [path.join(HAND, 'build.js'), '--world', world]);
let page = fs.readFileSync(world, 'utf8'); fs.rmSync(tmp, { recursive: true, force: true });
const read = f => '<script>' + fs.readFileSync(f, 'utf8').replace(/<\/script/g, '<\\/script') + '</script>';
const re = /<script>([\s\S]*?)<\/script>/g; let m, ctl = null; while ((m = re.exec(page))) if (/const \$ = id => document\.getElementById\(id\), hash = /.test(m[1])) ctl = { at: m.index, end: m.index + m[0].length };
if (!ctl) throw new Error('world page has changed: page controller not found');
const SRC = ['kit.js', 'village.js', 'residential.js', 'food.js', 'infra.js'].map(f => path.join(ART, 'src', f)).filter(f => fs.existsSync(f));
const real = '<script>window.VillageReal=' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(ART, 'REAL_PLACEMENT.json'), 'utf8')).original.map(q => ({ type: q.type, x: q.x, y: q.y, axis: q.axis }))) + '</script>';
const before = [path.join(EI, 'scale-spec.js'), path.join(EI, 'figure.js'), path.join(EI, 'kit.js'), ...SRC, path.join(__dirname, 'plan.js'), path.join(__dirname, 'scene.js')].map(read); before.unshift(real);
page = page.slice(0, ctl.at) + before.join('\n') + '\n' + page.slice(ctl.at, ctl.end) + '\n' + read(path.join(__dirname, 'control.js')) + page.slice(ctl.end);
page = page.replace(/<title>[^<]*<\/title>/, '<title>Endless Factory – Dorfgebäude 11H</title>');
fs.writeFileSync(path.join(__dirname, 'demo.html'), page);
console.log('demo.html', (page.length / 1048576).toFixed(2), 'MB');
