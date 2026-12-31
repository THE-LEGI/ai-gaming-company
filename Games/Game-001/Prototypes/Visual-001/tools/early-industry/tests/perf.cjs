// Old against new under identical conditions. node tests/perf.cjs <old preview.html> [new preview.html]  -> evidence/perf-10a2.json
// Headless desktop Chromium, not a phone. Each frame is flushed by reading one pixel. Runs alternate old/new; samples are pooled.
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process'), { chromium } = require('playwright');
const DIR = path.join(__dirname, '..'), PAGES = { '10A.1': path.resolve(process.argv[2]), '10A.2': path.resolve(process.argv[3] || path.join(DIR, 'preview', 'early-industry-preview.html')) };
const VIEWS = [['all three 1280x720', 1280, 720, 1, 'b=all'], ['forestry 1280x720', 1280, 720, 1, 'b=forestry'], ['sawmill 1280x720', 1280, 720, 1, 'b=sawmill'], ['quarry 1280x720', 1280, 720, 1, 'b=quarry'], ['all three 412x915 @2', 412, 915, 2, 'b=all'], ['no buildings 1280x720', 1280, 720, 1, 'b=all&empty=1']];
const q = (a, p) => +a[Math.min(a.length - 1, Math.floor(p * a.length))].toFixed(1);
const rss = () => { try { return +(cp.execSync("ps -eo rss,args | grep -- '--type=renderer' | grep -v grep | awk '{s+=$1} END {print s}'").toString() / 1024).toFixed(0); } catch (e) { return null; } };
(async () => {
  const out = [];
  for (const [label, W, H, dpr, hash] of VIEWS) { const acc = {};
    for (let round = 0; round < 3; round++) for (const [name, page] of Object.entries(PAGES)) {
      const br = await chromium.launch({ args: ['--enable-precise-memory-info'] }), pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr });
      await pg.goto('file://' + page + '#manual=1&ui=0&' + hash); await pg.waitForFunction(() => window.EFEIPreview);
      // 45 s of production in steps of 0.15 s: every phase of every cycle
      const r = await pg.evaluate(async () => { const P = EFEIPreview, g = document.getElementById('cv').getContext('2d'); P.step(1 / 30, 60); const a = []; let kept = 0, heap = 0;
        for (let i = 0; i < 300; i++) { const t = performance.now(); P.step(0.15, 1); g.getImageData(0, 0, 1, 1); a.push(performance.now() - t); kept = Math.max(kept, EFEI.stats().keptBytes); if (performance.memory) heap = Math.max(heap, performance.memory.usedJSHeapSize); if (i % 25 === 0) await new Promise(z => setTimeout(z, 0)); }
        return { a, kept: kept / 1048576, heap: heap / 1048576 }; });
      const x = acc[name] || (acc[name] = { a: [], kept: 0, heap: 0, rss: 0 }); x.a.push(...r.a); x.kept = Math.max(x.kept, r.kept); x.heap = Math.max(x.heap, r.heap); x.rss = Math.max(x.rss, rss() || 0); await br.close(); }
    const row = { view: label }; for (const [name, x] of Object.entries(acc)) { x.a.sort((p, r) => p - r); row[name] = { medianMs: q(x.a, 0.5), p95Ms: q(x.a, 0.95), longestMs: q(x.a, 1), keptPicturesPeakMB: +x.kept.toFixed(2), jsHeapPeakMB: +x.heap.toFixed(1), rendererRssMB: x.rss }; }
    out.push(row); console.log(JSON.stringify(row)); }
  fs.writeFileSync(path.join(DIR, 'evidence', 'perf-10a2.json'), JSON.stringify({ frames: 900, note: 'headless desktop Chromium; renderer RSS sampled at the end of a run', rows: out }, null, 1) + '\n');
})();
