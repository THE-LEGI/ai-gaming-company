// Test helper (not a suite): opens the built page in Chromium with a clock that the test moves.
'use strict'
const path = require('path'), { pathToFileURL } = require('url'), { chromium } = require('playwright')
const PAGE = pathToFileURL(path.join(__dirname, '..', 'EF-Alpha10G.html')).href
const START = Date.parse('2027-05-21T10:00:00Z')
async function open(o = {}) {
  const browser = o.browser || await chromium.launch(), context = o.context || await browser.newContext({ viewport: o.viewport || { width: 412, height: 915 } })
  const page = await context.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)) })
  let now = o.now || START
  await page.clock.setFixedTime(new Date(now))
  await page.goto(o.url || PAGE)
  const t = { browser, context, page, errors, get now() { return now } }
  // the game and its buildings are there
  t.ready = () => page.waitForFunction(() => { const w = document.getElementById('world'), l = document.getElementById('loading'), x = w && w.contentWindow && w.contentWindow.EF10World; return l.hidden && x && x.state().items > 0 }, null, { timeout: 90000 })
  t.pass = async (seconds, wait = 400) => { now += seconds * 1000; await page.clock.setFixedTime(new Date(now)); await page.waitForTimeout(wait) }
  t.world = f => page.evaluate(`(${f})(document.getElementById('world').contentWindow)`)
  t.saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('ef-alpha10-save') || 'null'))
  // press the last button of an open question, whatever it asks
  t.close = () => page.evaluate(() => { const d = document.getElementById('dialog'); if (!d.hidden) document.getElementById('dlgYes').hidden ? document.getElementById('dlgNo').click() : document.getElementById('dlgYes').click() })
  t.press = act => page.evaluate(a => { for (const d of document.querySelectorAll('#village details')) d.open = true; const b = document.querySelector('#village button[data-v="' + a + '"]'); if (b) b.click(); return !!b }, act)
  return t
}
module.exports = { open, PAGE, START }
