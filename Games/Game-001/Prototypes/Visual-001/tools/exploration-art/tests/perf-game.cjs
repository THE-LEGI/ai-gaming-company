// G5.1: whole frames (game and mist) while groups walk: node tests/perf-game.cjs <demo.html>... Headless Chromium queues canvas commands and
// rasterises them in batches; 'flushed' forces each picture out, which shows what a picture really costs. Desktop, not a phone.
'use strict';
const path = require('path'), { chromium } = require('playwright');
(async () => { const br = await chromium.launch();
  for (const file of process.argv.slice(2)) { const p = await br.newPage({ viewport: { width: 412, height: 700 }, deviceScaleFactor: 2 }); await p.goto('file://' + path.resolve(file) + '#hold=0&land=1'); await p.waitForFunction(() => window.FOGPage, null, { timeout: 60000 });
    console.log(path.basename(file), JSON.stringify(await p.evaluate(async () => { window.FOGHeld = true; const a = document.getElementById('fog').getContext('2d'), b = document.getElementById('cv').getContext('2d'), out = {}; FOGPage.set({ view: 'industry' });
      for (const [name, force] of [['queued', false], ['flushed', true]]) { for (let i = 0; i < 60; i++) { FOGPage.frame(1 / 60); a.getImageData(0, 0, 1, 1); b.getImageData(0, 0, 1, 1); }
        const ms = []; for (let i = 0; i < 360; i++) { const s = performance.now(); FOGPage.frame(1 / 60); if (force) { a.getImageData(0, 0, 1, 1); b.getImageData(0, 0, 1, 1); } ms.push(performance.now() - s); } ms.sort((x, y) => x - y);
        out[name] = { median: +ms[180].toFixed(1), p95: +ms[342].toFixed(1), worst: +ms[359].toFixed(1), over50: ms.filter(v => v > 50).length }; }
      return out; }))); await p.close(); }
  await br.close(); })();
