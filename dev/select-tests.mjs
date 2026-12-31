#!/usr/bin/env node
// Which tests do the changed files need?  Map: dev/test-map.json.
//   node dev/select-tests.mjs --base <commit>            list changed modules, recommended suites, unknown files
//   ... --run [--slow]                                   run them; full logs in dev/logs/, one summary line per suite
//   node dev/select-tests.mjs --suite a,b --run          run named suites (never proves that a change is verified)
//   node dev/select-tests.mjs --all --slow --run         every suite of the map (before integration)
// The last line is the outcome:  RESULT: PASS | FAIL | INCOMPLETE | NO_TEST_REQUIRED   (exit 0, 1, 3, 0; wrong use: 2)
import { readFileSync, readdirSync, existsSync, mkdirSync, openSync, closeSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dev = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(dev);
const map = JSON.parse(readFileSync(path.join(dev, 'test-map.json'), 'utf8'));
const argv = process.argv.slice(2), has = f => argv.includes(f), value = f => (has(f) ? argv[argv.indexOf(f) + 1] : undefined);
const usage = why => { console.error(`${why ? why + '\n' : ''}usage: node dev/select-tests.mjs (--base <commit> | --suite a,b | --all) [--run] [--slow]`); process.exit(2); };

const rx = g => new RegExp('^' + g.split(/(\*\*\/|\*\*|\*)/).map(p => p === '**/' ? '(?:[\\s\\S]*/)?' : p === '**' ? '[\\s\\S]*' : p === '*' ? '[^/]*' : p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('') + '$');
const hit = (globs, f) => (globs || []).some(g => rx(g).test(f));
const show = f => (/[\x00-\x1f]/.test(f) ? JSON.stringify(f) : f);
// -z: names are separated by NUL, so spaces, umlauts and line breaks arrive unchanged
const git = (...a) => execFileSync('git', a, { cwd: root, maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] }).toString().split('\0').filter(Boolean);
// --no-renames: a moved file is one deleted path and one added path, so both ends are looked at
const changed = (...a) => git('diff', '--name-status', '-z', '--no-renames', ...a).filter((_, i) => i % 2 === 1);
const since = ref => { try { return changed(git('merge-base', ref, 'HEAD')[0].trim(), 'HEAD'); } catch { return null; } };

const mode = has('--all') ? 'all' : has('--suite') ? 'suite' : 'base';
const base = value('--base');
if (mode === 'base' && !base) usage();
const suites = new Map(map.suites.map(s => [s.id, s]));
const scriptOf = cmd => cmd.split(/\s+/).slice(1).find(w => !w.startsWith('-'));
const suiteDir = s => (s.top ? root : path.join(root, map.root, s.cwd || ''));
const repoPath = s => path.posix.join(s.top ? '' : path.posix.join(map.root, s.cwd || ''), scriptOf(s.cmd));

// ---- what changed: not staged, staged, new and untracked, committed
let working, ofBase = [];
try { working = [...changed('--cached', 'HEAD'), ...changed(), ...git('ls-files', '-z', '--others', '--exclude-standard')]; }
catch { usage('this is not a git work tree with a commit'); }
if (base !== undefined) { ofBase = since(base); if (ofBase === null) usage(`git cannot compare with "${base}" (shallow clone? git fetch --unshallow origin)`); }
// Protected paths are always compared with origin/main too: --all, --suite or a late --base cannot leave a change out.
const sinceMain = since('origin/main');
const protectedHits = [...new Set([...working, ...(sinceMain || []), ...ofBase])].filter(f => hit(map.protected, f)).sort();
const files = [...new Set([...working, ...ofBase])].sort();

// ---- which suites
const picked = new Set(), modules = [], unknown = [], generated = [];
let chosen = [];
if (mode === 'all') chosen = [...suites.keys()];
else if (mode === 'suite') {
  chosen = (value('--suite') || '').split(',').filter(Boolean);
  const wrong = chosen.filter(s => !suites.has(s));
  if (!chosen.length || wrong.length) usage(`unknown suite: ${wrong.join(', ') || '(none given)'}`);
} else {
  for (const f of files) {
    if (hit(map.protected, f)) continue;
    // a changed test file is itself a suite to run
    const own = map.suites.filter(s => repoPath(s) === f);
    if (own.length) { own.forEach(s => picked.add(s.id)); continue; }
    const inRoot = f.startsWith(map.root + '/') ? f.slice(map.root.length + 1) : null;
    const is = globs => hit(globs, f) || (inRoot !== null && hit(globs, inRoot));
    if (is(map.noTest)) continue;
    if (is(map.generated)) { generated.push(f); continue; }
    const found = map.modules.filter(m => (m.top ? hit(m.paths, f) : inRoot !== null && hit(m.paths, inRoot)));
    if (!found.length) { unknown.push(f); continue; }
    for (const m of found) { if (!modules.includes(m.id)) modules.push(m.id); m.tests.forEach(t => picked.add(t)); }
  }
  chosen = [...suites.keys()].filter(s => picked.has(s));
  console.log(`changed files: ${files.length}`);
  console.log(`affected modules: ${modules.join(', ') || 'none'}`);
}

// Test-looking scripts on this branch that no suite runs: without this a new test is silently left out.
const looksLikeTest = f => /\.[cm]?js$/.test(f) && (/(^|\/)tests?\/[^/]+$/.test(f) || /(^|\/|\.)(test|check|browser)\.[cm]?js$/.test(f));
const walk = d => existsSync(path.join(root, map.root, d)) ? readdirSync(path.join(root, map.root, d), { withFileTypes: true }).flatMap(e => e.name === 'node_modules' ? [] : e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]) : [];
const listed = new Set(map.suites.flatMap(s => s.cmd.split(' && ').map(c => path.posix.join(s.cwd || '', scriptOf(c)))));
const exempt = Object.values(map.notSuites || {}).flat();
const inAll = f => { const all = path.join(root, map.root, path.posix.dirname(f), 'all.cjs'); return existsSync(all) && (f.endsWith('/all.cjs') || readFileSync(all, 'utf8').includes(`'${path.posix.basename(f).replace(/\.[cm]?js$/, '')}'`)); };
const unmapped = (map.scan || []).flatMap(walk).filter(f => looksLikeTest(f) && !listed.has(f) && !hit(exempt, f) && !inAll(f));

