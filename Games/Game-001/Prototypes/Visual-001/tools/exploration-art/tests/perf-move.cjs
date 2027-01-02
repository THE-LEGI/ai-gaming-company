// G5.2b: pictures shown after a camera move, until the new mist picture is in: node tests/perf-move.cjs <demo.html>...
// Each paint is forced out. Headless desktop Chromium, not a phone.
'use strict';
const path = require('path'), { chromium } = require('playwright');
(async () => { const br = await chromium.launch();
  for (const file of process.argv.slice(2)) { const p = await br.newPage({ viewport: { width: 412, height: 700 }, deviceScaleFactor: 2 }); await p.goto('file://' + path.resolve(file) + '#hold=1&land=1'); await p.waitForFunction(() => window.FOGPage, null, { timeout: 60000 });
    console.log(path.basename(file), JSON.stringify(await p.evaluate(async () => { window.FOGHeld = true; const c = document.getElementById('fog').getContext('2d'), wait = ms => new Promise(r => setTimeout(r, ms)), worst = [], pictures = [], total = [];
      FOGPage.set({ view: 'industry' });
      for (const [center, zoom] of [[[8, 16], 1.8], [[11, 9], 0.6], [[6, 18], 1.2], [[12, 9], 1.15], [[10, 10], 0.6], [[6, 14], 1.6], [[12, 9], 0.6], [[9, 12], 1]]) {
        FOGPage.move(center, zoom); FOGPage.paint(); await wait(160); let n = 0, max = 0; const start = performance.now();
        do { const s = performance.now(); FOGPage.paint(); c.getImageData(0, 0, 1, 1); max = Math.max(max, performance.now() - s); n++; } while (FOGPage.stats().building && n < 400);
        worst.push(max); pictures.push(n); total.push(FOGPage.stats().buildMs); }
      const med = a => +a.slice().sort((x, y) => x - y)[a.length >> 1].toFixed(1); return { worstPictureMs: { median: med(worst), max: +Math.max(...worst).toFixed(1) }, picturesUntilDone: { median: med(pictures), max: Math.max(...pictures) }, buildWorkMs: { median: med(total), max: +Math.max(...total).toFixed(1) } }; }))); await p.close(); }
  await br.close(); })();
