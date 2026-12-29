// TASK-003a: delivery timing against the approved build. node tools/handover/task003a.delivery.js <folder of the approved mech sources> [part/parts]
// Prints one JSON line per stage and speed: simulation time of the first charge, the first casting and every truck load sold within 600 s, before and now.
'use strict';
const path = require('path'), [w, n] = (process.argv[3] || '0/1').split('/').map(Number), SIM = { before: require(path.resolve(process.argv[2], 'sim.js')), now: require('./mech/sim.js') };
let k = 0; for (let st = 0; st < 5; st++) for (let sp = 0; sp < 4; sp++) { if (k++ % n !== w) continue; const row = { stage: st + 1, speed: sp };
  for (const who of ['before', 'now']) { const S = SIM[who].create({ stages: [st, st, st], speed: sp }), r = row[who] = { charge: null, cast: null, loads: [] }; let sold = 0;
    for (let i = 0; i < 600 * 120; i++) { S.step(); if (r.charge === null && S.charged) r.charge = +S.t.toFixed(1); if (r.cast === null && S.cast) r.cast = +S.t.toFixed(1); if (S.sold !== sold) { sold = S.sold; r.loads.push(+S.t.toFixed(1)); } } }
  console.log(JSON.stringify(row)); }
