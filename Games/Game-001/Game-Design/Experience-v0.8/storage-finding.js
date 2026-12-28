// Shows the browser behaviour behind whenStorageIsReady in Development/web/ui.js: node storage-finding.js [tabs at once] [starts]
// A page with a few lines of script is opened as a file, like the game inside the app. A value is stored first. Then the
// page is opened again and again and reads its storage either at once or after waiting. Counted: how often it saw nothing.
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { chromium } = require('playwright');
const [TABS, STARTS] = [+process.argv[2] || 1, +process.argv[3] || 150];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'storage-'));
fs.writeFileSync(path.join(dir, 'empty.txt'), 'A page of the same place that is not the page.\n');
fs.writeFileSync(path.join(dir, 'page.html'), `<!doctype html><meta charset="utf-8"><title>page</title><body><script>
var when = location.search.slice(1);
window.seen = new Promise(function (done) {
  function read() { done(localStorage.getItem('k')); }
  if (when === 'at-once') read();
  else if (when === 'when-loaded') addEventListener('load', read);
  else if (when === 'loaded-and-100-ms') addEventListener('load', function () { setTimeout(read, 100); });
  else if (when === 'after-lock-list') navigator.locks.query().then(read);
  else if (when === 'after-database') indexedDB.deleteDatabase('never-there').onsuccess = read;
});
</script>`);
(async () => {
  const browser = await chromium.launch();
  console.log(`Chromium ${browser.version()}, ${TABS} tab${TABS > 1 ? 's' : ''} at once\n| The page reads its storage | Starts | Saw nothing |\n|---|---|---|`);
  for (const when of ['at-once', 'when-loaded', 'loaded-and-100-ms', 'after-lock-list', 'after-database']) {
    let blind = 0, total = 0;
    await Promise.all(Array.from({ length: TABS }, async () => {
      for (let i = 0; i < Math.ceil(STARTS / TABS); i++) {
        const context = await browser.newContext(), page = await context.newPage();
        await page.goto('file://' + dir + '/empty.txt');
        await page.evaluate(async () => { await navigator.locks.query(); localStorage.setItem('k', 'v'); });
        await page.goto('file://' + dir + '/page.html?' + when);
        total++; if (await page.evaluate(() => window.seen) !== 'v') blind++;
        await context.close();
      }
    }));
    console.log(`| ${when.replace(/-/g, ' ')} | ${total} | ${blind} |`);
  }
  await browser.close();
  fs.rmSync(dir, { recursive: true });
})().catch(e => { console.error(e); process.exit(1); });
