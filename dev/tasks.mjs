#!/usr/bin/env node
// Task graph from dev/tasks/<owner>.json.  Usage: node dev/tasks.mjs [all|ready|blocked|deps <id>] [--offline|--local]
// Default: each owner's file is read from the branch named in dev/PROJECT_STATE.json, after fetching it. Nothing is merged.
//   REMOTE  fetched just now          CACHED  --offline: as of the last fetch      STALE  fetch failed, or a newer file elsewhere
//   LOCAL   this checkout's copy      MISSING no file at all
// A task is only "ready" when every dependency is "accepted" and known from REMOTE information.
// Exit: 0 fine, 1 the graph has problems, 3 a file is missing, 2 wrong use.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dev = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(dev);
const args = process.argv.slice(2), flags = args.filter(a => a.startsWith('--')), [cmd = 'all', arg] = args.filter(a => !a.startsWith('--'));
const local = flags.includes('--local'), offline = flags.includes('--offline');
const usage = () => { console.error('usage: node dev/tasks.mjs [all|ready|blocked|deps <id>] [--offline|--local]'); process.exit(2); };
if (!['all', 'ready', 'blocked', 'deps'].includes(cmd) || flags.some(f => !['--local', '--offline', '--refs'].includes(f))) usage();
const STATUSES = ['planned', 'ready', 'active', 'in_progress', 'blocked', 'review', 'accepted', 'unconfirmed'];

const git = (...a) => { try { return execFileSync('git', a, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], timeout: 90000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }).toString(); } catch { return null; } };
const state = JSON.parse(readFileSync(path.join(dev, 'PROJECT_STATE.json'), 'utf8'));
const fetched = local || offline ? false : git('fetch', '-q', '--no-tags', '--prune', 'origin', '+refs/heads/feature/*:refs/remotes/origin/feature/*') !== null;
const branches = local ? [] : (git('for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin/feature') || '').split('\n').filter(Boolean);

const localDir = path.join(dev, 'tasks');
const owners = [...new Set([...Object.keys(state.owners || {}), ...(existsSync(localDir) ? readdirSync(localDir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)) : [])])].sort();
const tasks = [], sources = {}, notes = [], problems = [];
for (const owner of owners) {
  const rel = `dev/tasks/${owner}.json`, ref = state.owners?.[owner]?.taskRef;
  const here = existsSync(path.join(root, rel)) ? readFileSync(path.join(root, rel), 'utf8') : null;
  let text = !local && ref ? git('show', `${ref}:${rel}`) : null, source = null, detail = '';
  if (text !== null) {
    source = fetched ? 'REMOTE' : offline ? 'CACHED' : 'STALE';
    detail = `${ref}, file of ${git('log', '-1', '--format=%h %cs', ref, '--', rel)?.trim() || 'unknown date'}${!fetched && !offline ? ' (fetch failed)' : ''}`;
    // the owner may have moved to another branch: then the named one is old
    const time = r => Number(git('log', '-1', '--format=%ct', r, '--', rel)?.trim() || 0);
    const newer = branches.filter(r => r !== ref && time(r) > time(ref) && git('show', `${r}:${rel}`) !== text);
    if (newer.length) { source = 'STALE'; detail += `; newer version on ${newer.join(', ')} (taskRef in PROJECT_STATE.json outdated?)`; }
    if (here !== null && here !== text) notes.push(`${owner}: the local copy differs from ${ref} (unpushed, or this checkout is older); the remote one is used`);
  } else if (here !== null) {
    text = here; source = 'LOCAL';
    detail = local ? 'this checkout, as asked' : `this checkout, not necessarily the owner's state: no file on ${ref || '(no taskRef)'}`;
  } else { source = 'MISSING'; detail = `no file on ${ref || '(no taskRef)'} and none here`; }
  sources[owner] = { source, detail };
  if (text === null) continue;
  let list;
  try { list = JSON.parse(text).tasks; if (!Array.isArray(list)) throw new Error('no task list'); }
  catch (e) { sources[owner] = { source: 'MISSING', detail: `file not readable: ${e.message}` }; continue; }
  for (const t of list) {
    if (t.owner !== owner) problems.push(`${t.id} in ${owner}.json names owner ${t.owner}; every developer writes only the own file`);
    if (!STATUSES.includes(t.status)) problems.push(`${t.id} has unknown status "${t.status}"`);
    tasks.push({ ...t, file: owner, source });
  }
}

