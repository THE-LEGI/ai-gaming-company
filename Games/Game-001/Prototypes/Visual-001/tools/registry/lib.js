// Object registry: loading, inheritance, measured data, validation. No dependency outside node and the prototype's own sources.
// The registry (registry/*.json, registry/systems/*.json) says WHAT an object is and where its numbers live; this file reads the
// numbers from the measured files (model dump, manifests, design) so that no geometry constant is typed twice.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const CLASSES = ['assembly', 'part_type', 'instance', 'material', 'effect', 'geometry_helper', 'screen_control'];
const STATUS = ['verified', 'approximated', 'pending', 'failed'];
// required data of RULES.md section 2 (identity, geometry, behaviour, view, evidence)
const REQUIRED = { identity: ['de', 'en', 'function', 'class', 'owner', 'stage', 'source', 'runtime_key', 'axes'],
  geometry: ['dimensions', 'bounds', 'pivot', 'parent', 'supports', 'joints', 'ports', 'drive', 'motion', 'limits', 'rest_pose', 'swept'],
  behaviour: ['states', 'interlocks', 'contacts', 'gaps', 'forbidden', 'material_responsibility', 'collision'],
  view: ['visibility', 'solidity', 'depth', 'cutaway', 'selection', 'shadow_light', 'modes'], evidence: ['evidence', 'tests', 'status'] };
const ALL_REQUIRED = [].concat(...Object.values(REQUIRED));
const ID_RE = /^[a-z0-9_]+(\.[a-z0-9_]+)*$/, TOL = 0.012;       // TOL: two measured boxes closer than this (tiles) count as touching
const r4 = v => Math.round(v * 1e4) / 1e4;
const gap = (a, b) => Math.max(a.min[0] - b.max[0], b.min[0] - a.max[0], a.min[1] - b.max[1], b.min[1] - a.max[1], a.min[2] - b.max[2], b.min[2] - a.max[2]);
const union = list => list.reduce((u, o) => ({ min: u.min.map((v, i) => Math.min(v, o.min[i])), max: u.max.map((v, i) => Math.max(v, o.max[i])) }), { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] });
const centre = b => b.min.map((v, i) => r4((v + b.max[i]) / 2)), sizeOf = b => b.min.map((v, i) => r4(b.max[i] - v));
// distance of a measured object from a minted socket: centre and size together (concentric parts differ by size)
const socketDist = (x, c, s) => Math.max(...x.c.map((v, k) => Math.abs(v - c[k])), ...(x.s ? x.s.map((v, k) => Math.abs(v - s[k])) : [0]));
// body of the model -> swept-volume group of the runtime pack
const SWEEP_OF = { sheave1: 'sheave1', sheave2: 'sheave2', keps_n: 'keps_n', keps_p: 'keps_p', bankgate: 'bankgate', ram_tube: 'ram', ram_head: 'ram', pawl: 'ram', coupling: 'coupling', drum: 'drum', shoe_n: 'shoe_n', shoe_p: 'shoe_p', cradle: 'cradle', barrel: 'cylinder', rod: 'cylinder', gate: 'gate', cage: 'cage', counter: 'counter', tub: 'bank', door: 'bank' };

function load(dir) {
  dir = dir || path.join(ROOT, 'registry');
  const root = J(path.join(dir, 'registry.json')), defs = J(path.join(dir, 'definitions.json')).records, mats = J(path.join(dir, 'materials.json')).records;
  const systems = root.systems.map(s => Object.assign({}, s, J(path.join(dir, s.file))));
  const lock = fs.existsSync(path.join(dir, 'LOCK.json')) ? J(path.join(dir, 'LOCK.json')) : { ids: {}, retired: {}, owner_index: {}, history: [] };
  const instFile = path.join(dir, 'instances', 'mine.s3.json'), instances = fs.existsSync(instFile) ? J(instFile).instances : [];
  const measured = J(path.join(dir, 'measured', 'mine_s3_objects.json'));
  return { dir, root, defs, mats, systems, lock, instances, measured };
}
// the files of the model that are read, never copied
function sources(base) {
  base = base || ROOT; const m = path.join(base, 'handover', '3d', 'mine_s3');
  return { components: J(path.join(m, 'mine_s3_components.json')), inventory: J(path.join(m, 'INVENTORY.json')), passes: J(path.join(m, 'mine_s3_passes.json')), runtime: J(path.join(m, 'runtime', 'mine_s3_runtime.json')), motion: J(path.join(m, 'mine_s3_motion.json')) };
}
// every runtime key of the mine manifest that must have exactly one owner
function runtimeKeys(rt) {
  const k = []; for (const g of ['sprites', 'framesets', 'textures', 'texture_instances', 'fronts', 'clips', 'ports', 'files']) for (const n of Object.keys(rt[g])) k.push(g + '.' + n);
  for (const c of new Set(rt.recipe.filter(s => s.call).map(s => s.call))) k.push('recipe_calls.' + c);
  rt.lamps.forEach(l => k.push('lamps.' + l.name)); rt.hoses.forEach((h, i) => k.push('hoses.' + i));
  k.push('coupling', 'sight_glass', 'ropes.rope1', 'ropes.rope2', 'ropes.drum', 'ropes.sheaves', 'ropes.deck_slot', 'keps'); return k;
}

