// Plants one fault after another and looks whether world.cjs or a few countries notice it. node faults.cjs [report.json]
'use strict';
const path = require('path'), { execFile } = require('child_process'), t = require('../../economy/tests/kit.cjs').runner('faults'), F = (file, name, from, to) => ({ file, name, from, to });
const ONLY = process.env.ONLY, LIST = [
  F('src/ground', 'river forgotten', 'if (wetAt(x, y, 0)) wet[k] = 1; if (wetAt(x, y, G)) {', 'if (false) wet[k] = 1; if (false) {'),
  F('src/ground', 'works not protected', 'if (near(p, x, y, G + 0.1)) code[k] = IS.WORKS;', ''),
  F('src/ground', 'lane of the carriers not protected', 'if (site.inTruckSweep(x, y, G) || site.inCraneZone(x, y)) code[k] = IS.WORKS;', ''),
  F('src/ground', 'roads not protected', '(k, x, y) => { put(k, IS.ROAD); if (r.id', '(k, x, y) => { if (r.id'),
  F('src/ground', 'walls can be walked through', '=> { solid[k] = x', '=> { if (0) solid[k] = x'),
  F('src/route', 'carts drive through walls', 'g.solid[k] && (!g.way[k]', 'false && (!g.way[k]'),
  F('src/route', 'water costs nothing and no bridge', 'if (g.wet[k]) return', 'if (false) return'),
  F('src/route', 'carts cross the yard on foot paths', 'c === IS.WORKS && g.way[k] < r.way', 'c === IS.WORKS && !g.way[k]'),
  F('src/place', 'floor not measured', 'low && hi - lo > Gr.FLOOR', 'low && hi - lo > 99'),
  F('src/place', 'buildings in one another', "if (over(s.box, b.shape.box, GAP)) bad('occupied', { id });", ''),
  F('src/place', 'save of another country taken', "if (d.world !== g.world) return { ok: false, reason: 'other_world' };", ''),
  F('src/place', 'owner not asked', "bad('not_owned')", 'void 0'),
  F('src/place', 'no snapping', 'const X = snap(x), Y = snap(y)', 'const X = x, Y = y'),
  F('src/place', 'machines may be hidden', "bad('hides_works', { at: [r2(px), r2(py)] })", 'void 0'),
  F('src/plots', 'missing land without a reason', "instead: outside(g)", "instead: null"),
  F('index', 'owner of another country joined', 'if (w && w !== g.world)', 'if (false)'),
  F('index', 'main works left out', 'return kept[p.id] = lack ?', 'return kept[p.id] = false ?')
].filter(f => !ONLY || f.name.includes(ONLY));
const S = f => path.join(__dirname, f), run = (f, fault, env) => new Promise(ok => execFile(process.execPath, [S(f)], { env: Object.assign({}, process.env, { EF_FAULT: JSON.stringify(fault) }, env), maxBuffer: 1e8 }, (e, o, x) => ok({ noticed: !!e, by: ((o + x).match(/FAILED ([^\n]{0,140})/) || (x.match(/\n(\w*Error[^\n]{0,140})/)) || [])[1] || null })));
(async () => { const q = LIST.map((f, i) => [f, i]), found = []; const lane = async () => { while (q.length) { const [f, i] = q.shift(); let r = await run('world.cjs', f); if (!r.noticed) { r = await run('countries.cjs', f, { COUNT: '3', ONE: '1' }); } found[i] = Object.assign({ file: f.file, name: f.name }, r); } }; await Promise.all([lane(), lane(), lane(), lane()]); for (const r of found) t.ok(`${r.file}: ${r.name}`, r.noticed && !!r.by && !/fault does not fit/.test(r.by), r.by); t.end(); })();
