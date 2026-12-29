// Spreads independent jobs of a test over several node processes. The jobs, their length and their limits are the same as in one process: each one
// creates its own simulation, so the result does not depend on how they are spread.
//   par.map(__filename, jobs, fn)   in the parent: starts N copies of the calling script with EF_PAR=<i>/<n>; copy i does every n-th job and hands its
//                                   results back through a file; returns the results in the order of the jobs. A copy that dies fails the test.
// In a copy the same call does its share and ends the process, so everything before the call must be free of side effects. Several calls in one script
// are told apart by 'tag'. Number of processes: EF_JOBS, else one less than the processors (at least 1).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const N = Math.max(1, +(process.env.EF_JOBS || os.cpus().length - 1)), CHILD = process.env.EF_PAR ? JSON.parse(process.env.EF_PAR) : null;
// numbers JSON does not know (Infinity, NaN) survive the way through the file
const put = (k, v) => typeof v === 'number' && !Number.isFinite(v) ? { $num: String(v) } : v, get = (k, v) => v && typeof v === 'object' && '$num' in v ? Number(v.$num) : v;
function map(file, tag, jobs, fn) {
  if (CHILD) { if (CHILD.tag !== tag) return null; const out = []; jobs.forEach((j, i) => { if (i % CHILD.n === CHILD.i) out.push([i, fn(j, i)]); }); fs.writeFileSync(CHILD.out, JSON.stringify(out, put)); process.exit(0); }
  const n = Math.min(N, jobs.length); if (n < 2) return jobs.map(fn);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ef-par-')), res = new Array(jobs.length), outs = [];
  // the parent waits in one shell that starts the copies side by side: the calling scripts stay synchronous
  const q = s => "'" + String(s).replace(/'/g, "'\\''") + "'", cmd = []; for (let i = 0; i < n; i++) { const out = path.join(dir, i + '.json'); outs.push(out); cmd.push('EF_PAR=' + q(JSON.stringify({ tag, i, n, out })) + ' ' + q(process.execPath) + ' ' + q(file) + ' ' + process.argv.slice(2).map(q).join(' ') + ' >' + q(out + '.log') + ' 2>&1 &'); }
  cp.execFileSync('sh', ['-c', cmd.join('\n') + '\nwait'], { stdio: 'inherit' });
  outs.forEach((o, i) => { if (!fs.existsSync(o)) throw new Error('part ' + i + ' of "' + tag + '" ended without a result: ' + fs.readFileSync(o + '.log', 'utf8').slice(-1500)); for (const [k, v] of JSON.parse(fs.readFileSync(o, 'utf8'), get)) res[k] = v; });
  fs.rmSync(dir, { recursive: true }); if (res.some(r => r === undefined)) throw new Error('missing results in "' + tag + '"'); return res;
}
module.exports = { map, N, CHILD };
