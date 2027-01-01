// ALPHA 10G.1 measurement (not a suite): how long the page needs until the game is there, the processor time of the first 12 seconds,
// the freezes (tasks over 200 ms) and the memory, for a new game and for a game two hours old. Desktop Chromium, not a phone.
//   node tests/perf.cjs [other-page.html]
'use strict'
const path = require('path'), { pathToFileURL } = require('url'), { chromium } = require('playwright')
const { stages, T0 } = require('./stages.cjs'), { PAGE } = require('./page.cjs')
const url = process.argv[2] ? pathToFileURL(path.resolve(process.argv[2])).href : PAGE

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
      const a = Date.now(); await page.goto(url)
      await page.waitForFunction(() => { const w = document.getElementById('world'), l = document.getElementById('loading'), x = w && w.contentWindow && w.contentWindow.EF10World; return l.hidden && x && x.items().length }, null, { timeout: 60000 })
      const ready = Date.now() - a
      await page.waitForTimeout(12000 - Math.min(11000, ready))
      const m = (await cdp.send('Performance.getMetrics')).metrics, v = n => m.find(q => q.name === n).value
      const long = await page.evaluate(() => window.__long.filter(x => x > 200))
      rows.push({ ready, task: v('TaskDuration'), heap: v('JSHeapUsedSize') / 1048576, freezes: long.length, worst: Math.max(0, ...long) })
      await context.close()
    }
    const mid = k => rows.map(r => r[k]).sort((a, b) => a - b)[2]
    console.log(kind + ' game: ready after ' + mid('ready') + ' ms, processor ' + mid('task').toFixed(1) + ' s in the first 12 s, ' + mid('freezes') + ' freezes, longest ' + mid('worst') + ' ms (medians of 5)')
  }
  await browser.close()
})()
