// Structural continuity of the mine (TASK-003a).   node tests/structure.check.js [--report <dir>]        exit code 1 when a check fails
//   1. Contact graph of the rebuilt 3D model of the level-40 mine (tools/blender/structure_check.py): every fixed solid has a support path to the
//      ground, every wall panel ends on a named neighbour, every line part (conduit, pipe, cable tray, strut, stay) is attached at both ends, no
//      component id is used twice. Three planted faults must each be reported: a wall without its support, a floating part, a duplicated id.
//      This part needs a Python with the bpy module (EF_BPY_PYTHON, or python3); without it the part is SKIPPED and reported as skipped.
//   2. Rope ends of all five stages from the poses of the simulation, through the reversal at both ends and through an emergency stop: fixed
//      point and leaving point on the drum, tangent points on the sheave, the hanging part plumb over the cage hanger / the counterweight, the
//      cage hanger at the cage roof, constant rope length, elastic stretch within the limit of the monitor (0.03 tiles), no slip on the sheave. Three planted faults must each be reported (detached rope, slipping rope,
//      counterweight off its guides).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const V = path.join(__dirname, '..'), Sim = require(path.join(V, 'tools', 'handover', 'mech', 'sim.js'));
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
let failed = 0, skipped = 0; const results = [], report = { model: null, ropes: [] };
const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail }); if (!pass) failed++; console.log((pass ? 'ok   ' : 'FAIL ') + name + (detail ? '  — ' + detail : '')); };
const skip = (name, why) => { results.push({ name, skipped: true, detail: why }); skipped++; console.log('SKIP ' + name + '  — ' + why); };

