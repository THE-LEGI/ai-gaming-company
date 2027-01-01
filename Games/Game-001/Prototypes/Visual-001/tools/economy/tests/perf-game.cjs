// Performance of the playable page (measurement, not a suite). Chromium with a throttled processor and a phone-sized screen: an emulation, no phone.
//   node tools/economy/tests/perf-game.cjs <page.html> [out.json]      CPU=4 (slow-down), STEADY=30 (seconds), STAGE=new|later|both
'use strict'
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url'), { chromium } = require('playwright')
const { stages, T0 } = require('../../../alpha10/tests/stages.cjs')
const url = pathToFileURL(path.resolve(process.argv[2])).href, RATE = +(process.env.CPU || 4), STEADY = +(process.env.STEADY || 30)
const probe = () => { window.__long = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) __long.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({ type: 'longtask', buffered: true }) } catch (e) {} }
// processor time per function: on its own and with what it calls
function read(profile) {
  const self = new Map(), byId = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id)
  const total = new Map(), name = n => n.callFrame.functionName + ':' + n.callFrame.lineNumber + ':' + n.callFrame.columnNumber + ':' + n.callFrame.url.slice(-14)
  profile.samples.forEach((id, i) => { const ms = (profile.timeDeltas[i] || 0) / 1000; const n = byId.get(id); self.set(name(n), (self.get(name(n)) || 0) + ms); const seen = new Set(); for (let p = id; p; p = parent.get(p)) { const k = name(byId.get(p)); if (!seen.has(k)) { seen.add(k); total.set(k, (total.get(k) || 0) + ms) } } })
  const top = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => [k, Math.round(v)])
  return { self: top(self), total: top(total) }
}
;(async () => {
  const [s] = stages('alpine', 6, [7200]), browser = await chromium.launch(), result = {}
  for (const kind of (process.env.STAGE || 'both') === 'both' ? ['new', 'later'] : [process.env.STAGE]) {
    const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true })
    await context.addInitScript(probe)
    await context.addInitScript(t => { const now = Date.now.bind(Date), base = now(); Date.now = () => t + now() - base }, T0)          // the saved game's day; the clocks run as always
    await context.addInitScript(([k, text, r]) => { if (self !== top || k !== 'later' || sessionStorage.getItem('set')) return; sessionStorage.setItem('set', 1); localStorage.setItem('ef-alpha10-save', text); if (r) localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: r, art: true, quality: null })) }, [kind, s.text, s.record])
    const page = await context.newPage(), cdp = await context.newCDPSession(page), errors = []
    page.on('pageerror', e => errors.push(e.message))
    await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE })
    const metric = async n => (await cdp.send('Performance.getMetrics')).metrics.find(q => q.name === n).value
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return Math.round(await metric('JSHeapUsedSize') / 104857.6) / 10 }
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 2000 }); await cdp.send('Profiler.start')
    const a = Date.now(); await page.goto(url)
    await page.waitForFunction(() => { const w = document.getElementById('world'), l = document.getElementById('loading'), x = w && w.contentWindow && w.contentWindow.EF10World; return l.hidden && x && x.items().length }, null, { timeout: 240000 })
    const ready = Date.now() - a
    const loading = read((await cdp.send('Profiler.stop')).profile)
    await page.waitForTimeout(5000)
    const load = await page.evaluate(() => __long.concat(document.getElementById('world').contentWindow.__long || []))
    const heap0 = await heap()
    // steady play: pictures drawn, freezes, processor time, and where it goes
    const count = () => page.evaluate(() => new Promise(done => { const w = document.getElementById('world').contentWindow; w.__frames = 0; const f = () => { w.__frames++; w.requestAnimationFrame(f) }; w.requestAnimationFrame(f); done() }))
    await count()
    const t0 = await metric('TaskDuration'), s0 = await metric('ScriptDuration'), m0 = await page.evaluate(() => [performance.now(), document.getElementById('world').contentWindow.performance.now()])
    await cdp.send('Profiler.start')
    await page.waitForTimeout(STEADY * 1000)
    const { profile } = await cdp.send('Profiler.stop')
    const steady = await page.evaluate(([a, b]) => { const w = document.getElementById('world').contentWindow; return { long: __long.filter(e => e[0] > a).concat((w.__long || []).filter(e => e[0] > b)).map(e => e[1]), frames: w.__frames } }, m0)
    const t1 = await metric('TaskDuration'), s1 = await metric('ScriptDuration'), heap1 = await heap()
    const play = read(profile)
    const sum = l => l.reduce((a, b) => a + b, 0), d = load.map(e => e[1])
    result[kind] = { ready, loadLong: d.length, loadBlocked: sum(d.map(v => Math.max(0, v - 50))), loadWorst: Math.max(0, ...d), heap0, heap1,
      fps: Math.round(steady.frames / STEADY * 10) / 10, busy: Math.round((t1 - t0) / STEADY * 100), script: Math.round((s1 - s0) / STEADY * 100), long: steady.long.length, blocked: sum(steady.long.map(v => Math.max(0, v - 50))), worst: Math.max(0, ...steady.long), errors: errors.slice(0, 3), self: play.self, total: play.total, loadSelf: loading.self, loadTotal: loading.total }
    const { self: _, total: __, loadSelf: _s, loadTotal: _t, ...short } = result[kind]; console.log(kind, JSON.stringify(short))
    await context.close()
  }
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(result))
  await browser.close()
})()
