// The four defects found in the review of 45f68af, measured. node defects.cjs [report.json] [folder with other sources]
// With a second folder the same measurements are made with those sources; so the report shows before and after.
const path = require('path'), dir = process.argv[3] ? path.resolve(process.argv[3]) + '/' : path.join(__dirname, '../src/'), kit = require('./kit.cjs'), E = kit.load(null, dir), t = kit.runner('defects');
const G = require(path.join(__dirname, '../../../../../Development/web/game-core.js')), NOW = 1.8e12, text = G.serialize;
const old = f => { const s = G.newState(NOW); s.money = 5000; for (const m of G.MACHINE_IDS) { s.machines[m].count = 4; s.machines[m].level = 1; } if (f) f(s); return G.deserialize(text(s), NOW); }, join = (s, state) => E.make({ start: 'works', core: E.coreAdapter.make(G, s), now: NOW, state }), bridge = e => { e.state().given.push('rail', 'windmill'); const id = e.run('plan', { type: 'rail_bridge' }).project; e.run('begin', { project: id }); return id; };
// 1. exactly 60 seconds in frames
const secs = {}; for (const hz of [30, 60, 90, 120, 144]) { const e = E.make({ start: 'works' }); for (let i = 0; i < hz * 60; i++) e.advance(1 / hz); const S = e.state(); secs[hz] = Math.round((S.t + (S.ms === undefined ? S.rest : S.ms / 1000)) * 1e6) / 1e6; }
t.ok('1. sixty seconds are sixty seconds at 30, 60, 90, 120 and 144 Hz', Object.values(secs).every(s => Math.abs(s - 60) < 1e-6), secs);
// 2. +60, +30, +60 seconds
const back = e => [60, 30, 60].map(s => e.absence(NOW + s * 1000).counted), credit = { standalone: back(E.make({ start: 'works', now: NOW })), gamecore: back(join(old())) };
t.ok('2. a time that was credited is not credited again after the clock went back', Object.values(credit).every(c => c.join() === '60,0,0'), credit);
// 3. an achievement at 10000 with 9984 earned, while steel goes into a bridge
{ const s = old(s => { s.totalEarned = 9984; s.company.steelMade = 0; }), had = s.company.achievements.slice(), e = join(s); bridge(e); e.advance(1); const got = s.company.achievements.filter(a => !had.includes(a)); t.ok('3. no achievement from money that is not there', s.totalEarned < 10000 && !s.company.achievements.includes('F1'), { totalEarned: s.totalEarned, newAchievements: got }); }
// 4. the same command before and after loading
{ const a = old(), e = join(a), id = bridge(e); e.run('allocate', { res: 'steel', shares: { sell: 100 }, mode: 'manual' }); e.advance(1); const x = E.save.pack(text(a), e.state()), b = G.deserialize(x, NOW), f = join(b, E.save.unpack(x).state), c = { project: id, res: 'steel', n: 1 }, m = a.money, r1 = e.run('contribute', c), r2 = f.run('contribute', c); t.ok('4. a command gives the same answer before and after loading', JSON.stringify(r1) === JSON.stringify(r2) && a.money === b.money && JSON.stringify(e.state()) === JSON.stringify(f.state()), { before: [r1, m, a.money], after: [r2, b.money] }); }
t.end({ sources: process.argv[3] ? 'baseline 45f68af' : 'current' });
