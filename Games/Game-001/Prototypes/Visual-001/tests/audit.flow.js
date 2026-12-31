// TASK-003a audit of the material flow outside the mine, measured by stepping the simulation: node tests/audit.flow.js [--json out.json]
// Independent of the monitors in tools/handover/mech/monitor.js: everything here is computed from item positions and the design numbers.
// Confirmed conflicts that are not fixed are measured and listed as OPEN with a ceiling at the measured value (they may not grow); they are not counted as passed.
'use strict';
const fs = require('fs'), path = require('path');
const M = path.join(__dirname, '..', 'tools', 'handover', 'mech'), Sim = require(M + '/sim.js'), DS = require(M + '/design.js');
// the mine up to the hand-over to the conveyor is audited in tests/mine.check.js
const MINE = /^(hopM|tub|face|cage|car)/, HZ = 120, res = [], open_ = [], t00 = Date.now();
const ok = (name, pass, detail) => { res.push({ name, pass: !!pass, detail: detail || '' }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (detail ? '  [' + detail + ']' : '')); };
const stillOpen = (what, measured, ceiling, reason) => { open_.push({ what, measured, ceiling, reason }); if (measured > ceiling + 1e-9) ok('open item did not grow: ' + what, false, measured.toFixed(4) + ' > ' + ceiling); };
// corners of the ingot cross-section in the plane of the slide (y, z); the casting face is the narrow one
const corners = (it, I) => { const c = Math.cos(it.ang || 0), s = Math.sin(it.ang || 0), out = []; for (const dz of [-I.h / 2, I.h / 2]) for (const dy of [-1, 1]) { const ly = dy * I.ly / 2 * (dz > 0 ? 1 : 0.86); out.push([it.p[1] + ly * c + dz * s, it.p[2] - ly * s + dz * c]); } return out; };
function flow(st, sp, seconds, faults) {
  const S = Sim.create({ stages: [st, st, st], speed: sp, seed: 7, faults: faults || {} }), D = S.D, I = D.ING, segs = D.planes.D.segs, sl = segs[0], o = { mid: 0, any: 0, orePair: {}, ingPair: 0, step: 0, ids: new Set(), lost: 0, wall: 0 };
  const prev = new Map(); let lastIds = new Set();
  for (let k = 0; k < seconds * HZ; k++) { S.step(); const ore = [], ing = []; const ids = new Set();
    for (const it of S.items) { ids.add(it.id); const q = prev.get(it.id); if (q) o.step = Math.max(o.step, Math.hypot(it.p[0] - q[0], it.p[1] - q[1], it.p[2] - q[2])); prev.set(it.id, [it.p[0], it.p[1], it.p[2]]); (it.kind === 'ore' ? ore : ing).push(it);
      if (it.kind === 'ingot' && it.owner === 'flight') for (const c of corners(it, I)) for (const sg of segs.slice(0, 2)) { if (c[0] < sg[0] || c[0] > sg[2]) continue; const zl = sg[1] + (sg[3] - sg[1]) * (c[0] - sg[0]) / (sg[2] - sg[0]), pen = (zl - c[1]) * (sg[2] - sg[0]) / Math.hypot(sg[2] - sg[0], sg[3] - sg[1]); o.any = Math.max(o.any, pen); if (sg === sl && it.p[1] > sl[0] + 0.22 && it.p[1] < sl[2] - 0.13) o.mid = Math.max(o.mid, pen); } }
    { const h = D.hopF, t = (h.h1 - h.h0) / (h.z1 - h.z0), c = 1 / Math.hypot(1, t); for (const a of ore) if (a.owner === 'hopF') for (const q of [0, 1]) o.wall = Math.max(o.wall, a.r - (h.h0 + t * (a.p[2] - h.z0) - Math.abs(a.p[q] - h.c[q])) * c); }
    if (k % 4 === 0) { for (let i = 0; i < ore.length; i++) for (let j = i + 1; j < ore.length; j++) { const a = ore[i], b = ore[j]; if (MINE.test(a.owner) || MINE.test(b.owner) || a.p[0] < D.belt.x0 || b.p[0] < D.belt.x0) continue; const d = a.r + b.r - Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]); if (d > 0.002) { const key = [a.owner, b.owner].sort().join(' x '); o.orePair[key] = Math.max(o.orePair[key] || 0, d); } }
      for (let i = 0; i < ing.length; i++) for (let j = i + 1; j < ing.length; j++) { const a = ing[i], b = ing[j]; if (a.owner === 'mould' || b.owner === 'mould') continue; const d = Math.min(I.lx - Math.abs(a.p[0] - b.p[0]), I.ly - Math.abs(a.p[1] - b.p[1]), I.h - Math.abs(a.p[2] - b.p[2])); if (d > o.ingPair) o.ingPair = d; } }
    lastIds = ids; }
  o.S = S; return o; }
