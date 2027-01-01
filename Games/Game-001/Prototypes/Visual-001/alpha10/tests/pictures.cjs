// ALPHA 10G: review screenshots of the built page (one small letter in a corner, nothing else added) and a short recording of play.
//   node tests/pictures.cjs <folder>
'use strict'
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { open, step, START } = require('./page.cjs')
const OUT = process.argv[2]; if (!OUT) { console.log('usage: node tests/pictures.cjs <folder>'); process.exit(1) }
const record = b => ({ schema: 1, generator: 2, layout: 'alpha07/1', biome: b, seed: { alpine: 6, lowland: 2, arid: 5 }[b] })
const dismiss = async t => { for (let i = 0; i < 6; i++) { if (await t.page.evaluate(() => document.getElementById('dialog').hidden)) return; await t.page.waitForTimeout(650)
  await t.page.evaluate(() => (document.getElementById('dlgNo').hidden ? document.getElementById('dlgYes') : document.getElementById('dlgNo')).click()) } }
async function start(browser, o = {}) {
  const context = await browser.newContext({ viewport: o.viewport || { width: 412, height: 915 }, deviceScaleFactor: o.scale || 2, recordVideo: o.video ? { dir: o.video, size: { width: 412, height: 915 } } : undefined })
  if (o.biome) await context.addInitScript(r => { if (!localStorage.getItem('ef-alpha10-landscape')) localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: r, art: true, quality: null })) }, record(o.biome))
  if (o.data) await context.addInitScript(d => { if (!sessionStorage.x) { sessionStorage.x = 1; for (const k in d) localStorage.setItem(k, d[k]) } }, o.data)
  const t = await open({ browser, context, now: o.now }); await t.ready(); await t.pass(1, 2500); await dismiss(t); return t
}
const home = async t => { await t.world(`w=>w.document.getElementById('zHome').click()`); await t.pass(1, 2000); await dismiss(t) }
const look = async (t, key, z) => { await t.world(`w=>{const E=w.EFWorldPage,p=w.EF10World.screenOf(${JSON.stringify(key)})||E.R.focusOf(${JSON.stringify(key)}).b,c=E.cam.get();E.cam.place(w.EF10World.screenOf(${JSON.stringify(key)})?[(p[0]-c.tx)/c.z,(p[1]-c.ty)/c.z]:p,${z})}`); await t.pass(1, 3000); await dismiss(t) }
let letter = 0
const shot = async t => { const l = String.fromCharCode(97 + letter++); await dismiss(t)
  await t.page.evaluate(l => { let d = document.getElementById('letter'); if (!d) { d = document.createElement('div'); d.id = 'letter'; d.style.cssText = 'position:fixed;left:6px;top:58px;z-index:99;font:700 15px sans-serif;color:#fff;text-shadow:0 0 3px #000'; document.body.appendChild(d) } d.textContent = l }, l)
  await t.page.screenshot({ path: path.join(OUT, l + '.png') }) }
const play = async (t, rounds, stop) => { for (let i = 0; i < rounds; i++) { if (stop && await stop()) return; await t.page.evaluate(step); await t.pass(300, 500) } }

;(async () => {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch(), video = path.join(OUT, 'video')
  // the recording: a new game, building, waiting, looking closer
  let t = await start(browser, { video, scale: 1 })
  await t.page.waitForTimeout(1500)
  await play(t, 6); await look(t, 'forestry', 1.6); await t.page.waitForTimeout(1500); await home(t); await play(t, 8)
  for (let i = 0; i < 3; i++) { await t.world(`w=>w.document.getElementById('zMinus').click()`); await t.page.waitForTimeout(500) }
  await home(t); await play(t, 14); await look(t, 'furnace', 2); await t.page.waitForTimeout(3000)
  const data = await t.page.evaluate(() => Object.assign({}, localStorage)), at = t.now
  const v = t.page.video(); await t.context.close(); fs.renameSync(await v.path(), path.join(OUT, 'play.webm')); fs.rmSync(video, { recursive: true, force: true })
  // a b c: a new game, far, the sawmill being built and finished
  t = await start(browser); await home(t); await shot(t)
  await t.page.evaluate(step); await t.pass(5, 2500); await look(t, 'forestry', 1.6); await shot(t)
  await play(t, 3); await home(t); await shot(t); await t.context.close()
  // d e f: the works open, its inside, at night
  t = await start(browser, { data, now: at }); await home(t); await shot(t); await look(t, 'furnace', 2.1); await shot(t); await t.context.close()
  t = await start(browser, { data, now: Date.parse('2027-05-21T23:30:00Z') + 0 }); await home(t); await shot(t); await t.context.close()
  // g h i: the three biomes
  for (const biome of ['alpine', 'lowland', 'arid']) { t = await start(browser, { biome }); await home(t); await shot(t); await t.context.close() }
  // j: the quarry up close; k: a village house with its door beside people; l: a small phone
  t = await start(browser, { biome: 'arid' }); const q = await t.world(`w=>(w.EF10World.items().find(i=>i.type==='quarry'&&i.view==='works')||{}).key`); if (q) { await look(t, q, 1.9); await shot(t) } await t.context.close()
  t = await start(browser); const h = await t.world(`w=>(w.EF10World.items().find(i=>i.type==='timber_house')||{}).key`); await look(t, h, 2.6); await shot(t); await t.context.close()
  t = await start(browser, { viewport: { width: 320, height: 568 } }); await home(t); await shot(t); await t.context.close()
  // m: night over a new game: the locked steelworks stands dark
  t = await start(browser, { now: Date.parse('2027-05-21T23:30:00Z') }); await home(t); await shot(t); await t.context.close()
  await browser.close()
  console.log('pictures ' + letter + ', played at ' + new Date(at).toISOString())
})()
