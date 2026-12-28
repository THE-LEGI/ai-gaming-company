// Browser check of the interactive mechanism preview (handover/mechanism-preview.html), which runs the same design, simulation
// and monitors as tests/physics.check.js. It checks what only a browser can show: the page starts without errors, the
// diagnostic overlays are off by default, slow motion / pause / single step do what they say, the picture survives canvas
// resizing and background / foreground changes, every stage and speed renders, and the independent monitors stay clean
// through all of it.   node tests/mechanism.check.js
'use strict';
const path = require('path'), { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 412, height: 915 } }), errs = [], out = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const ok = (name, pass, detail) => { out.push(pass); console.log(pass ? 'ok  ' : 'FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); };
  await p.goto('file://' + path.join(__dirname, '..', 'handover', 'mechanism-preview.html') + '#warm=40'); await p.waitForFunction(() => window.EFMech && EFMech.S.n > 100);
  const painted = () => p.evaluate(() => { const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4 * 97) if (d[i] > 60 || d[i + 1] > 90) n++; return { w: c.width, h: c.height, lit: n }; });
  const fails = () => p.evaluate(() => Object.assign({}, EFMech.W.count));
  ok('overlays are off by default', await p.evaluate(() => EFMech.ui.diag === false && !document.getElementById('diag').classList.contains('on')));
  let a = await p.evaluate(() => EFMech.S.n); await p.waitForTimeout(1000); let c = await p.evaluate(() => EFMech.S.n); ok('real time: about 120 steps per second', c - a > 60 && c - a < 150, c - a);
  await p.click('#slow button:nth-child(3)'); a = await p.evaluate(() => EFMech.S.n); await p.waitForTimeout(1000); c = await p.evaluate(() => EFMech.S.n); ok('slow motion 1/10: about 12 steps per second', c - a >= 5 && c - a <= 18, c - a);
  await p.click('#slow button:nth-child(1)'); a = await p.evaluate(() => EFMech.S.n); await p.waitForTimeout(400); c = await p.evaluate(() => EFMech.S.n); ok('pause: no step', c === a, c - a);
  await p.click('#slow button:nth-child(2)'); await p.click('#slow button:nth-child(2)'); c = await p.evaluate(() => EFMech.S.n); ok('single step: exactly one step per press', c - a === 2, c - a);
  await p.click('#diag'); await p.waitForTimeout(200); ok('overlays can be switched on', await p.evaluate(() => EFMech.ui.diag === true)); await p.click('#diag');
  await p.click('#slow button:nth-child(5)');
  let empty = 0; for (const [w, h] of [[360, 640], [915, 412], [412, 915], [1280, 720], [320, 480], [800, 1280], [412, 915]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(250); const r = await painted(); if (r.lit < 15 || r.h < 150) empty++; }
  ok('7 canvas size changes: picture never empty', empty === 0, empty);
  for (const view of [2, 3, 4, 5, 1]) { await p.click('#views button:nth-child(' + view + ')'); await p.waitForTimeout(150); const r = await painted(); if (r.lit < 15) empty++; } ok('5 views render', empty === 0);
  // background / foreground: the page is hidden for a while, then shown again. The clock jump must not break the simulation.
  const before = await p.evaluate(() => ({ n: EFMech.S.n, m: EFMech.S.mass() }));
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); EFMech.frame(37.5); EFMech.frame(0.0001); EFMech.frame(5); Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(600); const after = await p.evaluate(() => ({ n: EFMech.S.n, m: EFMech.S.mass() })); ok('background pause: clock jumps are clamped, material conserved', after.n - before.n < 250 && Math.abs(after.m - before.m) < 1e-6, { steps: after.n - before.n, drift: Math.abs(after.m - before.m) });
  for (let st = 1; st <= 5; st++) { await p.click('#stages button:nth-child(' + st + ')'); for (let sp = 1; sp <= 4; sp++) { await p.click('#speeds button:nth-child(' + sp + ')'); await p.evaluate(() => { for (let i = 0; i < 120 * 25; i++) { EFMech.S.step(); EFMech.W.check(); } EFMech.frame(0.016); }); } const f = await fails(), r = await painted(); ok('stage ' + st + ': 4 speeds, 100 s, monitors clean, picture drawn', Object.keys(f).length === 0 && r.lit > 40, f); }
  await p.click('#stop'); await p.evaluate(() => { for (let i = 0; i < 120 * 20; i++) { EFMech.S.step(); EFMech.W.check(); } }); const st = await p.evaluate(() => ({ belt: EFMech.S.belt.v, hoist: EFMech.S.mine.zV, text: document.getElementById('stop').textContent })); ok('emergency stop: belt and hoist stand still', Math.abs(st.belt) < 1e-6 && Math.abs(st.hoist) < 1e-6, st);
  await p.click('#stop'); await p.evaluate(() => { for (let i = 0; i < 120 * 30; i++) { EFMech.S.step(); EFMech.W.check(); } }); ok('restart: belt runs again, monitors clean', (await p.evaluate(() => EFMech.S.belt.v)) > 0.1 && Object.keys(await fails()).length === 0, await fails());
  ok('no page errors', errs.length === 0, errs.slice(0, 3)); await b.close();
  if (out.includes(false)) { console.error('mechanism check FAILED'); process.exit(1); } console.log('mechanism check passed (' + out.length + ' checks)');
})();
