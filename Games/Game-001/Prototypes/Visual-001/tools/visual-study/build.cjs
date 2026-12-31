// Builds the offline comparison page: the game's world page exactly as tools/handover/build.js makes it, plus the early-industry
// sources and the two study scripts around the page's own controller. Nothing outside this folder is written.
//   node build.cjs  -> visual-study.html
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const HAND = path.join(__dirname, '..', 'handover'), EI = path.join(__dirname, '..', 'early-industry', 'src');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-')), world = path.join(tmp, 'world.html');
cp.execFileSync(process.execPath, [path.join(HAND, 'build.js'), '--world', world]);
let page = fs.readFileSync(world, 'utf8'); fs.rmSync(tmp, { recursive: true, force: true });
const tag = s => '<script>' + s.replace(/<\/script/g, '<\\/script') + '</script>';
const before = ['scale-spec.js', 'figure.js', 'spec.js', 'process.js', 'kit.js', 'common.js', 'forestry.js', 'sawmill.js', 'quarry.js', 'adapter.js'].map(f => fs.readFileSync(path.join(EI, f), 'utf8'))
  .concat(['../../world-logic-audit/rules.js', 'vegetation.js', 'scene.js'].map(f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8')));
const re = /<script>([\s\S]*?)<\/script>/g; let m, ctl = null; while ((m = re.exec(page))) if (/const \$ = id => document\.getElementById\(id\), hash = /.test(m[1])) ctl = { at: m.index, end: m.index + m[0].length };
if (!ctl) throw new Error('world page has changed: page controller not found');
page = page.slice(0, ctl.at) + before.map(tag).join('\n') + '\n' + page.slice(ctl.at, ctl.end) + '\n' + tag(fs.readFileSync(path.join(__dirname, 'src', 'study.js'), 'utf8')) + page.slice(ctl.end);
// The game's country ends at the edges of its normal view. For the wider camera distances this page (only this page) generates the
// same seeded ground further out: more cells of the same rules, nothing inside the old bounds changes.
const BOUNDS = "const bounds = { x: [-34, 52], y: [-36, opt.land ? 58 : 46] };";
if (page.split(BOUNDS).length !== 2) throw new Error('world page has changed: site bounds not found');
page = page.replace(BOUNDS, "const bounds = { x: [-52, 70], y: [-54, opt.land ? 80 : 46] };");
// 10F.1, study page only: a hook for the night light and one for the strength of the lamp halos
for (const [from, to] of [['dark: env.dark, shadowA: clamp(sunI * 0.5, 0, 0.42) * clamp(s.el / 0.25, 0.25, 1) };', ' if (globalThis.VSNight) VSNight(lightK, env);'], ['glows.push([p, r, c, a', ' * (globalThis.VSGlow || 1)']]) {
  if (!page.includes(from)) throw new Error('study patch point missing: ' + from);
  page = page.replace(from, from + to);
}
page = page.replace(/<title>[^<]*<\/title>/, '<title>Endless Factory – Bildstudie 10F-A</title>');
fs.writeFileSync(path.join(__dirname, 'visual-study.html'), page);
console.log('visual-study.html', (page.length / 1048576).toFixed(2), 'MB');
