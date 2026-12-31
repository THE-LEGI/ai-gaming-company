// Every check of audit.cjs is shown to fire on a planted fault and to stay silent on a clean little world.
'use strict';
const assert = require('node:assert/strict'), { audit } = require('../audit.cjs');
const clean = () => ({ id: 'test/clean/0', bounds: { x: [-20, 20], y: [-20, 20] }, height: () => 0, surface: -0.16, inWater: (x, y, m) => Math.abs(y - 10) < 1 + (m || 0), trees: [], shrubs: [], rocks: [], fields: [{ x: 4, y: 4, w: 3, d: 2, a: 0 }],
  roads: [{ id: 'main', w: 1, pts: [[-30, 0], [30, 0]] }], objects: [{ type: 'house', x: 0, y: -2.5 }], poles: [[-12, -6], [-4, -6]], own: [] });
const tree = (x, y, h) => ({ x, y, h: h || 1.2, z: 0, kind: 'pine' });
const FAULTS = {
  'tree in field': W => W.trees.push(tree(5.5, 5)), 'bush in field': W => W.shrubs.push(tree(5.5, 5)),
  'tree on road or path': W => W.trees.push(tree(8, 0.1)), 'tree in building': W => W.trees.push(tree(0.3, -2.4)), 'tree in water': W => W.trees.push(tree(8, 10)),
  'rock above ground': W => W.rocks.push({ x: -8, y: 5, z: 0.6, r: 0.2 }), 'rock on road or path': W => W.rocks.push({ x: -8, y: 0, z: 0, r: 0.2 }),
  'building above ground': W => { W.objects[0].z = 0.8; }, 'building on a slope': W => { W.height = x => x * 0.4; },
  'building without road or path': W => W.objects.push({ type: 'house', x: -10, y: -14 }), 'building in field': W => W.objects.push({ type: 'barn', x: 5.5, y: 5 }),
  'way ends nowhere': W => W.roads.push({ id: 'stub', w: 0.5, pts: [[-10, 0], [-10, -12]] }),
  'tree in power line': W => W.trees.push(tree(-8, -6, 2.2)), 'power line over building': W => W.objects.push({ type: 'house', x: -8, y: -6 }),
  'power line near or in the ground': W => { W.height = (x, y) => y < -5 ? 1 : 0; },
  'dry ground below the water level': W => { W.height = (x, y) => y > 14 ? -0.5 : 0; }
};
let n = 0;
assert.deepEqual(audit(clean()).findings, []); n++;
for (const [check, plant] of Object.entries(FAULTS)) { const W = clean(); plant(W); const found = audit(W).findings.map(f => f.check); assert.ok(found.includes(check), check + ' did not fire: ' + found); n++; }
console.log('world-logic-audit check: ' + n + ' passed, 0 failed');
