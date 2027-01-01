// Genuine frames of demo.html with one small letter each; pixel checks and overlay time on desktop Chromium (not a phone).
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const OUT = path.join(__dirname, '..', 'evidence'), PAGE = 'file://' + path.join(__dirname, '..', 'demo.html');
const at = (style, view, t, more) => Object.assign({ style, view, t, time: 2, reveal: null }, more);
const SHOTS = { alpine: [['a', at('A', 'mid', 'day')], ['b', at('B', 'mid', 'day')], ['c', at('C', 'mid', 'day')], ['d', at('A', 'mid', 'night')], ['e', at('B', 'mid', 'night')], ['f', at('C', 'mid', 'night')],
  ['g', at('C', 'edge', 'day', { reveal: 0.35 })], ['h', at('C', 'edge', 'day', { reveal: 0.8 })], ['i', at('B', 'near', 'day')], ['j', at('C', 'homes', 'day')], ['k', at('A', 'secret', 'day')], ['l', at('B', 'far', 'day')]],
  arid: [['m', at('C', 'mid', 'day')]] };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const br = await chromium.launch(), errors = [], images = []; let pixels, timing = [];
  for (const [biome, list] of Object.entries(SHOTS)) {
    const p = await br.newPage({ viewport: { width: 412, height: 700 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errors.push(e.message));
    await p.goto(PAGE + '#hold=1&biome=' + biome); await p.waitForFunction(() => window.FOGPage, null, { timeout: 60000 });
    await p.addStyleTag({ content: 'body > *:not(canvas):not(#tag) { visibility: hidden !important } #cv, #fog { visibility: visible !important }' });
    await p.evaluate(() => { window.FOGHeld = true; const d = document.createElement('div'); d.id = 'tag'; d.style.cssText = 'position:fixed;right:6px;bottom:4px;z-index:99;color:#fff;font:700 14px system-ui;text-shadow:0 0 3px #000'; document.body.appendChild(d); });
    for (const [letter, s] of list) { await p.evaluate(([s, letter]) => { FOGPage.set(s); document.getElementById('tag').textContent = letter; }, [s, letter]);
      await p.waitForTimeout(250); await p.screenshot({ path: path.join(OUT, letter + '.jpg'), type: 'jpeg', quality: 84 }); images.push(Object.assign({ letter, biome }, s)); }
    if (biome === 'alpine') {
      // the fog alone on an empty canvas: nothing over explored land, cover over unexplored land
      pixels = await p.evaluate(() => { const out = {}, view = { sc: 0.5, ox: 0, oy: 0, z: 1, tx: 400, ty: 100, w: 800, h: 800 }, px = (x, y) => [(x - y) * 30 + 400, (x + y) * 15 + 100];
        for (const style of ['A', 'B', 'C']) { const fog = EFFog.create({ bounds: { x0: -20, y0: -20, x1: 60, y1: 60 }, seed: 11 }), c = document.createElement('canvas'); c.width = c.height = 800; const g = c.getContext('2d');
          fog.draw(g, view, { areas: [{ x: 10, y: 10, r: 8 }], style, t: 3, dark: 0 }); const a = (x, y) => g.getImageData(...px(x, y), 1, 1).data[3]; out[style] = { explored: Math.max(a(10, 10), a(12, 9), a(9, 13)), unexplored: Math.min(a(22, 22), a(25, 12), a(17, 27)) }; }
        return out; });
      for (const style of ['A', 'B', 'C']) for (const view of ['far', 'mid']) timing.push(await p.evaluate(([style, view]) => { FOGPage.set({ style, view, t: 'day' }); const times = [], c = document.getElementById('fog').getContext('2d');
        for (let i = 0; i < 40; i++) { FOGPage.data.t += 0.03; const a = performance.now(); FOGPage.paint(); c.getImageData(0, 0, 1, 1); times.push(performance.now() - a); } times.sort((x, y) => x - y); return { style, view, medianMs: +times[20].toFixed(1), p95Ms: +times[37].toFixed(1) }; }, [style, view]));
    }
    await p.close();
  }
  await br.close(); const bad = Object.entries(pixels).filter(([, v]) => v.explored !== 0 || v.unexplored < 240);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ environment: 'headless desktop Chromium, not a phone', pixels, overlayTiming: timing, images }, null, 1) + '\n');
  console.log(images.length + ' pictures, page errors: ' + errors.length, JSON.stringify(pixels), 'pixel failures: ' + bad.length, JSON.stringify(timing.map(t => t.style + ' ' + t.view + ' ' + t.medianMs + '/' + t.p95Ms))); process.exit(errors.length || bad.length ? 1 : 0);
})();
