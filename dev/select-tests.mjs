#!/usr/bin/env node
// Which tests do the changed files need?  Map: dev/test-map.json.
//   node dev/select-tests.mjs --base <commit>            list changed modules, recommended suites, unknown files
//   ... --run [--slow]                                   run them; full logs in dev/logs/, one summary line per suite
//   node dev/select-tests.mjs --suite a,b --run          run named suites
//   node dev/select-tests.mjs --all --slow --run         every suite of the map (before integration)
import { readFileSync, existsSync, mkdirSync, openSync, closeSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dev = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(dev);
const map = JSON.parse(readFileSync(path.join(dev, 'test-map.json'), 'utf8'));
const argv = process.argv.slice(2), has = f => argv.includes(f), value = f => (has(f) ? argv[argv.indexOf(f) + 1] : undefined);
const usage = () => { console.error('usage: node dev/select-tests.mjs (--base <commit> | --suite a,b | --all) [--run] [--slow]'); process.exit(2); };

const rx = g => new RegExp('^' + g.split(/(\*\*\/|\*\*|\*)/).map(p => p === '**/' ? '(?:.*/)?' : p === '**' ? '.*' : p === '*' ? '[^/]*' : p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('') + '$');
const hit = (globs, f) => globs.some(g => rx(g).test(f));
const git = (...a) => execFileSync('git', a, { cwd: root }).toString().split('\n').filter(Boolean);

const suites = new Map(map.suites.map(s => [s.id, s]));
let chosen = [], unknown = [], protectedHits = [];
const modules = [];

if (has('--all')) chosen = [...suites.keys()];
else if (has('--suite')) {
  chosen = (value('--suite') || '').split(',').filter(Boolean);
  const wrong = chosen.filter(s => !suites.has(s));
  if (!chosen.length || wrong.length) { console.error(`unknown suite: ${wrong.join(', ') || '(none given)'}`); process.exit(2); }
} else {
  const base = value('--base');
  if (!base) usage();
  let files;
  try {
    // committed since the common ancestor, plus what is changed or new in the working tree
    const from = git('merge-base', base, 'HEAD')[0];
    files = [...new Set([...git('diff', '--name-only', from), ...git('ls-files', '--others', '--exclude-standard')])].sort();
  } catch { console.error(`git cannot compare with "${base}" (shallow clone? git fetch --unshallow origin)`); process.exit(2); }
  const picked = new Set();
  for (const f of files) {
    if (hit(map.protected, f)) { protectedHits.push(f); continue; }
    if (hit(map.noTest, f)) continue;
    const inRoot = f.startsWith(map.root + '/') ? f.slice(map.root.length + 1) : null;
    if (inRoot !== null && hit(map.noTest, inRoot)) continue;
    // a changed test file is itself a suite to run
    const own = inRoot !== null && map.suites.find(s => inRoot === path.posix.join(s.cwd || '', s.cmd.split(' ')[1]));
    if (own) { picked.add(own.id); continue; }
    const found = inRoot === null ? [] : map.modules.filter(m => hit(m.paths, inRoot));
    if (!found.length) { unknown.push(f); continue; }
    for (const m of found) { if (!modules.includes(m.id)) modules.push(m.id); m.tests.forEach(t => picked.add(t)); }
  }
  chosen = [...suites.keys()].filter(s => picked.has(s));
  console.log(`changed files: ${files.length}`);
  console.log(`affected modules: ${modules.join(', ') || 'none'}`);
}

for (const f of protectedHits) console.log(`PROTECTED path changed (published game or release workflow): ${f}`);
if (unknown.length) console.log(`UNKNOWN dependency, not covered by the map (${unknown.length}); run the full regression:\n  ${unknown.slice(0, 20).join('\n  ')}${unknown.length > 20 ? '\n  ...' : ''}`);
const tag = s => [s.slow ? 'slow' : '', s.alone ? 'run alone' : ''].filter(Boolean).join(', ');
console.log(`recommended suites (${chosen.length}):`);
for (const id of chosen) console.log(`  ${id}${tag(suites.get(id)) ? `  (${tag(suites.get(id))})` : ''}`);

if (!has('--run')) process.exit(protectedHits.length ? 1 : 0);

const logs = path.join(dev, 'logs');
mkdirSync(logs, { recursive: true });
const env = { ...process.env };
if (!env.NODE_PATH && existsSync('/opt/node-tools/node_modules')) env.NODE_PATH = '/opt/node-tools/node_modules';
const sh = (cmd, cwd, log) => {
  const out = openSync(log, 'w'), t0 = Date.now();
  const r = spawnSync(cmd, { cwd, env, shell: true, stdio: ['ignore', out, out] });
  closeSync(out);
  return { code: r.status ?? 1, seconds: Math.round((Date.now() - t0) / 1000) };
};
const lastLine = log => (readFileSync(log, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('at ') && !/^[{}\]\[)]+$/.test(l)).filter((l, i, a) => /FAIL|Error|failed/.test(l) || i === a.length - 1)[0] || '').slice(0, 200);
const prefix = path.join(root, map.root), built = new Map();
let failed = 0, ran = 0, skipped = [], absent = [];
for (const id of chosen) {
  const s = suites.get(id), cwd = path.join(prefix, s.cwd || '');
  if (s.slow && !has('--slow') && !has('--suite')) { skipped.push(id); continue; }
  const script = s.cmd.split(' ')[1];
  if (has('--all') && s.cwd && !existsSync(cwd)) { absent.push(id); continue; }
  if (!existsSync(path.join(cwd, script))) { console.log(`MISSING ${id}: ${script} is not on this branch`); failed++; continue; }
  let broken = null;
  for (const b of s.build || []) {
    if (!built.has(b)) {
      const d = map.builds[b];
      built.set(b, sh(d.cmd, path.join(prefix, d.cwd || ''), path.join(logs, `build-${b}.log`)).code);
    }
    if (built.get(b) !== 0) broken = b;
  }
  if (broken) { console.log(`FAIL ${id}: build "${broken}" failed, see dev/logs/build-${broken}.log`); failed++; continue; }
  const log = path.join(logs, `${id.replace(/[^\w.-]/g, '_')}.log`), r = sh(s.cmd, cwd, log);
  ran++;
  if (r.code) failed++;
  console.log(`${r.code ? 'FAIL' : 'PASS'} ${id} ${r.seconds}s${r.code ? `  ${lastLine(log)}  [${path.relative(root, log)}]` : ''}`);
}
if (skipped.length) console.log(`not run, slow (add --slow): ${skipped.join(', ')}`);
if (absent.length) console.log(`module not on this branch: ${absent.join(', ')}`);
console.log(`${ran} run, ${failed} failed, ${skipped.length} not run. Integration still needs the full regression.`);
process.exit(failed || protectedHits.length ? 1 : 0);
