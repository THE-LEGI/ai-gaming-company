// Planted mistakes: check.cjs on the original country (and, for some, one seed per biome) has to fail with each of them. node faults.cjs [report.json]
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const F = (name, file, from, to, seeds) => ({ name, file, from, to, seeds: seeds || 0 });
const list = [
  F('the old country is not kept', '../src/expand', 'const height = (x, y) => inCore(x, y) ? site.height(x, y) : outer(x, y);', 'const height = (x, y) => outer(x, y) + 0.01;'),
  F('a step at the border', '../src/expand', 'return edge + (h - edge) * sm(d / 4); };', 'return edge + (h - edge) * sm(d / 4) + (d > 0 ? 0.5 : 0); };'),
  F('new scenery inside the centre', '../src/expand', ['if (inCore(cx, cy)) continue;', 'if (inCore(x, y) || closed(x, y)) continue;'], ['', 'if (closed(x, y)) continue;']),
  F('the frame is not twice as large', '../src/expand', 'const factor = o.factor || 2,', 'const factor = o.factor || 1.8,'),
  F('the river jumps beyond the centre', '../src/expand', 'x < lo ? R0.c(lo) + wander(x, lo)', 'x < lo ? R0.c(lo) + wander(x, lo) + 2', 1),
  F('chunks depend on the order', '../src/expand', 'out[n].push(Object.assign({}, t, { x, y, z: outer(x, y) }))', 'out[n].push(Object.assign({}, t, { x: x + cache.size / 1000, y, z: outer(x, y) }))'),
  F('old plots are not kept', '../../settlement-world/index', 'const have = kept.concat(first.plots),', 'const have = kept.map(p => Object.assign(p, { number: p.number + 40 })).concat(first.plots),'),
  F('a missing good is not named', '../src/supply', "offers.push({ good: goods[g].source === 'none' ? 'sawn_wood' : g,", "offers.push({ good: 'x',", 1),
  F('lanes are not kept free', 'src/place', "if (lane.has(k)) bad('lane_blocked', { id: lane.get(k), at: [mx, my] });", '', 1),
  F('drawings are shrunk', 'src/footprints', 'box: [f.w, f.d, b.height]', 'box: [f.w - 1, f.d - 1, b.height]')
];
// the kit loads settlement-world by these names
const results = list.map(f => { const file = f.file.replace('../../settlement-world/index', 'index'); const r = spawnSync(process.execPath, [path.join(__dirname, 'check.cjs'), '--seeds', String(f.seeds)], { env: Object.assign({}, process.env, { EW_FAULT: JSON.stringify(Object.assign({}, f, { file })) }), encoding: 'utf8', timeout: 600000 }); const fit = !/fault does not fit|fault without file/.test(r.stderr + r.stdout), caught = fit && r.status !== 0; console.log((caught ? 'caught ' : fit ? 'NOT CAUGHT ' : 'DOES NOT FIT ') + f.name); return { name: f.name, caught }; });
const n = results.filter(r => r.caught).length; if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ pass: n, total: results.length, results }, null, 1)); console.log('faults: ' + n + '/' + results.length); process.exit(n === results.length ? 0 : 1);
