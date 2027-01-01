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
const geo = '<script>window.EFMistGeo=' + JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'areas-original.json'), 'utf8'))) + '</script>';
const before = ['scale-spec.js', 'figure.js', 'kit.js'].map(f => read(SRC, f)).concat(['mist.js', 'visibility.js', 'markers.js', 'cells.js', 'demo.js'].map(f => read(__dirname, f)));
before.unshift(geo);
page = page.slice(0, ctl.at) + before.join('\n') + '\n' + page.slice(ctl.at, ctl.end) + '\n' + read(__dirname, 'control.js') + page.slice(ctl.end);
// demo only: the hook for the night accepted with 10F.1
const NIGHT = 'dark: env.dark, shadowA: clamp(sunI * 0.5, 0, 0.42) * clamp(s.el / 0.25, 0.25, 1) };';
if (!page.includes(NIGHT)) throw new Error('night patch point missing');
page = page.replace(NIGHT, NIGHT + ' { const n = env.dark; lightK.amb += 0.2 * n; lightK.ambC = [lightK.ambC[0] * (1 + 0.04 * n), lightK.ambC[1] * (1 + 0.2 * n), lightK.ambC[2] * (1 + 0.3 * n)]; }');
// Demo only: the hooks in the renderer that correct ground mist needs (integration request, see README.md). Each must match once.
const hook = (from, to) => { if (page.split(from).length !== 2) throw new Error('renderer has changed, hook not found once: ' + from); page = page.replace(from, () => to); };
hook('function* standing(c, fc, sn, fs, tint) {', 'root.EFMistScene = { things, site, K, get pen() { return pen; }, within: (v, f) => I.withView(v, f) };\n    function* standing(c, fc, sn, fs, tint) {');
hook('const cc = a.front ? fc : c, seen = onView(a.r);', 'if (a.o && root.EFMistHide && root.EFMistHide(a.o)) continue; const cc = a.front ? fc : c, seen = onView(a.r);');
hook("for (const l of live) { if (l.front !== south || l.o.type === 'birds') continue;", "for (const l of live) { if (l.front !== south || l.o.type === 'birds' || (root.EFMistHide && root.EFMistHide(l.o))) continue;");
hook('for (const e of lamps) { const o = e.o; if (', 'for (const e of lamps) { const o = e.o; if ((root.EFMistHide && root.EFMistHide(o)) || ');
hook('const car = () => { const v = cars[ci++],', 'const car = () => { if (root.EFMistAt && root.EFMistAt(cars[ci].o.x, cars[ci].o.y)) { ci++; return; } const v = cars[ci++],');
// loose stones and bushes on unknown ground are not drawn: they must not hint at what lies there
hook('for (const r of site.rocks) if (inReach(', 'for (const r of site.rocks) if (!(root.EFMistAt && root.EFMistAt(r.x, r.y)) && inReach(');
hook('for (const s of site.shrubs) if (inReach(', 'for (const s of site.shrubs) if (!(root.EFMistAt && root.EFMistAt(s.x, s.y)) && inReach(');
hook('for (const s of site.shrubs) small(s, s.z, 72 * s.r, 100 * s.r, c => {', 'for (const s of site.shrubs) small(s, s.z, 72 * s.r, 100 * s.r, c => { if (root.EFMistAt && root.EFMistAt(s.x, s.y)) return;');
hook('if (R.seasonalBed && Math.abs(q) > 0.3) continue;', 'if ((R.seasonalBed && Math.abs(q) > 0.3) || (root.EFMistAt && root.EFMistAt(x, y))) continue;');
hook('function lakeLive(g) { if (', 'function lakeLive(g) { if ((root.EFMistAt && root.EFMistAt(-5, 20)) || ');
page = page.replace(/<title>[^<]*<\/title>/, '<title>Endless Factory – Bodennebel D</title>');
fs.writeFileSync(path.join(__dirname, 'demo.html'), page);
console.log('demo.html', (page.length / 1048576).toFixed(2), 'MB');
