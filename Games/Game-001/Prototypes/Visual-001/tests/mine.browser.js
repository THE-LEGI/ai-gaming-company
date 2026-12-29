// Browser test of the mine of levels 40 to 59 on the world page (handover/world-preview.html): the mine is drawn from the runtime pack
// of the rebuilt 3D model (tools/handover/world/mine3d.js). Checked on the built page, in a headless desktop browser:
//   registration of the moving parts against the simulation, movement on the canvas, sense of rotation, connections of ropes and hoses
//   (data and pixels), all speeds, stopped loaded belt, blocked hopper, restart under load, mixed stages, camera motion, repeated
//   inspection view, level changes 39<->40 and 59<->60 in the running plant, the fault controls, page errors, and that nothing is loaded
//   from outside the file.
// Run:  NODE_PATH=/opt/node-tools/node_modules node tests/mine.browser.js [--report <dir>]
'use strict';
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), HTML = path.join(ROOT, 'handover', 'world-preview.html');
const argv = process.argv.slice(2), REPORT = argv.includes('--report') ? argv[argv.indexOf('--report') + 1] : null;
const LIMIT = { reg: 3, conn: 1.5, gap: 1 };       // source pixels (1x pixels of the model canvas)
const results = [], log = [], data = {}; let fails = 0;
const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail: detail || '' }); if (!pass) fails++; console.log((pass ? 'ok   ' : 'FAIL ') + name + (detail ? '  [' + detail + ']' : '')); };
const f2 = v => (+v).toFixed(2);

// ---- helpers that run inside the page
function inPage() {
  const T = window.T = {}, ZPX = 60 * Math.sqrt(1.5);
  T.step = (sec, stop) => { const E = EFWorldPage, S = E.S, n = Math.round(sec / S.DT); for (let i = 0; i < n; i++) { S.opt.stop = !!stop; S.step(); } };
  T.draw = (zoom, focus) => { const E = EFWorldPage, R = E.R; if (zoom) { R.setCam({ z: 1, tx: 0, ty: 0 }, null); E.cam.place(R.P(focus || [3.3, 4.5, 1.6]), zoom); } E.frame(1e-9); R.draw(0); return E.mineProbe(); };
  T.err = pr => { const k = pr.sc * pr.cssPerCanvas, out = {}; let worst = 0, at = ''; for (const key of Object.keys(pr.drawn)) { const d = pr.drawn[key], e = pr.expected[key], v = Math.hypot(d[0] - e[0], d[1] - e[1]) / k; out[key] = v; if (v > worst) { worst = v; at = key; } } return { worst, at, each: out }; };
  // connections of ropes and hoses, in source pixels; a screen offset (U, V) in the x-z plane of a wheel is (dx, dz) = (U / 60, (30 dx - V) / ZPX)
  T.conn = pr => { const k = pr.sc * pr.cssPerCanvas, D = EFWorldPage.S.D, H = D.hoist, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) / k, out = { max: 0, at: '', gap: 0 }, put = (name, v) => { if (v > out.max) { out.max = v; out.at = name; } }, onCircle = (p, c, R) => { const U = (p[0] - c[0]) / k, V = (p[1] - c[1]) / k, dx = U / 60, dz = (30 * dx - V) / ZPX; return Math.abs(Math.hypot(dx, dz) - R) * 60; };
    for (const r of pr.ropes) { const n = 'rope' + (r.k + 1) + ' ';
      put(n + 'end on ' + (r.k ? 'counterweight top' : 'cage hanger') + ' (drawn part)', d(r.hang[1], r.partDrawn)); put(n + 'end against simulation', d(r.hang[1], r.expectedEnd));
      put(n + 'drum end on drum (drawn)', onCircle(r.span[0], r.drumCentreDrawn, H.drumR)); put(n + 'drum end against simulation', d(r.span[0], r.leaving));
      put(n + 'touch point on sheave (drawn)', onCircle(r.span[1], r.sheaveCentreDrawn, H.sheaveR)); put(n + 'top of hanging part on sheave (drawn)', onCircle(r.hang[0], r.sheaveCentreDrawn, H.sheaveR));
      for (const q of r.arc) put(n + 'arc in groove (drawn sheave)', onCircle(q, r.sheaveCentreDrawn, H.sheaveR));
      const gaps = [d(r.wrapStart, r.span[0]), d(r.span[1], r.arc[0]), d(r.arc[r.arc.length - 1], r.hang[0]), d(r.wrapEnd, r.anchor)]; for (const g of gaps) if (g > out.gap) out.gap = g; }
    pr.hoses.forEach((h, i) => { put('hose' + (i + 1) + ' fixed end on fitting (drawn)', d(h.from, h.fittingDrawn)); put('hose' + (i + 1) + ' moving end on cylinder port (drawn)', d(h.port, h.portDrawn)); if (h.len < h.chord - 1e-6) put('hose' + (i + 1) + ' shorter than its chord', 99); });
    return out; };
  T.pixels = () => { const cv = document.getElementById('cv'); return { w: cv.width, h: cv.height, d: cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data }; };
  // is a pixel of the given colour within r canvas pixels of the CSS point p?
  T.near = (img, p, r, test) => { const k = EFWorldPage.mineProbe().cssPerCanvas, cx = Math.round(p[0] / k), cy = Math.round(p[1] / k); for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { if (x < 0 || y < 0 || x >= img.w || y >= img.h) continue; const i = (y * img.w + x) * 4; if (test(img.d[i], img.d[i + 1], img.d[i + 2])) return true; } return false; };
  T.magenta = (r, g, b) => r - g > 60 && b - g > 60 && r > 120 && b > 120; T.cyan = (r, g, b) => g - r > 90 && b - r > 90 && g > 150 && b > 150;       // marker colours, also where a thin line covers only part of a pixel
  T.box = (pts, pad) => { const k = EFWorldPage.mineProbe().cssPerCanvas, xs = pts.map(p => p[0] / k), ys = pts.map(p => p[1] / k); return [Math.floor(Math.min(...xs) - pad), Math.floor(Math.min(...ys) - pad), Math.ceil(Math.max(...xs) + pad), Math.ceil(Math.max(...ys) + pad)]; };
  T.diff = (a, b, bx) => { let n = 0; const x0 = Math.max(0, bx[0]), y0 = Math.max(0, bx[1]), x1 = Math.min(a.w, bx[2]), y1 = Math.min(a.h, bx[3]); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * a.w + x) * 4; if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > 24) n++; } return n; };
  T.mineBox = () => { const R = EFWorldPage.R, pts = [[1.2, 3.2, 0], [5.9, 3.6, 0], [1.2, 5.9, 0], [3.3, 4.5, 5.2], [5.9, 5.6, 0]].map(p => R.P(p)); return [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))].map(Math.round); };
  T.ids = pr => { const seen = {}, dup = []; for (const it of pr.items) { if (seen[it.id]) dup.push(it.id + ':' + seen[it.id] + '+' + it.at); seen[it.id] = it.at; } return { n: pr.items.length, dup }; };
  // one run over the cycle: registration, connections and items at `count` instants `dt` seconds apart
  T.run = (count, dt, zoom, focus, stop) => { const o = { reg: 0, regAt: '', conn: 0, connAt: '', gap: 0, dup: [], n: 0, phases: {}, items: 0, z: [1e9, -1e9], tilt: 0, each: {} }; for (let i = 0; i < count; i++) { T.step(dt, stop); const pr = T.draw(zoom, focus), m = EFWorldPage.S.mine; o.n++; o.phases[m.ph] = 1; o.z = [Math.min(o.z[0], m.z), Math.max(o.z[1], m.z)]; o.tilt = Math.max(o.tilt, m.tilt); if (!pr) { o.missing = true; continue; } const e = T.err(pr), c = T.conn(pr), id = T.ids(pr);
      if (e.worst > o.reg) { o.reg = e.worst; o.regAt = e.at + ' in phase ' + m.ph; } for (const k of Object.keys(e.each)) o.each[k] = Math.max(o.each[k] || 0, e.each[k]); if (c.max > o.conn) { o.conn = c.max; o.connAt = c.at + ' in phase ' + m.ph; } o.gap = Math.max(o.gap, c.gap); o.dup.push(...id.dup); o.items = Math.max(o.items, id.n); }
    o.phases = Object.keys(o.phases); return o; };
}

