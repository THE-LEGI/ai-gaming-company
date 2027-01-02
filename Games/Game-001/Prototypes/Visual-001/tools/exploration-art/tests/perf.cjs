// G5.1 timings on one page: node tests/perf.cjs [demo.html]. Every paint is forced out with getImageData, so queued rasterising is counted where
// it arises. Desktop headless Chromium, not a phone. Prints JSON: per scene the mist's cost per picture at 60 pictures a second and camera builds.
'use strict';
const path = require('path'), { chromium } = require('playwright'), PAGE = path.resolve(process.argv[2] || path.join(__dirname, '..', 'demo.html'));
(async () => { const br = await chromium.launch(), out = {};
  for (const [name, hash] of [['areas', ''], ['cells', 'land=1']]) { const runs = [];
    for (let run = 0; run < 3; run++) { const p = await br.newPage({ viewport: { width: 412, height: 700 }, deviceScaleFactor: 2 }); await p.goto('file://' + PAGE + '#hold=1&' + hash); await p.waitForFunction(() => window.FOGPage, null, { timeout: 60000 });
      runs.push(await p.evaluate(() => { window.FOGHeld = true; const c = document.getElementById('fog').getContext('2d'), flush = () => c.getImageData(0, 0, 1, 1), med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], o = {};
        for (const view of ['industry', 'far', 'forest']) { FOGPage.set({ view, t: 'day', style: 'D' }); flush(); const ms = []; for (let i = 0; i < 90; i++) { FOGPage.data.t += 1 / 60; const a = performance.now(); FOGPage.paint(); flush(); ms.push(performance.now() - a); }
          o[view] = { mean: ms.reduce((x, y) => x + y) / ms.length, worst: Math.max(...ms) }; }
        const builds = []; for (let i = 0; i < 9; i++) { FOGPage.set({ view: ['forest', 'far', 'industry'][i % 3] }); builds.push(FOGPage.stats().buildMs); } o.build = { median: med(builds), max: Math.max(...builds) }; return o; }));
      await p.close(); }
    const mid = f => +runs.map(f).sort((a, b) => a - b)[1].toFixed(1);
    out[name] = { mistPerPictureMs: Object.fromEntries(['industry', 'far', 'forest'].map(v => [v, { mean: mid(r => r[v].mean), worst: mid(r => r[v].worst) }])), cameraBuildMs: { median: mid(r => r.build.median), max: mid(r => r.build.max) } }; }
  await br.close(); console.log(JSON.stringify(out)); })();
