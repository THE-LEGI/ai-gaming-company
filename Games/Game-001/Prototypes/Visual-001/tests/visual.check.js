// Browser check of the packed prototype: node tests/visual.check.js [pictures] [measure]
//   pictures: writes the pictures of docs/screenshots/v2.   measure: prints frame times with painted and with code-drawn
//   buildings (desktop, and with the processor slowed down).
// Needs Playwright. Without arguments it only checks: layout on six screen sizes, every setting of the test menu, buying,
// tapping, observation mode, the switch between painted and code-drawn buildings, no error, no request to the network,
// nothing stored on the device.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path'), fs = require('node:fs');
const { chromium } = require('playwright');
const file = path.join(__dirname, '../dist/EndlessFactory-Visual-001.html'), url = 'file://' + file, shots = path.join(__dirname, '../docs/screenshots/v3');
const want = new Set(process.argv.slice(2));
const SIZES = [[320, 568], [360, 640], [360, 740], [412, 915], [412, 700], [360, 520]];   // the last two: a browser with its bars showing
(async () => {
  const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] }), errors = [];
  const open = async (hash, size, scale) => {
    const context = await browser.newContext({ viewport: size || { width: 412, height: 915 }, deviceScaleFactor: scale || 2, hasTouch: true, isMobile: true });
    await context.setOffline(true);
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(hash + ': ' + e)); page.on('console', m => { if (m.type() === 'error') errors.push(hash + ': ' + m.text()); });
    page.on('request', r => { if (!/^(file|data):/.test(r.url())) errors.push('wants the network: ' + r.url()); });
    await page.goto(url + '#' + hash); await page.waitForFunction(() => window.VPapp && window.VPapp.perf.started !== null && VP.art.ready);
    return page;
  };
  // 1. One file, nothing from outside, nothing kept.
  const html = fs.readFileSync(file, 'utf8');
  assert.ok(!/<script src=|<link /.test(html) && !/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest/.test(html), 'the page needs nothing else and keeps nothing');
  console.log('packed size ' + Math.round(html.length / 1024) + ' KB');
  // 2. Layout and controls on every screen size.
  for (const [width, height] of SIZES) {
    const size = { width, height }, page = await open('level=40', size);
    assert.deepEqual(await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight]), [true, true], 'no scrolling of the page');
    const m = await page.evaluate(() => {
      const box = id => document.getElementById(id).getBoundingClientRect(), nav = box('nav'), cards = document.getElementById('cards'), list = [...document.querySelectorAll('.card')].map(c => c.getBoundingClientRect());
      return { parts: ['top', 'stage', 'controls'].map(id => Math.round(box(id).height / innerHeight * 100)), stage: Math.round(box('stage').height), navTop: nav.top, navBottom: nav.bottom, lastBottom: list[2].bottom, scrolls: cards.scrollHeight > cards.clientHeight + 1,
        cut: [...document.querySelectorAll('.card .text div, .card h3, .buy span, .buy small, #nav span')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), perf: document.getElementById('perf').hidden };
    });
    console.log(`${width}x${height}: top ${m.parts[0]} %, factory ${m.parts[1]} % (${m.stage} px), controls ${m.parts[2]} %` + (m.scrolls ? ', the cards scroll' : ''));
    assert.ok(m.navBottom <= height + 0.5, 'the navigation is on the screen');
    assert.deepEqual(m.cut, [], 'no text is cut off');
    assert.equal(m.perf, true, 'the measurements are hidden until asked for');
    assert.ok(m.stage >= 120, 'the factory keeps a usable height');
    if (m.scrolls) { await page.evaluate(() => { const c = document.getElementById('cards'); c.scrollTop = c.scrollHeight; }); assert.ok(await page.evaluate(() => document.querySelectorAll('.card')[2].getBoundingClientRect().bottom <= document.getElementById('nav').getBoundingClientRect().top + 0.5), 'the last card can be scrolled into view'); await page.evaluate(() => { document.getElementById('cards').scrollTop = 0; }); }
    else assert.ok(m.lastBottom <= m.navTop + 0.5, 'the navigation does not cover the last card');
    for (const b of await page.$$('.buy, #nav button, #gear, #watch')) { const box = await b.boundingBox(); assert.ok(box.width >= 48 && box.height >= 48, 'touch target ' + JSON.stringify(box)); }
    for (const b of await page.$$('#qty button')) { const box = await b.boundingBox(); assert.ok(box.width >= 48 && box.height + 18 >= 48, 'quantity button with its enlarged touch area ' + JSON.stringify(box)); }
    if (width === 320 || width === 412 && height === 915) {
      await page.tap('#gear');
      const count = await page.locator('#menu .seg button').count();
      for (let i = 0; i < count; i++) { const b = page.locator('#menu .seg button').nth(i), text = await b.textContent(); if (/zurücksetzen|Beobachtungsmodus|Bauplan|Ganze Welt/.test(text)) continue; await b.tap(); await page.waitForTimeout(140); }
      await page.tap('#menu-close');
      // Buying: money goes down, the level up; an upgrade over a threshold rebuilds the building and changes its picture.
      await page.evaluate(() => { const a = window.VPapp; a.set.simple(false); a.set.art('painted'); a.set.ports(false); a.set.numbers(false); a.set.weather('clear'); a.set.light('day'); a.set.warehouse('normal'); a.set.level(39); a.sim.build = null; a.sim.money = 1e6; a.sim.mode = 'medium'; });
      await page.waitForTimeout(500);
      const before = await page.evaluate(() => document.querySelector('.card canvas').toDataURL().length);
      await page.locator('.buy').first().tap();
      assert.equal(await page.evaluate(() => window.VPapp.sim.levels.mine), 40); assert.equal(await page.evaluate(() => !!window.VPapp.sim.build), true, 'the rebuild runs');
      await page.waitForFunction(() => !window.VPapp.sim.build, null, { timeout: 8000 }); await page.waitForTimeout(500);
      const painted = await page.evaluate(() => document.querySelector('.card canvas').toDataURL().length);
      assert.notEqual(painted, before, 'the small picture follows the stage');
      assert.equal(await page.evaluate(() => window.VPapp.scene.isArt('mine') && !window.VPapp.scene.isArt('furnace')), true, 'only the building at level 40 is painted');
      // The switch: the same building, drawn by the program.
      await page.evaluate(() => window.VPapp.set.art('procedural')); await page.waitForTimeout(500);
      assert.equal(await page.evaluate(() => window.VPapp.scene.isArt('mine')), false);
      assert.notEqual(await page.evaluate(() => document.querySelector('.card canvas').toDataURL().length), painted, 'the small picture follows the switch');
      await page.evaluate(() => window.VPapp.set.art('painted'));
      // The card tells capacity and income apart: a machine that is not the slowest adds no income.
      await page.evaluate(() => { const a = window.VPapp; a.set.level(40); a.sim.build = null; a.sim.levels.mine = 30; }); await page.waitForTimeout(400);
      const lines = await page.evaluate(() => [...document.querySelectorAll('.card .income')].map(e => e.textContent));
      assert.match(lines[0], /^Gewinn \+0,\d\d( Geld)?\/s$/, lines[0]); assert.match(lines[1], /^(Gewinn \+0 · )?Engpass: Mine$/); assert.match(lines[2], /^(Gewinn \+0 · )?Engpass: Mine$/);
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('.card .yield')].every(e => { const m = e.textContent.match(/([\d,]+) → ([\d,]+)/); return m && m[1] !== m[2]; })), 'the capacity before and after differ');
      await page.evaluate(() => { window.VPapp.sim.money = 0; }); await page.waitForTimeout(400);
      assert.equal(await page.locator('.buy.can').count(), 0, 'nothing can be bought without money'); assert.match(await page.locator('.buy small').first().textContent(), /^fehlt /);
      // Tapping a building marks its card; observation mode hides the controls and a tap brings them back.
      const box = await page.locator('#scene').boundingBox(), spot = await page.evaluate(() => { const a = window.VPapp, L = a.scene.at('furnace'), q = a.scene.W(L.x + 2.2, L.y + 2.4, 0.9); return [q[0] / a.scene.w, q[1] / a.scene.h]; });
      await page.touchscreen.tap(box.x + spot[0] * box.width, box.y + spot[1] * box.height);
      assert.equal(await page.locator('.card.chosen h3').textContent(), 'Schmelzofen');
      await page.tap('#watch'); assert.equal(await page.isVisible('#controls'), false); assert.equal(await page.isVisible('#top'), false);
      assert.ok((await page.locator('#stage').boundingBox()).height > size.height * 0.95, 'the factory fills the screen');
      await page.touchscreen.tap(size.width / 2, size.height / 2); assert.equal(await page.isVisible('#controls'), true);
    }
    await page.context().close();
  }
  // 2b. No empty picture may reach the screen: after every change of size (automatic resolution, observation mode, a turned
  //     or resized screen) the canvas must have been drawn again before the browser shows it. Also: the mechanism preview opens.
  {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true }), page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(url + '#level=40&quality=high&mode=high'); await page.waitForFunction(() => window.VPapp && VP.art.ready);
    await page.evaluate(() => {
      window.__sizes = 0; window.__empty = 0; const c = document.getElementById('scene'), s = window.VPapp.scene, R = s.resize; s.resize = function () { window.__sizes++; return R.apply(this, arguments); };
      const probe = () => { if (c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] === 0) window.__empty++; };
      const tick = () => { requestAnimationFrame(tick); new ResizeObserver((e, o) => { o.disconnect(); probe(); }).observe(document.body); }; requestAnimationFrame(tick);
    });
    await page.waitForTimeout(9000);
    await page.tap('#watch'); await page.waitForTimeout(700); await page.touchscreen.tap(200, 450); await page.waitForTimeout(700);
    await page.setViewportSize({ width: 412, height: 860 }); await page.waitForTimeout(700); await page.setViewportSize({ width: 915, height: 412 }); await page.waitForTimeout(700); await page.setViewportSize({ width: 412, height: 915 }); await page.waitForTimeout(700);
    const r = await page.evaluate(() => [window.__sizes, window.__empty]);
    assert.ok(r[0] >= 4, 'the test changed the size of the picture (' + r[0] + ' times)'); assert.equal(r[1], 0, 'no empty picture reached the screen');
    console.log('size changes ' + r[0] + ', empty pictures shown ' + r[1]);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await page.tap('#gear'); await page.locator('#menu button', { hasText: 'Mechanik als Bauplan' }).click();
    const frame = page.frameLocator('#mech iframe'); await frame.locator('#stages button').first().waitFor(); assert.equal(await frame.locator('#stages button').count(), 5);
    await page.waitForTimeout(600); assert.ok(await page.frames().find(f => f !== page.mainFrame()).evaluate(() => window.EFMech.S.t > 0.2), 'the mechanism preview runs');
    await page.locator('#mech > button').click(); assert.equal(await page.locator('#mech').count(), 0);
    await ctx.close();
  }
  // 3. Pictures for the documentation.
  if (want.has('pictures')) {
    fs.mkdirSync(shots, { recursive: true });
    const pair = (name, hash, wait) => [[name + '-painted', hash + '&art=painted', wait], [name + '-procedural', hash + '&art=procedural', wait]];
    const list = [...pair('day', 'level=40'), ...pair('sunset', 'level=40&light=sunset&quality=high'), ...pair('night', 'level=40&light=night&quality=high'), ...pair('rain-night', 'level=40&light=night&weather=rain'), ...pair('snow', 'level=40&weather=snow'),
      ['low-production', 'level=40&mode=low'], ['high-production', 'level=40&mode=high'], ['stopped', 'level=40&mode=stopped'], ['congested', 'level=40&mode=bottleneck', 12000], ['warehouse-empty', 'level=40&warehouse=empty', 1200], ['warehouse-full', 'level=40&warehouse=full', 9000],
      ['mixed-20-40-60', 'mine=20&furnace=40&depot=60'], ['mixed-60-20-40', 'mine=60&furnace=20&depot=40'], ['mixed-40-60-20', 'mine=40&furnace=60&depot=20'], ['reduced-motion', 'level=40&calm=true'], ['low-profile', 'level=40&quality=low'],
      ['observation', 'level=40&light=sunset&watch=true&quality=high'], ['ports', 'level=40&ports=true&watch=true']];
    for (const [name, hash, wait] of list) { const page = await open(hash + '&fixed=1'); await page.waitForTimeout(wait || 3000); await page.screenshot({ path: path.join(shots, name + '.png') }); await page.context().close(); }
    // Close views of the places where goods change hands (three times enlarged).
    const page = await open('level=40&mode=high&watch=true&quality=high&fixed=1', { width: 412, height: 915 }, 3); await page.waitForTimeout(5000);
    const near = async (name, x, y, z, w, h) => { const c = await page.evaluate(([x, y, z]) => { const a = window.VPapp.scene, q = a.W(x, y, z), k = a.w / document.getElementById('scene').getBoundingClientRect().width; return [q[0] / k, q[1] / k]; }, [x, y, z]); await page.screenshot({ path: path.join(shots, 'close-' + name + '.png'), clip: { x: Math.max(0, c[0] - w / 2), y: Math.max(0, c[1] - h / 2), width: w, height: h } }); };
    await near('mine-to-belt', 5.3, 4.3, 0.5, 190, 150); await near('belt-to-furnace', 6.8, 4.3, 0.7, 190, 150); await near('casting', 9.14, 5.3, 0.3, 190, 150); await near('bed-to-warehouse', 13.6, 9.5, 0.6, 230, 170); await near('pulleys', 1.0, 2.8, 3.7, 170, 150); await near('warehouse-stock', 14.6, 8.3, 0.8, 230, 170);
    await page.context().close();
    for (const size of [[320, 568], [360, 640], [412, 700]]) { const p = await open('level=40&fixed=1', { width: size[0], height: size[1] }); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(shots, `screen-${size[0]}x${size[1]}.png`) }); await p.context().close(); }
    const menu = await open('level=40&fixed=1'); await menu.tap('#gear'); await menu.waitForTimeout(300); await menu.screenshot({ path: path.join(shots, 'test-menu.png') }); await menu.context().close();
  }
  // 4. Frame times. This is a desktop processor without a graphics chip (software drawing), so the numbers say how painted
  // and code-drawn buildings compare, not how a phone will do.
  if (want.has('measure')) {
    for (const slow of [1, 4]) for (const quality of ['low', 'standard', 'high']) for (const scene of ['level=40', 'level=40&mode=high&weather=rain&light=night']) for (const art of ['painted', 'procedural']) {
      const page = await open(`${scene}&quality=${quality}&art=${art}&fixed=1`, { width: 412, height: 915 }, 2.625);
      const client = await page.context().newCDPSession(page); await client.send('Emulation.setCPUThrottlingRate', { rate: slow });
      await page.waitForTimeout(1500); await page.evaluate(() => window.VPapp.perf.reset()); await page.waitForTimeout(6000);
      const s = await page.evaluate(() => Object.assign(window.VPapp.perf.stats(), { px: window.VPapp.scene.w + 'x' + window.VPapp.scene.h, parts: window.VPapp.scene.stats.parts }));
      console.log(`cpu/${slow} ${quality.padEnd(8)} ${art.padEnd(10)} ${scene.padEnd(44)} ${s.px} fps ${s.fps.toFixed(1)} frame avg ${s.frameAvg.toFixed(1)} p95 ${s.frameP95.toFixed(1)} max ${s.frameMax.toFixed(0)} ms, slow ${s.slow.toFixed(1)} %, draw avg ${s.drawAvg.toFixed(1)} max ${s.drawMax.toFixed(1)} ms, particles ${s.parts}, heap ${s.memory} MB, start ${s.startup} ms`);
      await page.context().close();
    }
  }
  await browser.close();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log('visual check passed');
})().catch(e => { console.error(e); process.exit(1); });
