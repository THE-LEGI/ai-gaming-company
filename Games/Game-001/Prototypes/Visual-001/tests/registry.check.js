// Object registry (registry/, docs/OBJECT_REGISTRY.md): validation, reconciliation with the delivered inventory of the level-40 mine,
// planted faults that must each be caught, and the test-only overlay of the world page (it must change neither input, camera nor simulation).
// Run:  node tests/registry.check.js            (node part only when Playwright is not installed; say so in a report)
//       NODE_PATH=/opt/node-tools/node_modules node tests/registry.check.js [--no-browser]
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const ROOT = path.join(__dirname, '..'), REG = path.join(ROOT, 'registry'), gen = require(path.join(ROOT, 'tools', 'registry', 'build.js'));
let fails = 0, n = 0; const ok = (name, pass, detail) => { n++; if (!pass) fails++; console.log((pass ? 'ok   ' : 'FAIL ') + name + (detail ? '  [' + detail + ']' : '')); };
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), W = (f, o) => fs.writeFileSync(f, JSON.stringify(o));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'efreg-'));
// a private copy of the registry with one change; returns the validation result
let k = 0; function variant(change) { const d = path.join(tmp, 'v' + (k++)); fs.cpSync(REG, d, { recursive: true }); if (change) change(d); return gen.run(d).B; }
const codes = B => [...new Set(B.errors.map(e => e.code))].sort().join(',');
const sysFile = (d, f) => path.join(d, 'systems', f), edit = (f, fn) => { const o = J(f); fn(o); W(f, o); };

