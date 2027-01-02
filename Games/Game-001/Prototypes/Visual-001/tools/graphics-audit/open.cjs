// Opens a packaged game page (the APK's assets/index.html) like the Android shell does: phone viewport, own origin, nothing else reachable.
'use strict';
const { chromium } = require('playwright'), ORIGIN = 'https://alpha.endlessfactory.invalid/';
module.exports = async function open(html, o = {}) {
  const br = o.browser || await chromium.launch(), ctx = await br.newContext({ viewport: { width: o.w || 412, height: o.h || 892 }, deviceScaleFactor: o.dpr || 2.625, isMobile: true, hasTouch: true }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  if (o.init) await page.addInitScript(o.init);
  await page.route('**/*', r => r.request().url() === ORIGIN ? r.fulfill({ body: html, contentType: 'text/html' }) : r.abort());
  await page.goto(ORIGIN, { waitUntil: 'commit' });
  let game; for (let i = 0; i < 900 && !game; i++) { for (const q of page.frames()) if (await q.evaluate(() => !!(window.EFWorldPage && window.EF10World)).catch(() => false)) game = q; if (!game) await page.waitForTimeout(100); }
  if (!game) throw new Error('the game did not start');
  await page.waitForTimeout(o.settle || 14000);
  const shell = page.frames().find(q => q.parentFrame() === page.mainFrame() && q !== game);
  if (o.full !== false && shell) { await shell.locator('#large').tap();       // a bare game page has no shell around it
    await page.waitForTimeout(1200); }
  if (o.village) { await game.evaluate(v => EF10World.set(v.message.efItems, 1), o.village); await page.waitForTimeout(5000); }
  return { br, ctx, page, shell, game, errors };
};
