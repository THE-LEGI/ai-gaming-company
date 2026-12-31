// Figure checks (ALPHA 10A.2): each shoulder has its own hand, fixed bone lengths, no crossed arms. node tests/figure.cjs
'use strict';
const path = require('path'), src = f => require(path.join(__dirname, '..', 'src', f));
const SC = src('scale-spec.js'); global.EFEIScale = SC; const FIG = src('figure.js'), PR = src('process.js'), SPEC = src('spec.js');
let pass = 0, fail = 0; const ok = (name, c, info) => { if (c) pass++; else { fail++; console.log('FAIL', name, info === undefined ? '' : JSON.stringify(info)); } };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), lat = (R, q) => (q[0] - R.chest[0]) * R.n[0] + (q[1] - R.chest[1]) * R.n[1];
const screen = q => [(q[0] - q[1]) * 60, (q[0] + q[1]) * 30 - q[2] * 73.485];
const cuts = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const DIRS = Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * Math.PI * 2), Math.sin(i / 16 * Math.PI * 2)]);
for (const pose of ['stand', 'walk', 'sit', 'carry', 'signal', 'open', 'saw', 'chop', 'hammer', 'push', 'shovel', 'plant', 'reach']) for (const look of SC.PEOPLE) {
  const bad = { crossed: [], screen: [], bones: [], reach: [] };
  for (const d of DIRS) for (let t = 0; t < 8; t++) {
    const aim = pose === 'open' ? [d[0] * 0.22 + d[1] * 0.06, d[1] * 0.22 - d[0] * 0.06, 0.52] : ['saw', 'chop', 'hammer', 'push', 'shovel', 'plant', 'reach'].includes(pose) ? [d[0] * 0.28, d[1] * 0.28, 0.45] : null;
    const R = FIG.rig([0, 0, 0], { pose, dir: d, aim, dist: t * 0.09, work: t * 0.8 }, look), [L, H] = R.sides;
    // the hand of side -1 stays on the -1 side of the hand of side +1
    if (lat(R, H.hand) - lat(R, L.hand) < -0.012) bad.crossed.push([d, t, lat(R, L.hand), lat(R, H.hand)]);
    if (['stand', 'walk'].includes(pose) && Math.abs(screen([d[0], d[1], 0])[0]) < 40) for (const [a, b] of [[L.shoulder, L.elbow], [L.elbow, L.hand]]) for (const [c, e] of [[H.shoulder, H.elbow], [H.elbow, H.hand]]) if (cuts(screen(a), screen(b), screen(c), screen(e))) bad.screen.push([d, t]);
    for (const s of R.sides) { if (Math.abs(dist(s.shoulder, s.elbow) - R.B.upperArm) > 1e-3 || Math.abs(dist(s.elbow, s.hand) - R.B.foreArm) > 1e-3) bad.bones.push([d, t]); if (dist(s.shoulder, s.hand) > R.reach + 1e-6) bad.reach.push([d, t]); }
  }
  for (const [what, list] of Object.entries(bad)) ok(`${pose} h${look.h}: ${what}`, !list.length, list.slice(0, 2));
}
// walking: each arm swings against the leg of its own side
{ let same = 0; for (let t = 0; t < 40; t++) { const R = FIG.rig([0, 0, 0], { pose: 'walk', dir: [1, 0], dist: t * 0.02 }, SC.PEOPLE[0]); for (const s of R.sides) { const f = s.foot[0], a = s.hand[0] - s.shoulder[0]; if (Math.abs(f) > 0.06 && f * (a - 0.015) > 0) same++; } } ok('walking: arm against leg', same === 0, same); }
// hand contact in the real routines: how far the wanted grip point is out of reach
const gaps = {};
for (const type of SPEC.IDS) for (let w = 0; w < PR.cycleOf(type, 1); w += 0.1) PR.at(type, 1, w, { input: 0.6, output: 0.4 }).workers.forEach((wk, i) => { if (!wk.aim) return; const R = FIG.rig(wk.p, Object.assign({ work: w * 3 }, wk), SC.PEOPLE[0]), key = type + ' ' + i + ' ' + wk.pose; gaps[key] = Math.max(gaps[key] || 0, R.gap); });
if (process.env.GAPS) console.log(Object.fromEntries(Object.entries(gaps).map(([k, v]) => [k, +(v * 2).toFixed(2)])));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
