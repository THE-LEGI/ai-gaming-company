// Fog D: genuine frames of demo.html (evidence/d/a..h), pixel check over the explored works, frame and camera-build times
// against style B (desktop Chromium, not a phone). node build.cjs first.
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const OUT = path.join(__dirname, '..', 'evidence', 'd'), PAGE = 'file://' + path.join(__dirname, '..', 'demo.html');
const SCENES = [['industry', 'day'], ['industry', 'night'], ['far', 'day'], ['far', 'night'], ['forest', 'day'], ['river', 'day'], ['village', 'day'], ['near', 'day']];
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const br = await chromium.launch(), errors = [];
  const p = await br.newPage({ viewport: { width: 412, height: 700 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errors.push(e.message));
  await p.goto(PAGE + '#hold=1'); await p.waitForFunction(() => window.FOGPage, null, { timeout: 60000 });
  await p.addStyleTag({ content: 'body > *:not(canvas):not(#tag) { visibility: hidden !important } #cv, #fog { visibility: visible !important }' });
  await p.evaluate(() => { window.FOGHeld = true; const d = document.createElement('div'); d.id = 'tag'; d.style.cssText = 'position:fixed;right:6px;bottom:4px;z-index:99;color:#fff;font:700 14px system-ui;text-shadow:0 0 3px #000'; document.body.appendChild(d); });
  let n = 0; for (const [view, t] of SCENES) { const letter = 'abcdefgh'[n++];
    await p.evaluate(([view, t, letter]) => { FOGPage.set({ style: 'D', view, t, time: 2, reveal: null }); document.getElementById('tag').textContent = letter; }, [view, t, letter]);
    await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, letter + '.jpg'), type: 'jpeg', quality: 82 }); }
  const result = await p.evaluate(() => { const out = { environment: 'headless desktop Chromium, not a phone', timing: {} };
    for (const style of ['B', 'D']) { FOGPage.set({ view: 'industry', t: 'day', style }); const c = document.getElementById('fog').getContext('2d'), ms = []; for (let i = 0; i < 60; i++) { FOGPage.data.t += 0.03; const a = performance.now(); FOGPage.paint(); c.getImageData(0, 0, 1, 1); ms.push(performance.now() - a); } ms.sort((x, y) => x - y);
      const areas = FOGPage.data.areas, moved = []; for (let i = 0; i < 6; i++) { const a = performance.now(); FOGPage.fog.distance(0, 0, areas.concat({ x: 40 + i, y: 40, r: 3 })); moved.push(performance.now() - a); } moved.sort((x, y) => x - y);
      out.timing[style] = { frameMedianMs: +ms[30].toFixed(1), frameP95Ms: +ms[57].toFixed(1), newAreasMedianMs: +moved[3].toFixed(1) }; FOGPage.set({ view: 'industry' }); }
    const cv = document.getElementById('cv'), R = EFWorldPage.R, m = document.createElement('canvas'); m.width = cv.width; m.height = cv.height; const g = m.getContext('2d', { willReadFrequently: true });
    FOGPage.set({ view: 'industry', style: 'D' }); FOGPage.fog.draw(g, FOGPage.buffer(), FOGPage.data, m.width, m.height); const d = g.getImageData(0, 0, m.width, m.height).data; let worst = 0, samples = 0;
    for (const id of EFProgress.IDS) { const x = EFProgress.BOX[id]; for (const fx of [0.25, 0.5, 0.75]) for (const fy of [0.25, 0.5, 0.75]) for (const z of [0, x.max[2]]) { const q = R.P([x.min[0] + (x.max[0] - x.min[0]) * fx, x.min[1] + (x.max[1] - x.min[1]) * fy, z]); if (q[0] >= 0 && q[1] >= 0 && q[0] < m.width && q[1] < m.height) { samples++; worst = Math.max(worst, d[((q[1] | 0) * m.width + (q[0] | 0)) * 4 + 3]); } } }
    let open = 0, all = 0; for (let i = 3; i < d.length; i += 4 * 997) { all++; if (d[i] > 60) open++; }
    out.works = { samples, maxAlphaOnWorks: worst, shareOfScreenMisted: +(open / all).toFixed(3) }; return out; });
  await br.close(); fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(result, null, 1) + '\n');
  const bad = result.works.maxAlphaOnWorks > 8 || result.works.shareOfScreenMisted < 0.08 || result.works.samples < 10;
  console.log('errors', errors.slice(0, 3), JSON.stringify(result), bad ? 'FAIL' : 'ok'); process.exit(errors.length || bad ? 1 : 0);
})();
