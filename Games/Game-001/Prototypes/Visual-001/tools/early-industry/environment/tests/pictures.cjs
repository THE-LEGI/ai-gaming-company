// Genuine frames of demo.html, each with one small letter and nothing else; also the time one picture takes (desktop, not a phone).
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const OUT = path.join(__dirname, '..', 'evidence'), PAGE = 'file://' + path.join(__dirname, '..', 'demo.html');
const SHOTS = { alpine: [['a', 'all', 'day'], ['b', 'wells', 'day'], ['c', 'stages', 'day'], ['d', 'water', 'day'], ['e', 'harvest', 'day'], ['f', 'works', 'day'], ['g', 'wells', 'night'], ['h', 'all', 'night']],
  lowland: [['i', 'all', 'day'], ['j', 'stages', 'day']], arid: [['k', 'all', 'day'], ['l', 'stages', 'day']] };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const br = await chromium.launch(), errors = [], rows = [], images = [];
  for (const [biome, list] of Object.entries(SHOTS)) {
    const p = await br.newPage({ viewport: { width: 412, height: 700 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errors.push(e.message));
    await p.goto(PAGE + '#biome=' + biome); await p.waitForFunction(() => window.ENVPage, null, { timeout: 60000 });
    await p.addStyleTag({ content: 'body > *:not(canvas):not(#tag) { visibility: hidden !important } #cv { visibility: visible !important }' });
    await p.evaluate(() => { window.ENVHeld = true; const d = document.createElement('div'); d.id = 'tag'; d.style.cssText = 'position:fixed;right:6px;bottom:4px;z-index:99;color:#fff;font:700 14px system-ui;text-shadow:0 0 3px #000'; document.body.appendChild(d); });
    for (const [letter, view, t] of list) { await p.evaluate(([view, t, letter]) => { ENVPage.set({ view, t, time: 1.7 }); document.getElementById('tag').textContent = letter; }, [view, t, letter]);
      await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, letter + '.jpg'), type: 'jpeg', quality: 85 }); images.push({ letter, biome, view, time: t }); }
    if (biome === 'alpine') for (const view of ['all', 'works']) rows.push(await p.evaluate(view => { ENVPage.set({ view, t: 'day' }); const times = []; for (let i = 0; i < 60; i++) { const a = performance.now(); ENVPage.frame(1 / 30); document.getElementById('cv').getContext('2d').getImageData(0, 0, 1, 1); times.push(performance.now() - a); } times.sort((x, y) => x - y); return { view, medianMs: +times[30].toFixed(1), p95Ms: +times[56].toFixed(1) }; }, view));
    await p.close();
  }
  await br.close(); fs.writeFileSync(path.join(OUT, 'images.json'), JSON.stringify({ images, performance: { environment: 'headless desktop Chromium, not a phone', rows } }, null, 1) + '\n');
  console.log(images.length + ' pictures, page errors: ' + errors.length, JSON.stringify(rows)); process.exit(errors.length ? 1 : 0);
})();
