// node tests/preview.cjs: the built page at phone width, offline
const path = require('path'), { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 }), errors = []; let pass = 0, all = 0;
  const t = (name, ok) => { all++; if (ok) pass++; else console.log('FAILED', name); };
  p.on('pageerror', e => errors.push(e.message)); p.on('request', r => { if (!r.url().startsWith('file:')) errors.push('request ' + r.url()); });
  await p.goto('file://' + path.join(__dirname, '../preview/EF-Exploration.html'));
  t('map and two example reports', await p.locator('#map button').count() === 25 && await p.locator('#reports .card').count() >= 2);
  await p.locator('[data-who]').first().check(); await p.fill('#food', '60'); await p.locator('#food').dispatchEvent('change'); t('the plan says what is needed', (await p.textContent('#prep')).includes('Nötig'));
  await p.click('[data-go]'); t('the party is on its way', (await p.textContent('#away')).includes('auf dem Hinweg'));
  const n = await p.locator('#reports .card').count(); for (let i = 0; i < 8; i++) await p.click('[data-wait="8"]'); t('after some days it has reported', await p.locator('#reports .card').count() === n + 1);
  await p.click('#mode'); t('cozy can be chosen', (await p.textContent('#mode')).includes('Gemütlich'));
  t('no sideways scrolling', await p.evaluate(() => document.documentElement.scrollWidth <= 360));
  await p.evaluate(() => { const d = document.createElement('div'); d.textContent = 'a'; d.style.cssText = 'position:fixed;left:4px;bottom:2px;font-size:12px'; document.body.appendChild(d); window.scrollTo(0, 0); });
  await p.screenshot({ path: path.join(__dirname, '../preview/exploration-360.png') });
  t('no errors, nothing fetched', !errors.length || !console.log(errors));
  await b.close(); console.log('exploration page: ' + pass + '/' + all); process.exit(pass === all ? 0 : 1);
})();
