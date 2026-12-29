// Audit of the older factory picture, the app shell around it and the packed pages (TASK-003a, rows A01, A02, A08, A15, A16, A17).
//   node tests/audit.legacy.js [--root <prototype folder>] [--json <file>] [--no-faults]
// --root: check the built pages of another checkout (used to measure the state before a correction).
// Every group measures first, then repeats the measurement with a fault planted in the open page (never in a source file)
// and expects the check to fail; the fault is taken out again. Needs Playwright (NODE_PATH) and the built pages:
//   node tools/handover/build.js && node tools/build.js
// Desktop Chromium without a head: none of this is a measurement on a phone.
'use strict';
const path = require('node:path'), fs = require('node:fs'), crypto = require('node:crypto');
const { chromium } = require('playwright');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : ''; };
const ROOT = path.resolve(arg('--root') || path.join(__dirname, '..')), FAULTS = !process.argv.includes('--no-faults');
const DIST = path.join(ROOT, 'dist/EndlessFactory-Visual-001.html'), HAND = path.join(ROOT, 'handover');
const results = [], numbers = {};
const ok = (group, name, pass, detail) => { results.push({ group, name, pass: !!pass, detail: detail === undefined ? '' : String(detail) }); console.log((pass ? 'ok   ' : 'FAIL ') + group + ' · ' + name + (detail === undefined ? '' : '  [' + detail + ']')); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const PORTRAIT = [[320, 568], [360, 640], [412, 915]], LANDSCAPE = [[568, 320], [640, 360], [915, 412]];

(async () => {
  const browser = await chromium.launch(), outside = [], errors = [];
  const open = async (file, hash, size, opt) => {
    const o = opt || {}, context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: o.dpr || 2, hasTouch: true, isMobile: true, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    await context.setOffline(true);
    if (o.init) await context.addInitScript(o.init);
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(path.basename(file) + ': ' + e)); page.on('console', m => { if (m.type() === 'error' && !/net::ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push(path.basename(file) + ': ' + m.text()); });
    page.on('request', r => { if (!/^(file|data|about|blob):/.test(r.url())) outside.push(r.url()); });
    await page.goto('file://' + file + (hash ? '#' + hash : ''));
    if (file === DIST) await page.waitForFunction(() => window.VPapp && window.VPapp.perf.started !== null && VP.art.ready);
    return page;
  };
  // Helpers that live in the page. Nothing here uses a function added by the correction, so the same measurement runs on the earlier state.
  const helpers = () => {
    const a = window.VPapp, sc = a.scene, sim = a.sim, T = window.AUD = {};
    T.quiet = () => { a.set.calm(true); a.set.weather('clear'); a.set.light('day'); sc.snow = 0; sc.wet = 0; sc.parts.length = 0; sc.texts.length = 0; sc.selected = ''; sim.events.length = 0; };
    T.stages = (m, f, d, art) => { VP.art.on = art; sim.levels.mine = VP.STAGES[m]; sim.levels.furnace = VP.STAGES[f]; sim.levels.depot = VP.STAGES[d]; sim.build = null; VP.dropSprites(); sc.painted = null; };
    // the workers as the frame paints them: [seed, world x, world y, step]
    T.crew = dt => { const keep = VP.drawWorker, out = []; VP.drawWorker = (g, x, y, s, seed, step) => { const u = (x - sc.ox) / (20 * sc.s), v = (y - sc.oy) / (10 * sc.s); out.push([seed, (u + v) / 2, (v - u) / 2, step]); }; try { sc.frame(dt || 0); } finally { VP.drawWorker = keep; } return sc.workers.map(w => out.find(q => q[0] === w.seed)).filter(Boolean); };   // in the order of the workers, whatever the order of painting; the one at the hand cart (seed 4) is left out
    T.depotBox = d => { const L = VP.LAYOUT.depot, x0 = [0.6, 0.4, 0.3, 0.2, 0.1][d], x1 = [3.2, 3.6, 3.7, 4.0, 4.4][d], y0 = [1.3, 1.0, 0.8, 0.6, 0.4][d], y1 = [3.6, 4.0, 4.2, 4.3, 4.4][d]; return [L.x + x0, L.y + y0, L.x + x1, L.y + y1, [1.25, 1.5, 1.6, 1.9, 2.2][d]]; };
    // the visible picture of each building: its own pixels, the nearest building first
    T.masks = () => { const m = {}; for (const n of ['mine', 'furnace', 'depot']) { const sp = VP.buildingSprites(n, sc.stages()[n], sc.s), L = VP.LAYOUT[n], o = sp.off || [0, 0], q = sc.W(L.x + o[0], L.y + o[1], 0); m[n] = [sp.front, sp.back].filter(Boolean).map(part => ({ x: Math.round(q[0] - part.ax), y: Math.round(q[1] - part.ay), d: part.canvas.getContext('2d').getImageData(0, 0, part.canvas.width, part.canvas.height) })); } return m; };
    T.alpha = (masks, n, px, py) => Math.max(...masks[n].map(k => { const x = px - k.x, y = py - k.y; return x >= 0 && y >= 0 && x < k.d.width && y < k.d.height ? k.d.data[(y * k.d.width + x) * 4 + 3] : 0; }));
    T.hit = () => { sc.frame(0); const masks = T.masks(), res = {}; let worstRight = 100, wrong = 0;
      for (const n of ['mine', 'furnace', 'depot']) { let tot = 0, right = 0, bad = 0; for (let y = 0; y < sc.h; y += 4) for (let x = 0; x < sc.w; x += 4) { const al = ['depot', 'furnace', 'mine'].map(k => T.alpha(masks, k, x, y)); if (al.some(v => v > 16 && v < 240)) continue;   // a half-covered pixel on an outline belongs to either side
        if (['depot', 'furnace', 'mine'][al.findIndex(v => v >= 240)] !== n) continue; tot++; const h = sc.hit(x, y); if (h === n) right++; else if (h) bad++; } res[n] = [tot, tot ? Math.round(right / tot * 1000) / 10 : 100, tot ? Math.round(bad / tot * 1000) / 10 : 0]; worstRight = Math.min(worstRight, res[n][1]); wrong = Math.max(wrong, res[n][2]); }
      return { res, worstRight, wrong }; };
  };

  // ---------------------------------------------------------------- A16 packed pages
  {
    const page = await open(DIST, 'level=40', [412, 915]);
    const emb = await page.evaluate(() => ({ mech: VP.MECH_SRC, world: VP.WORLD_SRC }));
    for (const [k, f] of [['mech', 'mechanism-preview.html'], ['world', 'world-preview.html']]) {
      const file = fs.readFileSync(path.join(HAND, f), 'utf8');
      ok('packed', `the ${f} inside the app page is the standalone file, byte for byte`, sha(emb[k]) === sha(file), sha(file).slice(0, 12) + ' · ' + file.length + ' characters');
      if (FAULTS) ok('packed', `planted fault: one changed character in ${f} is noticed`, sha(emb[k]) !== sha(file.replace('<', '< ')));
    }
    const html = fs.readFileSync(DIST, 'utf8');
    ok('packed', 'the app page names no other file and no address', !/<script src=|<link rel="stylesheet"/.test(html) && !/https?:\/\//.test(html.replace(/http:\/\/www\.w3\.org\/[0-9a-zA-Z/.#-]+/g, '')));
    // both overlays opened and closed again: nothing asked from outside, the factory stands still meanwhile and goes on afterwards
    for (const label of ['Ganze Welt', 'Mechanik']) {
      await page.tap('#gear'); await page.locator('#menu .seg button', { hasText: label }).tap(); await page.waitForTimeout(label === 'Mechanik' ? 900 : 2200);
      const fr = page.frames().find(f => f !== page.mainFrame()), inside = fr ? await fr.evaluate(() => ({ w: innerWidth, h: innerHeight, world: !!window.EFWorldPage, canvas: !!document.querySelector('canvas') })) : null;
      const still = await page.evaluate(() => { const t = VPapp.sim.t; return new Promise(r => setTimeout(() => r(VPapp.sim.t === t), 300)); });
      const close = await page.locator('#mech > button').boundingBox();
      ok('packed', `"${label}" opens inside the app, the factory behind it stands still, the close button is a full touch target`, inside && inside.canvas && still && close.height >= 48 && close.y + close.height <= 915, JSON.stringify(inside));
      await page.locator('#mech > button').tap();
      ok('packed', `"${label}" closed: the factory runs again`, await page.evaluate(() => { const t = VPapp.sim.t; return new Promise(r => setTimeout(() => r(!document.getElementById('mech') && VPapp.sim.t > t), 400)); }));
    }
    await page.context().close();
    for (const f of ['world-preview.html', 'mechanism-preview.html', 'screens-harness.html']) { const p = await open(path.join(HAND, f), '', [412, 915]); await p.waitForTimeout(1500); await p.context().close(); }
    ok('packed', 'app page, both overlays and the three standalone pages: no request leaves the device', outside.length === 0, outside.length + ' requests');
    if (FAULTS) { const p = await open(DIST, 'level=40', [412, 915]), n = outside.length; await p.evaluate(() => { const i = new Image(); i.src = 'http://audit.invalid/x.png'; document.body.appendChild(i); }); await p.waitForTimeout(300); ok('packed', 'planted fault: a picture asked from an address is counted', outside.length > n); outside.length = n; await p.context().close(); }
  }

  // ---------------------------------------------------------------- A01 projection and registration, A15 hit regions
  {
    const page = await open(DIST, 'level=40&fixed=1&quality=low', [412, 915]); await page.evaluate(helpers);
    // Landmarks through the real frame: the marks of "Anschlusspunkte zeigen" against the projection of the world page
    // (60 / 30 / 60 * sqrt(1.5) per tile at 3 picture pixels per design pixel), on both ground axes and in height.
    const proj = await page.evaluate(() => { const a = VPapp, sc = a.scene, L = VP.LAYOUT; AUD.quiet(); AUD.stages(1, 1, 1, false); a.set.ports(true); sc.frame(0);
      const d = sc.g.getImageData(0, 0, sc.w, sc.h).data, k = sc.s / 3, out = [];
      for (const [name, p] of [['beltFrom', L.beltFrom], ['beltTo', L.beltTo], ['mould', L.mould], ['bedFrom', L.bedFrom], ['pallet', L.pallet]]) {
        const ex = sc.ox + (p[0] - p[1]) * 60 * k, ey = sc.oy + ((p[0] + p[1]) * 30 - p[2] * 60 * Math.sqrt(1.5)) * k; let sx = 0, sy = 0, n = 0;
        for (let y = Math.round(ey - 4 * sc.s); y <= ey + 4 * sc.s; y++) for (let x = Math.round(ex - 4 * sc.s); x <= ex + 4 * sc.s; x++) { const i = (y * sc.w + x) * 4; if ((Math.abs(d[i] - 0x35) < 30 && Math.abs(d[i + 1] - 0xc8) < 30 && Math.abs(d[i + 2] - 0xff) < 30) || (Math.abs(d[i] - 0xff) < 30 && Math.abs(d[i + 1] - 0x4f) < 30 && Math.abs(d[i + 2] - 0xd8) < 30)) {   /* the planned mark (blue) or, painted over it at the same place, the used one (pink) */ sx += x + 0.5; sy += y + 0.5; n++; } }
        out.push([name, n, n ? Math.hypot(sx / n - ex, sy / n - ey) : 99]);
      }
      a.set.ports(false); return out; });
    numbers.projection = proj;
    ok('projection', 'five planned connection places are painted where the shared projection puts them (both ground axes and height, 1 px)', proj.every(q => q[1] > 10 && q[2] <= 1), proj.map(q => q[0] + ' ' + q[2].toFixed(2) + ' px').join(', '));
    // The delivered pictures of level 40 lie where their own connection places say (anchor 512,300 of 1024, 3 picture pixels per design pixel).
    const reg = fault => page.evaluate(fault => { const a = VPapp, sc = a.scene; AUD.quiet(); AUD.stages(2, 2, 2, true); const out = {};
      for (const n of ['mine', 'furnace']) { const sp = VP.buildingSprites(n, 2, sc.s).front; if (fault) sp.ax += 6 * sc.s; sc.frame(0); if (fault) sp.ax -= 6 * sc.s;
        const src = sp.canvas.getContext('2d').getImageData(0, 0, sp.canvas.width, sp.canvas.height), f = sp.canvas.width / 1024, an = sc.A(n, [512, 300]), cv = sc.g.getImageData(0, 0, sc.w, sc.h); let tot = 0, same = 0;
        for (let y = 0; y < src.height; y += 3) for (let x = 0; x < src.width; x += 3) { const i = (y * src.width + x) * 4; if (src.data[i + 3] < 255) continue; const px = Math.round(an[0] - 512 * f) + x, py = Math.round(an[1] - 300 * f) + y; if (px < 0 || py < 0 || px >= sc.w || py >= sc.h) continue; const j = (py * sc.w + px) * 4; tot++; if (Math.abs(cv.data[j] - src.data[i]) + Math.abs(cv.data[j + 1] - src.data[i + 1]) + Math.abs(cv.data[j + 2] - src.data[i + 2]) < 30) same++; }
        out[n] = [tot, Math.round(same / tot * 1000) / 10, Math.round(Math.abs(f - sc.s / 3) * 512 * 100) / 100]; }
      return out; }, fault);
    const r0 = await reg(false); numbers.registration = r0;
    const regOk = r => r.mine[1] >= 90 && r.furnace[1] >= 60 && r.mine[2] < 1;   // the furnace stands partly behind the warehouse and carries the fire, so fewer of its pixels reach the frame unchanged
    ok('projection', 'painted mine and furnace: the frame shows their pixels at the place their anchor gives ([opaque pixels sampled, % unchanged in the frame, scale error at the picture edge in px]; mine 90 %, furnace 60 %, 1 px)', regOk(r0), JSON.stringify(r0));
    if (FAULTS) { const r1 = await reg(true); ok('projection', 'planted fault: a picture moved by 6 design pixels is noticed', !regOk(r1), JSON.stringify(r1)); }
    // Hit regions against what is painted, every stage, code-drawn and painted.
    const hits = {}; let worst = 100, wrong = 0;
    for (const [key, st, art] of [['1', 0, false], ['20', 1, false], ['40', 2, false], ['40 painted', 2, true], ['60', 3, false], ['80', 4, false]]) {
      const h = await page.evaluate(([st, art]) => { AUD.quiet(); AUD.stages(st, st, st, art); return AUD.hit(); }, [st, art]); hits[key] = h.res; worst = Math.min(worst, h.worstRight); wrong = Math.max(wrong, h.wrong);
    }
    numbers.hit = hits;
    ok('hit', 'a tap on a visible pixel of a building chooses that building (six looks, every 4th pixel; [pixels, % right, % another building])', worst >= 99.5 && wrong === 0, 'worst right ' + worst + ' %, worst wrong ' + wrong + ' % · ' + JSON.stringify(hits));
    if (FAULTS) { const h = await page.evaluate(() => { const sc = VPapp.scene, keep = sc.hit; sc.hit = (x, y) => keep.call(sc, x + 40 * sc.s, y); try { return AUD.hit(); } finally { sc.hit = keep; } }); ok('hit', 'planted fault: a hit area projected 40 design pixels to the side is noticed', !(h.worstRight >= 99.5 && h.wrong === 0), 'worst right ' + h.worstRight + ' %'); }
    const tapMiss = await page.evaluate(() => { const sc = VPapp.scene; return [sc.hit(3, 3), sc.hit(sc.w - 3, sc.h - 3)]; });
    ok('hit', 'a tap far from every building chooses nothing', tapMiss[0] === '' && tapMiss[1] === '');
    await page.context().close();
  }

  // ---------------------------------------------------------------- A08 workers: depth order, paths, motion
  {
    const page = await open(DIST, 'level=80&fixed=1&quality=high&art=procedural', [412, 915]); await page.evaluate(helpers);
    // (1) A worker behind the left wall of the warehouse must be covered by it. Reference: a ray from the worker towards the
    // camera (direction 1, 1, sqrt(2)*tan 30) against the box of the walls. Measured: the pixels of the frame that change
    // when only this worker is taken away. Stages 40, 60, 80 (earlier sheds have open sides, there the box says nothing).
    const order = fault => page.evaluate(fault => { const a = VPapp, sc = a.scene, out = [], keepBehind = sc.behind; AUD.quiet(); if (fault && keepBehind) sc.behind = () => false;
      const w = sc.workers[1], keep = [w.path, w.art, w.at, w.pos, w.wait];
      const shot = (x, y, lx, ly) => { w.path = w.art = [[x, y], [x + 0.001, y]]; w.at = 0; w.pos = 0; w.wait = 5; sc.frame(0); const q = sc.W(lx, ly, 0), s = sc.s, x0 = Math.round(q[0] - 5 * s), y0 = Math.round(q[1] - 16 * s); return sc.g.getImageData(x0, y0, Math.round(10 * s), Math.round(18 * s)); };
      try { for (const d of [2, 3, 4]) { AUD.stages(d, d, d, false); const B = AUD.depotBox(d);
        for (const [x, y] of [[11.85, 7.4], [12.0, 7.6], [11.6, 7.0], [11.0, 7.3], [12.0, B[3] + 0.6], [13.5, B[3] + 0.5]]) {
          // e: how far the ray must stay inside the wall (hidden for certain) or may come near it (clear for certain); a body is wider than a ray
          const blocked = (z, e) => { const t = B[0] - x; if (t < 0) return x < B[2] + e && y < B[3] + e && x > B[0] - e && y > B[1] - e; const yy = y + t, zz = z + t * 0.8165; return yy > B[1] - e && yy < B[3] + e && zz < B[4] + e; };
          const A = shot(x, y, x, y), Z = shot(-60, -60, x, y); let diff = 0; for (let i = 0; i < A.data.length; i += 4) if (Math.abs(A.data[i] - Z.data[i]) + Math.abs(A.data[i + 1] - Z.data[i + 1]) + Math.abs(A.data[i + 2] - Z.data[i + 2]) > 24) diff++;
          out.push({ stage: d, x, y, hiddenByWall: blocked(0.05, -0.3) && blocked(0.55, -0.3), clear: !blocked(0.05, 0.3) && !blocked(0.55, 0.3) && !(x < B[2] && y < B[3]), seen: Math.round(diff / (40 * sc.s * sc.s) * 100) / 100 });
        } } }
      finally { [w.path, w.art, w.at, w.pos, w.wait] = keep; if (keepBehind) sc.behind = keepBehind; }
      return out; }, fault);
    const judge = list => ({ over: list.filter(q => q.hiddenByWall && q.seen > 0.05), lost: list.filter(q => q.clear && q.seen < 0.6) });
    const o0 = await order(false), j0 = judge(o0); numbers.workerOrder = o0;
    ok('workers', 'a worker behind the warehouse wall is covered by the warehouse, a worker in front of it is seen whole (3 stages x 6 places; seen = share of his body in the frame)', j0.over.length === 0 && j0.lost.length === 0 && o0.some(q => q.hiddenByWall) && o0.some(q => q.clear), 'painted over the wall: ' + JSON.stringify(j0.over) + ' · missing in front: ' + JSON.stringify(j0.lost));
    if (FAULTS) { const j1 = judge(await order(true)); ok('workers', 'planted fault: every worker painted after the buildings (far over near) is noticed', j1.over.length > 0, j1.over.length + ' places'); }
    // (2) The rounds, as the frame uses them, against everything that stands or drives there: all 125 mixes of stages, painted
    // and code-drawn. Clearances in tiles (1 tile = 2 m); a body is 0.1 tile wide to either side.
    const paths = fault => page.evaluate(fault => { const a = VPapp, sc = a.scene, L = VP.LAYOUT, bad = {}, min = { depot: 9, furnace: 9, mine: 9, bed: 9, belt: 9, craneLeg: 9, hookLane: 9 }; let road = 0, rail = 0, samples = 0; AUD.quiet();
      const keep = sc.workers.map(w => [w.path, w.art, w.at, w.pos, w.wait]); if (fault) { sc.workers[1].path = [[8.9, 7.1], [11.4, 7.2], [12.2, 7.4], [10.0, 7.6]]; sc.workers[2].path = [[12.3, 9.7], [15.1, 9.6], [15.5, 11.3], [11.8, 11.4]]; }
      const segPt = (A, B, q) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((q[0] - A[0]) * dx + (q[1] - A[1]) * dy) / l)) : 0; return Math.hypot(A[0] + dx * t - q[0], A[1] + dy * t - q[1]); };
      const polyPt = (pts, q) => { let m = 9; for (let i = 1; i < pts.length; i++) m = Math.min(m, segPt(pts[i - 1], pts[i], q)); return m; };
      const rectPt = (r, q) => { const dx = Math.max(r[0] - q[0], 0, q[0] - r[2]), dy = Math.max(r[1] - q[1], 0, q[1] - r[3]); return dx || dy ? Math.hypot(dx, dy) : -Math.min(q[0] - r[0], r[2] - q[0], q[1] - r[1], r[3] - q[1]); };
      const note = (k, v, what) => { if (v < min[k]) min[k] = v; if (v < { depot: 0.15, furnace: 0.15, mine: 0.15, bed: 0.1, belt: 0.1, craneLeg: 0.3, hookLane: 0.3 }[k]) bad[k + ' ' + what] = Math.round(v * 100) / 100; };
      try { for (let m = 0; m < 5; m++) for (let f = 0; f < 5; f++) for (let d = 0; d < 5; d++) for (const art of [true, false]) {
        AUD.stages(m, f, d, art); const ya = sc.yardArt(), laneY = ya ? ya.laneY : L.roadY, bed = sc.bedPath(), bp = sc.beltPath(), dA = sc.isArt('depot');
        const pick = ya ? ya.pick : [L.pallet[0] - 0.6, L.pallet[1] + 0.15], near = ya ? ya.near : pick[1] - 0.45, far = d >= 3 ? L.railY + 0.75 : laneY + 0.85, crane = d >= 2;
        // ground plans: the code-drawn buildings have one (the warehouse from this file's own table, mine and furnace from the page where it gives one); a painted picture has none, so nothing is claimed for it here
        const feet = n => { if (sc.isArt(n)) return null; const g = sc.at(n), dy = VP.buildingSprites(n, sc.stages()[n], sc.s).dyn; return n === 'depot' ? AUD.depotBox(d).slice(0, 4) : dy.foot ? [g.x + dy.foot[0], g.y + dy.foot[1], g.x + dy.foot[2], g.y + dy.foot[3]] : null; };
        const boxes = { depot: feet('depot'), furnace: feet('furnace') }, mg = sc.at('mine');
        // the code-drawn mine is several things on the ground (read from src/buildings.js): rock with the entrance, head frame, hopper legs, engine house or hand winch, sorting house
        const mineParts = sc.isArt('mine') ? [] : [[0, 0, 2.8, 1.8], [0.88, 1.98, 2.12, 3.22], [3.1, 1.75, 3.95, 2.45], m >= 2 ? [0.1, 3.3, 1.35, 4.3] : [0.2, 3.45, 0.5, 3.75]].concat(m >= 3 ? [[2.3, 0.2, 3.8, 1.5]] : []).map(r => [mg.x + r[0], mg.y + r[1], mg.x + r[2], mg.y + r[3]]);
        for (let c = 0; c < 4; c++) for (let t = 0; t < 1; t += 0.05) { sc.workers.forEach(w => { w.at = c; w.pos = t; w.wait = 0; }); const crew = AUD.crew(0); if (crew.length < 3) throw new Error('three workers expected at the high setting');
          crew.forEach((q, i) => { const p = [q[1], q[2]], what = `worker ${i + 1} (${m}${f}${d}${art ? 'p' : 'c'})`; samples++;
            for (const n in boxes) if (boxes[n]) note(n, rectPt(boxes[n], p), what); for (const r of mineParts) note('mine', rectPt(r, p), what);
            note('bed', polyPt(bed, p) - 0.24, what); note('belt', segPt(bp.from, bp.to, p) - 0.26, what);
            if (crane) { for (const l of [[pick[0] - 0.55, near], [pick[0] + 0.55, near], [pick[0] - 0.55, far], [pick[0] + 0.55, far]]) note('craneLeg', Math.hypot(l[0] - p[0], l[1] - p[1]), what); note('hookLane', segPt([pick[0], pick[1]], [pick[0], laneY], p), what); }
            if (Math.abs(p[1] - laneY) < 0.55) road++; if (d >= 3 && !dA && Math.abs(p[1] - L.railY) < 0.5) rail++; }); } } }
      finally { sc.workers.forEach((w, i) => { [w.path, w.art, w.at, w.pos, w.wait] = keep[i]; }); }
      for (const k in min) min[k] = Math.round(min[k] * 100) / 100;
      return { min, road, rail, samples, bad: Object.keys(bad).length, firstBad: Object.entries(bad).slice(0, 6) }; }, fault);
    const p0 = await paths(false); numbers.workerPaths = p0;
    ok('workers', 'no round enters a building, the belt, the cooling bed, the road, the track or the place under the crane (250 mixes of stages; least distances in tiles)', p0.bad === 0 && p0.road === 0 && p0.rail === 0, JSON.stringify(p0));
    if (FAULTS) { const p1 = await paths(true); ok('workers', 'planted fault: the two earlier rounds put back are noticed', p1.bad > 0 && p1.road > 0, `samples on the road ${p1.road}, least distance to the warehouse ${p1.min.depot}, to a crane leg ${p1.min.craneLeg}`); }
    // (3) Legs move only with the body; a vehicle shakes only while it drives.
    const motion = fault => page.evaluate(fault => { const a = VPapp, sc = a.scene, sim = a.sim, keepGait = sc.gait; AUD.quiet(); AUD.stages(4, 4, 4, false); a.set.calm(false); if (fault && keepGait) sc.gait = () => sc.t * 9;
      sc.workers.forEach(w => { w.wait = 0; w.pos = 0.4; });
      const run = mode => { sim.mode = mode; const list = []; for (let i = 0; i < 12; i++) list.push(AUD.crew(1 / 30)); let slid = 0, onSpot = 0; for (let i = 1; i < list.length; i++) list[i].forEach((q, k) => { const p = list[i - 1][k], moved = Math.hypot(q[1] - p[1], q[2] - p[2]) > 1e-9, stepped = Math.abs(q[3] - p[3]) > 1e-9; if (moved && !stepped && q[3] !== 0 && p[3] !== 0) slid++; if (!moved && stepped && q[3] !== 0 && p[3] !== 0) onSpot++; }); return { slid, onSpot }; };
      // the vehicle: halted half-way while everything is stopped
      const truck = () => { sim.mode = 'stopped'; sim.truck.state = 'arriving'; sim.truck.pos = 0.5; sim.truck.rail = false; const car = VP.vehicle('truck', sc.s).canvas, keep = sc.g.drawImage, ys = new Set(); sc.g.drawImage = function (im, x, y) { if (im === car) ys.add(Math.round(y * 100)); return keep.apply(this, arguments); }; try { for (let i = 0; i < 10; i++) sc.frame(1 / 30); } finally { sc.g.drawImage = keep; } return ys.size; };
      try { return { stopped: run('stopped'), running: run('medium'), truckHeights: truck() }; } finally { if (keepGait) sc.gait = keepGait; sim.mode = 'medium'; sim.truck.state = 'away'; sim.truck.wait = 2; a.set.calm(true); } }, fault);
    const m0 = await motion(false); numbers.motion = m0;
    ok('workers', 'a halted worker does not walk on the spot, a walking one does not slide; a halted lorry does not shake', m0.stopped.onSpot === 0 && m0.running.slid === 0 && m0.running.onSpot === 0 && m0.truckHeights === 1, JSON.stringify(m0));
    if (FAULTS) { const m1 = await motion(true); ok('workers', 'planted fault: legs driven by the clock instead of the distance are noticed', m1.stopped.onSpot > 0, JSON.stringify(m1.stopped)); }
    await page.context().close();
  }

  // ---------------------------------------------------------------- A15 layout, touch targets, text; A17 resize, rotation, caches
  {
    const measure = page => page.evaluate(() => { const $ = id => document.getElementById(id), r = e => e.getBoundingClientRect(), sc = VPapp.scene, cv = $('scene'), box = r(cv), cards = r($('cards'));
      const buttons = [...document.querySelectorAll('button')].filter(e => e.offsetParent && !e.closest('#menu')), ratio = cv.width / box.width;
      return { page: document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight,
        outside: buttons.filter(e => { const q = r(e); if (e.closest('#cards')) return q.left < -0.5 || q.right > innerWidth + 0.5; return q.left < -0.5 || q.top < -0.5 || q.right > innerWidth + 0.5 || q.bottom > innerHeight + 0.5; }).map(e => (e.id || e.textContent.trim().slice(0, 10)) + ' ' + [r(e).left, r(e).top, r(e).right, r(e).bottom].map(Math.round)),
        small: buttons.filter(e => { const q = r(e), b = getComputedStyle(e, '::before'), grow = b.content !== 'none' && b.position === 'absolute' ? -(parseFloat(b.top) || 0) - (parseFloat(b.bottom) || 0) : 0; return q.width < 48 || q.height + grow < 48; })   /* a button may carry a larger invisible touch area (::before) */.map(e => (e.id || e.textContent.trim().slice(0, 10)) + ' ' + Math.round(r(e).width) + 'x' + Math.round(r(e).height)),
        cut: [...document.querySelectorAll('.card .text div, .card h3, .buy span, .buy small, #nav span, .counter b, h1, #temp')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent),
        stage: [Math.round(box.width), Math.round(box.height)], fullBuy: [...document.querySelectorAll('.buy')].filter(e => r(e).top >= cards.top - 0.5 && r(e).bottom <= cards.bottom + 0.5).length,
        backing: Math.abs(cv.width - box.width * ratio) <= 1 && Math.abs(cv.height - box.height * ratio) <= 1.5 && sc.w === cv.width && sc.h === cv.height, ground: !!sc.ground && sc.ground.width === cv.width && sc.ground.height === cv.height, s: sc.s, ratio: Math.round(ratio * 100) / 100,
        overlays: ['watch', 'note'].map(id => { const q = r($(id)); return q.left >= box.left - 0.5 && q.right <= box.right + 0.5 && q.top >= box.top - 0.5 && q.bottom <= box.bottom + 0.5; }).every(Boolean) }; });
    const layout = {}; let all = true, land = true;
    for (const [w, h] of PORTRAIT.concat(LANDSCAPE)) for (const dpr of w === 412 ? [1, 2, 3] : [2]) {
      const page = await open(DIST, 'level=40', [w, h], { dpr }), m = await measure(page), key = w + 'x' + h + '@' + dpr; layout[key] = m;
      const good = m.page && !m.outside.length && !m.small.length && !m.cut.length && m.backing && m.ground && m.overlays && m.stage[1] >= 120;
      if (!good) all = false;
      if (w > h && !(m.stage[1] >= 0.55 * h && m.fullBuy >= 1)) land = false;
      await page.context().close();
    }
    numbers.layout = layout;
    const brief = Object.entries(layout).map(([k, m]) => `${k}: picture ${m.stage.join('x')}, whole buy buttons ${m.fullBuy}` + (m.outside.length ? ', outside: ' + m.outside.join('; ') : '') + (m.small.length ? ', small: ' + m.small.join('; ') : '') + (m.cut.length ? ', cut: ' + m.cut.join('; ') : '') + (m.backing ? '' : ', canvas does not fit its box')).join(' | ');
    ok('layout', 'six screen sizes, pixel ratios 1 to 3: nothing scrolls or leaves the screen, every button is a 48 px target, no text is cut, the canvas fits its box, labels stay on the picture', all, brief);
    ok('layout', 'held sideways the factory keeps at least 55 % of the height and at least one whole buy button is in view', land, LANDSCAPE.map(([w, h]) => `${w}x${h}: ${layout[w + 'x' + h + '@2'].stage.join('x')}, ${layout[w + 'x' + h + '@2'].fullBuy}`).join(' | '));
    if (FAULTS) {
      const page = await open(DIST, 'level=40', [640, 360]);
      const gone = await page.evaluate(() => { let n = 0; for (const sheet of document.styleSheets) for (let i = sheet.cssRules.length - 1; i >= 0; i--) if (sheet.cssRules[i].media && /landscape/.test(sheet.cssRules[i].media.mediaText)) { sheet.deleteRule(i); n++; } window.dispatchEvent(new Event('resize')); return n; });
      await page.waitForTimeout(300); const m = await measure(page);
      ok('layout', 'planted fault: without the sideways rule the check fails', gone > 0 && !(m.stage[1] >= 0.55 * 360 && m.fullBuy >= 1), `picture ${m.stage.join('x')}, whole buy buttons ${m.fullBuy}`);
      await page.context().close();
      const p2 = await open(DIST, 'level=40', [320, 568]); await p2.evaluate(() => { document.getElementById('top').style.paddingTop = '0px'; }); const m2 = await measure(p2);
      ok('layout', 'planted fault: a button pushed over the upper edge is noticed', m2.outside.length > 0, m2.outside.join('; ')); await p2.context().close();
    }
    // Rotation and back, stage change, the label of the chosen building.
    const page = await open(DIST, 'level=40&fixed=1', [412, 915]); await page.evaluate(helpers);
    const ground = () => page.evaluate(() => { const sc = VPapp.scene, L = VP.LAYOUT; sc.frame(0); const g = sc.ground.getContext('2d'), at = (x, y) => { const q = sc.W(x, y, 0); return [...g.getImageData(Math.round(q[0]), Math.round(q[1]), 1, 1).data].slice(0, 3); }, far = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]);
      const ya = sc.yardArt(), laneY = ya ? ya.laneY : L.roadY; return { road: far(at(8, laneY), at(8, laneY + 3.6)), size: [sc.ground.width, sc.ground.height, sc.w, sc.h] }; });
    await page.evaluate(() => { AUD.quiet(); VPapp.set.calm(false); AUD.stages(2, 2, 2, true); });
    const turns = [];
    for (const [w, h] of [[412, 915], [915, 412], [412, 915], [360, 640]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(350); const m = await measure(page), g = await ground(), hit = await page.evaluate(() => { AUD.quiet(); const h = AUD.hit(); VPapp.set.calm(false); return [h.worstRight, h.wrong]; }); turns.push({ size: w + 'x' + h, backing: m.backing, ground: m.ground, road: g.road, right: hit[0], wrong: hit[1], s: m.s }); }
    numbers.turns = turns;
    ok('resize', 'turned sideways, back and resized: the canvas and the kept ground follow at once, the road is where the projection puts it, taps still meet the buildings', turns.every(t => t.backing && t.ground && t.road > 40 && t.right >= 99.5 && t.wrong === 0) && turns[0].s === turns[2].s, JSON.stringify(turns));
    const stageChange = fault => page.evaluate(async fault => { const a = VPapp, sc = a.scene, L = VP.LAYOUT, keep = VP.paintGround; AUD.quiet(); AUD.stages(1, 1, 1, false); sc.frame(0);
      const sleeper = () => { const g = sc.ground.getContext('2d'), at = x => { const q = sc.W(x, L.railY + 0.1, 0); return [...g.getImageData(Math.round(q[0]), Math.round(q[1]), 1, 1).data]; }, p = at(8.02), q = at(8.23);   /* on a sleeper and between two sleepers */ return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]); };
      const before = sleeper(); if (fault) VP.paintGround = () => {};
      try { a.set.level(60); for (let i = 0; i < 100; i++) { a.sim.step(1 / 30); sc.frame(1 / 30); } const after = sleeper(), built = !a.sim.build; a.set.level(20); for (let i = 0; i < 100; i++) { a.sim.step(1 / 30); sc.frame(1 / 30); } return { before, after, back: sleeper(), built }; } finally { VP.paintGround = keep; sc.painted = null; } }, fault);
    const c0 = await stageChange(false); numbers.stageChange = c0;
    ok('caches', 'the kept ground is painted anew on a stage change: the track appears at level 60 and is gone again at level 20', c0.built && c0.before < 30 && c0.after > 60 && c0.back < 30, JSON.stringify(c0));
    if (FAULTS) { const c1 = await stageChange(true); ok('caches', 'planted fault: a ground layer that is not painted anew (stale kept layer) is noticed', !(c1.after > 60), JSON.stringify(c1)); }
    const label = await page.evaluate(async () => { const a = VPapp; AUD.stages(2, 2, 2, true); a.sim.levels.mine = 40; const box = document.getElementById('scene').getBoundingClientRect(), L = a.scene.at('mine'), q = a.scene.W(L.x + 2.2, L.y + 2.4, 0.9), k = box.width / a.scene.w;
      document.getElementById('scene').dispatchEvent(new MouseEvent('click', { clientX: box.left + q[0] * k, clientY: box.top + q[1] * k, bubbles: true })); const first = document.getElementById('chosen').textContent; a.sim.setLevel('mine', 41); await new Promise(r => setTimeout(r, 700)); return [first, document.getElementById('chosen').textContent]; });
    ok('caches', 'the label of the chosen building follows its level', /Stufe 40$/.test(label[0]) && /Stufe 41$/.test(label[1]), label.join(' -> '));
    await page.context().close();
  }

  // ---------------------------------------------------------------- A15 reduced motion
  {
    const calm = async (hash, opt) => { const p = await open(DIST, hash, [412, 915], opt), v = await p.evaluate(() => { document.getElementById('gear').click(); const g = [...document.querySelectorAll('#menu .group')].find(e => /Weniger Bewegung/.test(e.textContent)); return [VPapp.scene.opt.calm, g.querySelector('button.on').textContent]; }); await p.context().close(); return v; };
    const a = await calm('level=40', { reduce: true }), b = await calm('level=40', {}), c = await calm('level=40&calm=false', { reduce: true });
    ok('motion', 'a device that asks for less motion opens the calm picture and the menu shows it; without the wish it moves; the address can still decide', a[0] === true && a[1] === 'An' && b[0] === false && b[1] === 'Aus' && c[0] === false, JSON.stringify([a, b, c]));
    if (FAULTS) { const d = await calm('level=40', { reduce: true, init: 'window.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });' }); ok('motion', 'planted fault: a page that cannot read the wish stays in motion (the check sees the difference)', d[0] === false, JSON.stringify(d)); }
    for (const f of ['mechanism-preview.html']) { const p = await open(path.join(HAND, f), '', [412, 859]); await p.waitForTimeout(400); const small = await p.evaluate(() => [...document.querySelectorAll('button')].map(e => e.getBoundingClientRect()).filter(q => q.height < 44 || q.width < 44).length), n = await p.evaluate(() => document.querySelectorAll('button').length); await p.setViewportSize({ width: 320, height: 512 }); await p.waitForTimeout(200); const small2 = await p.evaluate(() => [...document.querySelectorAll('button')].map(e => e.getBoundingClientRect()).filter(q => q.height < 44 || q.width < 44).length), cv = await p.evaluate(() => Math.round(document.getElementById('c').getBoundingClientRect().height)); numbers.blueprint = { buttons: n, below44at412: small, below44at320: small2, canvasHeightAt320x512: cv }; ok('layout', 'blueprint page at the size it has inside the app on a 412x915 screen: every button is at least 44 px high and wide. (On screens lower than 560 px its buttons stay 32 px high: with larger ones the drawing would fall below the 150 px that tests/mechanism.check.js asks for - recorded as open, not checked here.)', small === 0, JSON.stringify(numbers.blueprint)); await p.context().close(); }
  }

  // ---------------------------------------------------------------- recorded, not judged: where the older picture is a diagram
  // The older factory picture shows goods as counters at fixed places. These are the distances a good jumps between two
  // of its places (tiles; 1 tile = 2 m), measured from the places the frame really uses. They are listed as open in the
  // audit report; nothing here passes or fails.
  {
    const page = await open(DIST, 'level=40&fixed=1&quality=high', [412, 915]); await page.evaluate(helpers);
    numbers.diagramJumps = await page.evaluate(() => { const a = VPapp, sc = a.scene, L = VP.LAYOUT, out = {}, r = v => Math.round(v * 100) / 100; AUD.quiet();
      for (const [key, st, art] of [['1', 0, false], ['20', 1, false], ['40', 2, false], ['40 painted', 2, true], ['60', 3, false], ['80', 4, false]]) { AUD.stages(st, st, st, art);
        const bed = sc.bedPath(), end = bed[bed.length - 1], dep = sc.at('depot'), dyn = VP.buildingSprites('depot', st, sc.s).dyn, ya = sc.yardArt(), laneY = ya ? ya.laneY : L.roadY;
        const slot = art ? [dep.x + 1.25, dep.y + 3.35] : [dep.x + dyn.area[0] + 0.3, dep.y + dyn.area[1] + 0.3], pick = ya ? ya.pick : [L.pallet[0] - 0.6, L.pallet[1] + 0.15], stop = ya ? [ya.stopX, ya.laneY] : [L.truckStop[0], L.roadY], drop = [stop[0] - 0.35, laneY];
        const md = VP.buildingSprites('mine', st, sc.s).dyn, mine = sc.at('mine'), bp = sc.beltPath();
        out[key] = { bedEndToFirstStockPlace: r(Math.hypot(end[0] - slot[0], end[1] - slot[1])), firstStockPlaceToHook: r(Math.hypot(slot[0] - pick[0], slot[1] - pick[1])), hookReleaseToFirstPlaceOnLorry: r(Math.hypot(drop[0] - (stop[0] - 0.8), 0.02)), hookHeightAboveLorryBedAtRelease: r(0.55 - 0.36),
          cageTopToHopper: art ? 'shown as a 0.42 s fall' : r(Math.hypot(md.shaft[0] - 3.52, md.shaft[1] - 2.1)), hopperToBeltStart: art ? 'painted outlet' : r(Math.hypot(mine.x + 3.52 - bp.from[0], mine.y + 2.1 - bp.from[1])) }; }
      return out; });
    console.log('note diagram · distances a good jumps in the older picture (tiles): ' + JSON.stringify(numbers.diagramJumps));
    await page.context().close();
  }

  ok('pages', 'no page reported an error', errors.length === 0, errors.slice(0, 4).join(' | '));
  await browser.close();
  const failed = results.filter(r => !r.pass);
  console.log(`\n${results.length - failed.length} of ${results.length} checks passed` + (FAULTS ? ' (planted faults included: each of them must make its check fail)' : ''));
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify({ root: ROOT, results, numbers }, null, 1));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
