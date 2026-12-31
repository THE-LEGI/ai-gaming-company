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
// what a player would press next: the last button of an open question, a building that waits, the next step, the land for it, what the line under the goal asks
const step = () => {
  const $ = id => document.getElementById(id), v = $('village')
  if (!$('dialog').hidden) ($('dlgNo').hidden ? $('dlgYes') : $('dlgNo')).click()
  if (v.hidden) $('villageTab').click()
  for (const d of v.querySelectorAll('details')) d.open = true
  const goal = $('objective').textContent, hint = $('hint').textContent, btn = [...v.querySelectorAll('button[data-v]')].map(x => ({ x, act: x.dataset.v }))
  const has = a => btn.find(q => q.act === a), row = q => q.x.closest('.vrow').textContent, land = re => btn.find(q => /^(access|acquire|develop|well):/.test(q.act) && re.test(row(q)))
  const word = goal.match(/Sägewerk|Holzbrücke|Steinbruch|Steinstraße|Eisenbergwerk/), type = { 'Sägewerk': 'sawmill', 'Holzbrücke': 'bridge_wood', 'Steinbruch': 'quarry', 'Steinstraße': 'road_stone', 'Eisenbergwerk': 'iron_mine' }[word && word[0]]
  let q = btn.find(q => q.act.startsWith('begin:')) || (type && has('build:' + type))
  if (!q && type === 'quarry' && !v.textContent.includes('Steinbruch ·')) q = land(/Stein|Tiefbruch/)
  const plot = hint.match(/Gebiet „([^“]+)“/); if (plot) q = btn.find(q => q.act.startsWith('claim:') && row(q).includes(plot[1]))
  if (!q && /unter „Handel“/.test(hint)) q = !v.textContent.includes('Unterwegs') && has('import:stone')
  if (!q && /Steinvorkommen|erschlossenes Vorkommen/.test(hint + $('message').textContent)) q = land(/Stein|Tiefbruch/)
  if (q) q.x.click()
  return { goal, hint: hint.slice(0, 140), pressed: q ? q.act : null }
}

module.exports = { open, step, PAGE, START }
