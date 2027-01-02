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
  // the button may stand in another area of the village than the shown one: look there too, like a player would
  // a part of the panel is built only once it is opened: open first, then press
  t.press = async act => { await page.evaluate(() => { for (const d of document.querySelectorAll('#village details')) d.open = true }); await page.waitForTimeout(120); return page.evaluate(a => {
    const find = () => { for (const d of document.querySelectorAll('#village details')) d.open = true; return document.querySelector('#village button[data-v="' + a + '"]') }
    let b = find()
    for (const tab of b ? [] : document.querySelectorAll('#vnav button')) { tab.click(); b = find(); if (b) break }
    if (b) b.click()
    return !!b
  }, act) }
  return t
}
// what a player would press next: the last button of an open question, a building that waits, the next step, the land for it, what the line under the goal asks
const step = () => {
  const $ = id => document.getElementById(id), v = $('village')
  if (!$('dialog').hidden) ($('dlgNo').hidden ? $('dlgYes') : $('dlgNo')).click()
  if (v.hidden) $('villageTab').click()
  const goal = $('objective').textContent, hint = $('hint').textContent, go = $('goalGo'), ask = go.hidden ? '' : go.dataset.act
  // first the button of the goal itself, as a player would; then what the areas still offer for it
  if (ask && ask[0] !== '@') go.click()
  const tabs = [...document.querySelectorAll('#vnav button')].map(b => b.dataset.tab), open = tab => { document.querySelector('#vnav button[data-tab="' + tab + '"]').click(); for (const d of v.querySelectorAll('details')) d.open = true }
  const btn = [], seen = []
  for (const tab of tabs) { open(tab); seen.push(v.textContent); for (const x of v.querySelectorAll('.vrow button[data-v]')) btn.push({ tab, act: x.dataset.v, row: x.closest('.vrow').textContent }) }
  const text = seen.join(' ')
  const has = a => btn.find(q => q.act === a), land = re => btn.find(q => /^(access|acquire|develop|well):/.test(q.act) && re.test(q.row))
  const word = goal.match(/Sägewerk|Holzbrücke|Steinbruch|Steinstraße|Eisenbergwerk/), type = { 'Sägewerk': 'sawmill', 'Holzbrücke': 'bridge_wood', 'Steinbruch': 'quarry', 'Steinstraße': 'road_stone', 'Eisenbergwerk': 'iron_mine' }[word && word[0]]
  let q = btn.find(q => q.act.startsWith('begin:')) || (type && has('build:' + type))
  if (!q && type === 'quarry' && !text.includes('Steinbruch ·')) q = land(/Stein|Tiefbruch/)
  const plot = hint.match(/Gebiet „([^“]+)“/); if (plot) q = btn.find(q => q.act.startsWith('claim:') && q.row.includes(plot[1])) || q
  if (!q && /Bestelle ihn/.test(hint)) q = !text.includes('Unterwegs') && has('import:stone')
  if (!q && /Steinvorkommen|erschlossenes Vorkommen/.test(hint + $('message').textContent)) q = land(/Stein|Tiefbruch/)
  if (q) { open(q.tab); const b = v.querySelector('button[data-v="' + q.act + '"]'); if (b) b.click() }
  open('home')
  return { goal, hint: hint.slice(0, 140), pressed: q ? q.act : ask && ask[0] !== '@' ? 'goal:' + ask : null }
}

module.exports = { open, step, PAGE, START }
