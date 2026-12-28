// Browser check of the real page: node tests/ui.check.js [dialog.png] [research.png]
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { VERSION } = require('../web/game-core.js');   // 0.5 is shown as "Endless Factory 5", 8.1 as "Endless Factory 8.1"

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  context.setDefaultTimeout(8000);
  const errors = [];
  // The game touches its storage only after an answer from the browser (whenStorageIsReady in web/ui.js), so it starts a
  // moment after the page has loaded. Every load here waits for that.
  const open = async () => {
    const p = await context.newPage();
    p.on('pageerror', e => errors.push(String(e)));
    for (const way of ['goto', 'reload']) { const go = p[way].bind(p); p[way] = async (...a) => { const r = await go(...a); await p.waitForSelector('body:not(.starting)'); return r; }; }
    return p;
  };
  let page = await open();
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const url = 'file://' + path.resolve(process.env.WEB || path.join(__dirname, '../web'), 'index.html');
  const money = async () => Number((await page.textContent('#money')).replace(/\./g, '').replace(',', '.'));

  const go = tab => page.click('#tab-' + tab);
  const reset = async () => { await page.click('#menu-open'); await page.click('#reset'); };
  const blocked = async id => (await page.getAttribute(id, 'aria-disabled')) === 'true';

  // Opens the game with a prepared save. The save is written from a page without the game (the style sheet), and only
  // after an answer from the browser: a page that touches its storage in its first moments can be given one that forgets.
  // The backup copy of the game before goes as well (since 8.1): it would be the newer save, and the game would take it.
  const openWith = async (save, key = 'endless-factory-save') => {
    await page.close();
    page = await open();
    await page.goto(url.replace('index.html', 'style.css'));
    await page.evaluate(async ([key, text]) => {
      await navigator.locks.query();
      await new Promise((done, failed) => { const gone = indexedDB.deleteDatabase('endless-factory-backup'); gone.onsuccess = done; gone.onerror = gone.onblocked = failed; });
      localStorage.clear(); localStorage.setItem(key, text);
    }, [key, save]);
    await page.goto(url);
  };

  // 1. A new game produces by itself.
  await page.goto(url);
  assert.equal(await page.isVisible('#overlay'), false);
  assert.equal(await page.textContent('#brand'), 'Endless Factory ' + VERSION.replace(/^0\./, ''));
  await page.waitForTimeout(3200);
  assert.ok(await money() >= 5, 'money rises without input');

  // 2. Tapping adds ore; buying is blocked without money and works with money.
  assert.equal(await blocked('#up-mine'), true);
  await page.waitForFunction(() => document.querySelector('#buy-mine').getAttribute('aria-disabled') === 'false', null, { timeout: 15000 });
  await page.click('#buy-mine');
  assert.match(await page.textContent('.machine .owned'), /^2 Stück/);
  for (let i = 0; i < 5; i++) await page.click('#tap');

  // 3. The game saved itself; after a reload the factory is still there.
  await page.reload();
  assert.match(await page.textContent('.machine .owned'), /^2 Stück/);
  assert.match(await page.textContent('#saved'), /Gespeichert|Noch nicht/);

  // 4. One hour away: welcome-back message with the earnings (2 mines -> 4 money/s -> 14.400).
  const old = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('endless-factory-save-5'));
    s.lastSeen = Date.now() - 3600 * 1000; s.money = 0; s.ore = 0; s.steel = 0;
    return JSON.stringify(s);
  });
  await openWith(old, 'endless-factory-save-5');
  assert.equal(await page.isVisible('#overlay'), true, 'welcome-back dialog shows');
  const text = await page.textContent('#dlg-text');
  assert.match(text, /1 Std\. 0 Min\./);
  assert.match(text, /14\.4\d\d Geld/);
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  await page.click('#dlg-ok');
  assert.ok(await money() >= 14400);

  // 5. "Neu anfangen" asks first and then resets.
  await reset();
  await page.click('#dlg-cancel');
  assert.ok(await money() >= 14400, 'cancel keeps the progress');
  await reset();
  await page.click('#dlg-ok');
  assert.ok(await money() < 10);
  assert.match(await page.textContent('.machine .owned'), /^1 Stück/);

  // 6. Research: status labels, prices, prerequisites, buying, saving, reset.
  const status = id => page.textContent('#tech-' + id + ' .badge');
  const seed = (money, research) => openWith(JSON.stringify({ version: 1, money, ore: 0, steel: 0, totalEarned: 0,
    machines: { mine: { count: 1, level: 0 }, smelter: { count: 1, level: 0 }, depot: { count: 1, level: 0 } },
    research, lastSeen: Date.now() })).then(() => go('research'));
  // 6a. A v0.2 save without research data and with little money. Stages 2 and 3 are still folded up.
  await seed(100, undefined);
  assert.equal(await page.textContent('#research-progress'), '0/10 erforscht');
  assert.equal(await status('R00'), 'Nicht genug Geld');
  for (const id of ['R01', 'R02', 'R03', 'R04', 'R05', 'R09']) { assert.equal(await status(id), 'Gesperrt'); assert.equal(await blocked('#research-' + id), true); }
  assert.match(await page.textContent('#tech-R00'), /Forschungslabor.*Preis1\.500 Geld.*VoraussetzungKeine/s);
  assert.match(await page.textContent('#tech-R04'), /Preis600\.000 Geld.*VoraussetzungBergbau, Metallurgie und Handel/s);
  assert.equal(await page.isVisible('#tech-R05'), false);
  assert.equal(await page.textContent('#stage-2 .hint'), 'Öffnet sich nach: Industrialisierung');
  assert.equal(await page.textContent('#stage-3 .hint'), 'Öffnet sich nach: Tiefbau, Hochofen, Logistik');
  assert.match(await page.textContent('#offline'), /bis zu 2 Stunden/);
  // 6b. Enough money for the laboratory and one technology.
  await seed(4300, undefined);
  await page.click('#research-R00');
  assert.equal(await status('R00'), 'Erforscht');
  assert.equal(await page.isVisible('#research-R00'), false, 'a finished research has no button');
  assert.match(await page.textContent('#offline'), /bis zu 4 Stunden/);
  assert.equal(await status('R02'), 'Nicht genug Geld');
  await page.click('#research-R01');
  assert.ok(await money() < 400, 'the prices were paid: 4300 - 1500 - 2500');
  await go('factory');
  assert.match(await page.textContent('#chain .machine .does'), /fördert 1,5 Erz/);
  // 6c. The purchase was saved at once; the old save is still there, unchanged.
  await page.reload();
  await go('research');
  assert.equal(await page.textContent('#research-progress'), '2/10 erforscht');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('endless-factory-save')).money), 4300);
  // 6d. The stages open one after the other; a double click buys once.
  await seed(1e8, ['R00', 'R01', 'R02', 'R03']);
  await page.dblclick('#research-R04', { force: true });
  assert.equal(await page.textContent('#research-progress'), '5/10 erforscht');
  assert.equal(await page.isVisible('#tech-R05'), true);
  assert.equal(await page.isVisible('#tech-R08'), false);
  for (const id of ['R05', 'R06', 'R07', 'R08', 'R09']) await page.click('#research-' + id);
  assert.equal(await page.textContent('#research-progress'), '10/10 erforscht');
  assert.match(await page.textContent('#offline'), /bis zu 8 Stunden/);
  await go('factory');
  const does = await page.$$eval('#chain .machine .does', els => els.map(e => e.textContent));
  assert.match(does[0], /fördert 2,59 Erz/);
  assert.match(does[2], /verkauft 1,73 Stahl pro Sekunde für je 6 Geld/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'nothing sticks out sideways');
  if (process.argv[3]) await page.screenshot({ path: process.argv[3], fullPage: true });
  // 6e. A new game also clears the research.
  await reset();
  await page.click('#dlg-ok');
  await go('research');
  assert.equal(await page.textContent('#research-progress'), '0/10 erforscht');
  assert.equal(await status('R01'), 'Gesperrt');
  await page.reload();
  await go('research');
  assert.equal(await page.textContent('#research-progress'), '0/10 erforscht');

  // 6f. A save this version cannot read stays as a copy, also after the new game has saved itself.
  for (const text of ['{"version":99,"machines":{}}', 'broken']) {
    await openWith(text);
    await reset(); await page.click('#dlg-ok');
    assert.equal(await page.evaluate(() => localStorage.getItem('endless-factory-save-unreadable')), text);
    assert.equal(await page.evaluate(() => localStorage.getItem('endless-factory-save')), text);
  }
  // 6g. A damaged new save: the copy is kept and the last old save steps in.
  await openWith('broken', 'endless-factory-save-5');
  assert.equal(await page.evaluate(() => localStorage.getItem('endless-factory-save-unreadable')), 'broken');

  // 6h. Contracts: locked without a laboratory, then accept, reserve, deliver, complete - paid exactly once.
  await seed(0, undefined);
  await go('contracts');
  assert.equal(await page.isVisible('#offers'), false);
  assert.match(await page.textContent('#contracts-locked'), /Forschungslabor/);
  const v5 = JSON.stringify({ version: 3, money: 0, ore: 50, steel: 40, totalEarned: 0,
    machines: { mine: { count: 2, level: 0 }, smelter: { count: 1, level: 0 }, depot: { count: 1, level: 0 } }, research: ['R00'], lastSeen: Date.now() });
  await openWith(v5, 'endless-factory-save-3');   // a v0.5 save: 1 steel/s, so a small order is 120 steel for 504 money
  await go('contracts');
  assert.match(await page.textContent('#offer-small'), /Gebraucht120 Stahl.*Belohnung504 Geld, 1 Punkt.*Normal verkauft480 Geld/s);
  await page.click('#good-ore');
  assert.match(await page.textContent('#offer-small'), /Gebraucht240 Erz.*Belohnung384 Geld.*als Stahl 480 Geld/s);
  await page.click('#good-steel');
  await page.click('#accept-small');
  assert.equal(await page.isVisible('#offers'), false);
  assert.equal(await page.textContent('#active-title'), 'Kleiner Auftrag: Stahl');
  assert.equal(await page.textContent('#active-status'), 'Angenommen');
  await page.click('#reserve-100');
  assert.match(await page.textContent('#active-have'), /davon \d+ reserviert/);
  assert.equal(await page.textContent('#income'), '0', 'all steel is held back');
  // The stock on top counts reserved and delivered steel and keeps rising until the contract is completed.
  const onTop = async () => Number((await page.textContent('#steel')).replace(/\./g, ''));
  const first = await onTop();
  assert.ok(first >= 40, 'reserved steel is counted: ' + first);
  await page.waitForTimeout(2500);
  assert.ok(await onTop() >= first + 2, 'and keeps rising');
  assert.match(await page.textContent('#held'), /^Davon für deinen Auftrag: \d+ Stahl$/);
  const before = await onTop();
  await page.click('#deliver');
  assert.ok(await onTop() >= before, 'delivering does not lower the number on top');
  await page.click('#reserve-0');
  assert.doesNotMatch(await page.textContent('#active-have'), /reserviert/);
  await page.click('#cancel'); await page.click('#dlg-ok');
  assert.equal(await page.isVisible('#held'), false);
  await openWith(v5, 'endless-factory-save-3');
  await go('contracts');
  await page.click('#accept-small');
  await page.click('#reserve-50');
  await page.click('#deliver');
  assert.match(await page.textContent('#active-percent'), /^3\d % geliefert$/);
  await page.reload();
  await go('contracts');
  assert.match(await page.textContent('#active-percent'), /^3\d % geliefert$/, 'the contract survives a restart');
  assert.equal(await page.getAttribute('#reserve-50', 'aria-pressed'), 'true');
  assert.equal(await page.evaluate(() => localStorage.getItem('endless-factory-save-3')), v5, 'the v0.5 save is untouched');
  await page.click('#cancel'); await page.click('#dlg-ok');
  assert.equal(await page.isVisible('#offers'), true);
  await openWith(v5.replace('"steel":40', '"steel":500'), 'endless-factory-save-3');
  await go('contracts');
  await page.click('#accept-small');
  assert.equal(await page.textContent('#active-status'), 'Bereit zum Liefern');
  await page.click('#deliver');
  assert.equal(await page.textContent('#active-status'), 'Fertig');
  const beforePay = await money();
  await page.dblclick('#complete', { force: true });
  const paid = await money() - beforePay;
  assert.ok(paid >= 504 && paid < 540, 'paid once: ' + paid);
  assert.equal(await page.isVisible('#offers'), true, 'a double tap does not accept the next contract');
  await page.reload();
  assert.ok(await money() < beforePay + 560, 'no second reward after a restart');
  await go('contracts');
  assert.match(await page.textContent('#contract-points'), /Noch 9 Punkte bis Rang 1/);
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('#view-contracts button')].filter(b => b.offsetParent).every(b => b.offsetHeight >= 48)), 'buttons are large enough to tap');
  await reset(); await page.click('#dlg-ok');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('endless-factory-save-5')).contracts.points), 0, 'a new game clears the contracts');

  // 6i. Company: a v0.6 save gets what it has proven, one message, closed for good.
  const v6 = JSON.stringify({ version: 4, money: 1e6, ore: 0, steel: 0, totalEarned: 2e8, research: ['R00', 'R01', 'R02', 'R03', 'R04'],
    machines: { mine: { count: 60, level: 11 }, smelter: { count: 50, level: 10 }, depot: { count: 50, level: 10 } },
    contracts: { active: null, reserve: 0, held: 0, points: 1, completed: 1 }, lastSeen: Date.now() });
  await openWith(v6, 'endless-factory-save-4');
  assert.equal(await page.textContent('#notice-text'), 'Glückwunsch! Deine Firma ist jetzt: Industrieunternehmen');
  await page.reload();
  assert.equal(await page.isVisible('#notice'), true, 'still there until it is closed');
  await page.click('#notice-ok');
  assert.equal(await page.isVisible('#notice'), false);
  await page.reload();
  assert.equal(await page.isVisible('#notice'), false, 'not shown again');
  assert.equal(await page.evaluate(() => localStorage.getItem('endless-factory-save-4')), v6, 'the v0.6 save is untouched');
  await go('company');
  assert.equal(await page.textContent('#company-next'), 'Nächste Stufe: Industrieimperium');
  assert.equal(await page.locator('#company-needs li').count(), 4);
  assert.match(await page.textContent('#company-needs'), /15 Mrd\. Geld verdienen.*200,\d+ Mio\. \/ 15 Mrd\..*Von jeder Maschine 75 Stück besitzen50 \/ 75.*400\.000 Stahl pro Sekunde.*10 Forschungen abschließen5 \/ 10/s);
  assert.equal(await page.textContent('#achievement-count'), 'Erfolge: 7 von 12');
  assert.equal(await page.isVisible('#achievement-F1'), false, 'folded up at first');
  await page.click('#achievement-count');
  assert.equal(await page.locator('#achievements li').count(), 12);
  assert.match(await page.textContent('#achievement-F1'), /Erstes Geld.*Geschafft/s);
  assert.match(await page.textContent('#achievement-K2'), /Stammlieferant1 \/ 2525 Aufträge abschließen/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'nothing sticks out sideways');
  await reset(); await page.click('#dlg-ok');
  await go('company');
  assert.equal(await page.textContent('#company-name'), 'Kleinbetrieb');
  assert.match(await page.textContent('#achievement-count'), /^Erfolge: 0 von/);

  // 7. The update button belongs to the Android app only.
  await page.click('#menu-open');
  assert.equal(await page.isVisible('#update'), false);
  await page.addInitScript(() => { window.calls = []; window.AndroidApp = { started: () => window.calls.push('started'), checkForUpdate: () => window.calls.push('check') }; });
  await page.reload();
  await page.click('#menu-open');
  await page.click('#update');
  assert.deepEqual(await page.evaluate(() => window.calls), ['started', 'check']);
  // 8. In the old app the page fills the whole screen: first and last line keep clear of the phone's bars.
  const clear = await page.evaluate(() => [document.getElementById('brand').getBoundingClientRect().top,
    window.innerHeight - document.getElementById('tabs').getBoundingClientRect().bottom]);
  assert.ok(clear[0] >= 48 && clear[1] >= 48, 'distance to the bars: ' + clear);
  if (process.argv[4]) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: process.argv[4] }); }

  assert.deepEqual(errors, []);
  await browser.close();
  console.log('ui check passed');
})().catch(e => { console.error(e); process.exit(1); });