// ---- the graph
const byId = new Map(), bad = new Set();
for (const t of tasks) {
  if (byId.has(t.id)) { problems.push(`duplicate task id ${t.id} (${byId.get(t.id).file}.json and ${t.file}.json)`); bad.add(t.id); }
  else byId.set(t.id, t);
  if (t.owner !== t.file) bad.add(t.id);
}
for (const t of tasks) for (const d of t.dependsOn || []) if (!byId.has(d)) problems.push(`${t.id} depends on unknown task ${d}`);
const done = new Set(), stack = [];
const visit = id => {
  if (done.has(id) || !byId.has(id)) return;
  const at = stack.indexOf(id);
  if (at >= 0) { const loop = stack.slice(at); problems.push(`dependency cycle ${[...loop, id].join(' -> ')}`); loop.forEach(x => bad.add(x)); return; }
  stack.push(id);
  for (const d of byId.get(id).dependsOn || []) visit(d);
  stack.pop(); done.add(id);
};
[...byId.keys()].forEach(visit);

const waits = t => (t.dependsOn || []).flatMap(d => {
  const dep = byId.get(d);
  if (!dep) return [`waits for ${d} (unknown task)`];
  if (dep.status !== 'accepted') return [`waits for ${d} (${dep.status}, not accepted)`];
  return dep.source === 'REMOTE' ? [] : [`waits for ${d} (accepted only according to ${dep.source} information)`];
});
const why = t => [...waits(t), ...(t.blockers || []), ...(bad.has(t.id) ? ['see PROBLEM below'] : [])];
const open = t => ['planned', 'ready'].includes(t.status);
const pick = {
  all: () => true,
  ready: t => open(t) && !why(t).length,
  blocked: t => t.status !== 'accepted' && (t.status === 'blocked' || waits(t).length > 0 || bad.has(t.id) || (open(t) && why(t).length > 0)),
}[cmd];
const line = t => `${t.id.padEnd(16)} ${t.owner.padEnd(8)} ${t.status.padEnd(11)} ${t.source.padEnd(7)} ${t.result ?? '-'}  ${t.title}${why(t).length ? `\n${' '.repeat(44)}${why(t).join('; ')}` : ''}`;

for (const o of owners) console.log(`${o}: ${sources[o].source}  ${sources[o].detail}`);
if (cmd === 'deps') {
  if (!byId.has(arg)) { console.error(`unknown task: ${arg ?? '(none given)'}`); process.exit(2); }
  const walk = (id, depth, seen) => {
    const t = byId.get(id);
    console.log(`${'  '.repeat(depth)}${id}: ${t ? `${t.status} [${t.source}]` : 'UNKNOWN TASK'}${seen.has(id) ? ' (cycle)' : ''}`);
    if (t && !seen.has(id)) for (const d of t.dependsOn || []) walk(d, depth + 1, new Set([...seen, id]));
  };
  walk(arg, 0, new Set());
  console.log(`needed by: ${tasks.filter(t => (t.dependsOn || []).includes(arg)).map(t => t.id).join(', ') || 'nothing'}`);
} else {
  const list = tasks.filter(pick);
  console.log(list.length ? list.map(line).join('\n') : `no ${cmd} task`);
}
for (const n of notes) console.log(`note: ${n}`);
for (const p of problems) console.log(`PROBLEM: ${p}`);
process.exit(problems.length ? 1 : Object.values(sources).some(s => s.source === 'MISSING') ? 3 : 0);
