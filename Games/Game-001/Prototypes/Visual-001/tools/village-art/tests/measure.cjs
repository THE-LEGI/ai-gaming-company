// node tests/measure.cjs : drawing time and picture memory of the village buildings in the built demo (desktop Chromium, not a phone).
// Writes evidence/measure.json. Run node demo/build.cjs first. Every variant gets a fresh page: measured one after the other in the
// same page, the order alone changed the result by milliseconds.
'use strict';
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
(async () => {
  const url = 'file://' + path.join(__dirname, '..', 'demo', 'demo.html') + '#', b = await chromium.launch(), out = { machine: 'headless desktop Chromium, 412x600 CSS px, device scale 1; not a phone', views: {} };
  // 'flushed' reads a pixel after every picture, which rasterises it at once (the real cost); 'queued' lets the canvas batch them.
  async function run(view, art, flush) {
    const p = await b.newPage({ viewport: { width: 412, height: 600 } }); await p.goto(url); await p.waitForFunction(() => window.VillagePage, null, { timeout: 60000 });
    const r = await p.evaluate(([view, art, flush]) => {
      window.VillageHeld = true;
      if (!art) for (const t in EFVillage.TYPES) { EFLandArt['vl_' + t].draw = () => {}; EFLandArt['vl_' + t].live = () => {}; }
      VillagePage.set({ view, t: 'night' }); EFWorldPage.R.land.invalidate(); VillagePage.still(); VillagePage.still();
      const pix = document.getElementById('cv').getContext('2d'), one = () => { VillagePage.frame(1 / 30); if (flush) pix.getImageData(0, 0, 1, 1); };
      for (let i = 0; i < 180; i++) one(); const ms = []; for (let i = 0; i < 180; i++) { const t = performance.now(); one(); ms.push(performance.now() - t); }
      const mean = ms.reduce((a, b) => a + b) / 180; ms.sort((a, b) => a - b);
      return { median: +ms[90].toFixed(2), p95: +ms[171].toFixed(2), max: +ms[179].toFixed(2), mean: +mean.toFixed(2), keptPictures: EFWorldPage.R.land.memory(), buildingSprites: EFVillage.memory() };
    }, [view, art, flush]);
    await p.close(); return r;
  }
  // five runs each, alternating; the run with the middle mean is reported
  for (const view of ['village', 'farm', 'far']) {
    const res = { with: [], without: [] }; for (let k = 0; k < 5; k++) for (const key of ['with', 'without']) res[key].push(await run(view, key === 'with', true));
    const mid = a => a.sort((x, y) => x.mean - y.mean)[2], means = a => a.map(x => x.mean), w = mid(res.with), n = mid(res.without), q = await run(view, true, false), pick = x => ({ median: x.median, p95: x.p95, max: x.max, mean: x.mean });
    out.views[view] = { flushed: pick(w), flushedWithoutBuildings: pick(n), meansOfAllRuns: { with: means(res.with), without: means(res.without) }, queued: pick(q), keptPictures: w.keptPictures, buildingSprites: w.buildingSprites };
  }
  out.note = 'Standing parts are baked into the renderer tiles and also kept as one sprite per building (at most 16 MB), which the renderer reuses when it repaints what stands in front of a moving thing.';
  fs.mkdirSync(path.join(__dirname, '..', 'evidence'), { recursive: true }); fs.writeFileSync(path.join(__dirname, '..', 'evidence', 'measure.json'), JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out)); await b.close();
})();
