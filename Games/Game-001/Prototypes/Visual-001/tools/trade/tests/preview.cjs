// The trade page in a real browser, on a phone screen. node preview.cjs [report.json]
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), kit = require('../../economy/tests/kit.cjs');
const t = kit.runner('trade page'), page0 = 'file://' + path.join(__dirname, '../preview/EF-Trade-Preview.html'), shots = path.join(__dirname, '../screenshots');
(async () => {
  const b = await chromium.launch(), errors = [];
  const open = async (w, h) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true }), p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text())); p.on('request', r => { if (!r.url().startsWith('file:')) errors.push('request ' + r.url()); }); await p.goto(page0); return { ctx, p }; };
  const { p, ctx } = await open(360, 740);
  const click = (act, v) => p.click('button[data-act="' + act + '"]' + (v === undefined ? '' : '[data-v="' + v + '"]'));
  const q = f => p.evaluate(f);
  await click('speed', 0);
  t.ok('all panels are there', await q(() => ['Ziel', 'Handel', 'Unterwegs', 'Gebiet', 'Verlauf'].every(w => [...document.querySelectorAll('h2')].some(h => h.textContent.startsWith(w)))) === true);
  t.ok('without money the purchase is closed and nothing is ordered', await q(() => document.querySelector('[data-act="buy"]').disabled && EF_TRADE_PAGE.game().trade().orders.length === 0) === true);
  // a village earns; then a manual purchase
  await q(() => EF_TRADE_PAGE.step(600)); if (await q(() => EF_TRADE_PAGE.game().trade().auto)) await click('auto');
  await q(() => { const e = EF_TRADE_PAGE.game(); for (let i = 0; i < 3600 && (e.view().money < 60 || e.trade().orders.length); i++) EF_TRADE_PAGE.step(1); EF_TRADE_PAGE.step(0); });
  const before = await q(() => ({ m: EF_TRADE_PAGE.game().view().money, n: EF_TRADE_PAGE.game().trade().orders.length }));
  await click('buy', 'stone:5'); const after = await q(() => ({ m: EF_TRADE_PAGE.game().view().money, o: EF_TRADE_PAGE.game().trade().orders }));
  t.ok('a tap buys: paid once, one delivery with its time', after.o.length === before.n + 1 && before.m - after.m === 45 && after.o[after.o.length - 1].left === 45, JSON.stringify([before, after]));
  t.ok('the delivery and its remaining time are shown', (await p.textContent('#main')).includes('5 Baustein – noch 45 s'));
  const shot = async (page, name, letter) => { await page.evaluate(l => { const d = document.createElement('div'); d.id = 'letter'; d.textContent = l; d.style.cssText = 'position:fixed;left:4px;bottom:2px;font-size:12px;z-index:9'; document.body.appendChild(d); }, letter); await page.screenshot({ path: shots + '/' + name }); await page.evaluate(() => document.getElementById('letter').remove()); };
  await shot(p, 'trade-360.png', 'a');
  await p.reload(); await click('speed', 0);
  t.ok('after reloading the game is there, with the delivery', await q(() => EF_TRADE_PAGE.game().trade().spent >= 45) === true);
  // offline: the stored time is moved back by an hour
  const t0 = await q(() => EF_TRADE_PAGE.game().state().t);
  await q(() => { const k = Object.keys(localStorage).find(k => k.startsWith('ef-trade-preview')), v = JSON.parse(localStorage.getItem(k)); v.at -= 3600e3; localStorage.setItem(k, JSON.stringify(v)); }); await p.reload(); await click('speed', 0);
  t.ok('an hour away is calculated on', await q(() => EF_TRADE_PAGE.game().state().t) - t0 >= 3600 && (await p.textContent('#main')).includes('weitergerechnet'));
  // the whole way in the page: to the first steel, then the second site
  await click('new'); await click('speed', 0);
  await q(() => { const e = EF_TRADE_PAGE.game(); for (let i = 0; i < 200 && EFEcoProgression.now(e).step; i++) EF_TRADE_PAGE.step(30); });
  t.ok('with the helper the page reaches the first steel', await q(() => !EFEcoProgression.now(EF_TRADE_PAGE.game()).step && EF_TRADE_PAGE.game().audit().length === 0) === true);
  await q(() => EF_TRADE_PAGE.step(900));
  const site = await q(() => EF_TRADE_PAGE.game().trade().region.sites.find(s => s.kind === 'stone' && !s.owned));
  if (site) { if (!site.discovered) await click('see', site.id); await click('way', site.id); await click('land', site.id);
    // a stone pit (10F.1) has to be dug first: wait for the money, dig, wait until it is done
    if (site.develop) { await p.evaluate(n => { for (let i = 0; i < 400 && EF_TRADE_PAGE.game().view().money < n; i++) EF_TRADE_PAGE.step(60); }, site.develop); await click('develop', site.id); await p.evaluate(n => EF_TRADE_PAGE.step(n), site.seconds + 5); }
    for (let i = 0; i < 40; i++) { await q(() => EF_TRADE_PAGE.step(30)); const free = await q(() => !Object.values(EF_TRADE_PAGE.game().state().projects).some(p => p.type === 'quarry' && !['gone', 'cancelled'].includes(p.status))); if (!free) break; const btn = await p.$('button[data-act="build"][data-v="quarry"]'); if (btn) await btn.click(); }
    await q(() => EF_TRADE_PAGE.step(900)); const n = await q(() => EF_TRADE_PAGE.game().state().flow['in:import'].stone); await q(() => EF_TRADE_PAGE.step(600));
    t.ok('by taps: way, land, (digging,) quarry; then no more stone is bought', await q(() => EF_TRADE_PAGE.game().trade().supply.stone.works) === 1 && await q(() => EF_TRADE_PAGE.game().state().flow['in:import'].stone) === n); }
  else t.ok('the first country has a stone site to open', false);
  await p.evaluate(() => document.getElementById('map').scrollIntoView()); await shot(p, 'area-360.png', 'b');
  for (const c of await p.$$eval('#country option', o => o.map(x => x.value))) { await p.selectOption('#country', c); await q(() => EF_TRADE_PAGE.step(1200)); t.ok('country ' + c + ' runs and its books are right', await q(() => EF_TRADE_PAGE.game().audit().length === 0 && EF_TRADE_PAGE.game().state().t >= 1200) === true); }
  // a forest that has to be made: see, way, land, water and plant, 72 hours, forestry
  await p.selectOption('#country', 'arid-2'); await click('new'); await click('speed', 0);
  const wet = await q(() => EF_TRADE_PAGE.game().trade().region.sites.find(s => s.method === 'irrigated_forest'));
  if (wet) { await q(() => { for (let i = 0; i < 400 && EF_TRADE_PAGE.game().view().money < 260; i++) EF_TRADE_PAGE.step(60); }); if (!wet.discovered) await click('see', wet.id); await click('way', wet.id); await click('land', wet.id); await click('develop', wet.id);
    const waiting = await p.textContent('#main'); await q(() => EF_TRADE_PAGE.step(72 * 3600 + 5)); const ready = await p.evaluate(id => EF_TRADE_PAGE.game().trade().region.sites.find(s => s.id === id).ready, wet.id);
    t.ok('by taps a forest is planted and is ready after 72 hours', /bereit in 72 Std\./.test(waiting) && ready === true && await p.$('button[data-act="build"][data-v="forestry"]') !== null, waiting.slice(0, 80)); }
  else t.ok('arid 2 has ground for an irrigated forest', false);
  await p.selectOption('#country', 'arid-3'); await click('new'); await click('speed', 0);
  const deep = await q(() => EF_TRADE_PAGE.game().trade().region.sites.find(s => s.method === 'well_forest'));
  if (deep) { await q(() => { for (let i = 0; i < 400 && EF_TRADE_PAGE.game().view().money < 400; i++) EF_TRADE_PAGE.step(60); }); if (!deep.discovered) await click('see', deep.id); await click('way', deep.id); await click('land', deep.id);
    const first = await p.$('button[data-act="develop"][data-v="' + deep.id + '"]'); await click('well', deep.id); await p.evaluate(n => EF_TRADE_PAGE.step(n), deep.water.seconds + 5); await click('develop', deep.id); await q(() => EF_TRADE_PAGE.step(72 * 3600 + 5));
    t.ok('by taps: well first, then planting; ready after both', first === null && await p.evaluate(id => EF_TRADE_PAGE.game().trade().region.sites.find(s => s.id === id).ready, deep.id) === true && await p.$('button[data-act="build"][data-v="forestry"]') !== null); }
  else t.ok('arid 3 has a well forest', false);
  await ctx.close();
  for (const [w, h, letter] of [[320, 568, 'c'], [412, 915, 'd']]) { const s = await open(w, h); t.ok('no sideways scrolling at ' + w, await s.p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth) === true); await s.p.evaluate(l => { const d = document.createElement('div'); d.textContent = l; d.style.cssText = 'position:fixed;left:4px;bottom:2px;font-size:12px;z-index:9'; document.body.appendChild(d); }, letter); await s.p.screenshot({ path: shots + '/trade-' + w + '.png' }); await s.ctx.close(); }
  t.ok('no page errors and no request to the net', errors.length === 0, errors.slice(0, 4).join(' | '));
  await b.close(); t.end({});
})().catch(e => { console.error(e); process.exit(1); });