// ---- report
for (const f of protectedHits) console.log(`PROTECTED path changed (published game or release workflow): ${show(f)}`);
const some = list => `${list.slice(0, 20).map(show).join('\n  ')}${list.length > 20 ? `\n  ... and ${list.length - 20} more` : ''}`;
if (unknown.length) console.log(`UNKNOWN dependency, not covered by the map (${unknown.length}):\n  ${some(unknown)}`);
if (generated.length && !chosen.length) console.log(`generated files changed without any source change (${generated.length}):\n  ${some(generated)}`);
if (unmapped.length) console.log(`NOT IN THE MAP, no suite runs these (${unmapped.length}); add them to dev/test-map.json:\n  ${some(unmapped)}`);
const tag = s => [s.slow ? 'slow' : '', s.alone ? 'run alone' : ''].filter(Boolean).join(', ');
console.log(`recommended suites (${chosen.length}):`);
for (const id of chosen) console.log(`  ${id}${tag(suites.get(id)) ? `  (${tag(suites.get(id))})` : ''}`);

// ---- run
const failures = protectedHits.length ? ['protected path changed'] : [];
const open = [];                                  // everything that stays unverified
if (sinceMain === null) open.push('committed changes of protected paths were not checked: origin/main is not available (git fetch origin +refs/heads/main:refs/remotes/origin/main)');
if (unknown.length) open.push(`${unknown.length} changed file(s) with unknown dependencies`);
if (unmapped.length) open.push(`${unmapped.length} test script(s) that no suite runs`);
if (generated.length && !chosen.length) open.push('generated files changed without source');
if (mode === 'suite') open.push('only the named suites were looked at, not what the changes need');

