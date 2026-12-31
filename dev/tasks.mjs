#!/usr/bin/env node
// Task graph from dev/tasks/<owner>.json.  Usage: node dev/tasks.mjs [all|ready|blocked|deps <id>] [--refs]
// --refs reads each owner's file from the ref named in dev/PROJECT_STATE.json (fetch first, see dev/PARALLEL.md), so nothing has to be merged.
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dev = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(dev);
const args = process.argv.slice(2), refs = args.includes('--refs'), words = args.filter(a => a !== '--refs');
const [cmd = 'all', arg] = words;
const DONE = new Set(['done', 'accepted']);
const state = JSON.parse(readFileSync(path.join(dev, 'PROJECT_STATE.json'), 'utf8'));

const tasks = [], notes = [];
for (const file of readdirSync(path.join(dev, 'tasks')).filter(f => f.endsWith('.json')).sort()) {
  const owner = file.slice(0, -5), ref = state.owners?.[owner]?.taskRef;
  let text = null, from = 'local';
  if (refs && ref) {
    try { text = execFileSync('git', ['show', `${ref}:dev/tasks/${file}`], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); from = ref; }
    catch { notes.push(`${owner}: no task file on ${ref}, local copy used`); }
  }
  text ??= readFileSync(path.join(dev, 'tasks', file), 'utf8');
  for (const t of JSON.parse(text).tasks) tasks.push({ ...t, from });
}
const byId = new Map();
for (const t of tasks) { if (byId.has(t.id)) notes.push(`duplicate id ${t.id}`); byId.set(t.id, t); }

const missing = t => (t.dependsOn || []).filter(d => !DONE.has(byId.get(d)?.status));
const isBlocked = t => !DONE.has(t.status) && (t.status === 'blocked' || missing(t).length > 0 || (['planned', 'ready'].includes(t.status) && (t.blockers || []).length > 0));
const isReady = t => ['planned', 'ready'].includes(t.status) && !missing(t).length && !(t.blockers || []).length;
const line = t => {
  const why = [...missing(t).map(d => `waits for ${d} (${byId.get(d)?.status ?? 'unknown task'})`), ...(t.blockers || [])];
  return `${t.id.padEnd(16)} ${t.owner.padEnd(8)} ${t.status.padEnd(12)} ${t.result ?? '-'}  ${t.title}${why.length ? `\n${' '.repeat(40)}${why.join('; ')}` : ''}`;
};

if (cmd === 'deps') {
  if (!byId.has(arg)) { console.error(`unknown task: ${arg ?? '(none given)'}`); process.exit(2); }
  const walk = (id, depth, seen) => {
    const t = byId.get(id);
    console.log(`${'  '.repeat(depth)}${id}: ${t ? t.status : 'UNKNOWN TASK'}${seen.has(id) ? ' (cycle)' : ''}`);
    if (t && !seen.has(id)) for (const d of t.dependsOn || []) walk(d, depth + 1, new Set([...seen, id]));
  };
  walk(arg, 0, new Set());
  const users = tasks.filter(t => (t.dependsOn || []).includes(arg)).map(t => t.id);
  console.log(`needed by: ${users.join(', ') || 'nothing'}`);
} else {
  const pick = { all: () => true, ready: isReady, blocked: isBlocked }[cmd];
  if (!pick) { console.error('usage: node dev/tasks.mjs [all|ready|blocked|deps <id>] [--refs]'); process.exit(2); }
  const list = tasks.filter(pick);
  console.log(list.length ? list.map(line).join('\n') : `no ${cmd} task`);
}
for (const n of notes) console.log(`note: ${n}`);
