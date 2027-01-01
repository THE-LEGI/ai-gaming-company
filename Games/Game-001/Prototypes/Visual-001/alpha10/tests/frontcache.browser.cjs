// ALPHA 12 I4: what stands in front of a thing that stays put (smoke, flag, sails) is painted once, not in every picture, and the
// picture stays the same.   Needs: python3 build.py      node tests/frontcache.browser.cjs
'use strict'
const { chromium } = require('playwright')
const { open } = require('./page.cjs')
const { ok, done } = require('./kit.cjs')
const record = (biome, seed) => ({ schema: 1, generator: 2, layout: 'alpha07/1', biome, seed })

// the moving things of both passes on an empty canvas, once repainting everything in front and once from the kept pictures
const compare = w => {
  const land = w.EFWorldPage.R.land, screen = [...w.document.querySelectorAll('canvas')].sort((a, b) => b.width - a.width)[0]
  const paint = keep => {
    land.keepFront = keep
    const c = new w.OffscreenCanvas(screen.width, screen.height), g = c.getContext('2d', { willReadFrequently: true })
    for (let n = 0; n < 2; n++) { g.clearRect(0, 0, c.width, c.height); land.paintLive(g, false); land.paintLive(g, true) }
    return { pixels: g.getImageData(0, 0, c.width, c.height).data, painted: land.view.frontPaints }
  }
  const a = paint(false), b = paint(true)
  // compared as they are seen: colour times cover (a nearly clear pixel has any colour when read back). A difference counts from a tenth of
  // full brightness: the village drawings keep their own pictures to a tenth of a pixel, so the edge of a roof may be a shade lighter or
  // darker between two moments. A missing or shifted drawing differs far more, in far more places.
  const seen = (p, i, k) => k === 3 ? p[i + 3] : p[i + k] * p[i + 3] / 255
  let drawn = 0, off = 0
  for (let i = 0; i < a.pixels.length; i += 4) {
    if (a.pixels[i + 3] || b.pixels[i + 3]) drawn++
    if ([0, 1, 2, 3].some(k => Math.abs(seen(a.pixels, i, k) - seen(b.pixels, i, k)) > 24)) off++
  }
  return { drawn, off, direct: a.painted, kept: b.painted, memory: land.view.frontBytes }
}

;(async () => {
  const browser = await chromium.launch()
  for (const [name, rec] of [['hand-made country', null], ['alpine 1', record('alpine', 1)]]) {
    const context = await browser.newContext({ viewport: { width: 412, height: 915 } })
    await context.addInitScript(r => { if (self === top && r && !localStorage.getItem('ef-alpha10-landscape')) localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: r, art: true, quality: null })) }, rec)
    const t = await open({ browser, context }); await t.ready(); await t.close(); await t.pass(3, 2500)
    const got = await t.world(compare)
    ok(name + ': the kept pictures give the same picture as painting everything again', got.drawn > 100 && got.off <= got.drawn * 0.002, got)
    ok(name + ': what stays put has its front painted once, not in every picture', got.direct > 0 && got.kept < got.direct / 2, got)
    ok(name + ': the kept pictures stay within their memory', got.memory > 0 && got.memory <= 8 * 1048576, got)
    // after the camera has moved the pictures are made anew at their new places
    await t.page.mouse.move(210, 300); await t.page.mouse.down(); await t.page.mouse.move(250, 345, { steps: 6 }); await t.page.mouse.up(); await t.pass(3, 2500)
    const moved = await t.world(compare)
    ok(name + ': after a swipe the picture is still the same', moved.drawn > 100 && moved.off <= moved.drawn * 0.002, moved)
    ok(name + ': no errors', !t.errors.length, t.errors.slice(0, 3))
    await context.close()
  }
  await browser.close()
  done()
})()