// a site of a certain kind; it depends only on the sources, so it is made once per stage
const kindSites = new Map(), siteOfKind = (Site, D, key, o) => { const k = JSON.stringify([key, o]); return kindSites.get(k) || kindSites.set(k, Site.create(D, Object.assign({ biome: 'alpine', seed: 7 }, o))).get(k); };

function build(reg, src, opt) {
  opt = opt || {}; const E = [], Wn = [], err = (code, msg) => E.push({ code, msg }), warn = (code, msg) => Wn.push({ code, msg });
  const all = new Map(), sysOf = new Map();
  const put = (r, sys) => { if (!r.id || !ID_RE.test(r.id)) err('bad-id', 'id does not follow the grammar: ' + JSON.stringify(r.id)); if (all.has(r.id)) err('duplicate-id', 'ID used twice: ' + r.id); else { all.set(r.id, r); sysOf.set(r.id, sys); } };
  reg.defs.forEach(r => put(r, 'definitions')); reg.mats.forEach(r => put(r, 'materials')); reg.systems.forEach(s => s.records.forEach(r => put(r, s.id)));
  const recs = [].concat(...reg.systems.map(s => s.records));
  // ---- inheritance: record > owner.defaults > definition chain
  const chain = r => { const out = [], seen = new Set(); let d = r.extends; while (d) { if (seen.has(d)) { err('extends-cycle', 'definition cycle at ' + d); break; } seen.add(d); const o = all.get(d); if (!o) { err('missing-definition', r.id + ' extends unknown ' + d); break; } out.push(o); d = o.extends; } return out; };
  const field = (r, f) => { if (r[f] !== undefined) return { v: r[f], from: 'own' }; const o = r.owner && all.get(r.owner); if (r.class !== 'assembly' && o && o.defaults && o.defaults[f] !== undefined) return { v: o.defaults[f], from: 'owner ' + o.id };
    for (const d of chain(r)) if (d[f] !== undefined) return { v: d[f], from: d.id }; return null; };
  // ---- classes, owners, orphans
  const rootIds = recs.filter(r => r.owner === null).map(r => r.id); if (rootIds.length !== 1) err('root', 'exactly one record may have no owner; found: ' + rootIds.join(', '));
  for (const r of recs) {
    if (!CLASSES.includes(r.class)) err('bad-class', r.id + ': class ' + r.class);
    if (r.owner === null) continue;
    const o = all.get(r.owner); if (!o) { err('orphan-parent', r.id + ': owner ' + r.owner + ' does not exist'); continue; }
    if (o.class !== 'assembly') err('owner-not-assembly', r.id + ': owner ' + r.owner + ' is a ' + o.class);
  }
  const reach = new Set(rootIds); for (let grew = true; grew;) { grew = false; for (const r of recs) if (!reach.has(r.id) && r.owner && reach.has(r.owner)) { reach.add(r.id); grew = true; } }
  for (const r of recs) if (!reach.has(r.id) && all.get(r.owner)) err('orphan', r.id + ' is not reachable from the root (owner cycle)');
  // ---- the level-40 mine: components, instances, counts
  const M = reg.measured, objs = M.objects.map((o, i) => Object.assign({ i, kind: o.to === 'ground' ? 'ground' : o.to.startsWith('sweep:') ? 'sweep' : 'part' }, o));
  const byKey = new Map(); for (const r of recs) if (r.source_key !== undefined && sysOf.get(r.id) === 'mine.s3') { if (byKey.has(r.source_key)) err('component-owned-twice', 'component "' + r.source_key + '" is owned by ' + byKey.get(r.source_key).id + ' and ' + r.id); else byKey.set(r.source_key, r); }
  const comps = src.components.components;
  for (const c of Object.keys(comps)) if (!byKey.has(c)) err('unowned-component', 'inventory group "' + c + '" has no registry record');
  for (const o of objs) if (!byKey.has(o.comp)) err('unowned-object', 'model object of component "' + o.comp + '" (' + o.to + ') has no registry record');
  for (const [k, r] of byKey) if (!comps[k] && !objs.some(o => o.comp === k)) err('stale-record', r.id + ' names component "' + k + '" which the model no longer has');
  // instances: every measured object matches exactly one minted instance of its type and layer, by position (never by order)
  const inst = reg.instances.map(x => Object.assign({}, x)), instById = new Map(); for (const x of inst) { if (instById.has(x.id) || all.has(x.id)) err('duplicate-id', 'instance ID used twice: ' + x.id); instById.set(x.id, x); const t = x.id.split('#')[0]; if (!all.has(t)) err('orphan-parent', 'instance ' + x.id + ': part type ' + t + ' does not exist'); }
  const pool = new Map(); for (const x of inst) { const k = x.id.split('#')[0] + '|' + x.to; (pool.get(k) || pool.set(k, []).get(k)).push(x); }
  const bbox = o => ({ min: o.min, max: o.max });
  for (const o of objs) { const r = byKey.get(o.comp); if (!r) continue; const c = centre(bbox(o)), sz = sizeOf(bbox(o)), list = pool.get(r.id + '|' + o.to) || []; let best = null, bd = 1e9;
    for (const x of list) { if (x.obj !== undefined) continue; const d = socketDist(x, c, sz); if (d < bd) { bd = d; best = x; } }
    if (best && bd <= 0.02) { best.obj = o.i; o.inst = best.id; } else err('unminted-instance', 'object ' + o.i + ' of "' + o.comp + '" (' + o.to + ') at ' + c.join(', ') + ' matches no minted instance (moved, new, or not minted: node tools/registry/mint.js)'); }
  for (const x of inst) if (x.obj === undefined && all.has(x.id.split('#')[0])) err('lost-instance', 'minted instance ' + x.id + ' has no object in the model any more (retire it explicitly)');
  // counts of the delivered inventory against the model dump and the registry
  const cnt = { groups: Object.keys(comps).length, entries: Object.values(comps).reduce((a, c) => a + c.objects, 0), parts: objs.filter(o => o.kind === 'part').length, sweeps: objs.filter(o => o.kind === 'sweep').length, ground: objs.filter(o => o.kind === 'ground').length, total: objs.length,
    sweepGroups: new Set(objs.filter(o => o.kind === 'sweep').map(o => o.to)).size, idPass: Object.keys(src.passes.object_ids).length, idPassParts: Object.keys(src.passes.object_ids).filter(k => !/@ sweep:/.test(k)).length, instances: inst.length,
    partTypes: recs.filter(r => sysOf.get(r.id) === 'mine.s3' && r.class === 'part_type' && comps[r.source_key]).length };
  const inv = src.inventory.counts, io = inv.objects;
  const same = (name, a, b) => { if (a !== b) err('count-mismatch', name + ': ' + a + ' against ' + b); };
  same('component groups (inventory / components file)', inv.components, cnt.groups); same('object entries (inventory / sum of components)', inv.objects_static_and_movable, cnt.entries); same('object entries (model dump)', cnt.parts, cnt.entries);
  same('swept helpers', io['swept volumes'], cnt.sweeps); same('ground entries', io.ground, cnt.ground); same('all objects', io.total, cnt.total); same('ID-pass values', inv.object_ids, cnt.idPass); same('part types in the registry', cnt.partTypes, cnt.groups);
  for (const c of Object.keys(comps)) { const n = objs.filter(o => o.comp === c && o.kind === 'part').length; if (n !== comps[c].objects) err('count-mismatch', 'component "' + c + '": ' + comps[c].objects + ' in the components file, ' + n + ' in the model dump'); }
  // ID-pass values: one per (component, layer); they name pixels, not instances
  const passOf = new Map(); for (const k of Object.keys(src.passes.object_ids)) { const [c, to] = k.split(' @ '); const r = byKey.get(c); if (!r) err('unowned-id-pass', 'ID-pass value "' + k + '" has no registry record'); else (passOf.get(r.id) || passOf.set(r.id, {}).get(r.id))[to] = src.passes.object_ids[k]; }
  // ---- runtime keys of the manifest: owned exactly once
  const rt = src.runtime, keys = runtimeKeys(rt), owner = new Map(), own = (k, id, how) => { (owner.get(k) || owner.set(k, []).get(k)).push({ id, how }); };
  const layerAsm = new Map(); for (const o of objs) if (o.kind === 'part' && o.to !== 'back' && o.to !== 'front') { const r = byKey.get(o.comp); if (r) (layerAsm.get(o.to) || layerAsm.set(o.to, new Set()).get(o.to)).add(r.owner); }
  for (const [layer, set] of layerAsm) { if (set.size !== 1) err('layer-two-owners', 'sprite layer ' + layer + ' holds parts of ' + [...set].join(' and ')); const id = [...set][0];
    for (const g of ['sprites', 'framesets', 'texture_instances']) if (rt[g][layer]) own(g + '.' + layer, id, 'layer of the model'); }
  for (const r of recs) { if (r.class === 'geometry_helper' && typeof r.runtime_key === 'string' && /^(fronts|files)\./.test(r.runtime_key) && sysOf.get(r.id) === 'mine.s3') own(r.runtime_key, r.id, 'helper'); for (const k of r.owns_runtime || []) own(k, r.id, 'declared'); }
  for (const k of keys) { const o = owner.get(k) || []; if (o.length === 0) err('unowned-runtime-key', 'runtime key ' + k + ' of the mine manifest has no owner'); else if (new Set(o.map(x => x.id)).size > 1) err('runtime-key-owned-twice', 'runtime key ' + k + ' is owned by ' + o.map(x => x.id).join(' and ')); }
  for (const k of owner.keys()) if (!keys.includes(k)) err('stale-runtime-key', 'registry names runtime key ' + k + ' which the manifest does not have (owner ' + owner.get(k).map(x => x.id).join(', ') + ')');
  // ---- measured data per record of the mine
  const meas = new Map(), partsOf = id => objs.filter(o => o.kind !== 'ground' && byKey.get(o.comp) && byKey.get(o.comp).id === id);
  for (const r of recs) { if (sysOf.get(r.id) !== 'mine.s3' || r.source_key === undefined) continue; const list = objs.filter(o => o.comp === r.source_key); if (!list.length) continue;
    const b = union(list.map(bbox)), layers = {}; for (const o of list) layers[o.to] = (layers[o.to] || 0) + 1;
    meas.set(r.id, { n: list.length, layers, bodies: [...new Set(list.map(o => o.body).filter(Boolean))], material: comps[r.source_key] ? comps[r.source_key].material : list[0].material, flags: comps[r.source_key] ? comps[r.source_key].flags : [], bounds: b, size: b.max.map((v, i) => r4(v - b.min[i])), centre: centre(b), idPass: passOf.get(r.id) || {}, objs: list }); }
  for (const pass of [0, 1]) for (const r of recs) { if (r.class !== 'assembly' || sysOf.get(r.id) !== 'mine.s3' || meas.has(r.id)) continue; const kids = recs.filter(k => k.owner === r.id && meas.has(k.id) && k.class !== 'geometry_helper' && k.id !== 'mine.s3.asm.helpers'); if (!kids.length) continue;       // second pass: the mine as the union of its assemblies
    const b = union(kids.map(k => meas.get(k.id).bounds)), bodies = [...new Set([].concat(...kids.map(k => meas.get(k.id).bodies)))];
    meas.set(r.id, { n: kids.reduce((a, k) => a + meas.get(k.id).n, 0), layers: {}, bodies, bounds: b, size: b.max.map((v, i) => r4(v - b.min[i])), centre: centre(b), idPass: {}, objs: [].concat(...kids.map(k => meas.get(k.id).objs)) }); }
  // adjacency of the measured boxes at the rest pose (physical parts only)
  const phys = objs.filter(o => o.kind === 'part'), near = new Map(phys.map(o => [o.i, []]));
  for (let a = 0; a < phys.length; a++) for (let b = a + 1; b < phys.length; b++) if (gap(phys[a], phys[b]) <= TOL) { near.get(phys[a].i).push(phys[b]); near.get(phys[b].i).push(phys[a]); }
  const neighbours = id => { const m = meas.get(id); if (!m) return []; const mine = new Set(m.objs.map(o => o.i)), out = new Set(); for (const o of m.objs) for (const q of near.get(o.i) || []) if (!mine.has(q.i) && byKey.get(q.comp)) out.add(byKey.get(q.comp).id); return [...out].sort(); };
  // support path: fixed objects reached from the ground through touching fixed objects; a moving body must touch something at rest
  const fixed = phys.filter(o => !o.body), grounded = new Set(fixed.filter(o => o.min[2] <= 0.02).map(o => o.i)); for (let grew = true; grew;) { grew = false; for (const o of fixed) if (!grounded.has(o.i) && near.get(o.i).some(q => !q.body && grounded.has(q.i))) { grounded.add(o.i); grew = true; } }
  const unsupported = fixed.filter(o => !grounded.has(o.i)).map(o => ({ inst: o.inst, comp: o.comp, to: o.to, min: o.min, max: o.max, touches: [...new Set(near.get(o.i).map(q => q.comp))] }));
  const bodies = {}; for (const o of phys) if (o.body) (bodies[o.body] = bodies[o.body] || []).push(o);
  const bodyContacts = Object.keys(bodies).map(b => ({ body: b, n: bodies[b].length, touches: [...new Set([].concat(...bodies[b].map(o => near.get(o.i).filter(q => q.body !== b).map(q => q.comp + (q.body ? ' [' + q.body + ']' : '')))))].sort() }));
  // objects of one component and layer with identical bounds: the same thing modelled twice in one place
  const dupMap = new Map(); for (const o of phys) { const k = o.comp + '|' + o.to + '|' + o.min + '|' + o.max; (dupMap.get(k) || dupMap.set(k, []).get(k)).push(o); }
  const duplicates = [...dupMap.values()].filter(v => v.length > 1).map(v => ({ comp: v[0].comp, to: v[0].to, min: v[0].min, max: v[0].max, instances: v.map(o => o.inst) }));
  // panels: what touches each of the six faces of every wall or roof panel; a neighbour that reaches across the plane of a face
  // without spanning the panel (a corner where two panels share volume) closes that face as well
  const panels = []; for (const r of recs) { if (sysOf.get(r.id) !== 'mine.s3' || !chain(r).some(d => d.id === 'def.mine_s3.panel')) continue; const m = meas.get(r.id); if (!m) continue;
    for (const o of m.objs) { const faces = {}; for (const [ax, nm] of [[0, 'x'], [1, 'y'], [2, 'z']]) for (const [sd, lab] of [['min', '-'], ['max', '+']]) { const t = new Set();
      for (const q of near.get(o.i)) { const touching = sd === 'min' ? Math.abs(q.max[ax] - o.min[ax]) <= TOL || (q.min[ax] <= o.min[ax] + TOL && q.max[ax] > o.min[ax] - TOL && q.max[ax] < o.max[ax] - TOL) : Math.abs(q.min[ax] - o.max[ax]) <= TOL || (q.max[ax] >= o.max[ax] - TOL && q.min[ax] < o.max[ax] + TOL && q.min[ax] > o.min[ax] + TOL); if (touching) t.add(q.comp); }
      faces[lab + nm] = [...t].sort(); } panels.push({ inst: o.inst, id: r.id, min: o.min, max: o.max, faces }); } }
  // ---- resolve the '@' fields
  const pivots = src.components.pivots, masterOf = layer => Object.keys(pivots).find(p => pivots[p].sprites.includes(layer));
  const special = (r, f, tok) => { const m = meas.get(r.id);
    if (tok === '@owner') return r.owner; if (tok === '@component') return [r.source_key, r.id];
    if (!m) return { unknown: 'no measured object' };
    if (tok === '@measured') return f === 'dimensions' ? { box_tiles: m.size, box_m: m.size.map(v => r4(v * 2)), of: m.n + (m.n > 1 ? ' instances together' : ' instance'), method: reg.measured.method } : { min: m.bounds.min.map(r4), max: m.bounds.max.map(r4), frame: 'mine plot, tiles', pose: 'rest pose of the model', source: 'registry/measured/mine_s3_objects.json' };
    if (tok === '@neighbours') { const n = neighbours(r.id); return n.length ? { touching_at_rest: n, method: 'measured boxes closer than ' + TOL + ' tile (adjacency of bounds, not a structural check)' } : { unknown: 'no other part within ' + TOL + ' tile of its measured bounds at the rest pose' }; }
    if (tok === '@layers') return Object.keys(m.layers).map(l => (l === 'back' || l === 'front' ? 'static picture, layer ' + l : 'sprite layer ' + l) + ' x' + m.layers[l]).join('; ');
    if (tok === '@body') return m.bodies.length ? { rigid_body: m.bodies, touching_at_rest: neighbours(r.id) } : { unknown: 'no body' };
    if (tok === '@sweep') { const g = [...new Set(m.bodies.map(b => SWEEP_OF[b]).filter(Boolean))]; return g.length ? g.map(x => 'mine.s3.sweep.' + x).join(', ') : { unknown: 'no swept helper for body ' + m.bodies.join(', ') }; }
    if (tok === '@rest') return 'rest pose of the model: ' + JSON.stringify(reg.measured.rest_pose);
    if (tok === '@runtime') { const layers = Object.keys(m.layers).filter(l => l !== 'back' && l !== 'front'), masters = [...new Set(layers.map(masterOf).filter(Boolean))]; if (!masters.length) return { unknown: 'no part master for layers ' + layers.join(', ') };
      const p = pivots[masters[0]], vars = [...new Set(layers.map(l => (rt.sprites[l] && rt.sprites[l].motion && rt.sprites[l].motion.var) || (rt.framesets[l] && rt.framesets[l].by) || (rt.texture_instances[l] && rt.texture_instances[l].angle)).filter(v => typeof v === 'string'))];
      if (f === 'pivot') return 'runtime port ' + p.port + ' (part master ' + masters.join(', ') + ')'; if (f === 'motion') return p.motion; if (f === 'states') return vars.length ? 'runtime state ' + vars.join(', ') : { unknown: 'no state variable in the manifest for layers ' + layers.join(', ') };
      if (f === 'limits') { const l = vars.filter(v => rt.state_ranges[v]).map(v => v + ' ' + JSON.stringify(rt.state_ranges[v])); return l.length ? 'state_ranges of the manifest: ' + l.join('; ') : (vars.length ? 'continuous rotation (' + vars.join(', ') + ')' : { unknown: 'no range in the manifest' }); } }
    return { unknown: 'token ' + tok + ' not resolved' }; };
  const resolve = r => { const out = { id: r.id }, from = {}; for (const f of ALL_REQUIRED) { let x = f === 'class' || f === 'owner' ? { v: r[f], from: 'own' } : field(r, f); if (!x) { out[f] = undefined; continue; } let v = x.v;
      if (typeof v === 'string' && v[0] === '@') v = special(r, f, v); else if (f === 'source' && v && v.keys === '@component') v = { paths: v.paths, keys: special(r, f, '@component') };
      out[f] = v; from[f] = x.from; } out._from = from; for (const k of ['material', 'notes', 'neighbours_named', 'candidate', 'status_note', 'anchor', 'source_key']) { const x = field(r, k); if (x) out[k] = x.v; } return out; };
  const resolved = new Map(), stats = { unknown: {}, na: {} };
  for (const r of recs) { const o = resolve(r); resolved.set(r.id, o);
    for (const f of ALL_REQUIRED) { const v = o[f]; if (f === 'owner' && r.owner === null) continue;
      if (v === undefined || v === '' || (v && typeof v === 'object' && !Array.isArray(v) && ('na' in v || 'unknown' in v) && !(v.na || v.unknown))) err('missing-field', r.id + ': required field "' + f + '" has no value, no reason for being inapplicable and no "unknown" mark');
      else if (v && v.unknown) stats.unknown[r.id] = (stats.unknown[r.id] || 0) + 1; else if (v && v.na) stats.na[r.id] = (stats.na[r.id] || 0) + 1; }
    if (!STATUS.includes(o.status)) err('bad-status', r.id + ': status ' + JSON.stringify(o.status)); }
  // ---- minted IDs: nothing disappears or changes its meaning silently
  const L = reg.lock;
  for (const id of Object.keys(L.ids)) { const r = all.get(id) || instById.get(id); if (!r) { if (!L.retired[id]) err('alias-lost', 'minted ID ' + id + ' is gone without an entry under "retired"'); continue; }
    const key = r.source_key !== undefined ? 'component:' + r.source_key : r.to !== undefined ? 'instance:' + r.to : 'record'; if (L.ids[id] !== key) err('alias-reassigned', 'minted ID ' + id + ' was minted for "' + L.ids[id] + '" and now names "' + key + '"'); }
  for (const r of recs.concat(inst)) if (!(r.id in L.ids)) err('not-minted', 'ID ' + r.id + ' is not in registry/LOCK.json (mint it once: node tools/registry/mint.js)');
  for (const id of Object.keys(L.retired)) if (all.has(id) || instById.has(id)) err('retired-in-use', 'retired ID ' + id + ' is in use again');
  for (const a of Object.keys(L.owner_index || {})) { const r = all.get(a); if (!r) { if (!L.retired[a]) err('alias-lost', 'owner alias ' + a + ' is gone'); } else if (r.source_key !== L.owner_index[a]) err('alias-reassigned', 'owner alias ' + a + ' named component "' + L.owner_index[a] + '" and now names "' + r.source_key + '"'); }
  // ---- anchors of the code-drawn systems: every expression must give a finite world point at every stage
  // a system with "site" in registry.json is drawn only on a site of that kind (the wide country): its anchors are read from such a site, and every
  // object type, lane and path of the plan of that site must be named by a record (runtime_key "objects type x", "roads id x", "paths id x")
  const anchors = []; if (!opt.noAnchors) { const H = path.join(opt.base || ROOT, 'tools', 'handover'), DS = require(path.join(H, 'mech', 'design.js')), Sim = require(path.join(H, 'mech', 'sim.js')), Site = require(path.join(H, 'world', 'site.js')), People = require(path.join(H, 'world', 'people.js'));
    const withA = recs.filter(r => r.anchor);
    for (let k = 0; k < 5; k++) { const D = DS.design(k, k, k), S = Sim.create({ stages: [k, k, k], seed: 7 }), site = Site.create(D, { biome: 'alpine', seed: 7 }), people = People.create(site, S), kinds = new Map(reg.systems.filter(s => s.site).map(s => [s.id, siteOfKind(Site, D, [opt.base || ROOT, k, s.id], s.site)])), top = b => [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, b.max[2]];
      for (const r of withA) { let p; try { p = new Function('D', 'S', 'site', 'people', 'top', 'return (' + r.anchor + ')')(D, S, kinds.get(sysOf.get(r.id)) || site, people, top); } catch (e) { p = null; }
        if (!Array.isArray(p) || p.length < 2 || !p.slice(0, 3).every(v => v === undefined || Number.isFinite(v))) err('bad-anchor', r.id + ': anchor does not give a world point at stage index ' + k); else if (k === 2) anchors.push({ id: r.id, p: [r4(p[0]), r4(p[1]), r4(p[2] || 0)] }); }
      if (k === 2) for (const [id, x] of kinds) if (x.land) { const L = x.land, plan = new Set([].concat(L.objects.map(o => 'objects type ' + o.type), L.roads.map(q => 'roads id ' + q.id), L.paths.map(q => 'paths id ' + q.id))), named = new Set([].concat(...recs.filter(r => sysOf.get(r.id) === id).map(r => String(r.runtime_key).match(/(objects type|roads id|paths id) \w+/g) || [])));
        for (const n of plan) if (!named.has(n)) err('unowned-land-object', 'site.land.' + n + ' has no registry record in system ' + id); for (const n of named) if (!plan.has(n)) err('stale-land-object', 'system ' + id + ' names site.land.' + n + ' which the plan does not have'); } } }
  return { errors: E, warnings: Wn, all, recs, sysOf, resolved, meas, objs, inst, cnt, neighbours, unsupported, bodyContacts, panels, duplicates, stats, keys, owner, anchors, chain, field, passOf };
}
module.exports = { ROOT, load, sources, build, runtimeKeys, REQUIRED, ALL_REQUIRED, CLASSES, STATUS, TOL, centre, sizeOf, socketDist, union, r4 };
