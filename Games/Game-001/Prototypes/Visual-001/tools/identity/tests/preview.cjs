// node tests/preview.cjs: the built page at phone width, offline
const path = require('path'), { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 }), errors = []; let pass = 0, all = 0;
  const t = (name, ok) => { all++; if (ok) pass++; else console.log('FAILED', name); };
  p.on('pageerror', e => errors.push(e.message)); p.on('request', r => { if (!r.url().startsWith('file:')) errors.push('request ' + r.url()); });
  await p.goto('file://' + path.join(__dirname, '../preview/EF-Identity.html'));
  t('fifteen residents and named places', await p.locator('#list .who').count() === 15 && await p.locator('#places .card').count() === 9);
  await p.locator('#list .who').first().click(); t('a resident opens with character, family and history', /Wesen:[\s\S]*Erinnerungen:[\s\S]*Tag 0/.test(await p.textContent('#detail')));
  p.once('dialog', d => d.accept('Wilma Sturm')); await p.click('[data-name]'); t('renaming works', (await p.textContent('#detail')).includes('Wilma Sturm'));
  const first = await p.textContent('#places'); await p.fill('#seed', 'Anderswo'); await p.click('#new'); t('another seed, other places', await p.textContent('#places') !== first);
  await p.fill('#seed', 'Morgental'); await p.click('#new'); t('the same seed, the same places', await p.textContent('#places') === first);
  t('no sideways scrolling', await p.evaluate(() => document.documentElement.scrollWidth <= 360));
  await p.locator('#list .who').first().click(); await p.evaluate(() => { const d = document.createElement('div'); d.textContent = 'a'; d.style.cssText = 'position:fixed;left:4px;bottom:2px;font-size:12px'; document.body.appendChild(d); window.scrollTo(0, 0); });
  await p.screenshot({ path: path.join(__dirname, '../preview/identity-360.png') });
  t('no errors, nothing fetched', !errors.length || !console.log(errors));
  await b.close(); console.log('identity page: ' + pass + '/' + all); process.exit(pass === all ? 0 : 1);
})();
