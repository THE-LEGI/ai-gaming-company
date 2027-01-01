// node build.cjs -> demo.html (offline): the game's world page as tools/handover/build.js makes it, plus this overlay.
// Nothing outside this folder is written.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const SRC = path.join(__dirname, '..', 'early-industry', 'src'), HAND = path.join(__dirname, '..', 'handover');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fog-')), world = path.join(tmp, 'world.html');
cp.execFileSync(process.execPath, [path.join(HAND, 'build.js'), '--world', world]);
let page = fs.readFileSync(world, 'utf8'); fs.rmSync(tmp, { recursive: true, force: true });
const read = (d, f) => '<script>' + fs.readFileSync(path.join(d, f), 'utf8').replace(/<\/script/g, '<\\/script') + '</script>';
const re = /<script>([\s\S]*?)<\/script>/g; let m, ctl = null; while ((m = re.exec(page))) if (/const \$ = id => document\.getElementById\(id\), hash = /.test(m[1])) ctl = { at: m.index, end: m.index + m[0].length };
if (!ctl) throw new Error('world page has changed: page controller not found');
const before = ['scale-spec.js', 'figure.js', 'kit.js'].map(f => read(SRC, f)).concat(['fog.js', 'markers.js', 'demo.js'].map(f => read(__dirname, f)));
page = page.slice(0, ctl.at) + before.join('\n') + '\n' + page.slice(ctl.at, ctl.end) + '\n' + read(__dirname, 'control.js') + page.slice(ctl.end);
// demo only: the hook for the night accepted with 10F.1
const NIGHT = 'dark: env.dark, shadowA: clamp(sunI * 0.5, 0, 0.42) * clamp(s.el / 0.25, 0.25, 1) };';
if (!page.includes(NIGHT)) throw new Error('night patch point missing');
page = page.replace(NIGHT, NIGHT + ' { const n = env.dark; lightK.amb += 0.2 * n; lightK.ambC = [lightK.ambC[0] * (1 + 0.04 * n), lightK.ambC[1] * (1 + 0.2 * n), lightK.ambC[2] * (1 + 0.3 * n)]; }');
page = page.replace(/<title>[^<]*<\/title>/, '<title>Endless Factory – Erkundungsnebel 11C</title>');
fs.writeFileSync(path.join(__dirname, 'demo.html'), page);
console.log('demo.html', (page.length / 1048576).toFixed(2), 'MB');
