// ALPHA 12 I4: the game page inside the page around it of the Android app 3.6 (tests/fixtures/android36): loading screen, the country kept on the
// device, the 'Leistung' panel and the save before an update.   Needs: python3 build.py      node tests/android.browser.cjs
'use strict'
const fs = require('fs'), path = require('path'), { chromium } = require('playwright')
const { ok, done } = require('./kit.cjs')
const { stages, T0 } = require('./stages.cjs')
const at = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), fixture = f => at('fixtures/android36/' + f)
const URL36 = 'https://alpha.endlessfactory.invalid/'
const app = () => fixture('shell.html')
  .replace('/*MAP*/', () => fixture('localmap.js')).replace('/*CHANNEL*/', () => fixture('channel.js')).replace('/*KEY*/', () => '"no-key"')
  .replace('/*BUNDLE*/', () => JSON.stringify(at('../EF-Alpha10G.html')).replace(/</g, '\\u003c'))

;(async () => {
  const browser = await chromium.launch(), html = app(), errors = []
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true })
  await context.route('**/*', r => r.request().url() === URL36 ? r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }) : r.abort())
  await context.addInitScript(() => { if (self === top && !localStorage.getItem('ef-alpha10-landscape')) localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: { schema: 1, generator: 2, layout: 'alpha07/1', biome: 'alpine', seed: 1 }, art: true, quality: 'MEDIUM' })) })
  const page = await context.newPage()
  page.on('pageerror', e => errors.push(e.message.slice(0, 200)))
  // what the app and the game say once the loading screen is gone
  const look = () => page.evaluate(() => {
    const g = document.getElementById('play').contentWindow, w = g.document.getElementById('world').contentWindow, E = w.EFWorldPage
    return { presented: !!g.efPresented, dialog: !!g.efDialog, failed: !!g.efLoadError, dim: w.document.getElementById('cv').classList.contains('dim'),
      items: w.EF10World.items().map(i => [i.type, i.at && i.at.map(v => +v.toFixed(2))]), trees: E.R.site.trees.length, hit: window.EFMap.stats.hit.slice(), miss: window.EFMap.stats.miss.slice(), failedStore: window.EFMap.stats.failed }
  })
  const start = async () => {
    const t = Date.now()
    await page.waitForFunction(() => document.getElementById('splash').hidden, null, { timeout: 240000, polling: 200 })
    return { seconds: (Date.now() - t) / 1000, ...(await look()) }
  }
  await page.goto(URL36, { waitUntil: 'commit' })
  ok('the loading screen is there while the world is made', await page.evaluate(() => !document.getElementById('splash').hidden))
  const first = await start()
  ok('the loading screen leaves when the first picture of the running game stands', first.presented && !first.dim && !first.failed, first)
  ok('the first start works the country out and keeps it', ['plan', 'rim'].every(k => first.miss.includes(k)) && first.miss.some(k => k.startsWith('green')) && !first.failedStore, first)
  await page.waitForTimeout(1500)
  await page.reload({ waitUntil: 'commit' })
  const second = await start()
  ok('the next start takes the country from the device', ['plan', 'rim'].every(k => second.hit.includes(k)) && second.hit.some(k => k.startsWith('green')), { hit: second.hit, miss: second.miss })
  ok('and shows the same village in the same country', JSON.stringify(second.items) === JSON.stringify(first.items) && second.trees === first.trees && second.presented && !second.dim, { first: [first.trees, first.items], second: [second.trees, second.items] })

  const game = page.frameLocator('#play')
  await game.locator('#settings').tap()
  await game.getByRole('button', { name: 'Leistung', exact: true }).tap()
  const panel = await page.locator('#info').innerText()
  ok('Leistung shows the picture setting and the village booster', /Bildautomatik an · 100 %/.test(panel) && /Dorf-Turbo ist an/.test(panel), panel)
  const world = () => page.evaluate(() => { const w = document.getElementById('play').contentWindow.document.getElementById('world').contentWindow; return { auto: w.EFWorldPage.mobile.auto, quick: w.EFQuickFront, max: w.EFWorldPage.cam.max } })
  await page.getByRole('button', { name: 'Bildautomatik ausschalten' }).tap()
  await page.getByRole('button', { name: 'Dorf-Turbo ausschalten' }).tap()
  const off = await world()
  ok('both can be switched off; the view goes to at most 200 %', off.auto === false && off.quick === false && off.max === 2, off)
  ok('the game can be saved before an update', await page.evaluate(() => document.getElementById('play').contentWindow.saveForAlphaUpdate()))
  // 3.x: a sudden change of the light (day to night at once) and a push aside before the sharp pictures are ready: the ground must not show the old light
  const night = await page.evaluate(() => {
    const E = document.getElementById('play').contentWindow.document.getElementById('world').contentWindow.EFWorldPage, R = E.R
    const c = new OffscreenCanvas(R.CW, R.CH), g = c.getContext('2d', { willReadFrequently: true }), C = E.cam.get(), D = { ...C, tx: C.tx - R.CW * 0.81 }
    const bands = () => {
      R.setCam(D, null); g.clearRect(0, 0, c.width, c.height); R.blit(g, 'ground')
      const d = g.getImageData(0, 0, c.width, c.height).data
      return Array.from({ length: 10 }, (_, j) => { let sum = 0, n = 0; for (let y = 5; y < c.height; y += 4) for (let x = Math.floor(j * c.width / 10); x < (j + 1) * c.width / 10; x += 4) { const k = 4 * (y * c.width + x); if (d[k + 3]) { n++; sum += d[k + 1] } } return n ? sum / n : 0 })
    }
    return [11, 22, 11].map(h => { E.env.setClock(h); E.still(); const first = bands(); R.ensureGround(true); const ready = bands(); R.setCam(C, null); return Math.round(Math.max(...first.map((v, i) => Math.abs(v - ready[i])))) })
  })
  ok('after a sudden change of the light no picture of the old light stands in', night.every(v => v < 25), night)
  ok('nothing failed', errors.length === 0, errors)
  // a played village opened again: when the loading screen leaves, every building of it stands there
  const save = stages('lowland', 3, [14400])[0]
  const village = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true })
  await village.route('**/*', r => r.request().url() === URL36 ? r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }) : r.abort())
  await village.addInitScript(([text, rec]) => { if (self === top && !sessionStorage.getItem('put')) { sessionStorage.setItem('put', '1'); localStorage.setItem('ef-alpha10-save', text); localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: rec, art: true, quality: 'MEDIUM' })) } }, [save.text, save.record])
  const p = await village.newPage()
  p.on('pageerror', e => errors.push(e.message.slice(0, 200)))
  await p.clock.setFixedTime(new Date(T0 + 1000))
  const count = () => p.evaluate(() => document.getElementById('play').contentWindow.document.getElementById('world').contentWindow.EF10World.items().length)
  for (const [i, when] of ['first', 'second'].entries()) {
    if (i) await p.reload({ waitUntil: 'commit' }); else await p.goto(URL36, { waitUntil: 'commit' })
    await p.waitForFunction(() => document.getElementById('splash').hidden, null, { timeout: 240000, polling: 20 })
    const at = await count()
    await p.waitForTimeout(6000)
    const later = await count()
    ok('saved village, ' + when + ' start: all ' + later + ' places stand when the loading screen leaves', later >= 8 && at === later, [at, later])
  }
  ok('nothing failed', errors.length === 0, errors)
  await browser.close()
  done()
})()
