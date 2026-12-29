// Videos for TASK-002 (round 002a). node tools/handover/task002.video.js [normal250|normal100|slow]   (needs Playwright and ffmpeg; test tool only)
// Every frame is the normal page advanced by a fixed time: 1/25 s per frame at normal speed, 1/100 s per frame in the slow clips (25 fps -> quarter speed).
'use strict';
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), T = require('./task002.lib.js');
const which = process.argv[2] || 'all', M = T.moments(T.SimNew), W = 540, H = 960, OUT = path.join(T.ROOT, 'handover');
async function record(b, out, clips) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ef2-')); let n = 0; const info = [];
  for (const c of clips) { const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); await p.goto('file://' + T.NEW + '#manual=1&t=' + c.t0.toFixed(2)); await p.waitForFunction(() => window.EFWorldPage);
    await p.evaluate(c => { const E = EFWorldPage, R = E.R; document.getElementById('bar').style.display = 'none'; const d = document.createElement('div'); d.textContent = c.label; d.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;padding:7px 10px;border-radius:8px;background:#0c141cd0;color:#fff;font:600 14px system-ui;text-align:center'; document.body.appendChild(d);
      E.still(); if (c.z > 1) E.cam.place(R.P(c.f), c.z); for (let k = 0; k < 40; k++) E.frame(0.0001); for (let k = 0; k < 60; k++) R.ensureGround(true); }, c);
    const frames = Math.round((c.t1 - c.t0) / c.dt); for (let i = 0; i < frames; i++) { await p.evaluate(dt => EFWorldPage.frame(dt), c.dt); await p.screenshot({ path: path.join(dir, String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 }); }
    const r = await p.evaluate(() => ({ t: EFWorldPage.S.t, mon: EFWorldPage.W.count, sold: EFWorldPage.S.sold, z: EFWorldPage.cam.z })); info.push(`${c.label}: sim ${c.t0.toFixed(1)}-${r.t.toFixed(1)} s, zoom ${(r.z * 100).toFixed(0)} %, monitors ${JSON.stringify(r.mon)}`); await p.close(); }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '25', '-i', path.join(dir, '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '25', '-preset', 'slow', '-movflags', '+faststart', out]); fs.rmSync(dir, { recursive: true });
  console.log(path.basename(out), (fs.statSync(out).size / 1e6).toFixed(2) + ' MB', n + ' frames'); info.forEach(s => console.log('  ' + s)); }
(async () => { const b = await chromium.launch(), bay = [14.7, 9.9, 0.5];
  if (which === 'all' || which === 'normal250') await record(b, path.join(OUT, 'demo-task-002a-loading-normal-250.mp4'), [{ t0: M.arrive - 5, t1: M.depart + 5, dt: 1 / 25, z: 2.5, f: bay, label: 'Normal speed, uncut · 250 % · arrival to departure' }]);
  if (which === 'all' || which === 'normal100') await record(b, path.join(OUT, 'demo-task-002a-loading-normal-100.mp4'), [{ t0: M.arrive - 5, t1: M.depart + 5, dt: 1 / 25, z: 1, f: bay, label: 'Normal speed, uncut · 100 % · arrival to departure' }]);
  if (which === 'all' || which === 'slow') { const st = [[14.0, 8.75, 0.35], [14.63, 8.75, 0.35]], pl = [[14.28, 10.75, 0.75], [15.12, 10.75, 0.75]], clips = [];
    for (const k of [1, 2]) { clips.push({ t0: M['down' + k] - 0.3, t1: M['travel' + k] + 1.2, dt: 1 / 100, z: 3, f: st[k - 1], label: `Quarter speed · 300 % · stack ${k}: lower, contact, grip, tension, lift` });
      clips.push({ t0: M['over' + k] - 0.6, t1: M['leave' + k] + 1.6, dt: 1 / 100, z: 3, f: pl[k - 1], label: `Quarter speed · 300 % · stack ${k}: lower to the bed, weight transfer, open, clear` }); }
    clips.push({ t0: M.free - 0.2, t1: M.depart + 1.5, dt: 1 / 100, z: 3, f: [14.7, 10.75, 0.75], label: 'Quarter speed · 300 % · keeper bars swing, seat, lock; departure' });
    await record(b, path.join(OUT, 'demo-task-002a-transfers-slow-300.mp4'), clips); }
  await b.close(); })();
