// Scale and clearance checks (ALPHA 10A.1). node tests/scale.cjs
'use strict';
const path = require('path'), src = f => require(path.join(__dirname, '..', 'src', f));
const SC = src('scale-spec.js'); global.EFEIScale = SC;
const PR = src('process.js'), SPEC = src('spec.js'); global.EFEIKit = { REAL: true };
const SCENE = src('scale.js');
let pass = 0, fail = 0; const ok = (name, c, info) => { if (c) pass++; else { fail++; console.log('FAIL', name, info === undefined ? '' : info); } };
const D = SC.DIMS, m = v => +(v * SC.M).toFixed(3), HAT = 0.04;       // tiles a hat adds above the head
const tallest = Math.max(...SC.PEOPLE.map(p => p.h)) * D.adult, shortest = Math.min(...SC.PEOPLE.map(p => p.h)) * D.adult;
ok('adult 1.76 m', m(D.adult) === 1.76);
ok('variation within 1.60-1.90 m', m(shortest) >= 1.6 && m(tallest) <= 1.9, [m(shortest), m(tallest)]);
ok('5.5-6 heads', D.headsTall >= 5.5 && D.headsTall <= 6);
ok('residential door 2.10-2.20 x 0.90-1.00 m', m(D.door.h) >= 2.1 && m(D.door.h) <= 2.2 && m(D.door.w) >= 0.9 && m(D.door.w) <= 1.0);
ok('table, seat, stair, rail', m(D.table) >= 0.72 && m(D.table) <= 0.78 && m(D.seat) >= 0.43 && m(D.seat) <= 0.47 && m(D.stairRise) >= 0.17 && m(D.stairRise) <= 0.19 && m(D.rail) >= 1.0 && m(D.rail) <= 1.1);
ok('tallest with hat walks upright through the door', tallest + HAT < D.door.h - 0.04);
for (const st of [1, 2, 3]) for (const [name, make] of Object.entries(SC.HOUSES)) { const h = make(st);
  ok(`${name} stage ${st}: door fits under the eaves`, D.door.h + 0.02 < h.ze, [m(D.door.h), m(h.ze)]);
  ok(`${name} stage ${st}: door fits in the wall`, Math.abs(h.door) + D.door.w / 2 < (h.a1 - h.a0) / 2, h.door); }
for (const [name, [hi, lo]] of Object.entries(SC.LEANTO)) ok(name + ' lean-to clears a standing worker', lo >= tallest + HAT + 0.05 && hi > lo, m(lo));
ok('handle within reach', D.door.handle < SC.body(shortest).shoulder && D.door.handle > SC.body(tallest).hip * 0.9);
// door demonstration
let prev = null, crossed = 0, maxStep = 0; const b1 = SCENE.HOUSE.b1, half = 0.12;
for (let t = 0; t <= SCENE.T; t += 1 / 60) { const f = SCENE.demo(t);
  if (prev) { maxStep = Math.max(maxStep, Math.abs(f.p[1] - prev.p[1])); if ((f.p[1] - b1) * (prev.p[1] - b1) < 0) { crossed++; ok('door open when crossing', f.open > 1.2, [t.toFixed(2), f.open]); ok('crosses inside the opening', Math.abs(f.p[0] - SCENE.DOOR_A) + half < f.width / 2); } }
  if (f.aim) { const B = SC.body(D.adult * SC.PEOPLE[0].h), dist = Math.hypot(f.aim[0] - f.p[0], f.aim[1] - f.p[1], f.aim[2] - B.shoulder); if (dist > B.upperArm + B.foreArm + 0.01) { ok('hand reaches the handle', false, [t.toFixed(2), dist]); break; } }
  // the swinging leaf may not pass through the person standing outside or inside
  if (f.open > 0.02 && f.open < 1.7) { const hinge = SCENE.DOOR_A - f.width / 2; if (f.p[1] < b1 - 0.02) { const ang = Math.atan2(b1 - f.p[1], f.p[0] - hinge), r = Math.hypot(f.p[0] - hinge, b1 - f.p[1]); if (r < f.width && Math.abs(ang - f.open) < 0.08) { ok('leaf clear of the person', false, [t.toFixed(2), ang, f.open]); break; } } }
  prev = f; }
ok('enters and leaves', crossed === 2, crossed);
ok('no jump', maxStep < 0.03, maxStep);
let held = 0; for (let t = 0; t < SCENE.T; t += 1 / 60) if (SCENE.demo(t).pose === 'open') held++;
ok('a hand is on the handle for part of the demonstration', held > 30, held);
// workers of the three buildings never stand or walk inside a house
const inBox = (p, h) => p[0] > h.a0 && p[0] < h.a1 && p[1] > h.b0 && p[1] < h.b1;
const houseOf = { forestry: 'cabin', sawmill: 'boiler', quarry: 'shed' };
for (const type of SPEC.IDS) for (const st of [1, 2, 3]) { let bad = 0; const h = SC.HOUSES[houseOf[type]](st);
  for (let w = 0; w < PR.cycleOf(type, st); w += PR.cycleOf(type, st) / 2000) for (const wk of PR.at(type, st, w, { input: 5, output: 0 }).workers) if (inBox(wk.p, h)) bad++;
  ok(`${type} stage ${st}: no worker inside the ${houseOf[type]}`, bad === 0, bad); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
