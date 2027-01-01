// ALPHA 11D: the daylight of the picture follows the world clock (GD-016); a light chosen by hand stays. node tests/daylight.browser.cjs
'use strict'
const { chromium } = require('playwright')
const { open } = require('./page.cjs')
const { ok, done } = require('./kit.cjs')
const HALF = 185 * 30, DAY = 185 * 60      // seconds

const sky = t => t.world(w => { const e = w.EFWorldPage.env, c = e.localCivilTime; return { h: c.h, m: c.m, d: c.d, light: e.daylight } })
const ui = t => t.page.evaluate(() => ({ text: document.getElementById('themeText').textContent, pressed: ['auto', 'day', 'night'].find(k => document.getElementById('theme-' + k).getAttribute('aria-pressed') === 'true') }))
const later = async (t, s) => { await t.pass(s, 1500); await t.close(); await t.pass(1, 1500) }
const near = (a, b) => Math.abs((a - b + 36) % 24 - 12) < 0.5
const choose = async (t, k) => { await t.page.evaluate(k => document.getElementById('theme-' + k).click(), k); await t.pass(1, 1200) }

;(async () => {
  const browser = await chromium.launch(), t = await open({ browser })
  await t.ready(); await t.close(); await t.pass(2, 1500)
  let a = await sky(t)
  ok('a new world begins on a spring morning (10 o\'clock, 1 April)', near(a.h, 10) && a.m === 4 && a.d === 1 && a.light > 0.5, a)
  await later(t, HALF); a = await sky(t)
  ok('half a game day later (92.5 minutes) it is evening and dark', near(a.h, 22) && a.light < 0.45 && (await ui(t)).text === 'Jetzt: Nacht', [a, await ui(t)])
  await later(t, HALF); a = await sky(t)
  ok('after one game day (185 minutes) it is morning again', near(a.h, 10) && a.light > 0.5 && (await ui(t)).text === 'Jetzt: Tag', [a, await ui(t)])
  await choose(t, 'night'); await later(t, DAY / 4); a = await sky(t)
  ok('night chosen by hand stays night', near(a.h, 22.2) && (await ui(t)).pressed === 'night' && (await ui(t)).text === 'Jetzt: Nacht', [a, await ui(t)])
  await t.page.reload(); await t.ready(); await t.close(); await t.pass(2, 1500); a = await sky(t)
  ok('also after a reload', near(a.h, 22.2) && (await ui(t)).pressed === 'night', a)
  await choose(t, 'day'); a = await sky(t)
  ok('day chosen by hand is day', near(a.h, 11) && (await ui(t)).text === 'Jetzt: Tag', a)
  await later(t, 15 * 86400); await choose(t, 'auto'); a = await sky(t)
  ok('half a game year later the sun stands as in autumn', a.m >= 9 && a.m <= 10, a)
  ok('no errors', t.errors.length === 0, t.errors)
  await browser.close()
  done()
})()
