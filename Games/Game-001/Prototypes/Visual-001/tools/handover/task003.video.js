// Videos and still sheets for TASK-003 (mine of levels 40-59 from the runtime pack).
//   node tools/handover/task003.video.js [normal|slow|inspect|stills|all]      (needs Playwright and ffmpeg; test tool only)
// Every frame is the normal page advanced by a fixed time: 1/25 s per frame at normal speed, 1/100 s per frame in the slow clips
// (25 fps -> quarter speed). Phase times are read from the running simulation, nothing is tuned by hand.
'use strict';
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), PAGE = path.join(ROOT, 'handover', 'world-preview.html'), OUT = path.join(ROOT, 'handover'), DIAG = path.join(OUT, 'diagnostics', 'task-003');
const which = process.argv[2] || 'all', W = 540, H = 960;
const TOWER = [3.1, 4.5, 2.3], TOP = [3.1, 4.5, 4.3], BANK = [3.6, 4.35, 2.3], HOP = [4.3, 4.35, 1.2], DRUM = [1.9, 4.6, 0.7];
async function open(b, hash, w, h, dpr) { const p = await b.newPage({ viewport: { width: w || W, height: h || H }, deviceScaleFactor: dpr || 1 }); p.on('pageerror', e => console.log('PAGE ERROR', e.message)); await p.goto('file://' + PAGE + '#manual=1&' + hash); await p.waitForFunction(() => window.EFWorldPage); return p; }
async function place(p, c) { await p.evaluate(c => { const E = EFWorldPage, R = E.R; document.getElementById('bar').style.display = 'none'; if (c.label) { const d = document.createElement('div'); d.textContent = c.label; d.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;padding:7px 10px;border-radius:8px;background:#0c141cd0;color:#fff;font:600 14px system-ui;text-align:center'; document.body.appendChild(d); }
  E.still(); if (c.z > 1) E.cam.place(R.P(c.f), c.z); for (let k = 0; k < 40; k++) E.frame(0.0001); for (let k = 0; k < 60; k++) R.ensureGround(true); }, c); }
// phase start times of the second full cycle after 40 s
async function moments(b) { const p = await open(b, 't=40'); const m = await p.evaluate(() => { const S = EFWorldPage.S, out = {}; let last = S.mine.ph, seen = 0; for (let i = 0; i < 120 * 60 && seen < 2; i++) { S.step(); if (S.mine.ph !== last) { last = S.mine.ph; if (last === 'up') seen++; if (seen === 1) out[last] = S.t; if (seen === 2) out.end = S.t; } } return out; }); await p.close(); return m; }
async function record(b, out, clips) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ef3-')); let n = 0; const info = [];
  for (const c of clips) { const p = await open(b, (c.hash ? c.hash + '&' : '') + 't=' + c.t0.toFixed(3)); await place(p, c);
    const frames = Math.round((c.t1 - c.t0) / c.dt); for (let i = 0; i < frames; i++) { await p.evaluate(dt => EFWorldPage.frame(dt), c.dt); await p.screenshot({ path: path.join(dir, String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 }); }
    const r = await p.evaluate(() => ({ t: EFWorldPage.S.t, mon: EFWorldPage.W.count, z: EFWorldPage.cam.z, ph: EFWorldPage.S.mine.ph })); info.push(`${c.label}: sim ${c.t0.toFixed(2)}-${r.t.toFixed(2)} s, zoom ${(r.z * 100).toFixed(0)} %, monitors ${JSON.stringify(r.mon)}`); await p.close(); }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '25', '-i', path.join(dir, '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '25', '-preset', 'slow', '-movflags', '+faststart', out]); fs.rmSync(dir, { recursive: true });
  const s = path.basename(out) + ' ' + (fs.statSync(out).size / 1e6).toFixed(2) + ' MB ' + n + ' frames\n' + info.map(s => '  ' + s).join('\n'); console.log(s); fs.appendFileSync(path.join(DIAG, 'videos.log'), s + '\n'); }
async function still(b, hash, t, c, file, w, h, dpr) { const p = await open(b, hash + '&t=' + t.toFixed(3), w, h, dpr); await place(p, c); await p.evaluate(() => EFWorldPage.frame(1e-6)); await p.screenshot({ path: file, type: 'jpeg', quality: 92 }); await p.close(); }
const montage = (files, cols, out) => { execFileSync('montage', files.concat(['-tile', cols + 'x', '-geometry', '+4+4', '-background', '#10161c', out])); files.forEach(f => fs.rmSync(f)); console.log(path.basename(out), (fs.statSync(out).size / 1e6).toFixed(2) + ' MB'); };
(async () => { fs.mkdirSync(DIAG, { recursive: true }); const b = await chromium.launch(), M = await moments(b); console.log('phase times', JSON.stringify(M)); fs.writeFileSync(path.join(DIAG, 'phase-times.json'), JSON.stringify(M, null, 1));
  const cyc = M.end - M.up;
  if (which === 'all' || which === 'normal') {
    await record(b, path.join(OUT, 'demo-task-003-mine-cycle-normal-100.mp4'), [{ t0: M.up - 2, t1: M.end + 2, dt: 1 / 25, z: 1, f: TOWER, label: 'Normal speed, uncut · 100 % · one full mine cycle' }]);
    await record(b, path.join(OUT, 'demo-task-003-mine-cycle-normal-250.mp4'), [{ t0: M.up - 2, t1: M.end + 2, dt: 1 / 25, z: 2.5, f: TOWER, label: 'Normal speed, uncut · 250 % · one full mine cycle' }]); }
  if (which === 'all' || which === 'slow') await record(b, path.join(OUT, 'demo-task-003-mechanisms-slow-300.mp4'), [
    { t0: M.kepsIn - 1.2, t1: M.kepsIn + 0.8, dt: 1 / 100, z: 3, f: TOP, label: 'Quarter speed · 300 % · head sheaves: braking as the cage arrives' },
    { t0: M.down - 0.4, t1: M.down + 1.6, dt: 1 / 100, z: 3, f: TOP, label: 'Quarter speed · 300 % · head sheaves: reversal, cage leaves downward' },
    { t0: M.kepsIn - 0.2, t1: M.ramOut + 1.6, dt: 1 / 100, z: 3, f: BANK, label: 'Quarter speed · 300 % · keps, bank gate opens, ram pushes the tub out' },
    { t0: M.tip - 0.2, t1: M.tipBack + 0.4, dt: 1 / 100, z: 3, f: BANK, label: 'Quarter speed · 300 % · tipping: cylinder, hoses, door, discharge' },
    { t0: M.tip + 0.6, t1: M.tip + 3.6, dt: 1 / 100, z: 3, f: HOP, label: 'Quarter speed · 300 % · chute, hopper, slide gate, belt' },
    { t0: M.tipBack, t1: M.kepsOut + 1.0, dt: 1 / 100, z: 3, f: BANK, label: 'Quarter speed · 300 % · tub returns on the pawl, gate closes, keps out' }]);
  if (which === 'all' || which === 'inspect') await record(b, path.join(OUT, 'demo-task-003-inspection-winding-300.mp4'), [
    { t0: M.up - 1, t1: M.kepsIn + 1, dt: 1 / 50, z: 3, f: DRUM, label: 'Half speed · 300 % · inspection view: motor, gear, brake, drum, rope turns (cage up)' },
    { t0: M.down - 1, t1: M.down + 3, dt: 1 / 50, z: 3, f: DRUM, label: 'Half speed · 300 % · inspection view: brake off, drum reverses (cage down)' }]);
  if (which === 'all' || which === 'stills') { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ef3s-')), F = [], one = async (hash, t, c, w, h, dpr) => { const f = path.join(tmp, F.length + '.jpg'); await still(b, hash, t, c, f, w, h, dpr); F.push(f); return f; };
    // 1. conditions at 100 % and 300 %
    for (const z of [1, 3]) for (const [hash, name] of [['clock=12', 'day'], ['clock=20.5', 'sunset'], ['clock=1', 'night'], ['clock=12&weather=regen', 'rain'], ['clock=12&weather=schnee&month=1', 'snow']]) await one(hash, M.tip + 1, { z, f: TOWER, label: name + ' · ' + z * 100 + ' %' }, 412, 732, 1.5);
    montage(F.splice(0), 5, path.join(DIAG, 'conditions-100-300.jpg'));
    // 2. the cycle at 300 %
    for (const [k, dt, f] of [['up', 1.5, TOWER], ['kepsIn', 0.1, BANK], ['ramOut', 0.9, BANK], ['tip', 1.2, BANK], ['tip', 2.2, HOP], ['tipBack', 0.5, BANK], ['ramBack', 0.6, BANK], ['down', 1.0, TOP]]) await one('clock=12', M[k] + dt, { z: 3, f, label: k + ' + ' + dt + ' s · 300 %' }, 412, 732, 1.5);
    montage(F.splice(0), 4, path.join(DIAG, 'cycle-300.jpg'));
    // 3. zoom levels, normal and reduced motion
    for (const rm of ['', '&rm=1']) for (const z of [1, 2.5, 3]) await one('clock=12' + rm, M.ramOut + 0.9, { z, f: TOWER, label: z * 100 + ' %' + (rm ? ' · reduced motion' : '') }, 412, 732, 1.5);
    montage(F.splice(0), 3, path.join(DIAG, 'zoom-100-250-300.jpg'));
    // 4. stage transitions with the same simulation: 39 | 40 | 59 | 60
    for (const lv of [39, 40, 59, 60]) await one('clock=12&mine=' + lv, M.tip + 1, { z: 2.5, f: TOWER, label: 'mine level ' + lv + ' (same simulation)' }, 412, 732, 1.5);
    montage(F.splice(0), 4, path.join(DIAG, 'levels-39-40-59-60.jpg'));
    // 5. desktop view
    await one('clock=12', M.tip + 1, { z: 1, f: TOWER, label: '' }, 1280, 800, 1); fs.renameSync(F.pop(), path.join(DIAG, 'desktop-1280x800-100.jpg'));
    fs.rmSync(tmp, { recursive: true }); }
  await b.close(); })();
