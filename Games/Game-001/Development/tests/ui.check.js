// Browser check of the real page: node tests/ui.check.js [dialog.png] [research.png]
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

  // Opens the game with a prepared save. The save is written from a page without the game (the style sheet):
  // written by an init script instead, the browser sometimes drops everything stored on that page at the next reload.
  const openWith = async save => {
    await page.close();
    page = await context.newPage();
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url.replace('index.html', 'style.css'));
    await page.evaluate(text => localStorage.setItem('endless-factory-save', text), save);
    await page.goto(url);
  };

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
  await openWith(old);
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

  // 6. Research: status labels, prices, prerequisites, buying, saving, reset.
  const status = id => page.textContent('#tech-' + id + ' .badge');
  const seed = (money, research) => openWith(JSON.stringify({ version: 1, money, ore: 0, steel: 0, totalEarned: 0,
    machines: { mine: { count: 1, level: 0 }, smelter: { count: 1, level: 0 }, depot: { count: 1, level: 0 } },
    research, lastSeen: Date.now() }));
  // 6a. A v0.2 save without research data and with little money.
  await seed(100, undefined);
  assert.equal(await page.textContent('#research-progress'), '0/5 erforscht');
  assert.equal(await status('R00'), 'Nicht genug Geld');
  for (const id of ['R01', 'R02', 'R03', 'R04']) assert.equal(await status(id), 'Gesperrt');
  for (const id of ['R00', 'R01', 'R02', 'R03', 'R04']) assert.equal(await page.isDisabled('#research-' + id), true);
  assert.match(await page.textContent('#tech-R00'), /Forschungslabor.*Preis500 Geld.*VoraussetzungKeine/s);
  assert.match(await page.textContent('#tech-R04'), /Preis1\.500 Geld.*VoraussetzungBergbau, Metallurgie und Handel/s);
  assert.match(await page.textContent('#tech-R03 .effect'), /5 statt 4 Geld/);
  // 6b. Enough money for the laboratory and one technology.
  await seed(800, undefined);
  assert.equal(await status('R00'), 'Verfügbar');
  await page.click('#research-R00');
  assert.equal(await status('R00'), 'Erforscht');
  assert.equal(await page.isVisible('#research-R00'), false, 'a finished research has no button');
  assert.equal(await page.textContent('#research-progress'), '1/5 erforscht');
  assert.equal(await status('R01'), 'Verfügbar');
  assert.equal(await status('R02'), 'Nicht genug Geld');   // about 300 money left, R02 costs 400
  assert.equal(await status('R04'), 'Gesperrt');
  await page.click('#research-R01');
  assert.equal(await status('R01'), 'Erforscht');
  assert.ok(await money() < 100, 'the prices were paid: 800 - 500 - 250');
  assert.match(await page.textContent('#chain .machine .does'), /fördert 1,25 Erz/);
  // 6c. The purchase was saved at once: it is still there after a reload.
  await page.reload();
  assert.equal(await page.textContent('#research-progress'), '2/5 erforscht');
  assert.equal(await status('R01'), 'Erforscht');
  // 6d. Everything researched: prices and speeds on screen follow the bonuses.
  await seed(5000, ['R00', 'R01', 'R02', 'R03']);
  assert.equal(await status('R04'), 'Verfügbar');
  await page.click('#research-R04');
  assert.equal(await page.textContent('#research-progress'), '5/5 erforscht');
  const does = await page.$$eval('#chain .machine .does', els => els.map(e => e.textContent));
  assert.match(does[0], /fördert 1,5 Erz/);
  assert.match(does[1], /aus 3 Erz 1,5 Stahl/);
  assert.match(does[2], /verkauft 1,2 Stahl pro Sekunde für je 5 Geld/);
  assert.equal(await page.textContent('#income'), '3,75');
  if (process.argv[3]) await page.screenshot({ path: process.argv[3], fullPage: true });
  // 6e. A new game also clears the research.
  await page.click('#reset');
  await page.click('#dlg-ok');
  assert.equal(await page.textContent('#research-progress'), '0/5 erforscht');
  assert.equal(await status('R01'), 'Gesperrt');
  await page.reload();
  assert.equal(await page.textContent('#research-progress'), '0/5 erforscht');

  // 7. The update button belongs to the Android app only.
  assert.equal(await page.isVisible('#update'), false);
  await page.addInitScript(() => { window.calls = []; window.AndroidApp = { started: () => window.calls.push('started'), checkForUpdate: () => window.calls.push('check') }; });
  await page.reload();
  await page.click('#update');
  assert.deepEqual(await page.evaluate(() => window.calls), ['started', 'check']);

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('ui check passed');
})().catch(e => { console.error(e); process.exit(1); });
