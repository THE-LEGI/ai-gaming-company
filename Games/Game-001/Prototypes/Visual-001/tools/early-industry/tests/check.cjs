// ALPHA 10A checks of this module only. node tests/check.cjs  (after node preview/build.cjs). Writes evidence/checks.json.
'use strict';
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const SPEC = require('../src/spec.js'), PR = require('../src/process.js'), REG = require('../src/registry.js'), continuity = require('./continuity.cjs');
const DIR = path.join(__dirname, '..'), PAGE = 'file://' + path.join(DIR, 'preview', 'early-industry-preview.html');
const results = [], check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); };

// ---------------- specification
const inside = (bx, f, m) => bx.a0 >= -m && bx.b0 >= -m && bx.a1 <= f.w + m && bx.b1 <= f.d + m;
const cross = (p, q) => Math.min(p.a1, q.a1) - Math.max(p.a0, q.a0) > 1e-6 && Math.min(p.b1, q.b1) - Math.max(p.b0, q.b0) > 1e-6;
for (const type of SPEC.IDS) { const B = SPEC.BUILDINGS[type], f = B.footprint;
  const out = Object.entries(Object.assign({}, B.solids, B.envelopes)).filter(([, v]) => !inside(v, f, 1e-6)).map(([k]) => k); check(type + ': volumes and envelopes lie inside the footprint', !out.length, out);
  const s = Object.entries(B.solids), hit = []; for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) if (cross(s[i][1], s[j][1])) hit.push(s[i][0] + '/' + s[j][0]);
  check(type + ': solid volumes do not intersect in plan', !hit.filter(h => !['hall/line', 'stack/gantry'].includes(h)).length, { overlapping: hit, intended: 'the roller table runs through the hall; the gantry stands over the log store' });
  const lane = B.access.lane, blocked = s.filter(([, v]) => cross(v, { a0: 0, b0: lane.b - lane.halfWidth, a1: f.w, b1: lane.b + lane.halfWidth }) && !['gantry'].includes(Object.keys(B.solids).find(k => B.solids[k] === v))).map(([k]) => k); check(type + ': the access lane is free of solid volumes (the loading gantry spans it)', !blocked.length, blocked);
  check(type + ': ports and entrances lie inside the footprint', Object.values(B.ports).every(p => p.at[0] >= 0 && p.at[0] <= f.w && p.at[1] >= 0 && p.at[1] <= f.d) && B.entrances.every(e => e.at[0] >= 0 && e.at[0] <= f.w && e.at[1] >= 0 && e.at[1] <= f.d));
}
// ---------------- registry proposal
{ const ids = REG.records.map(r => r.id); check('registry: ids are unique', new Set(ids).size === ids.length, ids.length);
  check('registry: every record is complete', REG.records.every(r => REG.COLS.slice(1).every(k => r[k] !== undefined && r[k] !== '')));
  const out = REG.records.filter(r => { const f = SPEC.BUILDINGS[r.parent.slice(3)].footprint; return r.pos[0] < -0.3 || r.pos[1] < -0.7 || r.pos[0] + r.size[0] > f.w + 1.5 || r.pos[1] + r.size[1] > f.d + 0.3; }).map(r => r.id); check('registry: positions fit the plot (roofs, backdrop and waiting wagons may stick out)', !out.length, out); }
// ---------------- process
check('process: no moving thing jumps (3 buildings, 3 stages, 3 stock levels, 4 cycles, step 0.05 s)', continuity.failures === 0, { samples: continuity.samples, limitTilesPerStep: continuity.limit, largestStep: continuity.largestStep });
for (const type of SPEC.IDS) { const T = PR.cycleOf(type, 1);
  check(type + ': same input, same state', JSON.stringify(PR.at(type, 1, 91.7)) === JSON.stringify(PR.at(type, 1, 91.7)));
  for (const mode of ['idle', 'shortage', 'blocked']) { let w = 2.3 * T, t = 0; while (!PR.atRest(type, 1, w, mode) && t < 3 * T) { w = PR.advance(type, 1, w, 0.1, mode); t += 0.1; } check(type + ': ' + mode + ' finishes the started cycle and then stands', PR.atRest(type, 1, w, mode) && PR.advance(type, 1, w, 5, mode) === w, { secondsToRest: +t.toFixed(1) }); }
  const r = PR.at(type, 1, PR.advance(type, 1, 3 * T, 0, 'idle')); check(type + ': at rest no engine runs and no vehicle stands in the plot', (!r.engine || r.engine.power === 0) && !r.wagon && !r.delivery);
  const marks = PR.marks(type, 1, 0, 2 * T); check(type + ': marks come once per cycle and in order', marks.length === 2 * PR.MARKS[type].length && marks.every((m, i) => !i || m.work > marks[i - 1].work), marks.map(m => m.name)); }

