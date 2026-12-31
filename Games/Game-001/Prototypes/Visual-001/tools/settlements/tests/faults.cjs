// Plants one fault at a time and runs the tests against it. Every fault must be noticed; one that does not fit any more stops the test. node faults.cjs [report.json]
const fs = require('fs'), { spawn } = require('child_process'), path = require('path'), { load, runner } = require('./kit.cjs'), t = runner('faults');
const F = [
  ['a worker is given away twice', 'people', 'staff[j.id]++; left--; more = true;', 'staff[j.id]++; if (staff[j.id] % 2) left--; more = true;'],
  ['fixed places do not count', 'people', "left -= staff[j.id]; }", "}"],
  ['priority is ignored', 'people', 'b.j.priority - a.j.priority || a.i - b.i', 'a.i - b.i'],
  ['newcomers without room', 'people', "else if (room.most < 1) stops.push('homes')", ''],
  ['a household larger than the free places', 'people', 'Math.min(want, room.most, Math.max(0, limit))', 'Math.min(want, Math.max(0, limit))'],
  ['the pause is ignored', 'people', "if (V.paused) stops.push('paused');", ''],
  ['the limit is one too high', 'people', 'V.limit - n, size', 'V.limit + 1 - n, size'],
  ['people arrive without food', 'people', "if (f.feeds < n + Math.max(1, size)) stops.push('food');", ''],
  ['meals cost nothing', 'people', "L.post(S, 'eaten', best.r, 1, 'store:' + best.id, 'out:eaten');", ''],
  ['every meal is eaten twice', 'people', "V.need -= P.portion * C.RESOURCES[best.r].food;", "V.need -= P.portion * C.RESOURCES[best.r].food / 2;"],
  ['hunger grows without end', 'people', 'Math.min(P.hungry, V.hunger + 1)', 'V.hunger + 1'],
  ['hunger grows while away', 'people', 'if (!X.away) V.hunger', 'V.hunger'],
  ['people can live in an unfinished home', 'people', "p.status === 'done' && Land.homes(C, p)", "p.status !== 'gone' && Land.homes(C, p)"],
  ['the expected arrival is wrong', 'people', 'Math.ceil((P.arrive - V.pull) / speed)', 'Math.ceil(P.arrive / speed)'],
  ['workers make no difference', 'settlements', 'return p > 0 ? credit(S, f.id, p) : -1;', 'return 1;'],
  ['no workers, but it works', 'settlements', 'credit(S, f.id, p) : -1;', 'credit(S, f.id, p) : 1;'],
  ['land is free', 'settlements', "if (!X.pay(f.needs.cost)) return no('no_money', { cost: f.needs.cost });", ''],
  ['land is paid again', 'settlements', "if (Land.owned(E, k)) return no('owned');", ''],
  ['paid, but not owned', 'settlements', 'E.region.owned[k] = S.t; X.emit', 'X.emit'],
  ['the way does not matter', 'settlements', "if (!f.access.ok) return no('no_access', { missing: f.access.missing });", ''],
  ['conditions do not matter', 'settlements', "if (!f.needs.ok) return no('not_ready');", ''],
  ['building on land of somebody else', 'settlements', "if (!Land.owned(E, k)) return no('no_land', { plot: k });", ''],
  ['a plot has endless room', 'settlements', "return no('no_area', { plot: k }); return null; }", 'return null; return null; }'],
  ['an occupied home is taken down without a word', 'settlements', "return f >= n ? null : no('occupied'", "return f >= 0 ? null : no('occupied'"],
  ['another country takes the village over', 'settlements', "return no('world_fixed');", 'return null;'],
  ['the bridge is not needed', 'land', '!l.by || Pj.finished(S, l.by)', 'true'],
  ['alternatives need everything', 'land', "ok: !!good, cost", "ok: parts.every(p => p.ok), cost"],
  ['the assistant spends the reserve', 'auto', 'X.money() - E.auto.keep -', 'X.money() -'],
  ['the assistant uses protected land', 'land', '!(auto && E.region.protected.includes(k))', 'true'],
  ['the assistant cannot be stopped', 'auto', '!E.auto.on || S.t', 'S.t'],
  ['the assistant waits for goods nobody sends', 'auto', 'if (wanted && n <', 'if (n <'],
  ['the assistant builds although nobody may come', 'auto', '!V.paused && (V.limit', '(V.limit'],
  ['a save during a demolition is refused', 'economy/save', "(v.mode && v.mode !== 'cancel' ? Math.max(v.work, C.CONFIG.demolishWork) : v.work)", 'v.work'],
  ['an old save gets too few people', 'settlements', 'i < 200 && Pe.workforce(V) < need()', 'i < 0 && Pe.workforce(V) < need()'],
  ['an old program opens the new save', 'economy/save', "if (!Object.prototype.hasOwnProperty.call(known, k) || r.ext[k] > known[k]) return bad('newer', ['needs ' + k + ' ' + r.ext[k]]);", ';'],
  // Alpha 10D.1. The first one is the defect as it was delivered with 10D.
  ['the finished iron mine counts as steel', 'land', "Co.own(E.topics, 'steel') || steelMade(S, core) > 0", "Pj.finished(S, 'iron_mine')", 'corrections'],
  ['given steel counts as made', 'land', "(S.flow['in:made'] || {}).steel || 0", "(S.flow['in:made'] || {}).steel || (S.flow['in:start'] || {}).steel || 0", 'corrections'],
  ['with GameCore nobody looks at its counter', 'settlements', 'core: o.core || null };', 'core: null };', 'corrections'],
  ['heavy carts need no bridge', 'land', 'ok: !h || Pj.finished(S, h.by)', 'ok: true', 'corrections'],
  ['who may walk there may build there', 'land', 'build: { ok: mine,', 'build: { ok: mine || w.ok,', 'corrections'],
  ['the other way is not mentioned', 'land', "around: open ? [] :", 'around: true ? [] :', 'corrections'],
  ['homes before food', 'advice', "e => e.level <= 2 ? e.level :", "e => e.level === 4 ? 0 : e.level <= 2 ? e.level :", 'corrections'],
  ['food under construction is overlooked', 'advice', 'soon = f.makes + v.coming.portions >= f.eats - 1e-9', 'soon = false', 'corrections'],
  ['any food under construction is enough', 'advice', 'soon = f.makes + v.coming.portions >= f.eats - 1e-9', 'soon = v.coming.food', 'corrections'],
  ['homes are recommended although nobody may come', 'advice', "if (short.length && grows) bring(3, 'work');", "if (short.length) bring(3, 'work');", 'corrections'],
  ['a second advice below the first', 'text', "h && h.level < 7 &&", 'false &&', 'corrections'],
  ['the store counts the harvest', 'text', "`Vorrat für ${Math.floor(v.food.lasts / 60)}", "`Vorrat für ${Math.floor(v.food.lasts / 60) + v.food.feeds}", 'corrections']
].map(([name, file, from, to, by]) => ({ name, file, from, to, by }));
for (const f of F) load(f);            // a fault that does not fit throws here
const LIST = F.flatMap(f => [f]), notes = {}; const child = (file, f) => new Promise(done => { let o = ''; const p = spawn(process.execPath, [path.join(__dirname, file + '.cjs')], { env: Object.assign({}, process.env, { EF_FAULT: JSON.stringify(f) }) }); p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { o += d; }); p.on('close', c => done([c, o])); });
const one = async f => { for (const s of f.by ? [f.by] : ['saves', 'village']) { const [c, o] = await child(s, f); if (c) { notes[f.name] = [s, (/FAILED ([^\n]{0,160})/.exec(o) || [0, o.slice(0, 160)])[1]]; return; } } notes[f.name] = null; };
const lane = async () => { while (LIST.length) await one(LIST.shift()); };
Promise.all([lane(), lane(), lane(), lane()]).then(() => { for (const f of F) t.ok('noticed: ' + f.name, !!notes[f.name], notes[f.name]); t.end({ faults: F.length }); });
