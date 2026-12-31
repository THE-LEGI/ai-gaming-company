// Genuine screenshots of the study page and measurements. Run: node tests/evidence.cjs [shots|measure]
// Clean pictures show the game and one small letter in a corner; the study's own button is hidden. JPEG, device scale 2.
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const DIR = path.join(__dirname, '..'), PAGE = 'file://' + path.join(DIR, 'visual-study.html'), OUT = path.join(DIR, 'evidence'), what = process.argv[2];
const CAMS = ['A', 'B', 'C', 'D', 'E'], round = (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v;
async function open(browser, w, h, errors) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await p.goto(PAGE); await p.waitForFunction(() => window.VSPage, null, { timeout: 90000 });
  await p.evaluate(() => { window.VSHeld = true; document.body.classList.add('shot'); const d = document.createElement('div'); d.id = 'letter'; d.style.cssText = 'position:fixed;right:5px;top:50%;font:600 11px system-ui;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;z-index:30'; document.body.appendChild(d); });
  return p;
}
(async () => {
  const browser = await chromium.launch(), errors = [], index = [], scale = [];
  if (!what || what === 'shots') {
    const sets = [];
    let n = 0; const main = []; for (const cam of CAMS) for (const t of ['day', 'night']) for (const hud of [1, 0]) main.push({ cam, veg: 'A', t, hud, file: 'camera/' + String.fromCharCode(97 + n++) });
    sets.push([412, 915, main]);
    sets.push([412, 915, [['A', 'day'], ['B', 'day'], ['C', 'day'], ['A', 'night'], ['B', 'night'], ['C', 'night']].map(([veg, t], i) => ({ cam: 'C', veg, t, hud: 1, file: 'nature/' + String.fromCharCode(97 + i) }))]);
    let m = 0; for (const [w, h] of [[360, 740], [320, 568]]) sets.push([w, h, ['A', 'C', 'E'].flatMap(cam => ['day', 'night'].map(t => ({ cam, veg: 'A', t, hud: 1, file: 'small/' + String.fromCharCode(97 + m++) })))]);
    for (const [w, h, list] of sets) { const p = await open(browser, w, h, errors);
      for (const s of list) { await p.evaluate(s => { document.getElementById('letter').textContent = s.file.slice(-1); VSPage.set({ cam: s.cam, veg: s.veg, t: s.t, hud: s.hud }); VSPage.still(); }, s);
        const file = path.join(OUT, 'screens', s.file + '.jpg'); fs.mkdirSync(path.dirname(file), { recursive: true }); await p.screenshot({ path: file, type: 'jpeg', quality: 86 });
        const v = await p.evaluate(() => VSPage.measure()); index.push(Object.assign({ file: 'screens/' + s.file + '.jpg', screen: w + 'x' + h, camera: s.cam, vegetation: s.veg, time: s.t, interface: s.hud ? 'normal' : 'fullscreen' })); if (s.t === 'day' && s.veg === 'A' && s.hud && !s.file.startsWith('nature')) scale.push(Object.assign({ screen: w + 'x' + h }, v)); }
      await p.close(); }
    fs.writeFileSync(path.join(OUT, 'images.json'), JSON.stringify(index, null, 1));
    fs.writeFileSync(path.join(OUT, 'scale.json'), JSON.stringify(scale, round, 1));
    console.log(index.length, 'pictures');
  }
  if (!what || what === 'measure') {
    // drawing time of running frames and canvas memory kept, per distance (and per vegetation at 70 %). Headless desktop, not a phone.
    const rows = [];
    for (const [cam, veg] of [['A', 'A'], ['B', 'A'], ['C', 'A'], ['D', 'A'], ['E', 'A'], ['C', 'B'], ['C', 'C']]) {
      const p = await open(browser, 412, 915, errors);       // a fresh page each time: nothing kept from another distance
      const row = await p.evaluate(async ([cam, veg]) => { VSPage.set({ cam, veg }); const t0 = performance.now(); EFWorldPage.R.land.invalidate(); VSPage.still(); const full = performance.now() - t0;
        const times = []; await new Promise(done => { let i = 0; const f = () => { const a = performance.now(); VSPage.step(1 / 30, 1); EFWorldPage.R.canvas; document.getElementById('cv').getContext('2d').getImageData(0, 0, 1, 1); if (i++ >= 30) times.push(performance.now() - a); if (i < 150) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
        times.sort((x, y) => x - y); const mem = VSPage.memory(), v = VSPage.measure();
        return { camera: cam, vegetation: veg, frameMsMedian: times[times.length >> 1], frameMsP95: times[Math.floor(times.length * 0.95)], fullRepaintMs: full, landscapeMB: mem.bytes / 1048576, landscapeCanvases: mem.canvases, buildingPicturesMB: mem.buildings / 1048576, trees: v.trees, shrubs: v.shrubs }; }, [cam, veg]);
      rows.push(row); console.log(JSON.stringify(row, round)); await p.close(); }
    fs.writeFileSync(path.join(OUT, 'performance.json'), JSON.stringify({ environment: 'headless desktop Chromium, 412x915 CSS at the renderer STANDARD quality; not a phone measurement', rows }, round, 1));
  }
  console.log('errors', errors.length, errors.slice(0, 3)); await browser.close(); process.exit(errors.length ? 1 : 0);
})();