(async () => {
  const br = await chromium.launch();
  const open = async (hash, W, H, dpr) => { const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr || 1 }), pg = await ctx.newPage(), errors = [], requests = [];
    pg.on('pageerror', e => errors.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); pg.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) requests.push(r.url()); });
    await pg.goto(PAGE + '#manual=1&' + hash); await pg.waitForFunction(() => window.EFEIPreview); await pg.evaluate(() => { EFEIPreview.step(1 / 30, 30); }); return { pg, ctx, errors, requests }; };

  // ---- the page itself: offline, German controls, no errors in any combination
  { const { pg, ctx, errors, requests } = await open('b=all', 1280, 720);
    const combos = await pg.evaluate(() => { const P = EFEIPreview; let n = 0; for (const s of [1, 2, 3]) for (const r of ['alpine', 'lowland', 'arid']) { P.apply({ s, r }); for (const t of ['tag', 'nacht']) for (const w of ['klar', 'regen', 'schnee']) { P.apply({ t, w }); for (const m of ['running', 'idle', 'shortage', 'blocked', 'paused']) { P.apply({ m }); P.step(1 / 20, 2); n++; } } } for (const b of ['forestry', 'sawmill', 'quarry', 'all']) { P.apply({ b }); P.step(1 / 20, 1); } P.apply({ rm: true }); P.step(1 / 20, 3); P.apply({ rm: false }); P.apply({ diag: true, roof: 'auf' }); P.step(1 / 20, 2); P.apply({ diag: false, roof: 'auto' }); return n; });
    check('preview: every stage, region, time, weather and state draws without error', !errors.length, { combinations: combos, errors: errors.slice(0, 5) }); check('preview: works offline (no network request)', !requests.length, requests.slice(0, 5));
    const b = await pg.evaluate(() => { const P = EFEIPreview, o = P.objs; P.apply({ s: 1, m: 'paused', w: 'klar', t: 'tag', r: 'alpine' }); const w0 = o.map(q => q.ei.work); P.step(1 / 20, 40); const paused = o.every((q, i) => q.ei.work === w0[i]); P.apply({ m: 'running' }); P.step(1 / 20, 40); const runs = o.every((q, i) => Math.abs(q.ei.work - w0[i] - 2) < 0.05); const phase = o.map(q => q.ei.work / EFEIProcess.cycleOf(q.ei.type, q.ei.stage)); P.apply({ s: 3 }); const kept = o.every((q, i) => Math.abs(q.ei.work / EFEIProcess.cycleOf(q.ei.type, 3) - phase[i]) < 1e-9); return { paused, runs, kept }; });
    check('adapter: paused freezes, running advances by the supplied time, a new stage keeps the place in the cycle', b.paused && b.runs && b.kept, b);
    // create and dispose again and again
    const m = await pg.evaluate(async () => { const P = EFEIPreview; const seen = []; P.apply({ s: 1 }); for (let i = 0; i < 12; i++) { P.apply({ r: i % 2 ? 'alpine' : 'arid' }); P.step(1 / 20, 2); seen.push(EFEI.stats().keptPictures); } EFEI.dispose(); const after = EFEI.stats(); return { seen, after, heapMB: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null }; });
    check('adapter: kept pictures do not pile up over 12 rebuilds and dispose frees them', Math.max(...m.seen) <= 16 && Math.max(...m.seen) === m.seen[0] && m.after.keptBytes === 0 && m.after.keptPictures === 0, m);
    await ctx.close(); }

  // ---- cost: a frame with and without the three buildings, on the same machine, same view, frames flushed by reading one pixel
  const cost = [];
  for (const [label, W, H, dpr, extra, zoom] of [['desktop 1280x720, all three', 1280, 720, 1, 'b=all', 1], ['desktop 1280x720, sawmill inspected', 1280, 720, 1, 'b=sawmill', 2.2], ['phone size 412x915 @2, one building', 412, 915, 2, 'b=sawmill', 1], ['phone size 412x915 @2, all three', 412, 915, 2, 'b=all', 1]]) {
    const row = { view: label };
    for (const empty of [0, 1]) { const { pg, ctx } = await open(extra + '&ui=0&empty=' + empty, W, H, dpr);
      const r = await pg.evaluate(async zoom => { const P = EFEIPreview, cv = document.getElementById('cv'), g = cv.getContext('2d'); if (zoom > 1) P.zoom(zoom, { type: 'sawmill', a: 3.2, b: 2.9, z: 0.5 }); for (let i = 0; i < 90; i++) { P.step(1 / 30, 1); if (i % 10 === 0) await new Promise(q => setTimeout(q, 0)); }
          let own = 0; for (const k of Object.keys(EFLandArt)) if (k.startsWith('ei_')) { const f = EFLandArt[k].live; EFLandArt[k].live = (...a) => { g.getImageData(0, 0, 1, 1); const t = performance.now(); f(...a); g.getImageData(0, 0, 1, 1); own += performance.now() - t; }; }
          const all = []; for (let i = 0; i < 150; i++) { const t = performance.now(); P.step(1 / 30, 1); g.getImageData(0, 0, 1, 1); all.push(performance.now() - t); }
          all.sort((a, b) => a - b); return { median: all[75], p95: all[142], ownPerFrame: own / 150, kept: EFEI.stats().keptBytes / 1048576, pixels: cv.width + 'x' + cv.height }; }, zoom);
      if (empty) { row.without = { medianMs: +r.median.toFixed(1), p95Ms: +r.p95.toFixed(1) }; } else { row.pixels = r.pixels; row.with = { medianMs: +r.median.toFixed(1), p95Ms: +r.p95.toFixed(1) }; row.buildingsMsPerFrame = +r.ownPerFrame.toFixed(1); row.keptPicturesMB = +r.kept.toFixed(2); }
      await ctx.close(); }
    cost.push(row); }
  check('cost: measured (no pass limit; headless desktop Chromium, not a phone)', true, cost);
  await br.close();
  const failed = results.filter(r => !r.ok);
  fs.writeFileSync(path.join(DIR, 'evidence', 'checks.json'), JSON.stringify({ passed: results.length - failed.length, failed: failed.length, results }, null, 1) + '\n');
  console.log(results.map(r => (r.ok ? 'ok   ' : 'FAIL ') + r.name + (r.ok ? '' : ' ' + JSON.stringify(r.detail))).join('\n'));
  console.log(JSON.stringify(cost)); console.log(results.length - failed.length, 'passed,', failed.length, 'failed'); process.exit(failed.length ? 1 : 0);
})();