let ran = 0, failed = 0;
const notRun = [], partly = [], absent = [];
if (has('--run')) {
  const logs = path.join(dev, 'logs');
  mkdirSync(logs, { recursive: true });
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;                   // a suite may itself use "node --test"
  if (!env.NODE_PATH && existsSync('/opt/node-tools/node_modules')) env.NODE_PATH = '/opt/node-tools/node_modules';
  const sh = (cmd, cwd, log, extra) => {
    const out = openSync(log, 'w'), t0 = Date.now();
    const r = spawnSync(cmd, { cwd, env: { ...env, ...extra }, shell: true, stdio: ['ignore', out, out] });
    closeSync(out);
    return { code: r.status ?? 1, seconds: Math.round((Date.now() - t0) / 1000) };
  };
  const lastLine = log => (readFileSync(log, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('at ') && !/^[{}\]\[)]+$/.test(l)).filter((l, i, a) => /FAIL|Error|failed/.test(l) || i === a.length - 1)[0] || '').slice(0, 200);
  const built = new Map();
  for (const id of chosen) {
    const s = suites.get(id), cwd = suiteDir(s);
    if (s.slow && !has('--slow') && mode !== 'suite') { notRun.push(id); continue; }
    // a module that is not on this branch at all is no failure of --all; a single missing script is one
    if (mode === 'all' && s.cwd && !existsSync(cwd)) { absent.push(id); continue; }
    if (!existsSync(path.join(cwd, scriptOf(s.cmd)))) { console.log(`MISSING ${id}: ${scriptOf(s.cmd)} is not on this branch`); failed++; continue; }
    let broken = null;
    for (const b of s.build || []) {
      if (!built.has(b)) {
        const d = map.builds[b];
        built.set(b, sh(d.cmd, path.join(root, map.root, d.cwd || ''), path.join(logs, `build-${b}.log`)).code);
      }
      if (built.get(b) !== 0) broken = b;
    }
    if (broken) { console.log(`FAIL ${id}: build "${broken}" failed, see dev/logs/build-${broken}.log`); failed++; continue; }
    const log = path.join(logs, `${id.replace(/[^\w.-]/g, '_')}.log`), r = sh(s.cmd, cwd, log, s.env);
    ran++;
    if (r.code) failed++;
    const part = !r.code && /\bSKIPPED\b/.test(readFileSync(log, 'utf8'));
    if (part) partly.push(id);
    console.log(`${r.code ? 'FAIL' : 'PASS'} ${id} ${r.seconds}s${part ? `  (a part was SKIPPED, see ${path.relative(root, log)})` : ''}${r.code ? `  ${lastLine(log)}  [${path.relative(root, log)}]` : ''}`);
  }
  if (failed) failures.push(`${failed} suite(s) failed or missing`);
  if (notRun.length) open.push(`not verified, slow suites left out (add --slow): ${notRun.join(', ')}`);
  if (partly.length) open.push(`not verified, parts skipped inside: ${partly.join(', ')}`);
  if (absent.length) console.log(`not on this branch, therefore not tested: ${absent.join(', ')}`);
  console.log(`${ran} run, ${failed} failed, ${notRun.length} not run.`);
} else if (chosen.length) open.push(`nothing was run: ${chosen.length} suite(s) recommended`);

const result = failures.length ? 'FAIL' : open.length ? 'INCOMPLETE' : chosen.length ? 'PASS' : 'NO_TEST_REQUIRED';
const why = [...failures, ...open];
if (why.length) console.log(why.map(w => `- ${w}`).join('\n'));
const line = `RESULT: ${result}${result === 'PASS' && mode === 'base' ? ' (the recommended suites; integration still needs the full regression)' : ''}`;
console.log(line);
if (has('--run')) {
  // short record for the next session: what was tested, on which commit
  const head = git('rev-parse', 'HEAD')[0].trim();
  writeFileSync(path.join(dev, 'logs', 'last-run.txt'), `${new Date().toISOString()} ${argv.join(' ')}\nHEAD ${head}${working.length ? ' plus uncommitted changes' : ''}\n${ran} run, ${failed} failed\n${why.map(w => `- ${w}\n`).join('')}${line}\n`);
}
process.exit(result === 'FAIL' ? 1 : result === 'INCOMPLETE' ? 3 : 0);
