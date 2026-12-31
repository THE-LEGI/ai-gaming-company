// ALPHA 10G: a new game is played on the built page with its own buttons, from the first building to the first steel, then purchases, research,
// contracts and achievements. Time moves by the test's clock. Needs: python3 build.py
//   node tests/play.browser.cjs
'use strict'
const { open } = require('./page.cjs')
let failed = 0
const ok = (cond, what, more) => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + what + (more === undefined ? '' : ' ' + JSON.stringify(more))) }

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

;(async () => {
  // BIOME=arid plays the same way through a country that starts with a quarry instead of a forest
  const biome = process.env.BIOME, context = await (await require('playwright').chromium.launch()).newContext({ viewport: { width: 412, height: 915 } })
  if (biome) await context.addInitScript(r => { if (!localStorage.getItem('ef-alpha10-landscape')) localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: r, art: true, quality: null })) }, { schema: 1, generator: 2, layout: 'alpha07/1', biome, seed: { alpine: 6, lowland: 2, arid: 5 }[biome] })
  const t = await open({ browser: context.browser(), context }); await t.ready()
  const core = async () => { const j = await t.saved(); return j && (j.save || j) }
  const made = () => t.page.evaluate(() => { const j = JSON.parse(localStorage.getItem('ef-alpha10-save') || '{}'), find = o => !o || typeof o !== 'object' ? undefined : 'steelMade' in o ? o.steelMade : Object.values(o).map(find).find(x => x !== undefined); return find(j) || 0 })
  const pressed = []; let last = null, steps = 0
  for (; steps < 60 && !(await made()); steps++) {
    last = await t.page.evaluate(step); if (last.pressed) pressed.push(last.pressed)
    await t.pass(300, 350)
  }
  ok(await made() > 0, 'a new game reaches the first steel by its own buttons', { steps, minutes: steps * 5, last, pressed })
  ok(await t.world(`w=>w.EFWorldPage.S.opt.stop===false`), 'the works operates once it has its mine')
  if (biome) { ok(!t.errors.length, 'no page errors', t.errors.slice(0, 5)); await t.browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exitCode = failed ? 1 : 0; return }
  await t.close()

  // ---- purchases, contracts, research, achievements
  // answer whatever asks (a question ignores taps in its first moments)
  const dismiss = async () => { for (let i = 0; i < 6; i++) { if (await t.page.evaluate(() => document.getElementById('dialog').hidden)) return; await t.page.waitForTimeout(650)
    await t.page.evaluate(() => (document.getElementById('dlgNo').hidden ? document.getElementById('dlgYes') : document.getElementById('dlgNo')).click()) } }
  // a real tap on the first button of a list that offers something
  const clickFirst = async (view, sel) => { await dismiss(); await t.page.waitForTimeout(700); if (view === 'buy') await t.page.locator('#factory').click(); await t.page.locator('#' + view).click(); await t.page.waitForTimeout(700); await dismiss()
    const i = await t.page.evaluate(sel => [...document.querySelectorAll(sel)].findIndex(b => !b.disabled && !b.hidden && b.offsetParent && b.classList.contains('can') && !b.classList.contains('wide')), sel)
    if (i < 0) return false
    await t.page.locator(sel).nth(i).click({ timeout: 5000 }); await t.page.waitForTimeout(700); return true }
  const text = id => t.page.evaluate(i => document.getElementById(i).textContent, id), num = async () => (await text('cash')) + ' | ' + (await text('steel'))
  let bought = 0, accepted = 0, collected = 0, research = 0
  const tapId = async id => { const b = t.page.locator('#' + id); if (!(await b.isVisible()) || !(await b.isEnabled())) return false; await b.click({ timeout: 5000 }); await t.page.waitForTimeout(700); return true }
  for (let i = 0; i < 40 && !(bought && accepted && collected && research >= 2); i++) {
    await t.pass(1800, 600)
    if (await clickFirst('research', '#techs button')) research++
    const before = await text('cash')
    if (!bought && await clickFirst('buy', '#cards button') && before !== await text('cash')) bought++
    if (await clickFirst('contracts', '#contractView .row button')) accepted++
    await dismiss()
    await tapId('deliver')
    if (await tapId('collect')) collected++
  }
  ok(bought > 0, 'machines can be bought with the earned money', { bought })
  ok(accepted > 0, 'a contract can be accepted', { accepted })
  ok(collected > 0, 'a contract can be delivered and collected', { collected })
  ok(research > 0, 'research can be bought', { research })
  await t.page.evaluate(() => document.getElementById('company').click()); await t.page.waitForTimeout(500)
  ok(/Erfolge: [1-9]/.test(await text('achCount')), 'achievements were earned', { count: await text('achCount') })

  // ---- the same moment again: nothing is booked twice
  await dismiss(); await t.page.locator('#villageTab').click(); await t.pass(2, 1500)
  const numbers = async () => ({ cash: await text('cash'), steel: await text('steel'), made: await made(), stock: await t.page.evaluate(() => { const s = document.querySelector('#village .vstock'); return s && s.textContent }) })
  const a = await numbers(); await t.page.reload(); await t.ready(); await t.pass(0, 1500); await dismiss(); await t.page.locator('#villageTab').click(); await t.page.waitForTimeout(800); const b = await numbers()
  ok(a.steel === b.steel && a.stock === b.stock && Math.abs(a.made - b.made) < 5, 'reopening at the same moment keeps the books', { a, b })
  ok(!t.errors.length, 'no page errors', t.errors.slice(0, 5))
  await t.browser.close()
  console.log(failed ? failed + ' failed' : 'all passed'); process.exitCode = failed ? 1 : 0
})()
