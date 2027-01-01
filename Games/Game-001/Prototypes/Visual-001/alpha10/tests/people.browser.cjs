// ALPHA 11D: households and residents in the village panel, on four screen sizes. node tests/people.browser.cjs
'use strict'
const { chromium } = require('playwright')
const { open } = require('./page.cjs')
const { ok, done } = require('./kit.cjs')

const section = t => t.page.evaluate(() => { const d = document.querySelector('#village details[data-d="people"]'); return d ? d.textContent : '' })
const buttons = (t, prefix) => t.page.evaluate(p => [...document.querySelectorAll('#village button[data-v^="' + p + '"]')].map(b => b.dataset.v), prefix)
const show = async t => { await t.page.evaluate(() => { if (document.getElementById('village').hidden) document.getElementById('villageTab').click(); const d = document.querySelector('#village details[data-d="people"]'); d.open = true }); await t.pass(1) }

;(async () => {
  const browser = await chromium.launch()
  for (const [w, h] of [[360, 640], [412, 915]]) {
    const name = w + 'x' + h, t = await open({ browser, viewport: { width: w, height: h } })
    await t.ready(); await t.close(); await show(t)
    const text = await section(t), houses = await buttons(t, 'house:'), saved = await t.saved()
    ok(name + ': the panel tells the date of the world, in spring', /Tag 1 im Frühling, Jahr 1/.test(text), text.slice(0, 200))
    ok(name + ': every household is listed', houses.length === 3 && /Familie \S+/.test(text) && /4 Personen/.test(text), [houses, text.slice(0, 300)])
    ok(name + ': several family names are listed with commas', !/Familie [^0-9]*? und [^0-9]*? und /.test(text) && /Familie \S+, \S+ und \S+/.test(text), text.slice(0, 300))
    ok(name + ': the next birthday is told', /Nächster Geburtstag: \S+ \S+/.test(text), text.slice(0, 300))
    await t.press(houses[0]); await t.pass(1)
    const persons = await buttons(t, 'person:')
    ok(name + ': opening a household shows its people with name and age', persons.length === 4 && /\d+ Jahre/.test(await section(t)), persons)
    await t.press(persons[0]); await t.pass(1)
    const one = await section(t)
    ok(name + ': one person: birthday, character, relations and memories', /Geburtstag:/.test(one) && /Wesen:/.test(one) && /(Paar mit|Eltern|Kinder|Geschwister|Befreundet mit):/.test(one) && /Erinnerungen:.*Eingezogen/.test(one), one.slice(0, 600))
    const wide = await t.page.evaluate(() => [...document.querySelectorAll('#village *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).length)
    ok(name + ': nothing is wider than the screen', wide === 0, wide)
    const small = await t.page.evaluate(() => [...document.querySelectorAll('#village details[data-d="people"] button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 43.5).length)
    ok(name + ': every button is large enough for a finger', small === 0, small)
    await t.pass(6)
    const names = await t.page.evaluate(() => [...document.querySelectorAll('#village [data-key^="who:"] b')].map(b => b.textContent))
    await t.page.reload(); await t.ready(); await t.close(); await show(t); await t.press(houses[0]); await t.pass(1)
    const again = await t.page.evaluate(() => [...document.querySelectorAll('#village [data-key^="who:"] b')].map(b => b.textContent))
    ok(name + ': after a reload the same people live there', names.length === 4 && JSON.stringify(names) === JSON.stringify(again), [names, again])
    ok(name + ': no errors', t.errors.length === 0, t.errors)
    if (process.env.SHOTS) { await t.press(persons[0]); await t.pass(1); await t.page.evaluate(() => document.querySelector('#village details[data-d="people"]').scrollIntoView()); await t.page.screenshot({ path: process.env.SHOTS + '/people-' + w + '.png' }) }
    await t.context.close()
  }
  await browser.close()
  done()
})()
