// ALPHA 11D.1: the areas of the village, one goal with its button, causes and solutions, unchanged parts stay.   Needs: python3 build.py
//   node tests/usability.browser.cjs          SHOTS=dir keeps one picture per screen size
'use strict'
const { chromium } = require('playwright')
const { open } = require('./page.cjs')
const { ok, done } = require('./kit.cjs')

const ui = t => t.page.evaluate(() => {
  const $ = id => document.getElementById(id), shown = e => !!e && !!e.offsetParent && getComputedStyle(e).visibility !== 'hidden'
  const tabs = [...document.querySelectorAll('#vnav button')].filter(shown), go = $('goalGo'), v = $('village'), quiet = tabs.filter(b => b.classList.contains('quiet')).map(b => b.textContent.trim())
  return { quiet, tabs: tabs.map(b => b.textContent.trim()), on: tabs.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.textContent.trim()), nav: shown($('nav')), materials: shown($('materials')) ? $('materials').textContent : '',
    go: shown(go) ? { label: go.textContent.trim(), h: go.getBoundingClientRect().height } : null, goal: $('objective').textContent, hint: $('hint').textContent, titles: [...v.querySelectorAll('h2')].map(h => h.textContent),
    acts: [...v.querySelectorAll('button[data-v]')].map(b => b.dataset.v), stage: $('stage').getBoundingClientRect().height, panel: v.getBoundingClientRect().height, H: innerHeight,
    cut: $('hint').scrollHeight - $('hint').clientHeight, over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#village button, #vnav button, #goalGo')].filter(b => shown(b) && b.getBoundingClientRect().height < 43.5).map(b => b.textContent) }
})
const tab = async (t, name) => { await t.page.locator('#vnav button', { hasText: name }).click(); await t.page.waitForTimeout(400) }
const save = async t => { await t.page.evaluate(() => dispatchEvent(new Event('pagehide'))); return t.saved() }
const projects = async t => Object.values((await save(t)).economy.state.projects)
const go = async t => { await t.page.locator('#goalGo').click(); await t.page.waitForTimeout(900) }

