// Counts how often the game starts without seeing its save: node tests/storage.check.js [tabs at once] [starts per tab]
// WEB=<folder with index.html> in front checks another build, for example the game packed into one page or an old version.
// A save with 7 mines is stored first, carefully and from a page without the game. Then the game is opened again and
// again. A start counts as blind when the page does not show the 7 mines, or (since 8.1) shows them only because the
// backup copy stood in for a save the game did not see. Why this can happen: whenStorageIsReady in web/ui.js.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const web = path.resolve(process.env.WEB || path.join(__dirname, '../web'));
const [TABS, STARTS] = [+process.argv[2] || 38, +process.argv[3] || 12];
// The oldest save format: every version of the game reads it, so builds can be compared.
const save = JSON.stringify({ version: 1, money: 0, ore: 0, steel: 0, totalEarned: 0, lastSeen: Date.now(),
  machines: { mine: { count: 7, level: 0 }, smelter: { count: 1, level: 0 }, depot: { count: 1, level: 0 } } });
(async () => {
  const browser = await chromium.launch();
  let blind = 0, total = 0;
  await Promise.all(Array.from({ length: TABS }, async () => {
    const page = await (await browser.newContext({ viewport: { width: 360, height: 640 } })).newPage();
    let said = '';
    page.on('console', m => { if (/^Endless Factory \S+ loaded /.test(m.text())) said = m.text(); });
    await page.goto('file://' + __filename);                       // a page of the same kind that is not the game
    await page.evaluate(async t => { await navigator.locks.query(); localStorage.setItem('endless-factory-save', t); }, save);
    for (let i = 0; i < STARTS; i++) {
      said = '';
      await page.goto('file://' + path.join(web, 'index.html'));
      await page.waitForSelector('body:not(.starting)');
      total++; if (!await page.evaluate(() => document.body.innerText.includes('7 Stück')) || / loaded (the backup copy|nothing)/.test(said)) blind++;
    }
  }));
  await browser.close();
  console.log(`storage check ${blind ? 'failed' : 'passed'}: ${blind} of ${total} starts did not see the save (${TABS} tab${TABS > 1 ? 's' : ''} at once)`);
  if (blind) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
