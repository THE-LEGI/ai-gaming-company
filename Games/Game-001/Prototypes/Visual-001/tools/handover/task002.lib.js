// Shared by the TASK-002 evidence and video tools: moments of a loading cycle, found by running the simulation.
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const OPT = { stages: [2, 2, 2], speed: 1, trucks: true, ore: true, stop: false, seed: 7 };       // what the world page uses
function moments(Sim, opt) { const S = Sim.create(Object.assign({}, OPT, opt || {})), D = S.D, M = {}, mark = (k, t) => { if (!(k in M)) M[k] = +t.toFixed(2); };
  for (let i = 0; i < 900 * 120 && !M.gone; i++) { S.step(); const cr = S.crane, J = cr.job, tr = S.truck, t = S.t;
    if (tr.state === 'in') mark('in', t); if (tr.state === 'in' && tr.pose().B[0] > D.truck.stopX - 3) mark('arrive', t);
    if (J && J.kind === 'load') { const k = J.place + 1; mark('job' + k, t); if (cr.ph === 'lowerSrc') mark('down' + k, t); if (cr.ph === 'grip') mark('grip' + k, t + 0.2); if (cr.ph === 'lift') mark('lift' + k, t + 0.6); if (cr.ph === 'toDst') mark('travel' + k, t); if ((cr.ph === 'toDst' || cr.ph === 'settleDst') && cr.y > D.truck.y - 0.45) mark('over' + k, t); if (cr.ph === 'lowerDst') mark('lower' + k, t + 0.3); if (cr.ph === 'open') mark('open' + k, t + 0.25); if (cr.ph === 'retract') mark('retract' + k, t + 0.5); if (cr.ph === 'leave') mark('leave' + k, t + 0.8); }
    else if (M.open2) mark('free', t);
    if (tr.restraint > 0.45) mark('swing', t); if (tr.restraint >= 1) mark('locked', t + 0.3); if (tr.state === 'out') mark('out', t); if (tr.state === 'out' && tr.xV > 0.3) mark('depart', t + 1.2); if (tr.state === 'gone') mark('gone', t); }
  return M; }
module.exports = { ROOT, OPT, moments, NEW: path.join(ROOT, 'handover', 'world-preview.html'), OLD: path.join(ROOT, 'tests', 'baseline', 'world-preview-001a.html'),
  SimNew: require(path.join(ROOT, 'tools', 'handover', 'mech', 'sim.js')), SimOld: require(path.join(ROOT, 'tests', 'baseline', 'mech-001a', 'sim.js')), LB: require(path.join(ROOT, 'tools', 'handover', 'mech', 'loadbay.js')) };
