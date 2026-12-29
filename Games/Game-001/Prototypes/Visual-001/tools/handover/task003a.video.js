// Close-up clips for TASK-003a (ore in the tub, discharge, ram clearance), recorded from any build of the world page.
//   node tools/handover/task003a.video.js <world-preview.html> <out dir> [clips] [normal|slow|both] [--stills]
//     clips: comma list of seated, tip, discharge, restart, ram (default: all)
//     --stills: one JPEG per clip (its middle frame) instead of the videos
//   (needs Playwright and ffmpeg; test tool only)
// The page is given by its path, so the same clips can be taken from the approved build and from the corrected one: same simulation times
// relative to the phases of the second mine cycle, same focus, same zoom (300 %). Every frame is the normal page advanced by a fixed time:
// 1/25 s per frame at normal speed, 1/100 s per frame in the slow clips (25 fps: quarter speed). Phase times are read from the running
// simulation of the page that is recorded, nothing is tuned by hand. 'restart' stops the plant for 2 s in the middle of the discharge
// (S.opt.stop, the emergency stop of the page) and lets it go on.
'use strict';
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const args = process.argv.slice(2).filter(a => a !== '--stills'), STILLS = process.argv.includes('--stills');
if (args.length < 2) { console.log('usage: node tools/handover/task003a.video.js <world-preview.html> <out dir> [clips] [normal|slow|both] [--stills]'); process.exit(2); }
const PAGE = path.resolve(args[0]), OUT = path.resolve(args[1]), WANT = (args[2] || 'seated,tip,discharge,restart,ram').split(','), MODE = args[3] || 'both', W = 540, H = 960, ZOOM = 3;
const BANK = [3.6, 4.35, 2.3], HOP = [4.3, 4.35, 1.2], CAGE = [3.2, 4.35, 2.3];
async function open(b, hash) { const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); p.on('pageerror', e => console.log('PAGE ERROR', e.message)); await p.goto('file://' + PAGE + '#manual=1&calm=1&clock=12&' + hash); await p.waitForFunction(() => window.EFWorldPage, null, { timeout: 120000 }); return p; }
async function place(p, f, label) { await p.evaluate(c => { const E = EFWorldPage, R = E.R; document.getElementById('bar').style.display = 'none'; if (c.label) { const d = document.createElement('div'); d.textContent = c.label; d.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;padding:7px 10px;border-radius:8px;background:#0c141cd0;color:#fff;font:600 14px system-ui;text-align:center'; document.body.appendChild(d); }
  E.still(); E.cam.place(R.P(c.f), c.z); for (let k = 0; k < 40; k++) E.frame(0.0001); for (let k = 0; k < 60; k++) R.ensureGround(true); }, { f, z: ZOOM, label }); }
// phase start times of the second full mine cycle after 20 s, and the time at which the tub has tilted half way in it
async function moments(b) { const p = await open(b, 't=20'); const m = await p.evaluate(() => { const S = EFWorldPage.S, out = {}; let last = S.mine.ph, seen = 0; for (let i = 0; i < 120 * 90 && seen < 2; i++) { S.step(); if (S.mine.ph !== last) { last = S.mine.ph; if (last === 'up') seen++; if (seen === 1) out[last] = S.t; if (seen === 2) out.end = S.t; }
  if (seen === 1 && S.mine.ph === 'tip' && !out.half && S.mine.tilt > 0.5 * S.D.tip.maxTilt) out.half = S.t; } return out; }); await p.close(); return m; }
async function record(b, name, c, dt, tag) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ef3a-')), p = await open(b, 't=' + c.t0.toFixed(3)); await place(p, c.f, STILLS ? '' : c.label + ' · ' + tag);
  const frames = Math.round((c.t1 - c.t0) / dt); let held = 0;
  for (let i = 0; i < frames; i++) { const t = c.t0 + i * dt; if (c.stop) await p.evaluate(on => { EFWorldPage.S.opt.stop = on; }, t >= c.stop[0] && t < c.stop[1]);
    await p.evaluate(dt => EFWorldPage.frame(dt), dt); if (STILLS) { if (i === Math.floor(frames * (c.at === undefined ? 0.5 : c.at))) await p.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 85 }); } else await p.screenshot({ path: path.join(dir, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 }); }
  const r = await p.evaluate(() => ({ t: EFWorldPage.S.t, mon: EFWorldPage.W ? EFWorldPage.W.count : null, z: EFWorldPage.cam.z, ph: EFWorldPage.S.mine.ph, lost: EFWorldPage.S.spilled })); await p.close();
  let line = name + (STILLS ? '.jpg' : '.mp4') + ': sim ' + c.t0.toFixed(2) + '-' + r.t.toFixed(2) + ' s, zoom ' + (r.z * 100).toFixed(0) + ' %, ends in ' + r.ph + ', lost ' + r.lost + ', monitors ' + JSON.stringify(r.mon);
  if (!STILLS) { const out = path.join(OUT, name + '.mp4'); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '25', '-i', path.join(dir, '%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '27', '-preset', 'slow', '-movflags', '+faststart', out]); line += ', ' + frames + ' frames, ' + (fs.statSync(out).size / 1e6).toFixed(2) + ' MB'; }
  fs.rmSync(dir, { recursive: true }); console.log(line); fs.appendFileSync(path.join(OUT, 'task003a-clips.log'), line + '\n'); }
(async () => { fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch(), M = await moments(b); console.log('phase times', JSON.stringify(M));
  const C = {
    seated: { t0: M.seat - 0.3, t1: M.ramOut + 1.2, f: BANK, at: 0.45, label: 'seated load: cage lands, bank gate, ram, tub leaves the cage' },
    tip: { t0: M.tip - 0.2, t1: M.tipBack + 0.3, f: BANK, at: 0.55, label: 'tipping: pawl up, cradle lifts, load slides out over the door edge' },
    discharge: { t0: M.half - 0.3, t1: M.half + 3.2, f: HOP, at: 0.35, label: 'discharge: chute, hopper, slide gate, belt' },
    restart: { t0: M.half - 0.5, t1: M.half + 5.0, f: BANK, at: 0.3, stop: [M.half + 0.1, M.half + 2.1], label: 'emergency stop for 2 s in the middle of the discharge, restart' },
    ram: { t0: M.ramBack - 0.2, t1: M.down + 0.8, f: CAGE, at: 0.6, label: 'ram clearance: tub back in the cage, pawl up, ram home, gate shut, cage leaves' } };
  for (const k of WANT) { if (!C[k]) { console.log('unknown clip ' + k); continue; }
    if (STILLS) { await record(b, 'task003a-' + k, C[k], 1 / 25, ''); continue; }
    if (MODE !== 'slow') await record(b, 'task003a-' + k + '-normal-300', C[k], 1 / 25, 'normal speed · 300 %'); if (MODE !== 'normal') await record(b, 'task003a-' + k + '-slow-300', C[k], 1 / 100, 'quarter speed · 300 %'); }
  await b.close(); })();