// ---- 1. the registry as it stands
const base = gen.run(REG), B = base.B, c = B.cnt;
ok('registry validates without error', B.errors.length === 0, B.errors.slice(0, 3).map(e => e.code + ' ' + e.msg).join(' | '));
ok('level-40 mine: 220 groups, 778 object entries, 37 swept helpers, 4 ground entries, 819 objects', c.groups === 220 && c.entries === 778 && c.parts === 778 && c.sweeps === 37 && c.ground === 4 && c.total === 819, JSON.stringify(c));
ok('one part type per inventory group; every object has exactly one minted instance', c.partTypes === 220 && B.inst.length === 819 && B.objs.every(o => o.inst) && new Set(B.objs.map(o => o.inst)).size === 819);
ok('304 ID-pass values are kept apart from the 819 instance IDs', c.idPass === 304 && c.idPassParts === 279 && !B.inst.some(x => /@/.test(x.id)), c.idPass + ' values: ' + c.idPassParts + ' parts + ' + (c.idPass - c.idPassParts) + ' swept groups');
ok('the 210 proposed aliases of the owner index are the IDs of the part types', Object.keys(base.reg.lock.owner_index).length === 210 && Object.keys(base.reg.lock.owner_index).every(a => B.all.get(a) && B.all.get(a).source_key === base.reg.lock.owner_index[a]));
ok('every runtime key of the mine manifest has exactly one owner', B.keys.length > 130 && B.keys.every(key => new Set((B.owner.get(key) || []).map(x => x.id)).size === 1), B.keys.length + ' keys');
ok('every record resolves all required fields (value, reason for n/a, or marked unknown)', !B.errors.some(e => e.code === 'missing-field'), B.recs.length + ' records x ' + require(path.join(ROOT, 'tools', 'registry', 'lib.js')).ALL_REQUIRED.length + ' fields');
ok('all seven classes are in use', ['assembly', 'part_type', 'instance', 'material', 'effect', 'geometry_helper', 'screen_control'].every(cl => B.recs.some(r => r.class === cl) || (cl === 'material' && base.reg.mats.length > 0)));
ok('the four named candidates are separate records with their own neighbours', ['mine.s3.bank_gate', 'mine.s3.tub_end_door', 'mine.s3.gate_plate', 'mine.s3.engine_house_wall'].every(id => B.all.has(id) && B.meas.get(id)) && B.neighbours('mine.s3.bank_gate').join() === 'mine.s3.bank_gate_hinge_post,mine.s3.bank_gate_latch' && B.neighbours('mine.s3.tub_end_door').join() === 'mine.s3.tub_body,mine.s3.tub_door_hinge_lug,mine.s3.tub_door_hinge_pin', B.neighbours('mine.s3.gate_plate').join(' '));
{ const stale = Object.keys(base.out).filter(f => !fs.existsSync(path.join(REG, f)) || fs.readFileSync(path.join(REG, f), 'utf8') !== base.out[f]); ok('generated index, coverage report and overlay table on disk are current', stale.length === 0, stale.join(', ') || Object.keys(base.out).join(', ')); }
// ---- 2. what must NOT change identity
{ const v = variant(d => edit(path.join(d, 'measured', 'mine_s3_objects.json'), o => { o.objects.reverse(); })); const sig = L => L.map(o => o.comp + '|' + o.to + '|' + o.min + '|' + o.max + '=' + o.inst).sort(), tw = x => x.replace(/=.*/, ''), a = sig(B.objs), b = sig(v.objs);
  // objects that are modelled twice in one place cannot be told apart by anything: for those only the set of IDs has to agree
  const twins = new Set(a.map(tw).filter((x, i, l) => l.indexOf(x) !== i)), same = a.length === b.length && a.every((x, i) => x === b[i] || (twins.has(tw(x)) && tw(x) === tw(b[i]))) && a.map(x => x.replace(/.*=/, '')).sort().join() === b.map(x => x.replace(/.*=/, '')).sort().join();
  ok('reordered meshes keep their instance IDs (identity by socket position and size, not by order)', v.errors.length === 0 && same, codes(v) || (a.length + ' objects, ' + twins.size + ' coincident pairs')); }
{ const v = variant(d => edit(sysFile(d, 'mine.s3.json'), o => { const r = o.records.find(x => x.id === 'mine.s3.bank_gate'); r.de = 'Schachtgatter'; r.en = 'landing gate'; })); ok('a renamed label keeps the ID valid (no reassignment)', v.errors.length === 0 && v.all.get('mine.s3.bank_gate').de === 'Schachtgatter', codes(v)); }
// ---- 3. planted faults: each must fail, for its own reason
const fault = (name, want, change) => { const v = variant(change), got = codes(v); ok('planted fault is caught: ' + name, want.every(w => v.errors.some(e => e.code === w)), 'errors: ' + (got || 'NONE') + '; wanted ' + want.join(' + ')); };
fault('duplicate ID', ['duplicate-id'], d => edit(sysFile(d, 'depot.json'), o => { o.records.push(Object.assign({}, o.records[1])); }));
fault('duplicate instance ID', ['duplicate-id'], d => edit(path.join(d, 'instances', 'mine.s3.json'), o => { o.instances[5].id = o.instances[4].id; }));
fault('orphan parent', ['orphan-parent'], d => edit(sysFile(d, 'mine.s3.json'), o => { o.records.find(x => x.id === 'mine.s3.bank_gate').owner = 'mine.s3.asm.nowhere'; }));
fault('owner that is not an assembly', ['owner-not-assembly'], d => edit(sysFile(d, 'truck.json'), o => { o.records.find(x => x.id === 'truck.bar').owner = 'truck.bed'; }));
fault('unowned runtime key', ['unowned-runtime-key'], d => edit(sysFile(d, 'mine.s3.json'), o => { const r = o.records.find(x => x.id === 'mine.s3.asm.cage'); r.owns_runtime = r.owns_runtime.filter(x => x !== 'ports.cage_rope'); }));
fault('runtime key owned twice', ['runtime-key-owned-twice'], d => edit(sysFile(d, 'mine.s3.json'), o => { o.records.find(x => x.id === 'mine.s3.asm.counter').owns_runtime.push('ports.cage_rope'); }));
fault('silently reassigned alias (two part types swap their components)', ['alias-reassigned'], d => edit(sysFile(d, 'mine.s3.json'), o => { const a = o.records.find(x => x.id === 'mine.s3.bank_gate'), b = o.records.find(x => x.id === 'mine.s3.tub_end_door'), t = a.source_key; a.source_key = b.source_key; b.source_key = t; }));
fault('inventory group without a record (record deleted)', ['unowned-component', 'alias-lost'], d => edit(sysFile(d, 'mine.s3.json'), o => { o.records = o.records.filter(x => x.id !== 'mine.s3.gate_plate'); }));
fault('ID removed without retirement', ['alias-lost'], d => edit(sysFile(d, 'site.json'), o => { o.records = o.records.filter(x => x.id !== 'site.prop.mirror'); }));
fault('new ID that was never minted', ['not-minted'], d => edit(sysFile(d, 'site.json'), o => { o.records.push(Object.assign({}, o.records.find(x => x.id === 'site.prop.mirror'), { id: 'site.prop.mirror2' })); }));
fault('object of the model moved away from its minted socket', ['unminted-instance', 'lost-instance'], d => edit(path.join(d, 'measured', 'mine_s3_objects.json'), o => { const x = o.objects.find(q => q.comp === 'bank gate latch'); x.min[1] += 0.2; x.max[1] += 0.2; }));
fault('object added to the model without minting', ['count-mismatch', 'unminted-instance'], d => edit(path.join(d, 'measured', 'mine_s3_objects.json'), o => { o.objects.push(Object.assign({}, o.objects.find(q => q.comp === 'anchor bolt'))); }));
fault('required field without value or reason', ['missing-field'], d => edit(sysFile(d, 'mine.s3.json'), o => { o.records.find(x => x.id === 'mine.s3.tub_end_door').function = ''; }));
fault('anchor that gives no world point', ['bad-anchor'], d => edit(sysFile(d, 'furnace.json'), o => { o.records.find(x => x.id === 'furnace.chimney').anchor = 'D.fur.noSuchKey'; }));
fault('object type of the wide country without a record', ['unowned-land-object'], d => edit(sysFile(d, 'land.json'), o => { o.records.find(x => x.id === 'land.village.church').runtime_key = 'site.land'; }));
fault('record of the wide country for a lane that the plan does not have', ['stale-land-object'], d => edit(sysFile(d, 'land.json'), o => { o.records.find(x => x.id === 'land.road.farm').runtime_key += ', site.land.roads id harbour'; }));
fault('anchors of the wide country read from a site without it', ['bad-anchor'], d => edit(path.join(d, 'registry.json'), o => { delete o.systems.find(s => s.id === 'land').site; }));
fault('unknown status word', ['bad-status'], d => edit(sysFile(d, 'env.json'), o => { o.records[0].status = 'fine'; }));
fs.rmSync(tmp, { recursive: true, force: true });