// ---- 1 ingots on the slide plate
for (const [st, sp] of [[0, 3], [2, 1], [4, 2]]) { const r = flow(st, sp, 600), T = 'stage ' + (st + 1) + ', speed ' + sp + ': ';
  ok(T + 'an ingot sliding down the plate lies on it (deepest corner inside the plate, away from landing and knee)', r.mid <= 0.004, r.mid.toFixed(4) + ' tiles');
  ok(T + 'ingots outside the moulds never overlap each other', r.ingPair <= 0.002, r.ingPair.toFixed(4) + ' tiles');
  ok(T + 'production runs (cast, sold, nothing spilled)', r.S.cast > 10 && r.S.sold >= 8 && r.S.spilled === 0, 'cast ' + r.S.cast + ', sold ' + r.S.sold + ', spilled ' + r.S.spilled);
  const belt = Object.entries(r.orePair);
  ok(T + 'ore on the conveyor, falling, in the charging hopper, in the boot and in the buckets does not overlap (limit 0.002)', belt.length === 0, belt.map(e => e[0] + ' ' + e[1].toFixed(3)).join('; '));
  ok(T + 'no lump enters the sloping walls of the charging hopper, at rest or moving', r.wall < 1e-4, r.wall.toExponential(1) + ' tiles');
  // ALPHA 09A: this was an open item (K-052, measured 0.029, ceiling 0.031) while the collision proxy of an ingot was its centre; now its four corners are, and the check is closed
  ok(T + 'no corner of an ingot in slide plate or table at any moment, landing and knee included', r.any <= 0.004, r.any.toFixed(4) + ' tiles'); }
{ const r = flow(2, 1, 200, { centreContact: true }); ok('negative control: the round proxy at the centre of the ingot (before ALPHA 09A) is caught', r.any > 0.02, r.any.toFixed(4) + ' tiles'); }
// (at speed 3 since ALPHA 09A: at speed 1 the feed gate now empties the hopper faster than the lumps come in, so that no two of them meet there)
{ const r = flow(2, 3, 200, { hopperSprings: true }), w = Math.max(0, ...Object.entries(r.orePair).filter(e => /hopF/.test(e[0])).map(e => e[1])); ok('negative control: a charging hopper with springs only, without contacts, is caught', w > 0.02 && r.wall > 0.02, 'lump in lump ' + w.toFixed(4) + ', lump in wall ' + r.wall.toFixed(4) + ' tiles'); }
{ const r = flow(2, 1, 200, { levelSlide: true }); ok('negative control: an ingot sliding level through the inclined plate is caught', r.mid > 0.03, r.mid.toFixed(4) + ' tiles'); }
// ---- 2 what the way of an ingot to the table changes and what it does not. Up to ALPHA 08C this part asked that the slope of a sliding ingot changes no position at all, because the slope was
// put on top of a round proxy. Since ALPHA 09A the ingot is a turning body, its slope and its place belong together, and the old ways (levelSlide, centreContact) take another path on the plate.
// What must still be equal is everything before the ingot leaves the mould chain: the same items, owners and positions; and afterwards the number of ingots cast and handed over.
{ const mk = f => Sim.create({ stages: [2, 2, 2], speed: 1, seed: 7, faults: f }), a = mk({}), b = mk({ centreContact: true }); let diff = null, tabA = 0, tabB = 0; const way = i => i.kind === 'ingot' && !(i.owner === 'mould');
  for (let i = 0; i < 300 * HZ && !diff; i++) { a.step(); b.step(); for (const e of a.ev) if (e.type === 'own' && e.to === 'table') tabA++; for (const e of b.ev) if (e.type === 'own' && e.to === 'table') tabB++;
    if (a.items.length !== b.items.length) diff = 'count at ' + a.t.toFixed(2); else for (let k = 0; k < a.items.length; k++) { const x = a.items[k], y = b.items[k]; if (x.id !== y.id || (!way(x) && !way(y) && (x.owner !== y.owner || x.p[0] !== y.p[0] || x.p[1] !== y.p[1] || x.p[2] !== y.p[2]))) { diff = 'item ' + x.id + ' at ' + a.t.toFixed(2); break; } } }
  ok('the contact of the ingot changes nothing before the mould chain lets it go, and as many reach the table (300 s against the old behaviour)', !diff && tabA > 8 && tabA === tabB, diff || tabA + ' and ' + tabB + ' on the table'); }
