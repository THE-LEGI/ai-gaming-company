// Genuine frames and short recordings of demo.html with one small letter each; pixel checks and timing on desktop Chromium (not a phone).
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), { chromium } = require('playwright');
const OUT = path.join(__dirname, '..', 'evidence'), PAGE = 'file://' + path.join(__dirname, '..', 'demo.html');
// every scene three times, the camera identical: styles A, B, C in that order
const SCENES = [['industry', 'day'], ['forest', 'day'], ['river', 'day'], ['industry', 'night'], ['far', 'day'], ['near', 'day']], LETTERS = 'abcdefghijklmnopqr', VIDEOS = { A: 's', B: 't', C: 'u' };
const VIEWPORT = { width: 412, height: 700 };
const prepare = async p => { await p.waitForFunction(() => window.FOGPage, null, { timeout: 60000 });
  await p.addStyleTag({ content: 'body > *:not(canvas):not(#tag) { visibility: hidden !important } #cv, #fog { visibility: visible !important }' });
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'tag'; d.style.cssText = 'position:fixed;right:6px;bottom:4px;z-index:99;color:#fff;font:700 14px system-ui;text-shadow:0 0 3px #000'; document.body.appendChild(d); }); };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const br = await chromium.launch(), errors = [], images = [], videos = [], timing = []; let n = 0, checks;
  const p = await br.newPage({ viewport: VIEWPORT, deviceScaleFactor: 2 }); p.on('pageerror', e => errors.push(e.message));
  await p.goto(PAGE + '#hold=1'); await p.evaluate(() => { window.FOGHeld = true; }); await prepare(p); await p.evaluate(() => { window.FOGHeld = true; });
  for (const [view, t] of SCENES) for (const style of ['A', 'B', 'C']) { const letter = LETTERS[n++];
    await p.evaluate(([style, view, t, letter]) => { FOGPage.set({ style, view, t, time: 2, reveal: null }); document.getElementById('tag').textContent = letter; }, [style, view, t, letter]);
    await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, letter + '.jpg'), type: 'jpeg', quality: 82 }); images.push({ letter, style, view, time: t }); }
  // pixel checks on the mist alone: nothing over the explored works (ground and roofs), cover on unexplored ground
  checks = await p.evaluate(() => { const out = {}; FOGPage.set({ view: 'industry', t: 'day', style: 'B' }); const cv = document.getElementById('cv'), R = EFWorldPage.R, c = FOGPage;
    const b = c.buffer(), m = document.createElement('canvas'); m.width = cv.width; m.height = cv.height; const g = m.getContext('2d', { willReadFrequently: true });
    const at = (x, y, z) => { const q = R.P([x, y, z]); return q[0] < 0 || q[1] < 0 || q[0] >= m.width || q[1] >= m.height ? null : g.getImageData(q[0], q[1], 1, 1).data[3]; };
    for (const style of ['A', 'B', 'C']) { g.clearRect(0, 0, m.width, m.height); c.fog.draw(g, b, Object.assign({}, c.data, { style }), m.width, m.height);
      const works = []; for (const id of EFProgress.IDS) { const x = EFProgress.BOX[id]; for (const fx of [0.25, 0.5, 0.75]) for (const fy of [0.25, 0.5, 0.75]) for (const z of [0, x.max[2]]) { const v = at(x.min[0] + (x.max[0] - x.min[0]) * fx, x.min[1] + (x.max[1] - x.min[1]) * fy, z); if (v !== null) works.push(v); } }
      let open = 0, all = 0; for (let i = 3; i < 4000000; i += 4 * 997) { const d = g.getImageData(0, 0, m.width, m.height).data; if (i >= d.length) break; all++; if (d[i] > 60) open++; }
      out[style] = { samplesOnWorks: works.length, maxOnWorks: Math.max(...works), shareOfScreenMisted: +(open / all).toFixed(3) }; }
    return out; });
  for (const style of ['A', 'B', 'C']) timing.push(await p.evaluate(style => { FOGPage.set({ view: 'industry', style }); const times = [], c = document.getElementById('fog').getContext('2d');
    for (let i = 0; i < 40; i++) { FOGPage.data.t += 0.03; const a = performance.now(); FOGPage.paint(); c.getImageData(0, 0, 1, 1); times.push(performance.now() - a); } times.sort((x, y) => x - y);
    const builds = []; for (let i = 0; i < 6; i++) { FOGPage.set({ view: ['forest', 'far', 'industry'][i % 3] }); builds.push(FOGPage.stats().buildMs); } builds.sort((x, y) => x - y);
    return { style, frameMedianMs: +times[20].toFixed(1), frameP95Ms: +times[37].toFixed(1), cameraBuildMedianMs: +builds[3].toFixed(0), cameraBuildMaxMs: +builds[5].toFixed(0) }; }, style));
  await p.close();
  for (const [style, letter] of Object.entries(VIDEOS)) {
    const ctx = await br.newContext({ viewport: VIEWPORT, recordVideo: { dir: OUT, size: VIEWPORT } }), q = await ctx.newPage(), t0 = Date.now(); q.on('pageerror', e => errors.push(e.message));
    await q.goto(PAGE + '#style=' + style); await prepare(q);
    await q.evaluate(letter => { document.getElementById('tag').textContent = letter; [...document.querySelectorAll('#fogbar button')].find(b => b.textContent === 'Route erkunden').click(); }, letter);
    const skip = (Date.now() - t0) / 1000; await q.waitForTimeout(9000); const video = q.video(); await ctx.close(); const raw = await video.path();       // the loading time is cut off
    cp.execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', skip.toFixed(2), '-i', raw, '-c:v', 'libvpx', '-b:v', '900k', '-an', path.join(OUT, letter + '.webm')]); fs.unlinkSync(raw); videos.push({ letter, style, shows: 'drift and clearing along the expedition route' });
  }
  await br.close(); const bad = Object.values(checks).filter(v => v.maxOnWorks > 8 || v.shareOfScreenMisted < 0.08 || v.samplesOnWorks < 10);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ environment: 'headless desktop Chromium, not a phone', checks, timing, images, videos }, null, 1) + '\n');
  console.log(n + ' pictures, ' + videos.length + ' videos, page errors: ' + errors.length, JSON.stringify(checks), 'failures: ' + bad.length, JSON.stringify(timing)); process.exit(errors.length || bad.length ? 1 : 0);
})();
