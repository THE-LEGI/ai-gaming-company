// ALPHA 12 I6: ground fog over the land nobody knows yet (claude3's tools/exploration-art: mist.js, visibility.js, cells.js). The game says which areas
// are known (expeditions.js knownAreas) and whether the fog is wanted; nothing about the land is kept here, and there is no second map: an area is the
// square of the one geography (world-expansion/src/geography.js), 'g:<x>:<y>'. Runs in the window of the picture, painted on its canvas after each picture.
(function (root) {
  'use strict'
  const SIZE = 8, SLICE = 8       // SIZE: tiles of an area (geography.js). SLICE: ms a new camera picture may take out of each picture shown
  let ids = null, wanted = true, items = [], shape = null, sig = '', shapes = 0, things = '', hidden = 0, fog = null, site = null
  let buffer = null, built = null, bufferKey = '', seenKey = '', seenAt = 0, job = null, css = 0, width = 0
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  root.EFMistKnown = null       // (x, y) -> 1 known, 0 not; null: no fog
  root.EFMistAt = (x, y) => !!root.EFMistKnown && root.EFMistKnown(x, y) < 0.5
  // trees stay as silhouettes; bushes, loose stones, deposits and buildings of unknown land are not drawn at all
  root.EFMistHide = o => !!root.EFMistKnown && !root.EFMistVisibility.NATURE.includes(o.type) && root.EFMistAt(o.x, o.y)

  // what of the player's stands somewhere, and the works: known, whatever the areas say
  function settled() {
    const out = items.map(i => { const r = root.EF10World.rect(i); return [r[0] - 2, r[1] - 2, r[2] + 2, r[3] + 2] })
    const P = root.EFProgress
    if (P) { const b = P.IDS.map(id => P.BOX[id]); out.push([Math.min(...b.map(q => q.min[0])) - 2, Math.min(...b.map(q => q.min[1])) - 2, Math.max(...b.map(q => q.max[0])) + 2, Math.max(...b.map(q => q.max[1])) + 2]) }
    // what lies inside known areas anyway adds nothing: a new building there leaves the shape, and with it its costly recomputation, alone
    const open = new Set(ids), covered = b => { for (let i = Math.floor(b[0] / SIZE); i <= Math.floor((b[2] - 1) / SIZE); i++) for (let j = Math.floor(b[1] / SIZE); j <= Math.floor((b[3] - 1) / SIZE); j++) if (!open.has('g:' + i + ':' + j)) return false; return true }
    return out.map(b => [Math.floor(b[0]), Math.floor(b[1]), Math.ceil(b[2]), Math.ceil(b[3])]).filter(b => !covered(b))
  }
  const count = () => { const S = root.EFMistScene; if (!S || !root.EFMistKnown) return 0
    const lost = list => (list || []).filter(q => root.EFMistAt(q.x, q.y)).length
    return S.things.filter(a => a.o && root.EFMistHide(a.o)).length + lost(S.site.rocks) + lost(S.site.shrubs) }
  // something was found or hidden again: the kept pictures of the ground are painted anew, piece by piece, as for a new light (build.py: contentKey).
  // Throwing them away (land.invalidate) halts the game for the whole country (0.65 s on a desktop).
  function recount() {
    const n = count()
    if (n === hidden) return
    hidden = n; root.EF10_VEIL = (root.EF10_VEIL || 0) + 1
  }
  // known: the ids of the known areas; on: false switches the fog off; now: what the player has. Anything left out stays as it was.
  function set(known, on, now) {
    if (known !== undefined) ids = known
    if (on !== undefined) wanted = on !== false
    if (now !== undefined) { items = now; things = items.map(i => i.type + '@' + i.at).join() }      // a new thing changes what is visible, not what is known
    const boxes = ids && wanted ? settled() : null, next = boxes ? ids.join() + '|' + JSON.stringify(boxes) : ''
    if (next === sig) { if (now !== undefined && shape) recount(); return }
    sig = next; shapes++; shape = null; root.EFMistKnown = null
    if (boxes) {
      const land = root.EFMistCells.land({ size: SIZE, home: null, areas: ids.map(id => { const [, x, y] = id.split(':').map(Number); return { id, x, y, links: [], state: 'accessible' } }) }, boxes)
      // the mist asks millions of times whether a tile is known when it works out its shape: each tile is looked up once (all borders run along tiles)
      const memo = new Uint8Array(256 * 256), at = (x, y) => { const i = Math.floor(x) + 128, j = Math.floor(y) + 128
        if (i < 0 || j < 0 || i > 255 || j > 255) return false
        return (memo[j * 256 + i] || (memo[j * 256 + i] = land.known(i - 128, j - 128) ? 2 : 1)) === 2 }
      shape = { land: land.shape.land, at }; root.EFMistKnown = (x, y) => at(x, y) ? 1 : 0
    }
    recount()
  }

  // after a picture of the world: g is its canvas, K the renderer, dt the time since the last one (0: a still picture, made at once)
  function paint(g, K, dt) {
    const S = root.EFMistScene
    if (!shape || !S) return
    if (site !== S.site) {       // another country
      site = S.site; const L = site.land.RECT, at = (X, Y) => [(X / 60 + Y / 30) / 2, (Y / 30 - X / 60) / 2]
      const c = [at(L.x0, L.y0), at(L.x1, L.y0), at(L.x0, L.y1), at(L.x1, L.y1)]
      fog = root.EFMist.create({ bounds: { x0: Math.floor(Math.min(...c.map(p => p[0]))), y0: Math.floor(Math.min(...c.map(p => p[1]))), x1: Math.ceil(Math.max(...c.map(p => p[0]))), y1: Math.ceil(Math.max(...c.map(p => p[1]))) },
        seed: 11, height: site.height, trees: site.trees, water: (x, y) => site.land.inWater(x, y) })
      buffer = null; job = null; recount()
    }
    const cv = g.canvas, b = K.base, c = K.cam, view = { sc: b.sc * c.z, ox: b.ox * c.z + c.tx, oy: b.oy * c.z + c.ty }
    if (cv.width !== width) { width = cv.width; css = cv.getBoundingClientRect().width }
    const f = 2 * (css ? cv.width / css : 1)       // the picture of what is visible: half a CSS pixel grid
    const br = S.site.bridge, key = [cv.width, cv.height, c.z.toFixed(4), c.tx.toFixed(1), c.ty.toFixed(1), b.sc, sig, things, br ? [br.a, br.b].map(q => root.EFMistAt(q[0], q[1] - 1)).join() : ''].join()
    const now = performance.now(), force = !(dt > 0)
    if (key !== seenKey) { seenKey = key; seenAt = now }
    // working out what is visible costs far more than a picture: while the camera moves, the last result is shifted and scaled; the new one is
    // made in pieces and a camera that moves on drops it. Nothing hidden can show meanwhile: unknown things are not drawn at all.
    if (job && (job.key !== key || force)) job = null
    if (key !== bufferKey && !job && (force || !buffer || now - seenAt > 140)) job = { key, built: view,
      steps: root.EFMistVisibility.steps(fog, Math.ceil(cv.width / f), Math.ceil(cv.height / f), { sc: view.sc / f, ox: view.ox / f, oy: view.oy / f }, force || !buffer ? Infinity : SLICE) }
    if (job) { let r = job.steps.next(); while (!r.done && (force || !buffer)) r = job.steps.next(); if (r.done) { buffer = r.value; built = job.built; bufferKey = job.key; job = null } }
    if (!buffer) return
    const k = view.sc / built.sc
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
    g.translate(view.ox - built.ox * k, view.oy - built.oy * k); g.scale(k, k)
    fog.draw(g, buffer, { areas: [shape], style: 'D', t: K.tNow, dark: K.env.dark, reducedMotion: still || !!(K.ui.calm || K.ui.reduceMotion) }, cv.width, cv.height)
    g.restore()
  }

  root.EF10Veil = { set, paint, state: () => ({ on: !!shape, known: ids || [], hidden, shapes }) }
})(window)
