// Regression tests of the framework scripts, on throw-away git repositories.  node --test dev/tests/framework.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, readdirSync, renameSync, rmSync, unlinkSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEV = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const GAME = 'Games/Game-001/Development';
const made = [];
process.on('exit', () => made.forEach(d => rmSync(d, { recursive: true, force: true })));
const tmp = () => { const d = mkdtempSync(path.join(tmpdir(), 'fw-')); made.push(d); return d; };
const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.email=t@example.invalid', '-c', 'user.name=t', '-c', 'init.defaultBranch=main', '-c', 'commit.gpgsign=false', ...a], { cwd, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
const put = (repo, file, text = 'x\n') => { mkdirSync(path.dirname(path.join(repo, file)), { recursive: true }); writeFileSync(path.join(repo, file), text); };
const commit = repo => { git(repo, 'add', '-A'); git(repo, 'commit', '-qm', 'c'); };

const MAP = {
  root: 'V', builds: {}, protected: [`${GAME}/**`, '.github/**'], noTest: ['**/*.md', 'dev/logs/**'], generated: ['**/EF-*.html'], scan: ['tools'],
  suites: [{ id: 'ok', cmd: 'node tests/ok.cjs', cwd: 'tools/a' }, { id: 'bad', cmd: 'node tests/bad.cjs', cwd: 'tools/b' }, { id: 'long', cmd: 'node tests/long.cjs', cwd: 'tools/c', slow: true }, { id: 'half', cmd: 'node tests/half.cjs', cwd: 'tools/d' }],
  modules: [{ id: 'a', paths: ['tools/a/**'], tests: ['ok'] }, { id: 'b', paths: ['tools/b/**'], tests: ['bad'] }, { id: 'c', paths: ['tools/c/**'], tests: ['long'] }, { id: 'd', paths: ['tools/d/**'], tests: ['half'] }],
};

// a repository with an "origin" whose main holds the published game, and a work branch
function project() {
  const origin = tmp(), repo = tmp();
  git(origin, 'init', '-q', '--bare');
  git(repo, 'init', '-q');
  for (const f of ['select-tests.mjs', 'tasks.mjs']) { mkdirSync(path.join(repo, 'dev'), { recursive: true }); copyFileSync(path.join(DEV, f), path.join(repo, 'dev', f)); }
  put(repo, 'dev/test-map.json', JSON.stringify(MAP));
  put(repo, '.gitignore', 'dev/logs/\n');
  put(repo, `${GAME}/foo`, 'published game\nline two\nline three\n');
  put(repo, '.github/workflows/release.yml', 'on: push\n');
  put(repo, 'V/tools/a/tests/ok.cjs', '');
  put(repo, 'V/tools/b/tests/bad.cjs', 'process.exit(1)\n');
  put(repo, 'V/tools/c/tests/long.cjs', '');
  put(repo, 'V/tools/d/tests/half.cjs', 'console.log("one part SKIPPED")\n');
  commit(repo);
  git(repo, 'remote', 'add', 'origin', origin);
  git(repo, 'push', '-q', 'origin', 'main');
  git(repo, 'fetch', '-q', 'origin');
  git(repo, 'checkout', '-q', '-b', 'feature/work');
  return repo;
}
function select(repo, ...args) {
  const r = spawnSync(process.execPath, ['dev/select-tests.mjs', ...args], { cwd: repo, encoding: 'utf8' });
  const out = r.stdout + r.stderr;
  return { code: r.status, out, result: /^RESULT: (\w+)/m.exec(out)?.[1] };
}
const run = repo => select(repo, '--base', 'main', '--run');
const expect = (r, result, code) => { assert.equal(r.result, result, r.out); assert.equal(r.code, code, r.out); };

test('an unknown changed file is never a success', () => {
  const repo = project();
  put(repo, 'somewhere/else.js');
  const r = run(repo);
  expect(r, 'INCOMPLETE', 3);
  assert.match(r.out, /somewhere\/else\.js/);
});

test('an unknown file next to a passing suite is still incomplete', () => {
  const repo = project();
  put(repo, 'V/tools/a/x.js');
  put(repo, 'somewhere/else.js');
  expect(run(repo), 'INCOMPLETE', 3);
});

test('outcomes: PASS, FAIL, slow suite left out, skipped part, documents only', () => {
  let repo = project();
  put(repo, 'V/tools/a/x.js');
  expect(run(repo), 'PASS', 0);
  put(repo, 'V/tools/b/x.js');
  expect(run(repo), 'FAIL', 1);

  repo = project();
  put(repo, 'V/tools/c/x.js');
  const r = run(repo);
  expect(r, 'INCOMPLETE', 3);
  assert.match(r.out, /not verified.*long/i);
  expect(select(repo, '--base', 'main', '--run', '--slow'), 'PASS', 0);

  repo = project();
  put(repo, 'V/tools/d/x.js');
  expect(run(repo), 'INCOMPLETE', 3);

  repo = project();
  put(repo, 'notes.md');
  expect(run(repo), 'NO_TEST_REQUIRED', 0);
});

