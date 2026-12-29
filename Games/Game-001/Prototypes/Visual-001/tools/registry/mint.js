// Mints registry IDs ONCE. Run after adding records or after the model gained objects:  node tools/registry/mint.js
//   - registry/instances/mine.s3.json: one stable instance ID per object of the level-40 mine model (<part type>#<socket key>),
//     stored with the centre of the object. Later builds find an object by its part type, layer and position, never by its order.
//   - registry/LOCK.json: every minted ID with what it was minted for. A minted ID is never given to something else; an ID that is
//     no longer used must be listed under "retired" with its replacement (edit LOCK.json by hand for that and say why in "history").
// Existing entries are never changed by this tool. An object that moved by more than 0.02 tile is reported by the build; after checking
// the reason, re-run with  --moved "<reason>"  to store the new centres under the same IDs (counts per part type and layer must agree).
'use strict';
const fs = require('node:fs'), path = require('node:path'), lib = require('./lib.js');
const dir = process.argv.includes('--dir') ? process.argv[process.argv.indexOf('--dir') + 1] : path.join(lib.ROOT, 'registry');
const movedAt = process.argv.indexOf('--moved'), moved = movedAt > 0 ? process.argv[movedAt + 1] : null, ownerCsv = process.argv.includes('--owner-index') ? process.argv[process.argv.indexOf('--owner-index') + 1] : null;
const reg = lib.load(dir), lock = reg.lock; lock.ids = lock.ids || {}; lock.retired = lock.retired || {}; lock.owner_index = lock.owner_index || {}; lock.history = lock.history || [];
const recs = [].concat(...reg.systems.map(s => s.records)), byKey = new Map(recs.filter(r => r.source_key !== undefined).map(r => [r.source_key, r]));
const inst = reg.instances.slice(), pool = new Map(); for (const x of inst) { const k = x.id.split('#')[0] + '|' + x.to; (pool.get(k) || pool.set(k, []).get(k)).push(x); }
const used = new Set(), todo = [], pad = n => String(n).padStart(2, '0'); let added = 0, shifted = 0;
reg.measured.objects.forEach((o, i) => { const r = byKey.get(o.comp); if (!r) throw new Error('component without a record: ' + o.comp); const c = lib.centre(o), sz = lib.sizeOf(o), list = pool.get(r.id + '|' + o.to) || []; let best = null, bd = 1e9;
  for (const x of list) { if (used.has(x.id)) continue; const d = lib.socketDist(x, c, sz); if (d < bd) { bd = d; best = x; } }
  if (best && bd <= 0.02) used.add(best.id); else todo.push({ o, r, c, sz }); });
for (const t of todo) { const list = (pool.get(t.r.id + '|' + t.o.to) || []).filter(x => !used.has(x.id));
  if (moved && list.length) { let best = list[0], bd = 1e9; for (const x of list) { const d = lib.socketDist(x, t.c, t.sz); if (d < bd) { bd = d; best = x; } } best.c = t.c; best.s = t.sz; used.add(best.id); shifted++; continue; }
  const n = inst.filter(x => x.id.split('#')[0] === t.r.id).length + 1 + Object.keys(lock.retired).filter(k => k.split('#')[0] === t.r.id).length, x = { id: t.r.id + '#' + pad(n), to: t.o.to, c: t.c, s: t.sz }; inst.push(x); used.add(x.id); added++; }
let ids = 0; for (const r of recs) if (!(r.id in lock.ids)) { lock.ids[r.id] = r.source_key !== undefined ? 'component:' + r.source_key : 'record'; ids++; }
for (const x of inst) if (!(x.id in lock.ids)) { lock.ids[x.id] = 'instance:' + x.to; ids++; }
if (ownerCsv) for (const l of fs.readFileSync(ownerCsv, 'utf8').trim().split('\n').slice(1)) { const m = /^([^,]+),("(?:[^"]|"")*"|[^,]*),/.exec(l); const a = m[1], c = m[2].replace(/^"|"$/g, '').replace(/""/g, '"'); if (!(a in lock.owner_index)) lock.owner_index[a] = c; }
if (ids || added || shifted) lock.history.push({ registry_version: reg.root.registry_version, minted_ids: ids, new_instances: added, moved_instances: shifted, note: moved || (lock.history.length ? 'extension' : 'first mint: model 006.0 of the level-40 mine and the inventory of all other systems') });
fs.mkdirSync(path.join(dir, 'instances'), { recursive: true });
fs.writeFileSync(path.join(dir, 'instances', 'mine.s3.json'), '{\n "what": "Minted instance IDs of the level-40 mine model. c = centre and s = size of the object in mine plot tiles when it was minted (its socket). Written by tools/registry/mint.js; never renumber.",\n "instances": [\n' + inst.map(x => '  ' + JSON.stringify(x)).join(',\n') + '\n ]\n}\n');
const sect = (k, o) => ' ' + JSON.stringify(k) + ': {\n' + Object.keys(o).map(i => '  ' + JSON.stringify(i) + ': ' + JSON.stringify(o[i])).join(',\n') + '\n }';
fs.writeFileSync(path.join(dir, 'LOCK.json'), '{\n "what": "Ledger of minted IDs: ID -> what it was minted for. Never reassign; retire with a replacement.",\n' + sect('ids', lock.ids) + ',\n' + sect('retired', lock.retired) + ',\n' + sect('owner_index', lock.owner_index) + ',\n "history": ' + JSON.stringify(lock.history) + '\n}\n');
console.log('minted', ids, 'IDs,', added, 'new instances,', shifted, 'moved;', inst.length, 'instances,', Object.keys(lock.ids).length, 'IDs in the ledger');
