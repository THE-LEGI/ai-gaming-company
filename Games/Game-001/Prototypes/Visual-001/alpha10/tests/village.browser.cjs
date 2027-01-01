// ALPHA 12 I4: on the playable page every village building stands in its own drawing, or in the documented substitute.   Needs: python3 build.py
//   node tests/village.browser.cjs          SHOTS=dir keeps one picture per country
'use strict'
const { chromium } = require('playwright')
const { open } = require('./page.cjs')
const { ok, done } = require('./kit.cjs')
const V = require('../village10.js')
const record = (biome, seed) => ({ schema: 1, generator: 2, layout: 'alpha07/1', biome, seed })

;(async () => {
  const browser = await chromium.launch()
  for (const [name, rec] of [['hand-made country', null], ['alpine 1', record('alpine', 1)], ['arid 12', record('arid', 12)]]) {
    const context = await browser.newContext({ viewport: { width: 412, height: 915 } })
    await context.addInitScript(r => { if (self === top && r && !localStorage.getItem('ef-alpha10-landscape')) localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: r, art: true, quality: null })) }, rec)
    const t = await open({ browser, context }); await t.ready(); await t.close(); await t.pass(3, 1500)
    const got = await t.world(w => ({ items: w.EF10World.items().filter(i => i.view === 'works').map(i => [i.key, i.type, i.axis || '', i.occupied]), drawn: w.EF10World.state().drawn }))
    const by = new Map(got.drawn.map(d => [d[0], d])), village = got.items.filter(i => V.TYPES.includes(i[1]))
    const wrong = village.filter(i => { const d = by.get(i[0]); return !d || !(d[1] === 'vl_' + i[1] || V.SHORE.includes(i[1]) && i[2] === 'dry' && d[1] === 'ef10_shore') })
    ok(name + ': every village building has its drawing or its substitute (' + village.map(i => i[1] + (i[2] ? ' ' + i[2] : '')).join(', ') + ')', village.length > 2 && !wrong.length, wrong.map(i => [i, by.get(i[0])]))
    const hut = village.find(i => i[1] === 'fishing_hut')
    if (hut && hut[2] && hut[2] !== 'dry') ok(name + ': the hut on the shore faces its water', by.get(hut[0])[2] === hut[2], [hut, by.get(hut[0])])
    const houses = village.filter(i => /house|apartment/.test(i[1]))
    ok(name + ': a home is lit exactly when somebody lives there', houses.length > 0 && houses.every(i => by.get(i[0])[3] === i[3] && (i[3] === 0 || i[3] === 1)), houses.map(i => [i, by.get(i[0])]))
    // no house floats or sinks: the ground under each building of the village is level (the tolerance of the drawings, tools/village-art)
    const ground = await t.world(w => { const L = w.EF10World.land(); return w.EF10World.items().filter(i => i.view === 'works' && !i.axis && w.EF11Village.TYPES.includes(i.type)).map(i => {
      const r = w.EF10World.rect(i), e = 0.01, z = [[r[0] + e, r[1] + e], [r[2] - e, r[1] + e], [r[0] + e, r[3] - e], [r[2] - e, r[3] - e], [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]].map(p => L.height(p[0], p[1]))
      return [i.type, +(Math.max(...z) - Math.min(...z)).toFixed(2)] }) })
    ok(name + ': the ground under each village building is level', ground.length > 2 && ground.every(g => g[1] <= 0.15), ground)
    if (process.env.SHOTS) await t.page.screenshot({ path: process.env.SHOTS + '/village-' + name.replace(' ', '-') + '.png' })
    ok(name + ': no errors', !t.errors.length, t.errors.slice(0, 3))
    await context.close()
  }
  await browser.close()
  done()
})()