test('a generated file changed without any source is not a success', () => {
  const repo = project();
  put(repo, 'V/alpha/EF-Page.html');
  expect(run(repo), 'INCOMPLETE', 3);
});

test('listing without --run claims nothing', () => {
  const repo = project();
  put(repo, 'V/tools/a/x.js');
  expect(select(repo, '--base', 'main'), 'INCOMPLETE', 3);
});

const protectedCases = {
  'renamed out, committed': r => { renameSync(path.join(r, GAME, 'foo'), path.join(r, 'moved.md')); commit(r); },
  'renamed out, staged': r => git(r, 'mv', `${GAME}/foo`, 'moved.md'),
  'renamed out, not staged': r => renameSync(path.join(r, GAME, 'foo'), path.join(r, 'moved.md')),
  'renamed into': r => { put(r, 'note.md'); commit(r); git(r, 'mv', 'note.md', `${GAME}/note.md`); },
  'edited, staged, then edited back in the working tree': r => { put(r, `${GAME}/foo`, 'changed\n'); git(r, 'add', '-A'); put(r, `${GAME}/foo`, 'published game\nline two\nline three\n'); },
  'edited, not staged': r => put(r, `${GAME}/foo`, 'changed\n'),
  'edited, committed': r => { put(r, `${GAME}/foo`, 'changed\n'); commit(r); },
  'deleted': r => unlinkSync(path.join(r, GAME, 'foo')),
  'deleted, committed': r => { unlinkSync(path.join(r, GAME, 'foo')); commit(r); },
  'untracked': r => put(r, `${GAME}/new.js`),
  'untracked, name with space, umlaut and newline': r => put(r, `${GAME}/a b ä\nc.js`),
  'release workflow': r => put(r, '.github/workflows/release.yml', 'on: tag\n'),
};
for (const [name, change] of Object.entries(protectedCases)) {
  test(`protected path: ${name}`, () => {
    const repo = project();
    change(repo);
    const r = run(repo);
    expect(r, 'FAIL', 1);
    assert.match(r.out, /PROTECTED/);
  });
}

test('protected paths cannot be left out with --all, --suite or a late --base', () => {
  const repo = project();
  renameSync(path.join(repo, GAME, 'foo'), path.join(repo, 'moved.md'));
  commit(repo);
  for (const args of [['--all', '--slow', '--run'], ['--suite', 'ok', '--run'], ['--base', 'HEAD', '--run']]) {
    const r = select(repo, ...args);
    expect(r, 'FAIL', 1);
    assert.match(r.out, /PROTECTED/, args.join(' '));
  }
});

test('without origin/main the committed changes cannot be checked: never a success', () => {
  const repo = project();
  git(repo, 'update-ref', '-d', 'refs/remotes/origin/main');
  put(repo, 'V/tools/a/x.js');
  const r = select(repo, '--base', 'main', '--run');
  expect(r, 'INCOMPLETE', 3);
  assert.match(r.out, /origin\/main/);
});

test('--suite alone never claims that the change is verified', () => {
  const repo = project();
  expect(select(repo, '--suite', 'ok', '--run'), 'INCOMPLETE', 3);
  expect(select(repo, '--suite', 'bad', '--run'), 'FAIL', 1);
});

test('a test script that no suite runs is reported', () => {
  const repo = project();
  put(repo, 'V/tools/a/tests/forgotten.cjs');
  const r = run(repo);
  expect(r, 'INCOMPLETE', 3);
  assert.match(r.out, /NOT IN THE MAP[\s\S]*forgotten\.cjs/);
});

