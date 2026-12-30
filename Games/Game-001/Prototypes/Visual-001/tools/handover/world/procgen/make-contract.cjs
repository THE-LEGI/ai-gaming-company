// Reads the protected geometry of the works out of the existing modules and writes it into factory-contract.js as plain numbers.
//   node make-contract.cjs            compare the frozen contract with the modules as they are now (exit 1 on a difference)
//   node make-contract.cjs --write    write factory-contract.js anew. Only together with a new contract id: another contract means other worlds.
// The contract is frozen on purpose. If it were read from the live design at every start, a later change of a machine would silently move
// every player's river. All five building stages have the same footprints today; that is checked here too.
'use strict';
const fs = require('node:fs'), path = require('node:path'), HO = path.join(__dirname, '..', '..');
const SIM = (globalThis.EFLoadBay = require(HO + '/mech/loadbay.js'), require(HO + '/mech/sim.js')), SITE = require(HO + '/world/site.js'), LAND = require(HO + '/world/land.js');
const r3 = v => Math.round(v * 1000) / 1000 + 0, P = p => p.map(r3), rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(P);
function extract(stage) {
  const D = SIM.create({ stages: [stage, stage, stage], speed: 1, trucks: true, ore: true, seed: 7 }).D, s = SITE.create(D, { biome: 'alpine', seed: 1000, land: true }), T = D.truck, R = LAND.RECT, Rw = D.depot.runway, road = id => s.roads.find(r => r.id === id);
  const bay = road('bay').pts, x0 = T.lay[0] - T.blend, x1 = T.lay[1] + T.blend, main = road('main');
  // everything solid must lie inside a protected area, otherwise the contract is not complete
  const solids = s.solids().map(q => ({ id: q[0], box: q.slice(1).map(r3) }));
  return {
    id: 'alpha07', version: 1,
    bounds: { x: s.bounds.x, y: s.bounds.y, rect: [R.x0, R.y0, R.x1, R.y1].map(r3), pxPerTile: 60, pxPerLevel: r3(60 * Math.sqrt(1.5)) },
    factory: {
      areas: [{ id: 'yard', kind: 'works', margin: 0.6, poly: s.yard.map(P) }, { id: 'crane', kind: 'works', margin: 0.3, poly: rect(Rw.x[0] - 0.2, Rw.y[0], Rw.x[1] + 0.2, Rw.y[1] + 0.1) },
        { id: 'bay', kind: 'traffic', margin: 0.3, poly: rect(x0, T.y - 0.9, x1, T.mainY - 0.5) }, { id: 'hold', kind: 'traffic', margin: 0.2, poly: rect(-9.4, T.mainY + 0.7, -2.6, T.mainY + 1.25) }],
      view: s.keepVisible.map(p => p.map(P)),
      roads: [{ id: 'main', kind: 'asphalt', w: main.w, pts: main.pts.map(P) }, { id: 'bay', kind: 'concrete', w: road('bay').w, pts: bay.map(P) }, { id: 'service', kind: 'gravel', w: road('service').w, pts: road('service').pts.map(P) }],
      props: s.posts().filter(p => p[0] !== 'power pole' && p[0] !== 'lamp').concat(s.posts().filter(p => p[0] === 'lamp' && p[1] < 20)).map(p => ({ id: p[0].replace(' ', '-'), x: r3(p[1]), y: r3(p[2]) })),
      poles: s.props.powerPoles.map((p, i) => ({ id: 'pole-' + i, x: r3(p[0]), y: r3(p[1]), fixed: p[0] > -4 && p[0] < 20 })), solids },
    connections: [
      { id: 'main-west', kind: 'road', road: 'main', x: main.pts[0][0], y: r3(T.mainY), open: false }, { id: 'main-east', kind: 'road', road: 'main', x: main.pts[1][0], y: r3(T.mainY), open: false },
      { id: 'bay-in', kind: 'truck', road: 'bay', x: r3(x0), y: r3(T.lane(x0)), open: false }, { id: 'truck-stop', kind: 'truck', road: 'bay', x: r3(T.stopX), y: r3(T.y), open: false }, { id: 'bay-out', kind: 'truck', road: 'bay', x: r3(x1), y: r3(T.lane(x1)), open: false },
      { id: 'service', kind: 'road', road: 'service', x: r3(road('service').pts[0][0]), y: r3(road('service').pts[0][1]), open: false },
      // open: the generator has to continue from here
      { id: 'branch', kind: 'road', road: 'branch', x: r3(road('branch').pts[0][0]), y: r3(road('branch').pts[0][1]), dir: [0, -1], w: road('branch').w, open: true }, { id: 'culvert', kind: 'drain', x: r3(s.drain.culvert[0][0]), y: r3(s.drain.culvert[0][1]), dir: [0, -1], open: true }] };
}
function source(c) { return `// The protected geometry of the works as the generator needs it (ALPHA 08B). Written by make-contract.cjs from mech/design.js, world/site.js and
// world/land.js of commit bf36916; do not edit by hand. Frozen: see make-contract.cjs for the reason. Units: tiles; rect in design pixels.
'use strict';
(function (root) {
  const ALPHA07 = ${JSON.stringify(c)};
  const copy = () => JSON.parse(JSON.stringify(ALPHA07));
  // a complete configuration for EFProcGen.generate: config({ biome: 'arid', seed: 5 }) or config({ biome: 'arid', location: { lat: 31, lon: -110.5 } })
  const config = o => { const c = copy(); return Object.assign({ schema: 1, generator: 1, biome: 'alpine', bounds: c.bounds, factory: Object.assign({ id: c.id + '/' + c.version }, c.factory), connections: c.connections }, o); };
  const api = { ALPHA07, copy, config };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFProcGenFactory = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
`; }
module.exports = { extract };
if (require.main === module) {
  const all = [0, 1, 2, 3, 4].map(extract), text = JSON.stringify(all[2]);
  all.forEach((c, k) => { if (JSON.stringify(c) !== text) { console.error('stage ' + k + ' has another protected geometry than stage 2'); process.exit(1); } });
  const file = path.join(__dirname, 'factory-contract.js');
  if (process.argv[2] === '--write') { fs.writeFileSync(file, source(all[2])); console.log('written: ' + text.length + ' bytes, the same at all five stages'); }
  else { const same = fs.existsSync(file) && JSON.stringify(require(file).ALPHA07) === text; console.log(same ? 'the frozen contract equals the modules at all five stages' : 'DIFFERENT: the modules have changed since the contract was frozen'); process.exit(same ? 0 : 1); }
}
