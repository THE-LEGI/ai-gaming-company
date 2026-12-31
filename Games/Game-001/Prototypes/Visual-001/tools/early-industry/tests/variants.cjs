// The two terrain-owning quarries (ALPHA 10F.1): hill shape, ground they claim, and the pit's working line in motion.
'use strict';
const assert = require('node:assert/strict'), path = require('path'), S = n => path.join(__dirname, '..', 'src', n);
globalThis.EFEISpec = require(S('spec.js')); const PR = globalThis.EFEIProcess = require(S('process.js'));
globalThis.EFEIKit = {  mul: c => c, mix: a => a, hash: () => 0.5, clamp: PR.clamp, lerp: PR.lerp, NZ: [0, 0, 1], NA: [1, 0, 0], NB: [0, 1, 0] };
globalThis.EFEICommon = {}; require(S('quarry.js'));
const Q = globalThis.EFEIBuildings.quarry, H = PR.VARIANTS.hill, P = PR.VARIANTS.pit, F = globalThis.EFEISpec.BUILDINGS.quarry.footprint;
function run(say) {
  let n = 0; const ok = (c, text) => { assert.ok(c, text); n++; };
  // the hill: as high as the face along its top, gone at its own edges, ground behind the face all the way
  for (let a = 0.5; a <= 5; a += 0.5) ok(Q.hillZ(a, 0.05) >= 2.19, 'the hill is lower than its face at a=' + a);
  for (let a = -H.side; a <= F.w + H.side; a += 0.25) ok(Q.hillZ(a, -H.back) < 0.05, 'the hill does not reach the ground behind, a=' + a);
  for (let b = -H.back; b <= 0; b += 0.25) ok(Q.hillZ(-H.side, b) < 0.05 && Q.hillZ(F.w + H.side, b) < 0.05, 'the hill does not reach the ground at a flank, b=' + b);
  for (let a = 1; a <= 5; a += 0.5) for (let b = -H.back + 0.1; b < 0; b += 0.1) ok(Math.abs(Q.hillZ(a, b + 0.1) - Q.hillZ(a, b)) < 0.3, 'step in the hill at ' + a + ' / ' + b);
  // ground goes on behind the face: a wall standing on its own would fail here
  for (let a = 1; a <= 5; a += 0.5) ok(Q.hillZ(a, -1.5) > 1.2, 'no hill behind the face at a=' + a);
  // the ground it claims holds everything it draws on the ground
  const g = PR.variantGround('pit', F.w, F.d); ok(P.ramp >= g[0] && P.a1 <= g[2] && P.b0 >= g[1] && P.b1 <= g[3], 'pit outside its ground');
  const h = PR.variantGround('hill', F.w, F.d); ok(h[0] <= -H.side && h[1] <= -H.back && h[2] >= F.w + H.side, 'hill outside its ground');
  // the pit's face stands further back; its floor holds the face, and nothing jumps during the cycle
  for (const stage of [1, 2, 3]) { const T = PR.cycleOf('quarry', stage); let last = null;
    for (let t = 0; t < T * 4; t += 0.05) { const s = PR.at('quarry', stage, t, { input: 0.6, output: 0.4 }, { back: P.back }, false); ok(s.faceB > P.b0 && s.faceB < P.b1, 'face outside the pit: ' + s.faceB);
      const now = s.workers.map(w => w.p.slice()).concat(s.block ? [s.block.p.slice()] : []);
      if (last && last.length === now.length) for (let i = 0; i < now.length; i++) { const d = Math.hypot(...now[i].map((v, k) => v - last[i][k])); ok(d <= 0.16, 'jump of ' + d.toFixed(2) + ' tiles at ' + t.toFixed(2) + ' s, stage ' + stage); } last = now; } }
  if (say) console.log('variants check: ' + n + ' passed, 0 failed');
}
// planted faults: each one must be caught
const planted = [['no hill behind', H, 'back', 0.05], ['pit ramp beyond its ground', P, 'a1', 7], ['face outside the pit', P, 'back', 3]];
run(false);                                                     // the unchanged quarry passes first
for (const [name, obj, key, value] of planted) { const keep = obj[key]; obj[key] = value; let caught = false; try { run(false); } catch (e) { caught = true; } obj[key] = keep; assert.ok(caught, 'planted fault not caught: ' + name); }
console.log('planted faults caught: ' + planted.length);
run(true);
