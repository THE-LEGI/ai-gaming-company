// ALPHA 10G.1 measurement (not a suite): how long the page needs until the game is there, the processor time of the first 12 seconds,
// the freezes (tasks over 200 ms) and the memory, for a new game and for a game two hours old. Desktop Chromium, not a phone.
//   node tests/perf.cjs [other-page.html]          SLOW=4 slows the processor four times (a rough stand-in for a phone, not a phone)
// ALPHA 11D.1: also the panel in use: the longest pause while changing between village and works and between the village areas, and how
// many parts of the village panel are built anew in ten game seconds without a touch.
'use strict'
const path = require('path'), { pathToFileURL } = require('url'), { chromium } = require('playwright')
const { stages, T0 } = require('./stages.cjs'), { PAGE } = require('./page.cjs')
const url = process.argv[2] ? pathToFileURL(path.resolve(process.argv[2])).href : PAGE

// the panel in use, with the game running on
async function panel(page) {
  let now = T0
  const pass = async s => { for (let i = 0; i < s; i++) { now += 1000; await page.clock.setFixedTime(new Date(now)); await page.waitForTimeout(300) } }
  const worst = async f => { await page.evaluate(() => { __long.length = 0 }); await f(); await page.waitForTimeout(600); return page.evaluate(() => Math.max(0, ...__long)) }
  const click = sel => page.evaluate(sel => { const b = document.querySelector(sel); if (b && !b.hidden) b.click() }, sel)
  await page.evaluate(() => { const d = document.getElementById('dialog'); if (!d.hidden) document.getElementById('dlgNo').click() })
  const views = await worst(async () => { for (const id of ['#villageTab', '#nav button:not(#villageTab)', '#villageTab']) { await click(id); await page.waitForTimeout(700) } })
  const areas = await worst(async () => { for (const id of ['build', 'works', 'land', 'trade', 'home']) { await click('#vnav button[data-tab="' + id + '"]'); await page.waitForTimeout(300) } })
  await page.evaluate(() => { window.__built = 0; new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.nodeType === 1) __built++ }).observe(document.getElementById('village'), { childList: true, subtree: true }) })
  await pass(10)
  return { views, areas, built: await page.evaluate(() => window.__built) }
}

;(async () => {
  const [s] = stages('alpine', 6, [7200]), browser = await chromium.launch()
  for (const kind of ['new', 'later']) {
    const rows = []
    for (let i = 0; i < 5; i++) {
      const context = await browser.newContext({ viewport: { width: 412, height: 915 } })
      await context.addInitScript(([k, text, r]) => {
        window.__long = []; new PerformanceObserver(l => { for (const e of l.getEntries()) __long.push(Math.round(e.duration)) }).observe({ type: 'longtask', buffered: true })
        if (self !== top || k !== 'later') return
        localStorage.setItem('ef-alpha10-save', text); if (r) localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: r, art: true, quality: null }))
      }, [kind, s.text, s.record])
      const page = await context.newPage(), cdp = await context.newCDPSession(page)
      await cdp.send('Performance.enable'); await page.clock.setFixedTime(new Date(T0))
      if (process.env.SLOW) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW })
      const a = Date.now(); await page.goto(url)
      await page.waitForFunction(() => { const w = document.getElementById('world'), l = document.getElementById('loading'), x = w && w.contentWindow && w.contentWindow.EF10World; return l.hidden && x && x.items().length }, null, { timeout: 60000 })
      const ready = Date.now() - a
      await page.waitForTimeout(12000 - Math.min(11000, ready))
      const m = (await cdp.send('Performance.getMetrics')).metrics, v = n => m.find(q => q.name === n).value
      const long = await page.evaluate(() => window.__long.filter(x => x > 200))
      const use = kind === 'later' ? await panel(page) : null
      rows.push(Object.assign({ ready, task: v('TaskDuration'), heap: v('JSHeapUsedSize') / 1048576, freezes: long.length, worst: Math.max(0, ...long) }, use))
      await context.close()
    }
    const mid = k => rows.map(r => r[k]).sort((a, b) => a - b)[2]
    console.log(kind + ' game: ready after ' + mid('ready') + ' ms, processor ' + mid('task').toFixed(1) + ' s in the first 12 s, ' + mid('freezes') + ' freezes, longest ' + mid('worst') + ' ms (medians of 5)')
    if (kind === 'later') console.log('  panel: longest pause changing village/works ' + mid('views') + ' ms, changing areas ' + mid('areas') + ' ms, parts built anew in 10 s without a touch: ' + mid('built'))
  }
  await browser.close()
})()
