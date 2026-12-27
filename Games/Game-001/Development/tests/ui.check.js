// Browser check of the real page: node tests/ui.check.js [screenshot.png]
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  let page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const url = 'file://' + path.resolve(__dirname, '../web/index.html');
  const money = async () => Number((await page.textContent('#money')).replace(/\./g, '').replace(',', '.'));

  // 1. A new game produces by itself.
  await page.goto(url);
  assert.equal(await page.isVisible('#overlay'), false);
  assert.match(await page.textContent('#version'), /^v\d+\.\d+$/);
  await page.waitForTimeout(3200);
  assert.ok(await money() >= 5, 'money rises without input');

  // 2. Tapping adds ore; buying is blocked without money and works with money.
  assert.equal(await page.isDisabled('#up-mine'), true);
  await page.waitForFunction(() => !document.querySelector('#buy-mine').disabled, null, { timeout: 15000 });
  await page.click('#buy-mine');
  assert.match(await page.textContent('.machine .owned'), /^2 Stück/);
  for (let i = 0; i < 5; i++) await page.click('#tap');

  // 3. The game saved itself; after a reload the factory is still there.
  await page.reload();
  assert.match(await page.textContent('.machine .owned'), /^2 Stück/);
  assert.match(await page.textContent('#saved'), /Gespeichert|Noch nicht/);

  // 4. One hour away: welcome-back message with the earnings (2 mines -> 4 money/s -> 14.400).
  const old = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('endless-factory-save'));
    s.lastSeen = Date.now() - 3600 * 1000; s.money = 0; s.ore = 0; s.steel = 0;
    return JSON.stringify(s);
  });
  await page.close();
  page = await context.newPage();
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(save => {
    if (!sessionStorage.getItem('seeded')) { localStorage.setItem('endless-factory-save', save); sessionStorage.setItem('seeded', '1'); }
  }, old);
  await page.goto(url);
  assert.equal(await page.isVisible('#overlay'), true, 'welcome-back dialog shows');
  const text = await page.textContent('#dlg-text');
  assert.match(text, /1 Std\. 0 Min\./);
  assert.match(text, /14\.4\d\d Geld/);
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  await page.click('#dlg-ok');
  assert.ok(await money() >= 14400);

  // 5. "Neu anfangen" asks first and then resets.
  await page.click('#reset');
  await page.click('#dlg-cancel');
  assert.ok(await money() >= 14400, 'cancel keeps the progress');
  await page.click('#reset');
  await page.click('#dlg-ok');
  assert.ok(await money() < 10);
  assert.match(await page.textContent('.machine .owned'), /^1 Stück/);

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('ui check passed');
})().catch(e => { console.error(e); process.exit(1); });
