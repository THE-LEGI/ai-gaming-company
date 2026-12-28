// Browser check of the packed prototype: node tests/visual.check.js [pictures] [measure]
//   pictures: writes the pictures of docs/screenshots.   measure: prints frame times (desktop, and with the processor slowed down).
// Needs Playwright. Without arguments it only checks: every setting of the test menu, buying, tapping, observation mode,
// no error, no request to the network, nothing stored on the device.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path'), fs = require('node:fs');
const { chromium } = require('playwright');
const file = path.join(__dirname, '../dist/EndlessFactory-Visual-001.html'), url = 'file://' + file, shots = path.join(__dirname, '../docs/screenshots');
const want = new Set(process.argv.slice(2));
(async () => {
  const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] }), errors = [];
  const open = async (hash, size, scale) => {
    const context = await browser.newContext({ viewport: size || { width: 412, height: 915 }, deviceScaleFactor: scale || 2, hasTouch: true, isMobile: true });
    await context.setOffline(true);
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(hash + ': ' + e)); page.on('console', m => { if (m.type() === 'error') errors.push(hash + ': ' + m.text()); });
    page.on('request', r => { if (!r.url().startsWith('file:')) errors.push('wants the network: ' + r.url()); });
    await page.goto(url + '#' + hash); await page.waitForFunction(() => window.VPapp && window.VPapp.perf.started !== null);
    return page;
  };
  // 1. One file, nothing from outside.
  const html = fs.readFileSync(file, 'utf8');
  assert.ok(!/<script src=|<link /.test(html) && !/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest/.test(html), 'the page needs nothing else and keeps nothing');
  // 2. Every setting, on a narrow and on a wide phone.
  for (const size of [{ width: 320, height: 568 }, { width: 412, height: 915 }]) {
    const page = await open('', size);
    assert.deepEqual(await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight]), [true, true], 'no scrolling of the page');
    const parts = await page.evaluate(() => ['top', 'stage', 'controls'].map(id => Math.round(document.getElementById(id).getBoundingClientRect().height / innerHeight * 100)));
    console.log(`${size.width}x${size.height}: top ${parts[0]} %, factory ${parts[1]} %, controls ${parts[2]} %`);
    for (const b of await page.$$('.buy, #nav button, #qty button, #gear, #watch')) { const box = await b.boundingBox(); assert.ok(box.width >= 44 && box.height >= 30, 'touch target ' + JSON.stringify(box)); }
    await page.tap('#gear');
    const count = await page.locator('#menu .seg button').count();
    for (let i = 0; i < count; i++) {
      const b = page.locator('#menu .seg button').nth(i), text = await b.textContent();
      if (/zurücksetzen|Beobachtungsmodus/.test(text)) continue;
      await b.tap(); await page.waitForTimeout(140);
    }
    await page.tap('#menu-close');
    // Buying: money goes down, the level up; an upgrade over a threshold rebuilds the building and changes its picture.
    await page.evaluate(() => { const a = window.VPapp; a.set.simple(false); a.set.weather('clear'); a.set.light('day'); a.set.warehouse('normal'); a.set.level(19); a.sim.build = null; a.sim.money = 1e6; a.sim.mode = 'medium'; });
    await page.waitForTimeout(400);
    const before = await page.evaluate(() => document.querySelector('.card canvas').toDataURL().length);
    await page.locator('.buy').first().tap();
    assert.equal(await page.evaluate(() => window.VPapp.sim.levels.mine), 20); assert.equal(await page.evaluate(() => !!window.VPapp.sim.build), true, 'the rebuild runs');
    await page.waitForFunction(() => !window.VPapp.sim.build, null, { timeout: 8000 }); await page.waitForTimeout(500);
    assert.notEqual(await page.evaluate(() => document.querySelector('.card canvas').toDataURL().length), before, 'the small picture follows the stage');
    assert.ok(await page.evaluate(() => window.VPapp.sim.money) < 1e6);
    await page.evaluate(() => { window.VPapp.sim.money = 0; }); await page.waitForTimeout(400);
    assert.equal(await page.locator('.buy.can').count(), 0, 'nothing can be bought without money'); assert.match(await page.locator('.buy small').first().textContent(), /^fehlt /);
    // Tapping a building marks its card; observation mode hides the controls and a tap brings them back.
    const box = await page.locator('#scene').boundingBox(), spot = await page.evaluate(() => { const a = window.VPapp, L = VP.LAYOUT.furnace, q = a.scene.W(L.x + 2.2, L.y + 2.4, 0.9); return [q[0] / a.scene.w, q[1] / a.scene.h]; });
    await page.touchscreen.tap(box.x + spot[0] * box.width, box.y + spot[1] * box.height);
    assert.equal(await page.locator('.card.chosen h3').textContent(), 'Schmelzofen');
    await page.tap('#watch'); assert.equal(await page.isVisible('#controls'), false); assert.equal(await page.isVisible('#top'), false);
    assert.ok((await page.locator('#stage').boundingBox()).height > size.height * 0.95, 'the factory fills the screen');
    await page.touchscreen.tap(size.width / 2, size.height / 2); assert.equal(await page.isVisible('#controls'), true);
    await page.context().close();
  }
  // 3. Pictures for the documentation.
  if (want.has('pictures')) {
    fs.mkdirSync(shots, { recursive: true });
    const list = { 'stage-01': 'level=1', 'stage-20': 'level=20', 'stage-40': 'level=40', 'stage-60': 'level=60', 'stage-80': 'level=80', 'sunset': 'level=60&light=sunset&quality=high', 'night': 'level=60&light=night&quality=high',
      'rain': 'level=40&weather=rain', 'snow': 'level=40&weather=snow', 'fog': 'level=20&weather=fog', 'bottleneck': 'level=20&mode=bottleneck', 'mixed-levels': 'mine=80&furnace=1&depot=40', 'observation': 'level=80&light=sunset&watch=true&quality=high', 'simple-icons': 'level=40&simple=true', 'low-profile': 'level=80&quality=low' };
    for (const [name, hash] of Object.entries(list)) { const page = await open(hash + '&fixed=1'); await page.waitForTimeout(name === 'bottleneck' ? 9000 : 2500); await page.screenshot({ path: path.join(shots, name + '.png') }); await page.context().close(); }
    const page = await open('level=40&fixed=1'); await page.tap('#gear'); await page.waitForTimeout(300); await page.screenshot({ path: path.join(shots, 'test-menu.png') }); await page.context().close();
  }
  // 4. Frame times. This is a desktop processor without a graphics chip (software drawing), so the numbers say how the
  // profiles compare, not how a phone will do.
  if (want.has('measure')) {
    for (const slow of [1, 4]) for (const quality of ['low', 'standard', 'high']) for (const scene of ['level=20', 'level=80&mode=high&weather=rain&light=night']) {
      const page = await open(`${scene}&quality=${quality}&fixed=1`, { width: 412, height: 915 }, 2.625);
      const client = await page.context().newCDPSession(page); await client.send('Emulation.setCPUThrottlingRate', { rate: slow });
      await page.waitForTimeout(1500); await page.evaluate(() => window.VPapp.perf.reset()); await page.waitForTimeout(6000);
      const s = await page.evaluate(() => Object.assign(window.VPapp.perf.stats(), { px: window.VPapp.scene.w + 'x' + window.VPapp.scene.h, parts: window.VPapp.scene.stats.parts }));
      console.log(`cpu/${slow} ${quality.padEnd(8)} ${scene.padEnd(44)} ${s.px} fps ${s.fps.toFixed(1)} frame avg ${s.frameAvg.toFixed(1)} p95 ${s.frameP95.toFixed(1)} max ${s.frameMax.toFixed(0)} ms, slow ${s.slow.toFixed(1)} %, draw avg ${s.drawAvg.toFixed(1)} max ${s.drawMax.toFixed(1)} ms, particles ${s.parts}, heap ${s.memory} MB, start ${s.startup} ms`);
      await page.context().close();
    }
  }
  await browser.close();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log('visual check passed');
})().catch(e => { console.error(e); process.exit(1); });