(async () => {
  const t00 = Date.now(), b = await chromium.launch(), errs = [], requests = [];
  const open = async (hash, vp, dpr, block) => { const ctx = await b.newContext({ viewport: vp || { width: 412, height: 915 }, deviceScaleFactor: dpr || 2 }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(hash + ': ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(hash + ': console: ' + m.text()); });
    p.on('request', r => { if (!/^(file:|data:|blob:|about:)/.test(r.url()) || (r.url().startsWith('file:') && !r.url().startsWith('file://' + HTML))) requests.push(r.url().slice(0, 120)); });
    if (block) await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file://' + HTML)) return r.continue(); return r.abort(); });
    await p.goto('file://' + HTML + '#manual=1&calm=1&' + hash); await p.waitForFunction(() => window.EFWorldPage, null, { timeout: 60000 }); await p.evaluate(inPage); return p; };
  const close = p => p.context().close();

  // ---------------------------------------------------------------- 1 registration over the cycle: zoom 100, 250, 300 %, normal and reduced motion
  data.registration = [];
  for (const rm of [0, 1]) for (const zoom of [1, 2.5, 3]) { const p = await open('mine=40' + (rm ? '&rm=1' : '')), r = await p.evaluate(z => T.run(48, 0.9, z), zoom); data.registration.push(Object.assign({ zoom, rm }, r));
    ok(`registration: zoom ${zoom * 100} %${rm ? ', reduced motion' : ''}: every moving part is drawn where the simulation has it (limit ${LIMIT.reg} source px)`, !r.missing && r.n === 48 && r.reg <= LIMIT.reg && r.phases.length >= 10 && r.tilt > 0.8, `worst ${f2(r.reg)} px (${r.regAt}); ${r.n} instants, ${r.phases.length} phases, cage z ${f2(r.z[0])}..${f2(r.z[1])}`);
    if (zoom === 3 && !rm) { log.push('REGISTRATION, worst error per part over one cycle at 300 % (source px):', ...Object.keys(r.each).map(k => `  ${k.padEnd(16)} ${f2(r.each[k])}`), ''); data.registrationEach = r.each; }
    await close(p); }

  // ---------------------------------------------------------------- 2 connections of ropes and hoses (data), 3 zooms
  data.connectivity = [];
  for (const zoom of [1, 2, 3]) { const p = await open('mine=40'), r = await p.evaluate(z => T.run(36, 1.2, z), zoom); data.connectivity.push(Object.assign({ zoom }, r));
    ok(`connectivity: zoom ${zoom * 100} %: rope ends lie on drum, sheaves, cage hanger and counterweight; hose ends on fitting and cylinder port (limit ${LIMIT.conn} source px, ${r.n} instants)`, r.n >= 12 && r.conn <= LIMIT.conn, `worst ${f2(r.conn)} px (${r.connAt})`);
    ok(`connectivity: zoom ${zoom * 100} %: every rope is one unbroken chain: fixed end, turns, span, arc in the groove, hanging part (gap limit ${LIMIT.gap} source px)`, r.gap <= LIMIT.gap, `largest gap ${r.gap.toFixed(3)} px`); await close(p); }

  // ---------------------------------------------------------------- 3 connections on the canvas: marker colours, occluders off
  { const p = await open('mine=40'), r = await p.evaluate(() => { const E = EFWorldPage, R = E.R, D = E.S.D, out = { n: 0, hanger: 0, counter: 0, drum1: 0, drum2: 0, sheave: 0, hose: 0, hoseN: 0, share: 1, hoseShare: 1, rows: [] }; E.setFault('noFront', true); R.ui.mineMark = true;
      for (const zoom of [1, 3]) for (let i = 0; i < 14; i++) { T.step(2.6); const pr = T.draw(zoom, [3.0, 4.5, 1.6]), img = T.pixels(), rad = Math.max(1, Math.round(1.2 * pr.sc)), r1 = pr.ropes[0], r2 = pr.ropes[1], lerp = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], see = (a, c, t) => T.near(img, lerp(a, c, t), rad, T.magenta), any = (a, c, ts) => ts.some(t => see(a, c, t)); out.n++;
          // the last source pixels of each hanging rope above its part, when the rope end is above the shaft mouth
          const above1 = E.S.cageFloor() + D.hoist.cage.h + D.hoist.rope.hanger > 0.2, above2 = E.S.counterPose().top > 0.2; if (!above1 || any(r1.hang[0], r1.hang[1], [0.985, 1])) out.hanger++; if (!above2 || any(r2.hang[0], r2.hang[1], [0.985, 1])) out.counter++;
          // at the drum: rope 1 just past the part hidden by the barrel, rope 2 just past its leaving point under the drum
          if (any(r1.span[0], r1.span[1], [r1.hidden + 0.02, r1.hidden + 0.04])) out.drum1++; if (any(r2.span[0], r2.span[1], [0, 0.03, 0.06])) out.drum2++;
          // at the sheaves: both runs of both ropes just outside the rim (in the groove the rim hides the rope, as it should)
          if (any(r1.span[0], r1.span[1], [0.7, 0.74]) && any(r1.hang[0], r1.hang[1], [0.14, 0.18]) && any(r2.span[0], r2.span[1], [0.86, 0.9]) && any(r2.hang[0], r2.hang[1], [0.14, 0.18])) out.sheave++;
          // share of each straight run that is visible with the occluder layers off (the rest is behind the sheaves, the drum or below the shaft mouth)
          let row = ''; for (const rp of pr.ropes) for (const seg of ['span', 'hang']) { let n = 0, s = ''; for (let j = 0; j <= 40; j++) { const v = see(rp[seg][0], rp[seg][1], j / 40); if (v) n++; s += v ? '#' : '.'; } row += ' ' + s; if (seg === 'span') out.share = Math.min(out.share, n / 41); } if (i % 5 === 0) out.rows.push('zoom ' + zoom + ' ' + E.S.mine.ph.padEnd(8) + row);
          // hoses, cradle down: the fixed end at its fitting; the moving end goes behind the cylinder barrel (the recipe draws the cylinder after the hoses), so it is checked in the data above
          if (E.S.mine.tilt < 0.02) for (const h of pr.hoses) { out.hoseN++; const cy = q => T.near(img, q, rad + 1, T.cyan), n = h.pts.length; if (h.pts.slice(0, 4).some(cy)) out.hose++; out.hoseShare = Math.min(out.hoseShare, h.pts.filter(cy).length / n); } }
      R.ui.mineMark = false; E.setFault('noFront', false); return out; });
    data.pixels = r; log.push('ROPES ON THE CANVAS (marker view, occluder layers off): 41 samples along rope 1 span, rope 1 hanging, rope 2 span, rope 2 hanging; # = rope pixel found', ...r.rows.map(q => '  ' + q), '');
    ok('connectivity on the canvas: rope pixels at the cage hanger at every instant (marker view, occluders off)', r.hanger === r.n && r.n >= 24, `${r.hanger}/${r.n}`);
    ok('connectivity on the canvas: rope pixels at the counterweight top at every instant', r.counter === r.n, `${r.counter}/${r.n}`);
    ok('connectivity on the canvas: rope 1 comes out from behind the drum barrel, rope 2 leaves the underside of the drum', r.drum1 === r.n && r.drum2 === r.n, `rope 1 ${r.drum1}/${r.n}, rope 2 ${r.drum2}/${r.n}`);
    ok('connectivity on the canvas: rope pixels on both sides of both sheaves', r.sheave === r.n, `${r.sheave}/${r.n}`);
    ok('connectivity on the canvas: at least 70 % of each span between drum and sheave is visible rope (the rest is behind the drum barrel and the near sheave)', r.share >= 0.7, `smallest share ${(r.share * 100).toFixed(0)} %`);
    ok('connectivity on the canvas: with the cradle down, hose pixels at the fixed fitting of both hoses and at least 70 % of each hose visible (the tilted cradle and tub stand in front of them)', r.hose === r.hoseN && r.hoseN >= 30 && r.hoseShare >= 0.7, `${r.hose}/${r.hoseN}; smallest visible share with the cradle down ${(r.hoseShare * 100).toFixed(0)} %`); await close(p); }

  // ---------------------------------------------------------------- 4 movement on the canvas, no clock of its own, sense of rotation
  { const p = await open('mine=40&t=14'), r = await p.evaluate(async () => { const E = EFWorldPage, S = E.S, out = {};
      let pr = T.draw(3, [3.1, 4.5, 1.2]);
      // the page draws the ground first from a coarse copy and replaces it by a sharp one when the computer has time (TASK-003a: that fell between the two pictures); it is let finish before the first picture
      for (let same = 0, last = -1, n = 0; same < 3 && n < 60; n++) { await new Promise(r => setTimeout(r, 120)); T.draw(); if (E.R.stats.detailBuilds === last) same++; else { same = 0; last = E.R.stats.detailBuilds; } }
      const a = T.pixels(), bx = T.mineBox(); await new Promise(r => setTimeout(r, 350)); T.draw(); const a2 = T.pixels(); out.still = T.diff(a, a2, bx);
      // run until the cage has moved by at least 0.25 tiles
      const z0 = S.cageFloor(), c0 = pr.drawn.cage, s0 = pr.angles, w0 = pr.ropes[0].wraps; let n = 0; while (Math.abs(S.cageFloor() - z0) < 0.25 && n++ < 4000) T.step(S.DT); pr = T.draw(); const c1 = pr.drawn.cage, bimg = T.pixels(), k = pr.sc * pr.cssPerCanvas, half = 24 * k / pr.cssPerCanvas;
      out.dz = S.cageFloor() - z0; out.movedPx = (c1[1] - c0[1]) / k; out.expectPx = -out.dz * 60 * Math.sqrt(1.5);
      const near = c => [c[0] / pr.cssPerCanvas - half, c[1] / pr.cssPerCanvas - 3 * half, c[0] / pr.cssPerCanvas + half, c[1] / pr.cssPerCanvas + half].map(Math.round); out.changedAtCage = T.diff(a, bimg, near(c0)) + T.diff(a, bimg, near(c1));
      out.far = T.diff(a, bimg, [0, 0, 40, 40]);
      const H = S.D.hoist;
      out.dS1 = pr.angles.sheave1 - s0.sheave1; out.dS1e = pr.angles.expected.sheave1 - s0.expected.sheave1; out.dS2 = pr.angles.sheave2 - s0.sheave2; out.dS2e = pr.angles.expected.sheave2 - s0.expected.sheave2; out.dDrum = pr.angles.drum - s0.drum; out.dDrumE = pr.angles.expected.drum - s0.expected.drum; out.dWraps = pr.ropes[0].wraps - w0; out.sheaveR = H.sheaveR; out.drumR = H.drumR; return out; });
    data.movement = r;
    ok('no clock of its own: with the simulation standing, two frames 0.35 s apart are identical around the mine', r.still === 0, `${r.still} changed pixels`);
    ok('movement on the canvas: the cage picture moves by the travel of the simulation', Math.abs(r.movedPx - r.expectPx) <= 1 && r.changedAtCage > 200, `cage moved ${f2(r.dz)} tiles: drawn ${f2(r.movedPx)} px, expected ${f2(r.expectPx)} px; ${r.changedAtCage} changed pixels at the cage`);
    const sense = Math.sign(r.dS1) === Math.sign(r.dS1e) && Math.sign(r.dS2) === Math.sign(r.dS2e) && Math.sign(r.dDrum) === Math.sign(r.dDrumE) && Math.sign(r.dS1) === -Math.sign(r.dS2);
    ok('rotation: sheaves and drum turn in the sense of the simulation, the two sheaves against each other, by rope travel / radius', sense && Math.abs(Math.abs(r.dS1) * r.sheaveR - Math.abs(r.dz)) < 0.02 && Math.abs(Math.abs(r.dDrum) * r.drumR - Math.abs(r.dz)) < 0.02 && Math.abs(Math.abs(r.dWraps) * 2 * Math.PI * r.drumR - Math.abs(r.dz)) < 0.02, `sheave 1 ${f2(r.dS1)} rad (sim ${f2(r.dS1e)}), sheave 2 ${f2(r.dS2)} (sim ${f2(r.dS2e)}), drum ${f2(r.dDrum)} (sim ${f2(r.dDrumE)}), rope ${f2(r.dz)} tiles, turns on the drum ${f2(r.dWraps)}`); await close(p); }

  // ---------------------------------------------------------------- 5 all four speeds
  data.speeds = [];
  for (const sp of [0, 1, 2, 3]) { const p = await open('mine=40&speed=' + sp), r = await p.evaluate(() => T.run(40, 1.1, 2)); data.speeds.push(Object.assign({ speed: sp }, r));
    ok(`speed ${sp + 1} of 4: registration, connections and every ore lump drawn exactly once`, r.reg <= LIMIT.reg && r.conn <= LIMIT.conn && r.gap <= LIMIT.gap && !r.dup.length && r.items > 3, `registration ${f2(r.reg)} px, connections ${f2(r.conn)} px, up to ${r.items} lumps in a frame, ${r.dup.length} drawn twice`); await close(p); }

  // ---------------------------------------------------------------- 6 stopped loaded belt, blocked hopper, restart under load
  { const p = await open('mine=40&t=45'), r = await p.evaluate(() => { const E = EFWorldPage, S = E.S, m = S.mine, out = {}, onBelt = () => S.items.filter(i => i.owner === 'belt').length;
      let n = 0; while (onBelt() < 2 && n++ < 6000) T.step(S.DT); out.loaded = onBelt();
      // stop: the belt runs down with its load
      const stop = T.run(10, 0.5, 2, [5.2, 4.4, 0.8], true); out.stop = stop; let pr = T.draw(3, [5.2, 4.4, 0.8]), a = T.pixels(); const bx = T.mineBox(); out.settle = 5; for (let i = 0; i < 50; i++) { T.step(0.5, true); pr = T.draw(); const b2 = T.pixels(); out.stoppedDiff = T.diff(a, b2, bx); a = b2; if (!out.stoppedDiff) break; out.settle += 0.5; } out.stoppedOnBelt = pr.items.filter(i => i.at === 'belt').length; out.onBelt = onBelt();
      // restart under load
      const pos0 = S.items.filter(i => i.owner === 'belt').map(i => i.p[0]); const go = T.run(8, 0.4, 2, [5.2, 4.4, 0.8]); out.go = go; out.moved = S.items.filter(i => i.owner === 'belt' || i.owner === 'hopF' || i.owner === 'flight').length > 0;
      // blocked hopper: the slide gate is kept shut (its timer is held), the hopper fills, the cage waits at the bank with a full tub
      let waited = 0, full = 0; for (let i = 0; i < 900 && waited < 40; i++) { m.gateT = 5; T.step(0.25); const inM = S.items.filter(q => q.owner === 'hopM').length; full = Math.max(full, inM); if (m.ph === 'wait' && m.tub.length && inM >= S.D.hopM.cap - m.tub.length + 1) waited++; else if (waited) waited = waited; }
      out.waited = waited; out.full = full; out.cap = S.D.hopM.cap; pr = T.draw(3, [3.9, 4.4, 1.6]); out.blocked = { e: T.err(pr), c: T.conn(pr), ids: T.ids(pr), tub: pr.items.filter(i => i.at === 'tub').length, hopper: pr.items.filter(i => i.at === 'hopper').length, ph: m.ph };
      // release: the plant goes on with full tub and full hopper
      m.gateT = 0; const rel = T.run(50, 0.8, 2); out.rel = rel; out.phAfter = m.ph; return out; });
    data.loadCases = r;
    ok('stopped loaded belt: the belt comes to rest with its load, every lump is drawn exactly once, nothing moves in the picture', r.loaded >= 2 && !r.stop.dup.length && r.stoppedDiff === 0 && r.stoppedOnBelt === r.onBelt && r.onBelt >= 1 && r.stop.reg <= LIMIT.reg, `${r.onBelt} lumps on the standing belt, ${r.stoppedOnBelt} drawn; everything at rest ${r.settle} s after the stop, then ${r.stoppedDiff} changed pixels in 0.5 s; registration ${f2(r.stop.reg)} px`);
    ok('restart under load: after the stop the plant runs on, registration and connections hold, no lump twice', r.go.reg <= LIMIT.reg && r.go.conn <= LIMIT.conn && !r.go.dup.length, `registration ${f2(r.go.reg)} px, connections ${f2(r.go.conn)} px`);
    ok('blocked hopper: with the slide gate shut the hopper fills and the cage waits at the bank with a full tub; picture stays registered', r.waited >= 40 && r.blocked.e.worst <= LIMIT.reg && r.blocked.c.max <= LIMIT.conn && !r.blocked.ids.dup.length && r.blocked.tub > 0 && r.blocked.hopper >= r.cap - r.blocked.tub - 2, `phase "${r.blocked.ph}", ${r.blocked.tub} lumps drawn in the tub, ${r.blocked.hopper} in the hopper (capacity ${r.cap}); registration ${f2(r.blocked.e.worst)} px`);
    ok('blocked hopper released: the cycle goes on through tipping, registration and connections hold, no lump twice', r.rel.reg <= LIMIT.reg && r.rel.conn <= LIMIT.conn && !r.rel.dup.length && r.rel.tilt > 0.8 && r.rel.phases.length >= 8, `registration ${f2(r.rel.reg)} px (${r.rel.regAt}), ${r.rel.phases.length} phases`); await close(p); }

  // ---------------------------------------------------------------- 7 mixed stages
  data.mixed = [];
  for (const c of [['stage=1&mine=40', true, [2, 0, 0]], ['stage=2&mine=45', true, [2, 1, 1]], ['stage=4&mine=59', true, [2, 3, 3]], ['stage=5&mine=40', true, [2, 4, 4]], ['stage=3&mine=20', false, [1, 2, 2]], ['stage=3&mine=60', false, [3, 2, 2]], ['stage=3', true, [2, 2, 2]], ['stage=2', false, [1, 1, 1]]]) { const p = await open(c[0]), r = await p.evaluate(() => { const st = EFWorldPage.S.D.stages.slice(), run = T.run(16, 1.6, 2), pr = EFWorldPage.mineProbe(); T.draw(1); return { st, run, pack: !!pr, W: EFWorldPage.W && EFWorldPage.W.report ? 1 : 0 }; }); data.mixed.push({ hash: c[0], stages: r.st, pack: r.pack, reg: r.run.reg, conn: r.run.conn });
    ok(`mixed stages: "${c[0]}" gives stages ${JSON.stringify(c[2])}; the mine is ${c[1] ? 'drawn from the pack and registered' : 'drawn the previous way'}`, JSON.stringify(r.st) === JSON.stringify(c[2]) && r.pack === c[1] && (!c[1] || (r.run.reg <= LIMIT.reg && r.run.conn <= LIMIT.conn && !r.run.dup.length)), c[1] ? `registration ${f2(r.run.reg)} px, connections ${f2(r.run.conn)} px` : 'no pack drawing'); await close(p); }

  // ---------------------------------------------------------------- 8 camera motion: pan and zoom while the plant runs
  { const p = await open('mine=40'), r = await p.evaluate(() => { const E = EFWorldPage, R = E.R, out = { reg: 0, conn: 0, n: 0, zooms: {}, levels: {} }; for (let i = 0; i < 90; i++) { T.step(0.2); const z = 1 + 2 * (0.5 - 0.5 * Math.cos(i / 9)), f = [3.3 + 1.2 * Math.sin(i / 5), 4.5 + 0.8 * Math.cos(i / 7), 1.2 + Math.sin(i / 11)], pr = T.draw(z, f), e = T.err(pr), c = T.conn(pr); out.reg = Math.max(out.reg, e.worst); out.conn = Math.max(out.conn, c.max, c.gap); out.n++; out.levels[pr.level] = 1; }
      // and through the page's own camera animation (double tap zoom), frame by frame
      R.setCam({ z: 1, tx: 0, ty: 0 }, null); E.cam.place(R.P([3.3, 4.5, 1.6]), 1); E.cam.animateTo({ z: 3, tx: E.cam.get().tx, ty: E.cam.get().ty }, 0.5); for (let i = 0; i < 50; i++) { E.frame(1 / 60); const pr = E.mineProbe(), e = T.err(pr); out.reg = Math.max(out.reg, e.worst); out.zooms[E.cam.z.toFixed(1)] = 1; out.n++; }
      out.zooms = Object.keys(out.zooms).length; out.levels = Object.keys(out.levels); return out; });
    data.camera = r;
    ok('camera motion: while panning and zooming every frame is registered and connected (same camera transform as the scene)', r.reg <= LIMIT.reg && r.conn <= LIMIT.conn && r.n >= 130 && r.levels.length === 2, `${r.n} frames, registration ${f2(r.reg)} px, connections ${f2(r.conn)} px, picture levels used: ${r.levels.join(' and ')}x`); await close(p); }

  // ---------------------------------------------------------------- 9 inspection view five times in and out: no growth
  { const p = await open('mine=40'), r = await p.evaluate(() => { const E = EFWorldPage, R = E.R, out = { bytes: [], builds: [], reveal: [], fronts: [] }; const cycle = () => { R.setCam({ z: 1, tx: 0, ty: 0 }, null); E.cam.place(R.P([2.4, 4.5, 1.2]), 3); for (let i = 0; i < 90; i++) E.frame(1 / 60); const rIn = R.reveal.mine, pr = E.mineProbe(); R.setCam({ z: 1, tx: 0, ty: 0 }, null); E.cam.place(R.P([2.4, 4.5, 1.2]), 1); for (let i = 0; i < 90; i++) E.frame(1 / 60); return [rIn, R.reveal.mine, pr.layers.front]; };
      for (let i = 0; i < 6; i++) { const c = cycle(), ci = R.mine.cacheInfo(); out.reveal.push(c[0], c[1]); out.fronts.push(c[2]); out.bytes.push(ci.gradedBytes + ci.preparedBytes); out.builds.push(ci.builds); out.canvases = ci.graded.length + ci.prepared.length; } out.target = E.target; return out; });
    data.inspection = r;
    ok('inspection view: opens at the mine at 300 % and closes again, five times after the first', r.reveal.filter((v, i) => i % 2 === 0).every(v => v > 0.95) && r.reveal.filter((v, i) => i % 2 === 1).every(v => v < 0.05), 'reveal in/out: ' + r.reveal.map(f2).join(' '));
    ok('inspection view: five more times in and out create no further pictures and no further cached copies', r.bytes.slice(1).every(v => v === r.bytes[0]) && r.builds[5] - r.builds[0] <= 2,       /* a copy is rebuilt when the light of the scene moves on by one step; it replaces the old one */ `cached pictures ${(r.bytes[0] / 1048576).toFixed(1)} MB after the first time and ${(r.bytes[5] / 1048576).toFixed(1)} MB after the sixth; copies built ${r.builds[0]} and ${r.builds[5]}; ${r.canvases} canvases`); await close(p); }

  // ---------------------------------------------------------------- 10 level changes in the running plant
  { const p = await open('mine=39&stage=3'), r = await p.evaluate(() => { const E = EFWorldPage, S0 = E.S, out = { steps: [] }, count = () => E.S.items.length + E.S.mine.tub.filter(i => !E.S.items.includes(i)).length;
      const go = level => { const t0 = E.S.t, n0 = E.S.items.length, made0 = E.S.created; T.step(3.3); const ret = E.setMineLevel(level); let ev = null; for (let i = 0; i < 8; i++) { E.S.step(); for (const e of E.S.ev) if (e.type === 'restage') ev = e; } const run = T.run(30, 1.2, 2), pr = E.mineProbe(); T.draw(1); out.steps.push({ level, same: E.S === S0, stage: E.S.D.stages.slice(), ev: ev && [ev.from, ev.to], pack: !!pr, t: E.S.t > t0, reg: run.reg, conn: run.conn, dup: run.dup.length, phases: run.phases.length, items: E.S.items.length, shown: E.mineLevel, tilt: run.tilt, ret }); };
      T.step(20); T.draw(1); out.before = { stage: E.S.D.stages.slice(), pack: !!E.mineProbe() }; for (const l of [40, 39, 40, 59, 60, 59, 60, 40]) go(l); void count; return out; });
    data.transitions = r; const exp = { 39: 1, 40: 2, 59: 2, 60: 3 };
    ok('level 39 starts with the previous drawing of the mine', r.before.stage[0] === 1 && !r.before.pack);
    for (const s of r.steps) ok(`level change to ${s.level} in the running plant: same simulation object, no reset, mine stage ${exp[s.level]}, ${exp[s.level] === 2 ? 'pack drawing registered' : 'previous drawing'}, cycle goes on`, s.same && s.t && s.stage[0] === exp[s.level] && s.stage[1] === 2 && s.pack === (exp[s.level] === 2) && s.shown === s.level && s.phases >= 6 && (!s.pack || (s.reg <= LIMIT.reg && s.conn <= LIMIT.conn && !s.dup)), `stages ${JSON.stringify(s.stage)}${s.ev ? ', event restage ' + s.ev.join('->') : ''}, ${s.phases} phases in 36 s` + (s.pack ? `, registration ${f2(s.reg)} px` : ''));
    await close(p); }

  // ---------------------------------------------------------------- 11 fault controls: each fault is detected by its check, the clean run passes it
  { const measure = async (hash, fault, viaApi) => { const p = await open('mine=40' + (hash ? '&' + hash : '')), r = await p.evaluate(async ([fault, viaApi]) => { const E = EFWorldPage, S = E.S, out = {}; if (viaApi && fault) E.setFault(fault, true);
        const run = T.run(40, 1.1, 2); out.reg = run.reg; out.regAt = run.regAt; out.conn = run.conn; out.connAt = run.connAt; out.dup = run.dup.length; if (!fault || fault === 'duplicateLoad') { let n = 0; while (S.mine.ph !== 'tip' && n++ < 12000) T.step(S.DT); for (let i = 0; i < 480; i++) { T.step(S.DT); out.dup += T.ids(T.draw()).dup.length; } }       /* every simulation step of one tipping */ const pr0 = T.draw(3, [3.1, 4.5, 1.2]); out.fronts = pr0.layers.front;
        // sense of rotation of the sheaves against the simulation over a piece of rope travel
        let n = 0; while (Math.abs(S.mine.zV) < 0.05 && n++ < 8000) T.step(S.DT); const a = T.draw().angles; T.step(0.4); const c = T.draw().angles; out.sense = Math.sign(c.sheave1 - a.sheave1) === Math.sign(c.expected.sheave1 - a.expected.sheave1) && Math.sign(c.sheave2 - a.sheave2) === Math.sign(c.expected.sheave2 - a.expected.sheave2) && Math.abs(c.sheave1 - a.sheave1) > 0.01; return out; }, [fault, viaApi]); await close(p); return r; };
    const clean = await measure('', null), judge = { drift: r => r.reg > LIMIT.reg, wrongRotation: r => !r.sense, detachedRope: r => r.conn > LIMIT.conn, noFront: r => r.fronts === 0, duplicateLoad: r => r.dup > 0 };
    data.faults = { clean }; ok('fault controls: the clean run passes all five checks', clean.reg <= LIMIT.reg && clean.sense && clean.conn <= LIMIT.conn && clean.fronts >= 20 && clean.dup === 0, `registration ${f2(clean.reg)} px, rotation ${clean.sense ? 'right' : 'wrong'}, connections ${f2(clean.conn)} px, ${clean.fronts} occluder layers, ${clean.dup} lumps twice`);
    for (const f of Object.keys(judge)) for (const api of [false, true]) { const r = await measure(api ? '' : 'fault=' + f, f, api); data.faults[f + (api ? ' (setFault)' : ' (hash)')] = r;
      ok(`fault "${f}" ${api ? 'through EFWorldPage.setFault' : 'through the hash'} is detected`, judge[f](r), `registration ${f2(r.reg)} px, rotation ${r.sense ? 'right' : 'wrong'}, connections ${f2(r.conn)} px${r.conn > LIMIT.conn ? ' (' + r.connAt + ')' : ''}, ${r.fronts} occluder layers, ${r.dup} lumps twice`); } }

  // ---------------------------------------------------------------- 12 nothing from outside the file; the page is complete before EFWorldPage exists
  { const p = await open('mine=40', null, null, true), r = await p.evaluate(() => { const pk = window.EFMinePack, pr = T.draw(2); return { pack: !!pk, err: window.EFMinePackError || null, imgs: pk ? Object.keys(pk.img).map(k => pk.img[k].complete && pk.img[k].naturalWidth > 0) : [], probe: !!pr, res: performance.getEntriesByType('resource').map(e => e.name.slice(0, 60)), tags: document.querySelectorAll('script[src],link[href],img[src]:not([src^="data:"])').length, run: T.run(6, 1, 2).reg }; });
    data.offline = r;
    ok('offline: with every address other than the file itself blocked the page starts and draws the mine from the pack', r.pack && !r.err && r.imgs.length === 5 && r.imgs.every(Boolean) && r.probe && r.run <= LIMIT.reg, `${r.imgs.length} pictures decoded before the page object existed`);
    ok('offline: the page asks for nothing outside its own file (all runs of this test)', requests.length === 0 && r.res.length === 0 && r.tags === 0, requests.length ? requests.slice(0, 3).join(' ') : `0 requests, 0 resource entries, 0 tags with an outside source`); await close(p);
    const src = fs.readFileSync(HTML, 'utf8'); ok('the built page contains no fetch, XMLHttpRequest, storage, outside script or stylesheet', !/\bfetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|indexedDB|<script[^>]+src=|<link[^>]+href=|https?:\/\//.test(src), `${(src.length / 1024).toFixed(0)} KB`); data.fileBytes = fs.statSync(HTML).size; }

  ok('no page error and no console error in any run', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); const secs = (Date.now() - t00) / 1000; ok('the whole test takes less than 10 minutes', secs < 600, secs.toFixed(0) + ' s');
  const passed = results.filter(r => r.pass).length; console.log(`\n${passed}/${results.length} checks passed, ${fails} failed, ${secs.toFixed(0)} s (headless desktop browser)`);
  if (REPORT) { fs.mkdirSync(REPORT, { recursive: true }); fs.writeFileSync(path.join(REPORT, 'mine.browser.json'), JSON.stringify({ passed, total: results.length, seconds: secs, limits: LIMIT, results, data }, null, 1));
    fs.writeFileSync(path.join(REPORT, 'mine.browser.md'), ['# Mine of levels 40 to 59 on the world page: browser test', '', `${passed} of ${results.length} checks passed, ${secs.toFixed(0)} s, headless desktop browser (no device).`, '', '| result | check | measured |', '|---|---|---|', ...results.map(r => `| ${r.pass ? 'ok' : 'FAIL'} | ${r.name} | ${r.detail.replace(/\|/g, '/')} |`), '', '```', ...log, '```', ''].join('\n')); }
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
