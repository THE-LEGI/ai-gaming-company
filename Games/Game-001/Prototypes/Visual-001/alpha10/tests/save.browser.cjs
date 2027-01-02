// Alpha 10G, the built page: building, time away, reopening, an older game, another world. node tests/save.browser.cjs
'use strict'
const path = require('path'), { pathToFileURL } = require('url')
const { open } = require('./page.cjs'), { ok, done } = require('./kit.cjs')
const state = t => t.saved().then(j => j && JSON.stringify(j.economy.state).replace(/"revision":\d+/g, ''))
;(async () => {
  let t = await open()
  await t.ready()
  const first = await t.world(w => w.EF10World.state())
  ok('a new game shows the village with buildings in the picture', first.items >= 5 && first.objects.includes('ei_forestry'), first)
  ok('the old works stands still: no lift, no trucks, no ore', await t.world(w => { const o = w.EFWorldPage.S.opt; return o.stop && !o.trucks && !o.ore }))
  ok('no ore, steel or steady income is shown before the old works is open', await t.page.evaluate(() => getComputedStyle(document.getElementById('rate')).visibility === 'hidden'))
  await t.page.waitForTimeout(700)
  ok('the sawmill is offered', await t.press('build:sawmill'))
  await t.page.waitForTimeout(700)
  const site = await t.world(w => w.EF10World.state())
  ok('a building site stands in the picture at once', site.objects.includes('ef10_site'), site.objects)
  await t.pass(3600, 1500); await t.close()
  const built = await t.world(w => w.EF10World.state())
  ok('after an hour away the sawmill stands', built.objects.includes('ei_sawmill'), built.objects)
  await t.pass(6, 6500)          // the page saves every five seconds
  const before = await t.saved(), places = JSON.stringify(before.g10.places)
  await t.page.reload(); await t.ready(); await t.page.waitForTimeout(1500)
  const after = await t.saved()
  ok('reopened at the same moment: the same economy, nothing booked twice', after.economy.state.t === before.economy.state.t && after.money === before.money, [before.economy.state.t, after.economy.state.t, before.money, after.money])
  ok('the buildings stand where they stood', JSON.stringify(after.g10.places) === places)
  const t1 = after.economy.state.t
  await t.pass(1800, 1500); await t.close(); await t.pass(6, 6500)
  const later = await t.saved()
  ok('half an hour away counts once', later.economy.state.t - t1 >= 1800 && later.economy.state.t - t1 <= 1830, later.economy.state.t - t1)
  // the clock turned back gives nothing
  const held = later.economy.state.t
  await t.pass(-7200, 1500); await t.pass(6, 6500)
  ok('a clock turned back gives nothing', (await t.saved()).economy.state.t - held <= 30)
  ok('no errors in the page', !t.errors.length, t.errors.slice(0, 3))
  await t.context.close()

  // a game of Alpha 09A in the same browser is taken along; its own save is only read
  const old = pathToFileURL(path.join(__dirname, '..', '..', 'alpha09', 'EF-Alpha09.html')).href
  const o = await open({ url: old, browser: t.browser })
  await o.page.waitForTimeout(4000)
  await o.close()
  for (let i = 0; i < 30; i++) { await o.pass(1, 60) }
  await o.pass(6, 6500)
  await o.page.close()           // it would keep saving beside the new page
  const z = await open({ url: old, browser: t.browser, context: o.context, now: o.now + 500 })
  await z.page.waitForTimeout(1500); await z.page.close()
  // what lies there before any script of the new page has run
  await o.context.addInitScript(() => { if (window === top && !sessionStorage.getItem('was')) sessionStorage.setItem('was', localStorage.getItem('ef-alpha-save')) })
  const n = await open({ browser: t.browser, context: o.context, now: o.now + 1000 })
  await n.ready(); await n.page.waitForTimeout(1500)
  await n.pass(6, 6500)
  const oldSave = await n.page.evaluate(() => sessionStorage.getItem('was'))
  ok('the older version wrote its save', !!oldSave && oldSave !== 'null')
  const was = JSON.parse(oldSave), is = await n.saved()
  ok('the older game is here: money, steel, machines, research', is && is.money >= was.money && JSON.stringify(is.machines) === JSON.stringify(was.machines) && JSON.stringify(is.research) === JSON.stringify(was.research), is && [was.money, is.money])
  ok('the older save is not written over', await n.page.evaluate(() => localStorage.getItem('ef-alpha-save')) === oldSave)
  const world = await n.world(w => ({ items: w.EF10World.state(), locked: w.EFWorldPage.S.opt.stop }))
  ok('the old works runs on and forestry, sawmill and quarry stand beside it', !world.locked && ['ei_forestry', 'ei_sawmill', 'ei_quarry'].every(k => world.items.objects.includes(k)), world)
  ok('no errors in the page', !n.errors.length, n.errors.slice(0, 3))

  // a damaged village part is kept and not written over. It is damaged as the new page starts, before any of its scripts runs:
  // damaged from a page in between, a late last save of the page just closed could make it whole again (seen once)
  await n.page.close()
  await o.context.addInitScript(() => {
    if (window !== top || sessionStorage.getItem('damaged')) return
    const j = JSON.parse(localStorage.getItem('ef-alpha10-save')); j.economy.sum = 'x'
    localStorage.setItem('ef-alpha10-save', JSON.stringify(j)); localStorage.removeItem('ef-alpha10-backup')
    sessionStorage.setItem('damaged', localStorage.getItem('ef-alpha10-save'))
  })
  const d = await open({ browser: t.browser, context: o.context, now: n.now + 1000 })
  const damaged = await d.page.evaluate(() => sessionStorage.getItem('damaged'))
  await d.page.waitForTimeout(6000)
  const said = await d.page.evaluate(() => document.getElementById('dialog').hidden ? '' : document.getElementById('dlgTitle').textContent)
  ok('a village part that cannot be read is told', /nicht lesbar/.test(said), said)
  await d.pass(10, 6500)
  const kept = await d.saved()
  ok('its text is still there', kept && (kept.economy || {}).sum === 'x', kept && Object.keys(kept), damaged.length)
  await t.browser.close()
  done()
})().catch(e => { console.log(e); process.exit(1) })
