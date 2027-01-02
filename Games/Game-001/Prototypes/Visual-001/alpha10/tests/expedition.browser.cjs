// ALPHA 12 I5: a player sends real residents out, closes the game, and reads what they found.   Needs: python3 build.py
//   node tests/expedition.browser.cjs          SHOTS=dir keeps pictures
'use strict'
const { chromium } = require('playwright')
const { open } = require('./page.cjs')
const { ok, done } = require('./kit.cjs')
const shot = (t, name) => process.env.SHOTS ? t.page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' }) : null

;(async () => {
  const browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 })
  let t = await open({ browser, context }); await t.ready(); await t.close(); await t.pass(3, 1200)
  const q = s => t.page.locator(s), click = s => t.page.evaluate(x => { const b = document.querySelector(x); if (b) b.click(); return !!b }, s)
  const panel = () => t.page.evaluate(() => document.getElementById('village').textContent)
  const tab = async id => { await click('#villageTab'); await click('#vnav button[data-tab="' + id + '"]'); await click('#village button[data-v="side:explore"]'); await t.page.waitForTimeout(200) }
  const press = async act => { const did = await click('#village button[data-v="' + act + '"]'); await t.page.waitForTimeout(250); return did }
  const acts = prefix => t.page.evaluate(p => [...document.querySelectorAll('#village button[data-v^="' + p + '"]')].map(b => b.dataset.v), prefix)
  const wide = () => t.page.evaluate(() => { const v = document.getElementById('village'); return Math.max(document.documentElement.scrollWidth - innerWidth, v.scrollWidth - v.clientWidth) })
  const trips = async () => { const s = await t.saved(); return s && s.g10.expeditions }
  // for a moment after a window was closed the game takes no tap (the finger may still be on it)
  const closed = async () => { await t.close(); await t.page.waitForTimeout(900) }

  await tab('land')
  await t.page.waitForSelector('#village button[data-v^="ex:pick:"]', { timeout: 90000 }).catch(() => {})
  const picks = await acts('ex:pick:')
  ok('"Land" offers places to explore', picks.length >= 3, [picks, await panel()])
  ok('a place says where it lies and how far it is', /(Wiese|Wald|Hügel|Gebirge|Trockenland|Gewässer), (rechts|links|oben|unten)/.test(await panel()) && /Wegst/.test(await panel()), await panel())
  const first = () => t.page.evaluate(() => { const v = document.getElementById('village'), b = v.querySelector('button[data-v^="ex:pick:"]'); return b && b.getBoundingClientRect().bottom <= innerHeight })
  ok('the first place is in sight without scrolling', await first() === true)
  await shot(t, 'places')

  await press(picks[0])
  const people = await acts('ex:who:')
  ok('the residents of the village can be chosen by name', people.length >= 2, people)
  await press(people[0]); await press(people[1])
  ok('the journey says how long it takes', /Hin und zurück etwa/.test(await panel()), await panel())
  await press('ex:food')          // without provisions: they gather on the way
  ok('nothing is wider than a small phone', await wide() <= 0, await wide())
  await shot(t, 'party')
  const camera = () => t.world(w => { const c = w.EFWorldPage.cam.get(); return [Math.round(c.tx), Math.round(c.ty)] })
  const before = await camera()
  await press(picks[picks.length - 1].replace('ex:pick:', 'ex:show:')); await t.page.waitForTimeout(1500)
  ok('"Zeigen" moves the picture to the place', String(await camera()) !== String(before), [before, await camera()])
  await press('ex:go')
  ok('the party is on its way', /Unterwegs/.test(await panel()) && (await acts('ex:recall:')).length === 1, await panel())
  await t.pass(1, 600)
  const sent = await trips()
  ok('the journey is in the one save', sent && sent.map.expeditions.length === 1 && sent.map.expeditions[0].party.length === 2, sent && sent.map.expeditions)
  await shot(t, 'away')

  // ---- close the game on the way and open it again
  await t.page.close()
  t = await open({ browser, context, now: t.now + 60000 }); await t.ready(); await closed()
  await tab('land')
  ok('after starting again they are still out', (await acts('ex:recall:')).length === 1 && /auf dem Hinweg/.test(await panel()), await panel())

  // ---- a long way off: the summary tells of the return, the village lists it once
  await t.pass(6 * 3600, 2500)
  const summary = await t.page.evaluate(() => document.getElementById('dialog').hidden ? '' : document.getElementById('dialog').textContent)
  ok('the summary after time away tells that a party is back', /Gruppe ist zurück/.test(summary), summary)
  await closed()
  await tab('home')
  const news = await acts('ex:seen:')
  ok('"Dorf" shows the news', news.length === 1 && /Neuigkeiten/.test(await panel()), await panel())
  await shot(t, 'news')
  await press(news[0])
  ok('read news are gone', (await acts('ex:seen:')).length === 0)
  await tab('land')
  ok('the report names who went and what came of it', /Berichte/.test(await panel()) && /Gebiet erschlossen|sicher umgekehrt/.test(await panel()), await panel())
  ok('nobody is on the way any more', (await acts('ex:recall:')).length === 0)
  await shot(t, 'report')
  ok('no errors', t.errors.length === 0, t.errors)
  await browser.close()
  done()
})()