// ---- 3 static clearances of the furnace house, the elevator and the warehouse crane at every stage
{ const rows = []; let bad = [];
  for (let k = 0; k < 5; k++) { const D = DS.design(k, k, k), F = D.fur, h = D.hatch, E = D.elev, C = D.crane, dp = D.depot;
    const sill = h.z - F.roofAt(h.y), arch = F.wall - F.arch.h, head = E.zHead - F.roofAt(E.y), ch = F.roofAt(F.chimney.y + F.chimney.half) - F.wall, dormer = h.dormer.y[0] >= F.ridgeY && h.dormer.y[1] <= F.body.max[1] && h.dormer.x[1] < F.chimney.x - F.chimney.half;
    const frameW = E.x + E.frame.hx, gapHouse = F.body.min[0] - F.eave - frameW;
    rows.push({ stage: k + 1, sill: +sill.toFixed(3), arch: +arch.toFixed(2), head: +head.toFixed(2), chimneyFoot: +ch.toFixed(2), frameToEave: +gapHouse.toFixed(3) });
    if (Math.abs(sill - 0.0529) > 0.001) bad.push('hatch sill stage ' + (k + 1)); if (arch < 0.25 - 1e-9) bad.push('arch stage ' + (k + 1)); if (head < 0.3) bad.push('elevator head under the roof at stage ' + (k + 1)); if (!dormer) bad.push('dormer off the roof slope at stage ' + (k + 1)); if (gapHouse < 0) bad.push('elevator frame in the eaves at stage ' + (k + 1)); if (ch <= 0) bad.push('chimney foot at stage ' + (k + 1)); }
  ok('all stages: hatch on the roof, arch under the eaves, elevator head above the roof and its frame clear of the eaves, dormer and chimney on the slope', bad.length === 0, bad.join('; ') || rows.map(r => 's' + r.stage + ' sill ' + r.sill + ' arch ' + r.arch + ' head +' + r.head + ' frame gap ' + r.frameToEave).join(' | '));
  // planted fault: the hatch 0.06 higher than the roof under it asks for (a hatch at one height for every roof was the defect)
  const sillOf = D => D.hatch.z - D.fur.roofAt(D.hatch.y), Dx = DS.design(0, 0, 0); Dx.hatch.z += 0.06; ok('negative control: a hatch 0.06 off the roof is caught', Math.abs(sillOf(Dx) - 0.0529) > 0.001, sillOf(Dx).toFixed(3)); }
const failed = res.filter(r => !r.pass);
console.log('\n' + (res.length - failed.length) + ' of ' + res.length + ' checks passed in ' + ((Date.now() - t00) / 1000).toFixed(0) + ' s.');
if (open_.length) { console.log('\nOPEN (confirmed, measured, not fixed; not counted as passed):'); for (const o of open_) console.log('  ' + o.what + ': ' + o.measured.toFixed(4) + ' tiles (may not exceed ' + o.ceiling + ') - ' + o.reason); }
const ji = process.argv.indexOf('--json'); if (ji > 0) fs.writeFileSync(process.argv[ji + 1], JSON.stringify({ results: res, open: open_ }, null, 1));
process.exit(failed.length ? 1 : 0);
