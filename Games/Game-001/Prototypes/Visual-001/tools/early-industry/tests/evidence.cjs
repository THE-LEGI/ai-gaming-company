// Screenshots, diagnostic views and recordings from the built preview, all real runtime output. node tests/evidence.cjs [shots|video]
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process'), { chromium } = require('playwright');
const DIR = path.join(__dirname, '..'), OUT = path.join(DIR, 'evidence'), PAGE = 'file://' + path.join(DIR, 'preview', 'early-industry-preview.html');
for (const d of ['screens', 'diagnostics', 'video']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
// [letter, file, hash, width, height, cycle position per building, zoom, focus]
const F = { forestry: 0.55, sawmill: 0.47, quarry: 0.45 };
const SHOTS = [];
for (const [i, b] of ['forestry', 'sawmill', 'quarry'].entries()) for (const s of [1, 2, 3]) SHOTS.push(['abcdefghi'[i * 3 + s - 1], b + '-stage' + s, 'b=' + b + '&s=' + s, 1280, 800, F, 1]);
SHOTS.push(['j', 'all-three', 'b=all&s=2', 1280, 720, F, 1], ['k', 'night', 'b=all&s=2&t=nacht', 1280, 720, F, 1],
  ['l', 'sawmill-interior', 'b=sawmill&s=1&roof=auf', 1280, 800, { sawmill: 0.45 }, 1.9, { type: 'sawmill', a: 3.0, b: 3.0, z: 0.5 }],
  ['m', 'forestry-close', 'b=forestry&s=1', 1280, 800, { forestry: 0.4 }, 2.2, { type: 'forestry', a: 2.4, b: 2.2, z: 0.4 }],
  ['n', 'quarry-close', 'b=quarry&s=1', 1280, 800, { quarry: 0.44 }, 2.0, { type: 'quarry', a: 3.0, b: 2.6, z: 0.7 }],
  ['o', 'mobile-412x915', 'b=sawmill&s=1', 412, 915, F, 1], ['p', 'mobile-360x740', 'b=forestry&s=1', 360, 740, F, 1], ['q', 'mobile-320x568', 'b=quarry&s=1', 320, 568, F, 1],
  ['r', 'snow', 'b=all&s=1&w=schnee', 1280, 720, F, 1], ['s', 'arid', 'b=all&s=1&r=arid', 1280, 720, F, 1], ['t', 'lowland-evening-rain', 'b=all&s=3&r=lowland&t=abend&w=regen', 1280, 720, F, 1]);
const place = (pg, pos, zoom, focus) => pg.evaluate(([pos, zoom, focus]) => { const P = EFEIPreview; for (const o of P.objs) o.ei.work = (1 + (pos[o.ei.type] || 0.5)) * EFEIProcess.cycleOf(o.ei.type, o.ei.stage); if (zoom > 1) P.zoom(zoom, focus); P.draw(); }, [pos, zoom, focus]);
async function open(br, hash, W, H, dpr) { const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr }), pg = await ctx.newPage(), errors = []; pg.on('pageerror', e => errors.push(e.message));
  await pg.goto(PAGE + '#manual=1&' + hash); await pg.waitForFunction(() => window.EFEIPreview); await pg.evaluate(() => EFEIPreview.step(1 / 30, 45)); return { pg, ctx, errors }; }
(async () => {
  const what = process.argv[2] || 'all', br = await chromium.launch(), bad = [];
  if (what !== 'video') {
    for (const [letter, name, hash, W, H, pos, zoom, focus] of SHOTS) { const { pg, ctx, errors } = await open(br, 'ui=0&' + hash, W, H, W < 500 ? 2 : 1.5);
      await place(pg, pos, zoom, focus); await pg.waitForTimeout(300); await place(pg, pos, zoom, focus);
      await pg.evaluate(l => { const d = document.createElement('div'); d.textContent = l; d.style.cssText = 'position:fixed;left:6px;top:4px;font:600 13px system-ui;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000'; document.body.appendChild(d); }, letter);
      await pg.screenshot({ path: path.join(OUT, 'screens', letter + '-' + name + '.jpg'), type: 'jpeg', quality: 84 }); bad.push(...errors); await ctx.close(); }
    for (const b of ['forestry', 'sawmill', 'quarry']) { const { pg, ctx, errors } = await open(br, 'ui=0&diag=1&s=1&b=' + b, 1280, 800, 1); await place(pg, F, 1); await pg.screenshot({ path: path.join(OUT, 'diagnostics', b + '-footprint-ports.jpg'), type: 'jpeg', quality: 84 }); bad.push(...errors); await ctx.close(); }
    for (const [W, H] of [[1280, 800], [360, 740]]) { const { pg, ctx, errors } = await open(br, 'b=sawmill', W, H, 1); if (W < 500) await pg.click('#toggle'); await pg.waitForTimeout(400); await pg.evaluate(() => EFEIPreview.draw()); await pg.screenshot({ path: path.join(OUT, 'diagnostics', 'preview-controls-' + W + 'x' + H + '.jpg'), type: 'jpeg', quality: 84 }); bad.push(...errors); await ctx.close(); }
  }
  if (what !== 'shots') {
    // one whole production cycle of each building at its real speed, stage 1, frame by frame
    const FPS = 12, FOCUS = { forestry: { a: 2.8, b: 2.6, z: 0.5, zoom: 1.35 }, sawmill: { a: 3.0, b: 2.8, z: 0.5, zoom: 1.5 }, quarry: { a: 3.0, b: 2.8, z: 0.6, zoom: 1.4 } };
    for (const type of ['forestry', 'sawmill', 'quarry']) { const { pg, ctx, errors } = await open(br, 'ui=0&s=1&b=' + type, 960, 600, 1), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'efei-v-'));
      const f = FOCUS[type], T = await pg.evaluate(([type, f]) => { const P = EFEIPreview; P.zoom(f.zoom, { type, a: f.a, b: f.b, z: f.z }); for (const o of P.objs) o.ei.work = EFEIProcess.cycleOf(o.ei.type, 1); P.draw(); return EFEIProcess.cycleOf(type, 1); }, [type, f]);
      await pg.waitForTimeout(300);
      for (let i = 0; i < T * FPS; i++) { await pg.evaluate(dt => EFEIPreview.step(dt, 1), 1 / FPS); await pg.screenshot({ path: path.join(tmp, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 }); }
      cp.execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(tmp, '%05d.jpg'), '-c:v', 'libx264', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, 'video', type + '-cycle.mp4')]);
      fs.rmSync(tmp, { recursive: true, force: true }); bad.push(...errors); await ctx.close(); }
  }
  await br.close(); console.log(bad.length ? 'ERRORS ' + bad.slice(0, 5).join(' | ') : 'evidence written');
})();
