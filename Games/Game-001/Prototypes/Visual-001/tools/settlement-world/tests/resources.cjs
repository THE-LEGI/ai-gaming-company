// Deposits from the ground alone, and the forest model. node resources.cjs [report.json]; EF_RFAULT: { file: 'resources' | 'forest', from, to }
const fs = require('fs'), path = require('path'), K = require('./kit.cjs'), base = require('../../economy/tests/kit.cjs');
// node resources.cjs --faults: the checks must notice these
if (process.argv[2] === '--faults') { const list = [['resources', 'field[c] >= LEAST[kind].cell', 'field[c] >= 0'], ['resources', "irrigable: { cost: 120,", "irrigable: { cost: 0,"], ['forest', 'if (s.protected) return', 'if (false) return'], ['forest', 'const HOURS = 72,', 'const HOURS = 7,']];
  const n = list.filter(([file, from, to]) => require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { EF_RFAULT: JSON.stringify({ file, from, to }) }), encoding: 'utf8' }).status !== 0).length; console.log('resources faults: ' + n + '/' + list.length); process.exit(n === list.length ? 0 : 1); }
const FAULT = process.env.EF_RFAULT ? JSON.parse(process.env.EF_RFAULT) : null, t = base.runner('resources');
const load = name => { let s = fs.readFileSync(path.join(__dirname, '../src/' + name + '.js'), 'utf8'); if (FAULT && FAULT.file === name) { if (s.split(FAULT.from).length !== 2) throw new Error('fault does not fit'); s = s.replace(FAULT.from, FAULT.to); } const m = { exports: {} }; new Function('module', 'require', s)(m, n => require(path.join(__dirname, '../src', n))); return m.exports; };
const R = load('resources'), F = load('forest'), Gr = require('../src/ground.js'), H = 3600;
const eq = (a, b) => ({ ok: JSON.stringify(a) === JSON.stringify(b), detail: JSON.stringify(a) + ' / ' + JSON.stringify(b) });
const X = K.load().X, ground = (b, s) => { const c = K.country(b, s); return X.open({ site: c.site, record: c.record, areas: K.areas(), catalog: K.game().Catalog }).ground; };
const G = [['alpine', 1], ['lowland', 1], ['arid', 3]].map(([b, s]) => ({ b, g: ground(b, s) })), all = G.map(x => R.find(x.g)), list = r => r.deposits.map(d => [d.id, d.method, d.amount]);
t.test('the same country gives the same deposits, with ids that are unique', () => eq(G.map((x, i) => [JSON.stringify(list(R.find(x.g))) === JSON.stringify(list(all[i])), new Set(all[i].deposits.map(d => d.id)).size === all[i].deposits.length]), G.map(() => [true, true])));
t.test('no building, no plot, no catalogue is asked: the ground alone', () => eq(R.find.length, 1));
t.test('woodland only where trees stand, rock only where the ground is stony', () => ({ ok: all.every((r, i) => r.deposits.every(d => d.method !== 'forestry' && d.method !== 'quarry' || d.cells.every(c => (d.method === 'forestry' ? r.trees[c] : r.rock[c]) > 0))) }));
t.test('dry country without standing water has nothing to irrigate from', () => eq(all[2].deposits.filter(d => d.method === 'irrigated_forest' || d.method === 'forestry').length, 0));
t.test('stone below ground is in every country, unseen, and has to be dug', () => eq(all.map(r => { const p = r.deposits.filter(d => d.method === 'pit'); return [p.length > 0, p.every(d => !d.exposed && d.develop > 0 && d.seconds > 0)]; }), all.map(() => [true, true])));
t.test('below-ground stone lies on dry flat ground', () => ({ ok: G.every((x, i) => all[i].deposits.filter(d => d.method === 'pit').every(d => [...x.g.wet.keys()].every(k => !x.g.wet[k] || !d.cells.includes(all[i].of(k))))) }));
t.test('preparing is never free, and irrigating takes the 72 hours of a forest', () => eq([R.DEVELOP.underground.cost > 0, R.DEVELOP.irrigable.cost > 0, R.DEVELOP.irrigable.seconds / H], [true, true, F.HOURS]));
// ---- forest
const s = F.stand({ id: 'f', capacity: 100, young: 100, at: 0 });
t.test('planted today: young for 72 hours, then timber', () => eq([F.state(s, 71 * H), F.state(s, 72 * H).mature], [{ mature: 0, young: 100, cut: 0, density: 1 }, 100]));
t.test('poorer ground takes longer', () => eq([F.state(F.stand({ capacity: 10, young: 10, suitability: 0.5 }), 72 * H).mature, F.state(F.stand({ capacity: 10, young: 10, suitability: 0.5 }), 144 * H).mature], [0, 10]));
t.test('a managed stand is planted again as it is cut', () => { const h = F.harvest(F.stand({ capacity: 50, mature: 50 }), 30, 0); return eq([h.taken, F.state(h.stand, 1), F.state(h.stand, 72 * H).mature], [30, { mature: 20, young: 30, cut: 0, density: 1 }, 50]); });
t.test('an unmanaged patch lies bare first and then seeds itself', () => { const h = F.harvest(F.stand({ capacity: 50, mature: 50, managed: false }), 50, 0).stand; return eq([F.state(h, H).cut, F.state(h, 49 * H).young, F.state(h, 119 * H).mature, F.state(h, 120 * H).mature], [50, 50, 0, 50]); });
t.test('a protected stand is never cut, and nobody cuts more than is mature', () => eq([F.harvest(F.stand({ capacity: 9, mature: 9, protected: true }), 9, 0).taken, F.harvest(F.stand({ capacity: 9, mature: 4 }), 9, 0).taken], [0, 4]));
t.test('looking often or once gives the same, and a saved stand is the same stand', () => { let a = F.stand({ capacity: 80, mature: 80 }); a = F.harvest(a, 25, 10).stand; a = F.harvest(a, 25, 10).stand; const b = JSON.parse(JSON.stringify(a)); for (let h = 0; h < 200; h++) F.state(a, h * H); return eq([F.state(a, 200 * H), a.cohorts.length], [F.state(b, 200 * H), 2]); });
t.end({});