// ---------- 1. contact graph of the model
{ const py = [process.env.EF_BPY_PYTHON, 'python3'].filter(Boolean).find(p => { try { cp.execFileSync(p, ['-c', 'import bpy'], { stdio: 'ignore', timeout: 120000 }); return true; } catch (e) { return false; } });
  const script = path.join(V, 'tools', 'blender', 'structure_check.py'), design = path.join(V, 'handover', '3d', 'mine_s3', 'design.json'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ef-structure-'));
  if (!py) skip('contact graph of the level-40 mine model and its three planted faults', 'no Python with the bpy module found (set EF_BPY_PYTHON); last measured result: handover/3d/mine_s3/STRUCTURE.json');
  else { const run = extra => { const out = path.join(tmp, 'r' + extra.join('_').replace(/\W/g, '') + '.json'), r = cp.spawnSync(py, [script, design, out].concat(extra), { encoding: 'utf8', timeout: 900000 }); let j = null; try { j = JSON.parse(fs.readFileSync(out, 'utf8')); } catch (e) { /* no result file */ } return { code: r.status, j, err: (r.stderr || '').slice(-300) }; };
    const n = r => r.j ? r.j.result : {}, sum = r => Object.entries(n(r)).filter(e => e[1]).map(e => e[0] + ' ' + e[1]).join(', ') || 'nothing reported';
    const base = run([]); report.model = base.j && { counts: base.j.counts, result: base.j.result, tolerance: base.j.tolerance, declared: base.j.declared };
    ok('model: every fixed solid has a support path to the ground; walls, line parts and ids are in order', base.code === 0 && base.j && base.j.pass, base.j ? JSON.stringify(base.j.counts) + '; ' + sum(base) : 'no result: ' + base.err);
    for (const [fault, field, what] of [['wall_support', 'unsupported_fixed', 'a wall without its support'], ['floating', 'unsupported_fixed', 'a floating part'], ['duplicate_id', 'duplicate_ids', 'a component id used twice']]) { const r = run(['--fault', fault]);
      ok('planted fault is found: ' + what, r.code === 1 && r.j && !r.j.pass && n(r)[field] > 0, r.j ? sum(r) : 'no result: ' + r.err); } }
  fs.rmSync(tmp, { recursive: true, force: true }); }

// ---------- 2. rope ends on all five stages
function ropeRun(stage, faults, seconds) {
  const S = Sim.create({ stages: [stage, stage, stage], speed: 1, seed: 7, faults: faults || {} }), D = S.D, H = D.hoist, C = H.cage, K = H.counter, m = S.mine;
  const w = { drum: 0, sheave: 0, tangent: 0, plumb: 0, hanger: 0, counter: 0, len: [[Infinity, -Infinity], [Infinity, -Infinity]], stopMove: 0, reversals: 0, n: 0, zMin: Infinity, zMax: -Infinity, stretch: 0, slip: 0 }; let lastV = 0, ref = null, rim0 = null;
  for (let i = 0; i < seconds * 120; i++) { const stopped = i >= 2200 && i < 2800; S.opt.stop = stopped; S.step(); const dr = S.drumRope(), cpo = S.counterPose(); w.n++; w.zMin = Math.min(w.zMin, m.z); w.zMax = Math.max(w.zMax, m.z);
    if (m.zV * lastV < 0) w.reversals++; if (m.zV) lastV = m.zV;
    dr.ropes.forEach((r, k) => { const sh = k ? H.sheave2 : H.sheave1, e = (a, b) => Math.abs(a - b);
      w.drum = Math.max(w.drum, e(Math.hypot(r.drum[0] - H.drum[0], r.drum[2] - H.drum[2]), H.drumR)); w.sheave = Math.max(w.sheave, e(Math.hypot(r.sheave[0] - sh[0], r.sheave[2] - sh[2]), H.sheaveR));
      const ux = r.sheave[0] - r.drum[0], uz = r.sheave[2] - r.drum[2], ul = Math.hypot(ux, uz); w.tangent = Math.max(w.tangent, Math.abs(ux * (r.drum[0] - H.drum[0]) + uz * (r.drum[2] - H.drum[2])) / ul, Math.abs(ux * (r.sheave[0] - sh[0]) + uz * (r.sheave[2] - sh[2])) / ul);
      w.plumb = Math.max(w.plumb, Math.hypot(r.end[0] - r.top[0], r.end[1] - r.top[1]), e(r.top[0], sh[0] + H.sheaveR), e(r.top[2], sh[2]));
      if (k === 0) w.hanger = Math.max(w.hanger, e(r.end[2], S.cageFloor() + C.h + H.rope.hanger), Math.hypot(r.end[0] - C.x, r.end[1] - C.y)); else w.counter = Math.max(w.counter, e(r.end[2], cpo.top), Math.hypot(r.end[0] - K.x, r.end[1] - K.y));
      // rope length as paid out by the drum (wound + span + arc + hanging part without stretch) and the elastic stretch of the hanging part
      const total = r.wound + r.span + r.arc + (sh[2] - r.endDrum); w.len[k][0] = Math.min(w.len[k][0], total); w.len[k][1] = Math.max(w.len[k][1], total); w.stretch = Math.max(w.stretch, e(r.end[2], r.endDrum)); });
    // the sheave turns by the rope that runs over it: rim travel = travel of the rope end as paid out
    { const r0 = dr.ropes[0]; if (rim0 === null) rim0 = [m.sheaveA * H.sheaveR, r0.endDrum]; w.slip = Math.max(w.slip, Math.abs((m.sheaveA * H.sheaveR - rim0[0]) - (r0.endDrum - rim0[1]))); }
    if (stopped && i >= 2740) { const now = [m.z, m.drumA, dr.ropes[0].end[2], dr.ropes[1].end[2]]; if (ref) w.stopMove = Math.max(w.stopMove, ...now.map((v, j) => Math.abs(v - ref[j]))); else ref = now; } }
  w.lenVar = Math.max(w.len[0][1] - w.len[0][0], w.len[1][1] - w.len[1][0]); return w; }
const TOL = 1e-6, STRETCH = 0.03, worst = w => Math.max(w.drum, w.sheave, w.tangent, w.plumb, w.hanger, w.counter);
console.log('\nRope ends per stage (largest deviation in tiles over the run; 1 tile = 60 px at 100 %):');
for (let stage = 0; stage < 5; stage++) { const w = ropeRun(stage, null, 90); report.ropes.push({ stage, drum: w.drum, sheave: w.sheave, tangent: w.tangent, plumb: w.plumb, hanger: w.hanger, counterweight: w.counter, length_variation: w.lenVar, elastic_stretch: w.stretch, sheave_slip: w.slip, moved_while_stopped: w.stopMove, reversals: w.reversals, steps: w.n });
  console.log('  stage ' + stage + ': on the drum ' + w.drum.toExponential(1) + ', on the sheave ' + w.sheave.toExponential(1) + ', tangent ' + w.tangent.toExponential(1) + ', plumb ' + w.plumb.toExponential(1) + ', cage hanger ' + w.hanger.toExponential(1) + ', counterweight ' + w.counter.toExponential(1) + ', rope length varies by ' + w.lenVar.toExponential(1) + ', elastic stretch up to ' + w.stretch.toFixed(4) + ', sheave rim against rope ' + w.slip.toExponential(1) + ', moved while stopped ' + w.stopMove.toExponential(1) + ' (' + w.reversals + ' reversals)');
  ok('stage ' + stage + ': both ropes end on drum, sheave, cage hanger and counterweight, hang plumb and keep their length, through ' + w.reversals + ' reversals and an emergency stop', worst(w) <= TOL && w.lenVar <= 1e-6 && w.slip <= 1e-6 && w.stretch <= STRETCH && w.stopMove <= 1e-5 && w.reversals >= 4,
    'largest deviation ' + worst(w).toExponential(1) + ' tiles, length variation ' + w.lenVar.toExponential(1) + ', cage travel ' + w.zMin.toFixed(2) + ' to ' + w.zMax.toFixed(2)); }
for (const [fault, test, what] of [['detachedRope', w => w.hanger > 0.05, 'rope end not at the cage hanger'], ['ropeSlip', w => w.slip > 0.01, 'rope slips on the sheave'], ['cwOffGuide', w => w.counter > 0.01 || w.plumb > 0.01, 'counterweight beside its rope']]) { const w = ropeRun(0, { [fault]: true }, 60);
  ok('planted fault is found on stage 0: ' + what + ' (' + fault + ')', test(w), 'cage hanger ' + w.hanger.toExponential(1) + ', counterweight ' + w.counter.toExponential(1) + ', plumb ' + w.plumb.toExponential(1) + ', sheave rim against rope ' + w.slip.toExponential(1)); }

report.results = results; report.failed = failed; report.skipped = skipped;
const dir = arg('--report'); if (dir) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'structure.check.json'), JSON.stringify(report, null, 1)); }
console.log('\n' + (results.length - failed - skipped) + ' of ' + results.length + ' checks passed' + (skipped ? ', ' + skipped + ' skipped' : '')); process.exit(failed ? 1 : 0);
