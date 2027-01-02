// ALPHA 12 I6: ground fog lies over the land nobody knows, never over the works, the player's land or their buildings; it can be switched off.
//   Needs: python3 build.py      node tests/veil.browser.cjs        SHOTS=dir keeps pictures
'use strict'
const { chromium } = require('playwright')
const { open } = require('./page.cjs')
const { ok, done } = require('./kit.cjs')
const path = require('path')
const shot = async (t, name) => { if (process.env.SHOTS) await t.page.screenshot({ path: path.join(process.env.SHOTS, name + '.png') }) }

// the share of the fog's picture points that carry fog, and what is hidden; the fog is drawn into the canvas of the world itself
const state = t => t.world(`w => w.EF10Veil ? w.EF10Veil.state() : null`)
// is this place of the ground covered? and the places of everything the player has
const covered = (t, x, y) => t.world(`w => w.EFMistAt(${x}, ${y})`)
const mine = t => t.world(`w => w.EF10World.items().map(i => [i.key, i.at, w.EFMistAt(i.at[0], i.at[1])])`)
// the same still picture with and without the fog: the share of changed points, in the whole and around one place of the country
const compare = (t, at) => t.world(`w => { const E = w.EFWorldPage, F = w.EF10Veil, cv = w.document.getElementById('cv'), c = cv.getContext('2d')
  const take = () => { E.still(); return c.getImageData(0, 0, cv.width, cv.height).data }
  F.set(undefined, false); const off = take(); F.set(undefined, true); const on = take()
  const p = E.R.P([${at[0]}, ${at[1]}, 0]), near = (x, y) => Math.abs(x - p[0]) < 12 && Math.abs(y - p[1]) < 12
  let all = 0, changed = 0, spot = 0, spotChanged = 0
  for (let y = 0; y < cv.height; y += 3) for (let x = 0; x < cv.width; x += 3) { const i = (y * cv.width + x) * 4, d = Math.abs(off[i] - on[i]) + Math.abs(off[i + 1] - on[i + 1]) + Math.abs(off[i + 2] - on[i + 2]) > 6
    all++; if (d) changed++; if (near(x, y)) { spot++; if (d) spotChanged++ } }
  return { share: changed / all, spot: spot ? spotChanged / spot : null, inView: p[0] > 0 && p[0] < cv.width && p[1] > 0 && p[1] < cv.height } }`)

;(async () => {
  const browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 })
  const t = await open({ browser, context }); await t.ready(); await t.close(); await t.pass(3, 1500)
  const s = await state(t)
  ok('the fog is on in a new game, over the areas nobody knows', s && s.on && s.known.includes('g:1:0') && s.known.length < 30, s)
  ok('it does not cover the works', !(await covered(t, 9.5, 6)))
  ok('it covers land far away', await covered(t, 44, 40) && await covered(t, -26, -20))
  const own = await mine(t)
  ok('nothing of the player is covered', own.length > 0 && own.every(i => !i[2]), own)
  ok('something in unknown land is not drawn', s.hidden > 0, s.hidden)
  await shot(t, 'new-game')

  // pictures: changed where unknown land is in view, unchanged at the works
  await t.world(`w => { const c = w.EFWorldPage.cam; c.animateTo({ z: c.min, tx: c.w * (1 - c.min) / 2, ty: c.h * (1 - c.min) / 2 }, 0) }`); await t.pass(2, 900)
  const d = await compare(t, [9.5, 6])
  ok('the picture shows it where land is unknown, and not at the works', d.share > 0.05 && d.inView && d.spot < 0.2, d)
  await shot(t, 'wide')

  // a place that is found: the ground is painted anew piece by piece while the old picture stands, not all at once
  const found = await t.world(`w => { const L = w.EFWorldPage.R.land, F = w.EF10Veil; w.EFWorldPage.R.frame(1 / 60); const before = L.memory().tiles, hidden = F.state().hidden
    F.set(F.state().known.concat(['g:3:3', 'g:-2:-1']).sort()); return { before, after: L.memory().tiles, hidden, now: F.state().hidden } }`)
  ok('a found place shows what is there', found.now < found.hidden, found)
  ok('the kept ground is not thrown away for it', found.before > 0 && found.after === found.before, found)
  await t.page.waitForFunction(() => document.getElementById('world').contentWindow.EFWorldPage.R.land.settled(), null, { timeout: 60000 })

  // a new building on land that is known already leaves the fog's shape alone (working the shape out is the dear part)
  const built = await t.world(`w => { const F = w.EF10Veil, items = w.EF10World.items(), was = F.state().shapes
    F.set(undefined, undefined, items.concat({ key: 'probe', type: 'house', at: [12, 4] })); const own = F.state().shapes
    F.set(undefined, undefined, items.concat({ key: 'probe', type: 'house', at: [44, 40] })); const far = F.state().shapes
    F.set(undefined, undefined, items); return { was, own, far } }`)
  ok('a new building on known land changes nothing about the fog, one elsewhere does', built.own === built.was && built.far > built.own, built)

  // switched off in the settings, and it stays off
  await t.page.evaluate(() => document.getElementById('veil-off').click()); await t.pass(2, 900)
  const off = await state(t)
  ok('switched off, nothing is covered or hidden', off && !off.on && !(await covered(t, 44, 40)) && off.hidden === 0, off)
  await t.page.reload(); await t.ready(); await t.close(); await t.pass(3, 1500)
  ok('it stays off after a new start', !(await state(t)).on)
  await t.page.evaluate(() => document.getElementById('veil-on').click()); await t.pass(2, 900)
  ok('and can be switched on again', (await state(t)).on && await covered(t, 44, 40))
  ok('no errors on the way', !t.errors.length, t.errors.slice(0, 3))
  await browser.close()
  done()
})()
