// quick look: node tests/smoke.cjs <outdir> "<hash>" [W] [H] [name]
'use strict';
const path = require('path'), { chromium } = require('playwright');
(async () => {
  const [out, hash, W, H, name] = process.argv.slice(2);
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: +(W || 1280), height: +(H || 720) } });
  const errors = []; pg.on('pageerror', e => errors.push(e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'))); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  await pg.goto('file://' + path.join(__dirname, '..', 'preview', 'early-industry-preview.html') + '#manual=1&' + (hash || ''));
  await pg.waitForTimeout(1500); await pg.evaluate(() => { window.EFEIPreview && window.EFEIPreview.step(1 / 30, 20); }); await pg.waitForTimeout(300); await pg.evaluate(() => window.EFEIPreview && window.EFEIPreview.draw());
  await pg.screenshot({ path: path.join(out, (name || 'smoke') + '.png') });
  console.log(errors.slice(0, 6).join('\n') || 'no page errors'); await br.close();
})();