// ---- tasks.mjs ----
const task = (id, owner, status, dependsOn = [], blockers = []) => ({ id, title: id, owner, status, dependsOn, blockers });
const file = (owner, tasks) => JSON.stringify({ owner, tasks });
const STATE = JSON.stringify({ owners: { claude1: { taskRef: 'origin/feature/one' }, claude2: { taskRef: 'origin/feature/two' } } });
function parallel({ one, two, local2 }) {
  const repo = project();
  put(repo, 'dev/PROJECT_STATE.json', STATE);
  put(repo, 'dev/tasks/claude1.json', file('claude1', one));
  put(repo, 'dev/tasks/claude2.json', file('claude2', local2 ?? two ?? []));
  commit(repo);
  git(repo, 'push', '-q', 'origin', 'HEAD:feature/one');
  if (two) {
    git(repo, 'checkout', '-q', '-b', 'tmp');
    put(repo, 'dev/tasks/claude2.json', file('claude2', two));
    git(repo, 'add', '-A'); git(repo, 'commit', '-qm', 'c', '--allow-empty');
    git(repo, 'push', '-q', 'origin', 'HEAD:feature/two');
    git(repo, 'checkout', '-q', 'feature/work');
  }
  return repo;
}
const tasks = (repo, ...args) => { const r = spawnSync(process.execPath, ['dev/tasks.mjs', ...args], { cwd: repo, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };

test('tasks: the default reads the other developer from the remote branch, not the local copy', () => {
  const repo = parallel({ one: [task('A', 'claude1', 'planned', ['B'])], two: [task('B', 'claude2', 'accepted')], local2: [task('B', 'claude2', 'planned')] });
  const r = tasks(repo, 'ready');
  assert.match(r.out, /claude2: REMOTE/);
  assert.match(r.out, /^A\s/m, r.out);
});

test('tasks: cached and local information are labelled and approve nothing', () => {
  const repo = parallel({ one: [task('A', 'claude1', 'planned', ['B'])], two: [task('B', 'claude2', 'accepted')] });
  tasks(repo);
  let r = tasks(repo, 'ready', '--offline');
  assert.match(r.out, /claude2: CACHED/);
  assert.doesNotMatch(r.out, /^A\s/m, r.out);
  r = tasks(repo, 'ready', '--local');
  assert.match(r.out, /claude2: LOCAL/);
  assert.doesNotMatch(r.out, /^A\s/m, r.out);
  git(repo, 'remote', 'set-url', 'origin', path.join(tmpdir(), 'no-such-repository'));
  r = tasks(repo, 'ready');
  assert.match(r.out, /claude2: STALE/);
  assert.doesNotMatch(r.out, /^A\s/m, r.out);
});

test('tasks: a missing file is MISSING or LOCAL, never approval', () => {
  const repo = parallel({ one: [task('A', 'claude1', 'planned', ['B'])] });
  unlinkSync(path.join(repo, 'dev/tasks/claude2.json'));
  git(repo, 'push', '-q', 'origin', '--delete', 'feature/one');
  const r = tasks(repo, 'blocked');
  assert.match(r.out, /claude2: MISSING/);
  assert.match(r.out, /waits for B \(unknown task\)/);
  assert.equal(r.code, 1);
});

test('tasks: delivered is not accepted', () => {
  const repo = parallel({ one: [task('A', 'claude1', 'planned', ['B'])], two: [task('B', 'claude2', 'review')] });
  assert.doesNotMatch(tasks(repo, 'ready').out, /^A\s/m);
});

test('tasks: duplicate ids, missing dependencies, cycles and foreign owners are problems', () => {
  const repo = parallel({ one: [task('A', 'claude1', 'planned', ['C']), task('C', 'claude1', 'planned', ['A']), task('D', 'claude1', 'planned', ['NOPE']), task('E', 'claude2', 'planned')], two: [task('A', 'claude2', 'accepted')] });
  const r = tasks(repo);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /PROBLEM: duplicate task id A/);
  assert.match(r.out, /PROBLEM: dependency cycle .*C/);
  assert.match(r.out, /PROBLEM: D depends on unknown task NOPE/);
  assert.match(r.out, /PROBLEM: E in claude1\.json names owner claude2/);
  assert.doesNotMatch(tasks(repo, 'ready').out, /^(A|C|D|E)\s/m);
});

test('tasks: a newer file of the owner on another branch is reported as possibly stale', () => {
  const repo = parallel({ one: [], two: [task('B', 'claude2', 'planned')] });
  git(repo, 'checkout', '-q', '-b', 'newer', 'tmp');
  put(repo, 'dev/tasks/claude2.json', file('claude2', [task('B', 'claude2', 'accepted')]));
  git(repo, 'add', '-A');
  execFileSync('git', ['-c', 'user.email=t@example.invalid', '-c', 'user.name=t', 'commit', '-qm', 'c'], { cwd: repo, env: { ...process.env, GIT_COMMITTER_DATE: '2099-01-01T00:00:00Z' } });
  git(repo, 'push', '-q', 'origin', 'HEAD:feature/newer');
  git(repo, 'checkout', '-q', 'feature/work');
  const r = tasks(repo);
  assert.match(r.out, /claude2: STALE.*feature\/newer/, r.out);
});

// ---- the real files of this checkout ----
test('the map, the project state and the task files of this checkout are consistent', () => {
  const map = JSON.parse(readFileSync(path.join(DEV, 'test-map.json'), 'utf8')), ids = map.suites.map(s => s.id);
  assert.equal(new Set(ids).size, ids.length, 'suite ids are unique');
  for (const m of map.modules) for (const t of m.tests) assert.ok(ids.includes(t), `${m.id} names unknown suite ${t}`);
  JSON.parse(readFileSync(path.join(DEV, 'PROJECT_STATE.json'), 'utf8'));
  for (const f of readdirSync(path.join(DEV, 'tasks'))) for (const t of JSON.parse(readFileSync(path.join(DEV, 'tasks', f), 'utf8')).tasks) assert.equal(t.owner, f.slice(0, -5), `${t.id} in ${f}`);
});
