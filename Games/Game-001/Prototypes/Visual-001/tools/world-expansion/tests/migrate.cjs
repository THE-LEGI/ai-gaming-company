// A save of buildings placed with the provisional footprints, brought to the real ones. node migrate.cjs [report.json]
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '..') + '/', K = require('../../settlement-world/tests/kit.cjs'), B = require('../preview/build.cjs'), M = require('../../settlement-world/src/migrate.js');
const t = K.runner ? K.runner('migration') : require('../../economy/tests/kit.cjs').runner('migration');
const X = K.load().X, catalog = K.game().Catalog, FP = B.footprints();
const c = K.country('original', 0), open = footprints => X.open({ site: c.site, record: c.record, areas: K.areas(), catalog, footprints });
const old = open(undefined), now = open(FP);
// the old game: every plot filled with what the provisional sizes allowed
let n = 0; for (const p of old.plots.plots ? old.plots.plots : old.plots) { if (!p.number || p.state === 'existing') continue; for (const s of old.place.spots(p.id, undefined, { most: 3 })) { const q = old.place.add('b' + n, s.type, s.at[0], s.at[1], { axis: s.axis }); if (q.valid) n++; } }
const saved = old.place.save(), text = JSON.stringify(saved);
const store = init => { const m = new Map(init ? [['place', init]] : []); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, v); } }; };
const before = JSON.stringify(now.place.save()), a = M.propose(now.place, saved), b = M.propose(now.place, saved);
t.ok('the old game has buildings', saved.row.length >= 5, saved.row.length + ' buildings');
t.ok('the new rules refuse the old save as a whole', !now.place.load(saved).ok && JSON.stringify(now.place.save()) === before);
t.ok('every building has a verdict, none is left out', a.ok && a.buildings.map(r => r.id).join() === saved.row.map(r => r.id).join(), a.keeps + ' keep, ' + a.moves + ' move, ' + a.unresolved + ' unresolved');
t.ok('a proposal changes nothing and is the same each time', JSON.stringify(now.place.save()) === before && JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(saved) === text);
t.ok('what keeps its place really stands there', a.buildings.filter(r => r.verdict === 'keeps' && r.type).every(r => a.data.row.find(q => q.id === r.id).at.join() === r.at.join()));
const full = a.complete ? a : Object.assign({}, a, { data: a.data });
const s1 = store(text); t.ok('nothing is written without a yes', M.apply(s1, 'place', now.place, a, false).reason === 'not_approved' && s1.m.size === 1);
const incomplete = Object.assign({}, a, { complete: false }); t.ok('an incomplete proposal is not written', M.apply(s1, 'place', now.place, incomplete, true).reason === 'not_complete' && s1.m.get('place') === text && s1.m.size === 1);
// only the buildings that have a place: what a player could approve after taking the others down himself
const reduced = Object.assign({}, saved, { row: saved.row.filter(r => a.buildings.find(q => q.id === r.id).verdict !== 'unresolved') }), r2 = M.propose(now.place, reduced);
const s2 = store(JSON.stringify(reduced)), done = r2.complete ? M.apply(s2, 'place', now.place, r2, true) : { ok: false, reason: 'still unresolved' };
t.ok('a complete proposal is written, the original kept', done.ok && s2.m.get('place.before-migration') === JSON.stringify(reduced) && now.place.load(JSON.parse(s2.m.get('place'))).ok, done.reason || (r2.keeps + ' keep, ' + r2.moves + ' move'));
for (const id of now.place.save().row.map(r => r.id).reverse()) now.place.remove(id);
const s3 = store(JSON.stringify(reduced)); s3.setItem = (k, v) => { if (k === 'place') throw new Error('full'); s3.m.set(k, v); };
t.ok('a write that fails leaves the old save where it was', M.apply(s3, 'place', now.place, r2, true).ok === false && s3.m.get('place') === JSON.stringify(reduced));
const s4 = store(text); t.ok('a proposal for another state of the save is not written', M.apply(s4, 'place', now.place, r2, true).reason === (r2.data.row.length === saved.row.length ? undefined : 'save_changed') && s4.m.get('place') === text);
t.end({ old: saved.row.length, keeps: a.keeps, moves: a.moves, unresolved: a.unresolved, buildings: a.buildings });
