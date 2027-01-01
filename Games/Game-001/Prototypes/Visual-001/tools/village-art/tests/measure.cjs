// node tests/measure.cjs : drawing time and picture memory of the village buildings in the built demo (desktop Chromium, not a phone).
// Writes evidence/measure.json. Run node demo/build.cjs first.
'use strict';
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
(async () => {
  const url = 'file://' + path.join(__dirname, '..', 'demo', 'demo.html'), b = await chromium.launch(), out = { machine: 'headless desktop Chromium, 412x600 CSS px, device scale 1; not a phone', views: {} };
  for (const view of ['village', 'farm', 'far']) {
    const p = await b.newPage({ viewport: { width: 412, height: 600 } }); await p.goto(url + '#'); await p.waitForFunction(() => window.VillagePage, null, { timeout: 60000 });
    out.views[view] = await p.evaluate(view => {
      window.VillageHeld = true; const art = EFLandArt, names = Object.keys(EFVillage.TYPES), kept = {}, cost = {};
      for (const n of names) { const A = art['vl_' + n]; kept[n] = { draw: A.draw, live: A.live }; A.draw = (c, o, K) => { const t = performance.now(); kept[n].draw(c, o, K); const e = cost[n] || (cost[n] = { ms: 0, calls: 0 }); e.ms += performance.now() - t; e.calls++; }; }
      VillagePage.set({ view, t: 'night' }); EFWorldPage.R.land.invalidate(); VillagePage.still(); VillagePage.still();
      // 'queued' times the calls as they come: the canvas rasterises in batches, so single frames hold the work of many.
      // 'flushed' reads one pixel after every picture, which rasterises it at once: the real cost of each frame.
      const pix = document.getElementById('cv').getContext('2d');
      const timed = flush => { const one = () => { VillagePage.frame(1 / 30); if (flush) pix.getImageData(0, 0, 1, 1); }; for (let i = 0; i < 30; i++) one(); const ms = []; for (let i = 0; i < 180; i++) { const t = performance.now(); one(); ms.push(performance.now() - t); } const mean = ms.reduce((a, b) => a + b) / 180; ms.sort((a, b) => a - b); return { median: +ms[90].toFixed(2), p95: +ms[171].toFixed(2), max: +ms[179].toFixed(2), mean: +mean.toFixed(2) }; };
      const run = () => ({ queued: timed(false), flushed: timed(true) });
      let liveMs = 0; for (const n of names) art['vl_' + n].live = (g, o, K) => { const t = performance.now(); kept[n].live(g, o, K); liveMs += performance.now() - t; };
      const withArt = run(); const livePerFrame = +(liveMs / 420).toFixed(2);
      for (const n of names) art['vl_' + n].live = () => {}; const still = run();
      // the same view with the buildings not drawn at all: what the game costs by itself
      for (const n of names) art['vl_' + n].draw = () => {}; EFWorldPage.R.land.invalidate(); VillagePage.still(); VillagePage.still(); const none = run();
      return { frameMs: withArt, frameMsWithoutMovingParts: still, frameMsWithoutBuildings: none, movingPartsMsPerFrame: livePerFrame, keptPictures: EFWorldPage.R.land.memory(), buildingSprites: EFVillage.memory(), staticPaintMsPerCall: Object.fromEntries(Object.entries(cost).map(([n, e]) => [n, +(e.ms / e.calls).toFixed(2)])) };
    }, view);
    await p.close();
  }
  out.note = 'Standing parts are baked into the renderer tiles and also kept as one sprite per building (at most 16 MB), which the renderer reuses when it repaints what stands in front of a moving thing.';
  fs.mkdirSync(path.join(__dirname, '..', 'evidence'), { recursive: true }); fs.writeFileSync(path.join(__dirname, '..', 'evidence', 'measure.json'), JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out)); await b.close();
})();