// ---- 4. the test-only overlay on the built world page
async function browser() {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP overlay checks: Playwright is not installed (set NODE_PATH)'); return; }
  const HTML = path.join(ROOT, 'handover', 'world-preview.html'), src = fs.readFileSync(path.join(ROOT, 'tools', 'handover', 'world', 'page.src.html'), 'utf8');
  ok('the page code never calls the overlay (one empty hook, no reference in the frame loop)', (src.match(/OVERLAY/g) || []).length === 1 && !/EFOverlay|EFRegistryPack|idsLayer/.test(src));
  if (!/window\.EFRegistryPack = "/.test(fs.readFileSync(HTML, 'utf8'))) { ok('built world page carries the overlay (rebuild: node tools/handover/build.js)', false); return; }
  const br = await chromium.launch(), errors = [];
  const open = async (hash, init) => { const p = await br.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 }); p.on('pageerror', e => errors.push(String(e))); if (init) await p.addInitScript(init); await p.goto('file://' + HTML + '#manual=1&calm=1&stage=3&t=14' + hash); await p.waitForFunction(() => window.EFWorldPage, null, { timeout: 120000 });
    if (/ids=/.test(hash)) await p.waitForFunction(() => window.EFOverlay && (window.EFOverlay.ready || window.EFOverlay.error), null, { timeout: 20000 }); return p; };
  // state of simulation, camera and page; the same code runs in every page
  const snap = p => p.evaluate(() => { const E = EFWorldPage, S = E.S, m = S.mine, h = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(16); };
    const sim = JSON.stringify([S.t, Object.keys(m).filter(q => typeof m[q] === 'number' || typeof m[q] === 'string' || typeof m[q] === 'boolean').map(q => [q, m[q]]), S.items.map(i => [i.id, i.owner, i.p]), S.truck.x, S.truck.state, S.crane.x, S.crane.y, S.crane.L, S.belt.travel, S.elev.s]);
    return { sim: h(sim), t: S.t, cam: JSON.stringify(E.cam.get()), camState: JSON.stringify([E.cam.focused, E.cam.moves, E.cam.mode, E.target, E.R.reveal]), counters: JSON.stringify(E.counters), sheet: document.getElementById('sheet').classList.contains('open'), obs: document.body.classList.contains('obs') }; });
  const frames = (p, k) => p.evaluate(k => { for (let i = 0; i < k; i++) EFWorldPage.frame(1 / 60); }, k);
  // one scripted session: run, tap, open the menu and tap it shut, double tap a building, pan, zoom by wheel, tap markers
  async function session(p, taps) { const log = []; const mark = async name => { const s = await snap(p); log.push(name + ' ' + JSON.stringify(s)); };
    await frames(p, 90); await mark('run');
    for (const t of taps.slice(0, 3)) { await p.mouse.click(t[0], t[1]); await frames(p, 3); } await mark('taps on the canvas');
    await p.click('#bMenu'); await frames(p, 2); await mark('menu open'); await p.mouse.click(taps[0][0], taps[0][1]); await frames(p, 2); await mark('tap closes the menu');
    await p.mouse.dblclick(250, 330); await frames(p, 60); await mark('double tap focuses a building');
    await p.mouse.move(450, 350); await p.mouse.down(); await p.mouse.move(520, 300, { steps: 6 }); await p.mouse.up(); await frames(p, 30); await mark('pan');
    await p.mouse.move(450, 350); await p.mouse.wheel(0, -400); await frames(p, 30); await mark('wheel zoom');
    for (const t of taps.slice(3)) { await p.mouse.click(t[0], t[1]); await frames(p, 3); } await new Promise(r => setTimeout(r, 450)); await frames(p, 240); await mark('more taps and four seconds of plant');
    return log; }
  const B_ = await open('&ids=1');       // no frame is run here: both pages must start the session from the same state
  const st0 = await B_.evaluate(() => { EFOverlay.draw(); return { n: EFOverlay.shown.length, err: EFOverlay.error, pts: EFOverlay.shown.slice(0, 6).map(s => [Math.round(s.x), Math.round(s.y)]), layer: getComputedStyle(document.getElementById('idsLayer')).pointerEvents }; });
  ok('overlay on (#ids=1): registered objects are marked, the layer takes no pointer input', !st0.err && st0.n >= 10 && st0.layer === 'none', st0.n + ' markers');
  const taps = st0.pts.slice(0, 3).concat([[600, 200], [300, 500]]).concat(st0.pts.slice(3, 6));
  const A = await open(''); const off = await A.evaluate(() => ({ o: typeof window.EFOverlay, layer: !!document.getElementById('idsLayer'), info: !!document.getElementById('idsInfo') }));
  ok('overlay off (default): nothing is created - no object, no layer, no label', off.o === 'undefined' && !off.layer && !off.info);
  const la = await session(A, taps), lb = await session(B_, taps), diff = la.findIndex((x, i) => x !== lb[i]);
  ok('same session with overlay off and on: identical simulation hash, camera and page state at all ' + la.length + ' checkpoints', diff < 0 && la.length === 8, diff < 0 ? la[la.length - 1].slice(0, 150) : 'first difference at: ' + la[diff].slice(0, 200) + ' <> ' + lb[diff].slice(0, 200));
  ok('the session really moved things (taps counted by the overlay, camera moved, plant ran)', await B_.evaluate(() => EFOverlay.taps >= 5 && EFWorldPage.cam.z > 1.05 && EFWorldPage.S.t > 19), JSON.stringify(await B_.evaluate(() => [EFOverlay.taps, EFWorldPage.cam.z, EFWorldPage.S.t])));
  // negative controls (injected by the test, not in the product): an overlay that swallowed taps or stepped the plant would be seen
  const C1 = await open('', () => addEventListener('pointerup', e => { if (e.target && e.target.id === 'cv') e.stopImmediatePropagation(); }, true)); const lc = await session(C1, taps);
  ok('negative control: a layer that swallows taps makes the comparison fail', lc.some((x, i) => x !== la[i]), 'first difference at checkpoint ' + lc.findIndex((x, i) => x !== la[i]));
  const C2 = await open('', () => addEventListener('pointerup', () => { if (window.EFWorldPage) EFWorldPage.S.step(); }, true)); const ld = await session(C2, taps);
  ok('negative control: a layer that steps the simulation on a tap makes the comparison fail', ld.some((x, i) => x !== la[i]), 'first difference at checkpoint ' + ld.findIndex((x, i) => x !== la[i]));
  // positions: same world pose at the same simulation time, through the renderer's projection
  const pos = await B_.evaluate(() => { const E = EFWorldPage, S = E.S, D = S.D, R = E.R, out = [], PM = D.plots.mine; R.setCam({ z: 1, tx: 0, ty: 0 }, null); E.cam.place(R.P([3.3, 4.5, 1.6]), 2.4); E.frame(1e-9);
    const mk = id => { EFOverlay.draw(); return EFOverlay.shown.find(s => s.id === id); }, d = (a, b) => Math.hypot(a.x - b[0], a.y - b[1]);
    for (let i = 0; i < 4000 && out.length < 40; i++) { S.step(); if (i % 100) continue; E.frame(1e-9);
      const g = mk('mine.s3.bank_gate'), bp = S.bankGatePose(), a = bp.angle, T = EFOverlay.table.items.find(q => q[1] === 'mine.s3.bank_gate')[6].m, r = Math.hypot(T[0] + PM[0] - bp.hinge[0], T[1] + PM[1] - bp.hinge[1]);
      const gate = g ? d(g, R.P([bp.hinge[0] + r * Math.sin(a), bp.hinge[1] + r * Math.cos(a), T[2]])) : -1;
      const cg = mk('mine.s3.cage_floor'), cT = EFOverlay.table.items.find(q => q[1] === 'mine.s3.cage_floor')[6].m, cz = S.cageFloor(), cage = cg ? d(cg, R.P([cT[0] + PM[0], cT[1] + PM[1], cz + cT[2] - D.hoist.cage.zBank])) : (cz < 0.2 ? 0 : -1);
      out.push({ t: S.t, simT: EFOverlay.simTime, gate, open: bp.open, cage, cz }); } return out; });
  const worst = Math.max(...pos.map(q => Math.max(q.gate, q.cage))), opens = pos.filter(q => q.open > 0.02 && q.open < 0.98).length + pos.filter(q => q.open >= 0.98).length, moved = Math.max(...pos.map(q => q.cz)) - Math.min(...pos.map(q => q.cz));
  ok('markers of bank gate leaf and cage floor follow the simulation pose at the same simulation time (independent geometry, <= 1 canvas px)', pos.every(q => q.gate >= 0 && q.cage >= 0 && q.simT === q.t) && worst <= 1 && opens > 0 && moved > 2, pos.length + ' samples, worst ' + worst.toFixed(3) + ' px, gate open in ' + opens + ', cage travel ' + moved.toFixed(2));
  // planted fault: a marker computed from a stale pose (one step old) must be detected by the same measure when the cage moves
  const stale = await B_.evaluate(() => { const E = EFWorldPage, S = E.S, R = E.R, D = S.D, PM = D.plots.mine, cT = EFOverlay.table.items.find(q => q[1] === 'mine.s3.cage_floor')[6].m; let worst = 0;
    for (let i = 0; i < 3000; i++) { S.step(); if (Math.abs(S.mine.zV) < 1 || S.cageFloor() < 0.5) continue; E.frame(1e-9); EFOverlay.draw(); const m = EFOverlay.shown.find(s => s.id === 'mine.s3.cage_floor'); for (let k = 0; k < 12; k++) S.step(); const q = R.P([cT[0] + PM[0], cT[1] + PM[1], S.cageFloor() + cT[2] - D.hoist.cage.zBank]); if (m) worst = Math.max(worst, Math.hypot(m.x - q[0], m.y - q[1])); if (worst > 3) break; } return worst; });
  ok('planted fault: a marker 0.1 s older than the simulation is detected by the position check', stale > 1, 'error ' + stale.toFixed(2) + ' px');
  const sel = await B_.evaluate(() => { const E = EFWorldPage; E.frame(1e-9); EFOverlay.draw(); const m = EFOverlay.shown.find(s => s.id.indexOf('mine.s3.asm') === 0) || EFOverlay.shown[0]; return { id: m.id, x: m.x, y: m.y }; });
  const before = await snap(B_); await B_.mouse.click(sel.x, sel.y); const picked = await B_.evaluate(() => ({ id: EFOverlay.selected, text: document.getElementById('idsInfo').textContent, shown: document.getElementById('idsInfo').style.display }));
  await B_.mouse.click(5, 300); const cleared = await B_.evaluate(() => EFOverlay.selected); const after = await snap(B_);
  ok('tap on a marker shows ID, German and English name, class and status; tap elsewhere clears it', picked.shown === 'block' && picked.text.includes(picked.id) && /Status: /.test(picked.text) && picked.text.split('\n').length >= 4 && cleared === null, picked.text.replace(/\n/g, ' / '));
  ok('selecting and clearing changed neither simulation nor camera', before.sim === after.sim && before.cam === after.cam);
  ok('no page error in any overlay run', errors.length === 0, errors.slice(0, 2).join(' | '));
  await br.close();
}
(process.argv.includes('--no-browser') ? Promise.resolve(console.log('SKIP overlay checks: --no-browser')) : browser()).then(() => { console.log('\n' + (n - fails) + ' of ' + n + ' checks passed'); process.exit(fails ? 1 : 0); }, e => { console.error(e); process.exit(1); });