;(async () => {
  const browser = await chromium.launch()
  for (const [w, h] of [[320, 568], [360, 740], [412, 915]]) {
    const name = w + 'x' + h, t = await open({ browser, viewport: { width: w, height: h } })
    await t.ready(); await t.close(); await t.pass(2, 900)
    let s = await ui(t)
    ok(name + ': five areas from the start, the village open', JSON.stringify(s.tabs) === '["Dorf","Bauen","Betriebe","Land","Handel"]' && JSON.stringify(s.on) === '["Dorf"]', [s.tabs, s.on])
    ok(name + ': land and trade stand back until they matter', JSON.stringify(s.quiet) === '["Land","Handel"]', s.quiet)
    ok(name + ': no second bar below, the materials stand above', !s.nav && /Rundholz/.test(s.materials) && /Bauholz/.test(s.materials), [s.nav, s.materials])
    ok(name + ': one goal with its button', /Sägewerk/.test(s.goal) && s.go && s.go.label === 'Bauen', [s.goal, s.go])
    ok(name + ': the sentence of the goal is whole', s.cut <= 1, [s.cut, s.hint])
    ok(name + ': the goal is said once', !s.titles.some(x => /Nächster Schritt/.test(x)), s.titles)
    ok(name + ': residents are closed until asked for', !s.acts.some(a => /^(house|person):/.test(a)), s.acts)
    ok(name + ': the picture is large', s.stage >= (h < 640 ? 170 : 0.4 * h) && s.panel <= 276, [s.stage, s.panel, h])
    ok(name + ': fits, buttons large enough', s.over <= 0 && !s.small.length, [s.over, s.small])
    if (process.env.SHOTS) await t.page.screenshot({ path: process.env.SHOTS + '/usability-' + name + '.png' })

    await tab(t, 'Land'); s = await ui(t)
    ok(name + ': an area that does not matter yet says when it will', /nach dem Sägewerk/.test(await t.page.evaluate(() => document.getElementById('village').textContent)), s.titles)
    await tab(t, 'Bauen'); s = await ui(t)
    ok(name + ': an area shows only what belongs to it', s.acts.some(a => a === 'build:sawmill') && !s.acts.some(a => /^(off|on|house|claim|import):/.test(a)), s.acts)
    // a part that did not change stays the same element
    await t.page.evaluate(() => { document.querySelector('#village .card').efMark = 1 })
    await t.pass(2, 900); await t.pass(2, 900)
    ok(name + ': an unchanged part is not built again', await t.page.evaluate(() => document.querySelector('#village .card').efMark === 1))

    // the button of the goal does the next thing itself
    await go(t); await t.pass(1, 900)
    const p = await projects(t)
    ok(name + ': the button of the goal begins the sawmill', p.some(q => q.type === 'sawmill' && q.status === 'active'), p.map(q => [q.type, q.status]))
    ok(name + ': no errors', !t.errors.length, t.errors.slice(0, 3))
    await t.context.close()
  }

  // ---- why something stands still, and the button that gets it going
  {
    const t = await open({ browser }); await t.ready(); await t.close(); await t.pass(2, 900)
    await tab(t, 'Betriebe')
    const forest = (await ui(t)).acts.find(a => /^off:/.test(a) && /forest/i.test(a))
    await t.press(forest); await t.pass(1, 600)
    await tab(t, 'Dorf'); await go(t)                         // plan the sawmill: no logs, and nobody cuts any
    let s = await ui(t)
    for (let i = 0; i < 20 && !/ausgeschaltet/.test(s.hint); i++) { await t.pass(20, 600); s = await ui(t) }
    ok('the cause is said whole, not cut off', s.cut <= 1, [s.cut, s.hint])
    ok('a works that is switched off is named as the cause', /Forstbetrieb/.test(s.hint) && /ausgeschaltet/.test(s.hint) && s.go && s.go.label === 'Einschalten', [s.goal, s.hint, s.go])
    await go(t); await t.pass(1, 900)
    s = await ui(t)
    ok('its button switches it on', !/ausgeschaltet/.test(s.hint), [s.goal, s.hint])
    await tab(t, 'Bauen'); await t.press((await ui(t)).acts.find(a => a.startsWith('pause:'))); await t.pass(1, 900)
    s = await ui(t)
    ok('a paused building site says so and offers to go on', /angehalten/.test(s.hint) && s.go && s.go.label === 'Weiterbauen', [s.goal, s.hint, s.go])
    await go(t); await t.pass(1, 900)
    ok('and goes on', (await projects(t)).some(q => q.type === 'sawmill' && q.status === 'active'))

    // ---- land and trade matter after the first finished step
    let sawmill = false
    for (let i = 0; i < 40 && !sawmill; i++) { await t.pass(120, 700); await t.close(); sawmill = (await projects(t)).some(q => q.type === 'sawmill' && q.status === 'done') }
    await t.pass(2, 900); s = await ui(t)
    ok('after the sawmill no area stands back', sawmill && s.tabs.length === 5 && !s.quiet.length, [sawmill, s.tabs, s.quiet])
    await tab(t, 'Handel'); s = await ui(t)
    ok('trade stands in its own area', s.acts.some(a => a.startsWith('import:')) && !s.acts.some(a => /^(build|off):/.test(a)), s.acts)
    // a finger on the panel holds it still
    await t.page.evaluate(() => { const v = document.getElementById('village'); v.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); v.querySelector('.card').efMark = 2 })
    await t.pass(600, 900)
    ok('nothing is replaced while a finger is down', await t.page.evaluate(() => document.querySelector('#village .card').efMark === 2))
    await t.page.evaluate(() => dispatchEvent(new PointerEvent('pointerup')))
    ok('no errors on the way', !t.errors.length, t.errors.slice(0, 3))
    await t.context.close()
  }

  // ---- with fingers, as on the phone: a tap on a house opens its household, one tap acts once, a swipe presses nothing
  {
    const context = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true })
    const t = await open({ browser, context }); await t.ready(); await t.close(); await t.pass(2, 900)
    const tapOn = async sel => { const b = await t.page.locator(sel).first().boundingBox(); await t.page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await t.page.waitForTimeout(700) }
    // the key of the first household's house, then closed again
    await t.press('house:h1'); await t.pass(1, 600)
    const key = (await ui(t)).acts.find(a => a.startsWith('show:')).slice(5)
    await t.press('house:h1'); await t.pass(1, 600)
    await tapOn('#vnav button[data-tab="build"]')
    await t.world(`w=>w.EF10World.goto(${JSON.stringify(key)})`); await t.pass(1, 1800)
    const at = await t.world(`w=>{const cv=w.document.querySelector('canvas'),p=w.EF10World.screenOf(${JSON.stringify(key)}),r=cv.getBoundingClientRect();return [r.left+p[0]*r.width/cv.width,r.top+p[1]*r.height/cv.height]}`)
    const frame = await t.page.locator('#world').boundingBox()
    await t.page.touchscreen.tap(frame.x + at[0], frame.y + at[1]); await t.pass(1, 900)
    let s = await ui(t)
    ok('a tap on a house in the picture opens its household', JSON.stringify(s.on) === '["Dorf"]' && s.acts.some(a => a.startsWith('person:')) && s.acts.includes('show:' + key), [key, s.on, s.acts])
    await tapOn('#village button[data-v="house:h1"]')
    s = await ui(t)
    ok('one tap on a button acts once', !s.acts.some(a => a.startsWith('person:')), s.acts)
    // a swipe that starts on a button moves the list and builds nothing
    await tapOn('#vnav button[data-tab="build"]')
    const b = await t.page.locator('#village button[data-v^="build:"]').first().boundingBox(), touch = await t.context.newCDPSession(t.page)
    const x = b.x + b.width / 2, y = b.y + b.height / 2
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let i = 1; i <= 8; i++) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 12 * i }] })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await t.pass(1, 900)
    ok('a swipe over a button presses nothing', !(await projects(t)).some(q => q.status !== 'done'), (await projects(t)).map(q => [q.type, q.status]))
    await tapOn('#goalGo'); await t.pass(1, 900)
    const sites = (await projects(t)).filter(q => q.type === 'sawmill')
    ok('one tap on the goal button begins one sawmill', sites.length === 1 && sites[0].status === 'active', sites.map(q => q.status))
    ok('no errors with fingers', !t.errors.length, t.errors.slice(0, 3))
    await context.close()
  }

  // ---- a game saved by the Android trial's version (10G.1) is taken over whole
  {
    const save10g1 = require('./fixtures/save10g1.json')
    const context = await browser.newContext({ viewport: { width: 412, height: 915 } })
    await context.addInitScript(x => { if (!sessionStorage.getItem('put')) { sessionStorage.setItem('put', '1'); localStorage.setItem('ef-alpha10-save', x) } }, JSON.stringify(save10g1.save))
    const t = await open({ browser, context, now: save10g1.now + 1000 }); await t.ready(); await t.close(); await t.pass(2, 900)
    const was = save10g1.save, is = await save(t)
    const sites = x => Object.values(x.economy.state.projects).map(q => q.type + ':' + q.status).sort()
    ok('10G.1 save: same buildings', JSON.stringify(sites(is)) === JSON.stringify(sites(was)), [sites(was), sites(is)])
    ok('10G.1 save: money not lost', is.money >= was.money, [was.money, is.money])
    // after the works is open: in the village the goal's button leads to where it is done, and the areas are the same five
    await t.page.locator('#villageTab').click(); await t.page.waitForTimeout(700); await t.close()
    const s = await ui(t)
    ok('10G.1 save: after the works, the bar below and the five areas are there', s.nav && s.tabs.length === 5, [s.nav, s.tabs])
    ok('10G.1 save: in the village the goal has its button', !!s.go, [s.goal, s.go])
    await go(t)
    const there = await t.page.evaluate(() => ({ village: !document.getElementById('village').hidden, button: !document.getElementById('goalGo').hidden }))
    ok('10G.1 save: the button leads to where it is done', !there.village && !there.button, there)
    ok('10G.1 save: no errors', !t.errors.length, t.errors.slice(0, 3))
    await context.close()
  }
  await browser.close()
  done()
})()
