// The way from nothing to steel, played by reference players. Target of the brief: 15 to 25 minutes. node reference.cjs [report.json]
const { load, runner } = require('./kit.cjs'), { PLAYERS, play } = require('./player.cjs'), E = load(), t = runner('reference'), out = {}, min = s => s === null ? null : Math.round(s / 6) / 10;
for (const k in PLAYERS) { const e = E.make({}), r = play(E, e, PLAYERS[k], 7200, e => { const a = e.audit(); if (a.length) throw new Error(a[0]); }); out[k] = { steel: min(r.steel), steps: Object.fromEntries(Object.entries(r.at).map(([a, b]) => [a, min(b)])), waits: Object.fromEntries(Object.entries(r.waits).map(([a, b]) => [a, min(b)])) }; console.log(k, JSON.stringify(out[k])); }
for (const k of ['ruhig', 'normal']) t.ok('steel within 15 to 25 minutes: ' + k, out[k].steel >= 15 && out[k].steel <= 25, out[k].steel);
t.ok('no player needs more than 35 minutes, the slowest one included', Object.values(out).every(o => o.steel !== null && o.steel <= 35), Object.values(out).map(o => o.steel));
t.ok('no step takes longer than 7 minutes for the normal player', (() => { const v = [0.75, ...Object.values(out.normal.steps)]; return v.every((x, i) => !i || x - v[i - 1] <= 7); })(), out.normal.steps);
t.ok('nobody who never touches the shares is left without money for a step for more than 3 minutes', Object.values(out).every(o => (o.waits.money || 0) <= 3), Object.values(out).map(o => o.waits.money || 0));
{ const e = E.make({}); play(E, e, PLAYERS.normal, 7200); e.advance(1800); const m = e.view().money; t.ok('after steel the money grows without any action', m > 1000, m); }
t.end({ players: out });
