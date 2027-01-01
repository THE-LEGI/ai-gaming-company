// ALPHA 11D (K-131): a new game is prepared without freezing the screen. The country is worked out in a background worker; without one the
// page does it itself and gets the same result. node tests/start.browser.cjs
'use strict'
const { chromium } = require('playwright')
const { open } = require('./page.cjs')
const { ok, done } = require('./kit.cjs')
const LIMIT = 1500      // ms: the longest the screen may stand still at a start (measured before this version: 3300, desktop Chromium)
const record = (biome, seed) => ({ schema: 1, generator: 2, layout: 'alpha07/1', biome, seed })

async function start(browser, rec, worker) {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 } })
  await context.addInitScript(([r, w]) => {
    window.__long = []; new PerformanceObserver(l => { for (const e of l.getEntries()) __long.push(Math.round(e.duration)) }).observe({ type: 'longtask', buffered: true })
    if (!w) window.Worker = undefined
    if (self === top && r && !localStorage.getItem('ef-alpha10-landscape')) localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: r, art: true, quality: null }))
  }, [rec, worker])
  const t = await open({ browser, context })
  await t.ready()
  await t.pass(1)
  const got = await t.world(w => ({ long: Math.max(0, ...w.__long, ...w.parent.__long), by: w.EF10World.state().worked, items: w.EF10World.items().map(i => [i.key, i.type, i.at, i.variant || '']) }))
  const saved = await t.saved()
  return { t, context, got, places: saved && saved.g10.places, parcels: saved && JSON.stringify(JSON.parse(saved.economy.text || JSON.stringify(saved.economy)).state?.ext?.settlements?.region?.parcels ?? saved.economy) }
}

;(async () => {
  const browser = await chromium.launch()
  for (const [name, rec] of [['hand-made country', null], ['lowland 1', record('lowland', 1)]]) {
    const a = await start(browser, rec, true), b = await start(browser, rec, false)
    ok(name + ': the country is worked out in the background', a.got.by === 'worker' && b.got.by === 'page', [a.got.by, b.got.by])
    ok(name + ': the screen never stands still longer than ' + LIMIT + ' ms (' + a.got.long + ' ms; without the worker ' + b.got.long + ' ms)', a.got.long < LIMIT, a.got.long)
    ok(name + ': every building has its place', a.got.items.length > 3 && a.got.items.length === b.got.items.length, [a.got.items.length, b.got.items.length])
    ok(name + ': the same places as when the page works it out itself', JSON.stringify(a.got.items) === JSON.stringify(b.got.items) && JSON.stringify(a.places) === JSON.stringify(b.places), [a.got.items, b.got.items])
    ok(name + ': the same land', a.parcels === b.parcels)
    ok(name + ': no errors', a.t.errors.length === 0 && b.t.errors.length === 0, [a.t.errors, b.t.errors])
    await a.context.close(); await b.context.close()
  }
  await browser.close()
  done()
})()
