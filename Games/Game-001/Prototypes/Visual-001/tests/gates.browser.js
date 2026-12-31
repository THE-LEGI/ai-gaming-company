// Browser test of gates, walls and rope ends on the world page (handover/world-preview.html), TASK-003a; object rules section 4, items 4 and 5.
// Headless desktop browser; this is not phone evidence.
//   1. Opaque front surface wins (level-40 mine, drawn from the pack): bank gate against tub, by pixels. The frame is drawn four times from the
//      same state (complete, without the tub, without the gate, without both). Which of the two is nearer is decided here from the geometry of
//      the simulation alone (side of the leaf plane the tub stands on, seen from the camera), not from the drawing order. Where the nearer one
//      has pixels, the complete frame must show them. Two planted faults (gate drawn after the tub on the bank; gate drawn before the tub in the cage)
//      must be found.
//   2. The inspection view changes opacity only: the same plant is run with the fade following the zoom (100 % - 250 % - 300 % - 100 %,
//      mine off screen and back, level 40 -> 39 -> 60 -> 40), with the cutaway forced on and with it forced off. The trace of the mine (every
//      state variable of gates, tub, cage, every lump) and the gate clearances of every frame must be identical. Planted fault: the bank gate
//      stops blocking while the walls are faded; it must be found by the trace and by the clearance.
//   3. Rope ends of the stages that are drawn from primitives (levels 1, 20, 60, 80), at 100 % and 300 %, through the reversals and an
//      emergency stop: rope pixels at the cage bridle, bridle pixels down to the cage roof, rope pixels at the counterweight, at both
//      sheaves and on the span to the drum; with the walls of the engine house faded also at the drum. Planted fault: detached rope.
// Run:  NODE_PATH=/opt/node-tools/node_modules node tests/gates.browser.js [--report <dir>] [--only order|inspect|ropes]
'use strict';
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), HTML = path.join(ROOT, 'handover', 'world-preview.html'), GG = path.join(__dirname, 'lib', 'gate-geometry.js');
const argv = process.argv.slice(2), REPORT = argv.includes('--report') ? argv[argv.indexOf('--report') + 1] : null;
const ONLY = argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : null, part = n => !ONLY || ONLY === n;       // --only order | inspect | ropes
const results = [], data = { order: [], invariance: {}, ropes: [] }; let fails = 0;
const ok = (name, pass, detail) => { results.push({ name, pass: !!pass, detail: detail || '' }); if (!pass) fails++; console.log((pass ? 'ok   ' : 'FAIL ') + name + (detail ? '  [' + detail + ']' : '')); };

function inPage() {
  const T = window.T = {}, E = EFWorldPage, cv = document.getElementById('cv');
  T.step = (sec, stop) => { const S = E.S, n = Math.round(sec / S.DT); for (let i = 0; i < n; i++) { S.opt.stop = !!stop; S.step(); } };
  T.cam = (zoom, focus) => { const R = E.R; R.setCam({ z: 1, tx: 0, ty: 0 }, null); E.cam.place(R.P(focus), zoom); E.frame(1e-9); };
  T.shot = () => { E.R.draw(0); return cv.getContext('2d').getImageData(0, 0, cv.width, cv.height); };
  T.k = () => cv.width / (cv.getBoundingClientRect().width || cv.width);       // canvas pixels per CSS pixel; R.P gives canvas pixels
  T.diff = (a, b, x, y) => { const i = (y * a.width + x) * 4; return Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 24; };
  T.inPoly = (poly, x, y) => { let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (c > 0) { if (s < 0) return false; s = 1; } else if (c < 0) { if (s > 0) return false; s = -1; } } return true; };
  T.hull = pts => { pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return lo.slice(0, -1).concat(up.slice(0, -1)); };
  // ---- 1. bank gate against tub
  T.withRecipe = (edit, fn) => { const man = EFMinePack.man, keep = man.recipe; man.recipe = edit(keep.slice()); try { return fn(); } finally { man.recipe = keep; } };
  const isTub = s => /^tub_/.test(s.draw || '') || s.call === 'ore_in_tub', isGate = s => s.draw === 'bankgate' || s.front === 'bankgate';
  T.order = planted => { const S = E.S, D = S.D, Tp = D.tip, B = Tp.bankGate, m = S.mine, R = E.R, gp = S.bankGatePose(), tp = S.tubPose();
    const plant = r => planted === 'gateLast' ? r.filter(s => !isGate(s)).concat(r.filter(isGate)) : planted === 'gateFirst' ? (() => { const rest = r.filter(s => !isGate(s)), i = rest.findIndex(isTub); return rest.slice(0, i).concat(r.filter(isGate), rest.slice(i)); })() : r;
    const A = T.withRecipe(plant, T.shot), Bn = T.withRecipe(r => plant(r).filter(s => !isTub(s)), T.shot), Cn = T.withRecipe(r => plant(r).filter(s => !isGate(s)), T.shot), Dn = T.withRecipe(r => plant(r).filter(s => !isTub(s) && !isGate(s)), T.shot), A2 = T.withRecipe(plant, T.shot);
    // geometry: leaf quad and tub box, projected by the camera of the page
    const h = gp.hinge, t = gp.tip, leaf = [[h[0], h[1], B.z[0]], [t[0], t[1], B.z[0]], [t[0], t[1], B.z[1]], [h[0], h[1], B.z[1]]].map(R.P), tub = [];
    for (const lx of [-0.005 - Tp.tubL, -0.005]) for (const lz of [0, Tp.tubH]) for (const oy of [-Tp.tubW / 2, Tp.tubW / 2]) { const q = S.tubPoint(tp, lx, lz); q[1] += oy; tub.push(q); }
    const tubPoly = T.hull(tub.map(R.P)), dl = Math.hypot(t[0] - h[0], t[1] - h[1]), n = [(t[1] - h[1]) / dl, -(t[0] - h[0]) / dl], cam = (n[0] + n[1]) / Math.SQRT2, sides = tub.map(q => n[0] * (q[0] - h[0]) + n[1] * (q[1] - h[1]));
    const tubNear = sides.every(s => s * cam > 0.002), leafNear = sides.every(s => s * cam < -0.002), out = { ph: m.ph, open: gp.open, tubX: m.tubX, tilt: m.tilt, decided: Math.abs(cam) > 0.15 && m.z >= 1.999 ? (tubNear ? 'tub' : leafNear ? 'leaf' : null) : null, both: 0, leafPx: 0, tubPx: 0, wrong: 0, unstable: 0 };
    const xs = leaf.map(p => p[0]), ys = leaf.map(p => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(A.height - 1, Math.ceil(Math.max(...ys))); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(A.width - 1, Math.ceil(Math.max(...xs))); x++) {
      if (T.diff(A, A2, x, y)) out.unstable++; const lf = T.diff(Bn, Dn, x, y), tb = T.diff(Cn, Dn, x, y); if (lf) out.leafPx++; if (tb) out.tubPx++; if (!lf || !tb || !T.inPoly(tubPoly, x, y)) continue;
      // Both have paint here, each with some coverage (the leaf is a frame of thin bars, its pixels are partly transparent). With b = picture
      // without the tub, c = without the leaf, d = without both: "leaf over tub" gives a colour on the line from b to b + c - d, "tub over
      // leaf" one on the line from c to c + b - d. The pixel counts when the complete frame is clearly nearer to one line than to the other.
      const i = (y * A.width + x) * 4, px = im => [im.data[i], im.data[i + 1], im.data[i + 2]], a = px(A), b = px(Bn), c = px(Cn), d = px(Dn), e = [b[0] + c[0] - d[0], b[1] + c[1] - d[1], b[2] + c[2] - d[2]];
      const dist = (p, u, v) => { const w = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], l2 = w[0] * w[0] + w[1] * w[1] + w[2] * w[2], t = l2 ? Math.max(0, Math.min(1, ((p[0] - u[0]) * w[0] + (p[1] - u[1]) * w[1] + (p[2] - u[2]) * w[2]) / l2)) : 0; return Math.hypot(p[0] - u[0] - t * w[0], p[1] - u[1] - t * w[1], p[2] - u[2] - t * w[2]); };
      const leafOver = dist(a, b, e), tubOver = dist(a, c, e); if (Math.abs(leafOver - tubOver) < 30) continue; out.both++; const drawn = leafOver < tubOver ? 'leaf' : 'tub'; if (out.decided && drawn !== out.decided) out.wrong++; }
    return out; };
  // ---- 2. trace of the mine
  T.hash = (h, v) => { const s = typeof v === 'number' ? v.toFixed(9) : String(v); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
  T.trace = { h: 2166136261, ev: 2166136261, n: 0, steps: 0, leaf: Infinity, door: Infinity, plate: Infinity, events: 0, reveal: [1, 0], zoom: [9, 0], offscreen: 0, phases: {} };
  T.frames = (count, hook) => { const G = EFGateGeometry, tr = T.trace; for (let f = 0; f < count; f++) { if (hook) hook(); E.frame(1 / 60); const S = E.S, m = S.mine, s = G.snapshot(S);
      for (const v of [m.ph, m.z, m.zV, m.xi, m.tubX, m.tilt, m.bankGate, m.door, m.gate, m.ram, m.pawl, m.keps, m.drumA, S.t, S.items.length, m.tub.length, S.D.stages[0]]) tr.h = T.hash(tr.h, v); for (const it of S.items) if (it.owner === 'tub' || it.owner === 'flight' || it.owner === 'hopM') { tr.h = T.hash(tr.h, it.id); tr.h = T.hash(tr.h, it.p[0]); tr.h = T.hash(tr.h, it.p[2]); }
      for (const e of S.frameEv || []) { tr.ev = T.hash(tr.ev, e.type + '/' + (e.id === undefined ? '' : e.id) + '/' + (e.to || '') + '/' + (e.from || '')); tr.events++; }
      const c1 = G.bankGateClearance(S.D, s).c, c2 = G.doorClearance(S.D, s).ore.c, c3 = G.plateClearance(S.D, s).ore.c; tr.leaf = Math.min(tr.leaf, c1); tr.door = Math.min(tr.door, c2); tr.plate = Math.min(tr.plate, c3); for (const c of [c1, c2, c3]) tr.h = T.hash(tr.h, isFinite(c) ? c : 9);
      const rv = E.R.reveal.mine, z = E.cam.get().z; tr.reveal = [Math.min(tr.reveal[0], rv), Math.max(tr.reveal[1], rv)]; tr.zoom = [Math.min(tr.zoom[0], z), Math.max(tr.zoom[1], z)]; tr.phases[m.ph] = 1; tr.n++; } return tr; };
  // ---- 3. rope ends of the stages drawn from primitives
  T.ropes = (zoom) => { const S = E.S, D = S.D, H = D.hoist, C = H.cage, R = E.R, pen = R.DR.pen, L0 = pen.L, C2 = R.DR.C.C2, m = S.mine, out = {}, k = E.cam.get().z;
    const cz = S.cageFloor(), top = cz + C.h, apex = top + H.rope.hanger, cp = S.counterPose(), dr = S.drumRope().ropes;
    // the pen of the world view is installed for every frame: the filter is put around the two drawing functions of the mine
    const DRw = R.DR, without = skip => { const f0 = DRw.drawMine, n0 = DRw.drawCageNear, wrap = f => function () { const Lw = pen.L; pen.L = (pts, c, w, cl) => { if (skip(pts, c)) return; Lw(pts, c, w, cl); }; try { return f.apply(this, arguments); } finally { pen.L = Lw; } }; DRw.drawMine = wrap(f0); DRw.drawCageNear = wrap(n0); try { return T.shot(); } finally { DRw.drawMine = f0; DRw.drawCageNear = n0; } };
    // K-072: the kept ground under the works follows the clock (render.js, ensureGround): a copy of another scale stands in, unsmoothed while the camera moves on a slow machine, until the sharp one is ready. Between two of
    // these pictures that is a change no rope has made. The ground of this camera is finished first, so all three pictures stand on the same one, whatever time passes between them.
    for (let n = -1; n !== R.stats.groundBuilds + R.stats.detailBuilds;) { n = R.stats.groundBuilds + R.stats.detailBuilds; R.ensureGround(true); }
    const full = T.shot(), noRope = without((pts, c) => c === '#e8e2d0'), noBridle = without((pts, c) => c === C2 && pts.length === 3 && Math.abs(pts[1][2] - apex) < 1e-9 && pts[1][0] === C.x); void L0;
    const rad = Math.max(2, Math.round(1.2 * k * T.k())), seen = (img, p) => { const q = R.P(p), cx = Math.round(q[0]), cy = Math.round(q[1]); if (cx < rad || cy < rad || cx >= full.width - rad || cy >= full.height - rad) return null; for (let y = cy - rad; y <= cy + rad; y++) for (let x = cx - rad; x <= cx + rad; x++) if (T.diff(full, img, x, y)) return true; return false; };
    const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    if (top > 0.25) { out.hanger = seen(noRope, [C.x, C.y, apex + 0.03]); out.bridle = seen(noBridle, mix([C.x, C.y, apex], [C.x - 0.12, D.YA, top], 0.5)) && seen(noBridle, mix([C.x, C.y, apex], [C.x + 0.12, D.YA, top], 0.85)); out.beyond = seen(noRope, [C.x, C.y, top - 0.06]); }       // "beyond": no rope below the bridle
    if (cp.top > 0.3) out.counter = seen(noRope, [cp.x, cp.y, cp.top + 0.04]);
    // hanging parts half way down, and beside each sheave, 0.9 radii under the place where the rope leaves it
    if (apex > 0.4) out.hang1 = seen(noRope, mix(dr[0].top, [C.x, C.y, Math.max(apex, 0.3)], 0.5)); if (cp.top > 0.4) out.hang2 = seen(noRope, mix(dr[1].top, [cp.x, cp.y, cp.top], 0.5));
    out.sheave1 = seen(noRope, [dr[0].top[0], dr[0].top[1], dr[0].top[2] - 0.9 * H.sheaveR]); out.sheave2 = seen(noRope, [dr[1].top[0], dr[1].top[1], dr[1].top[2] - 0.9 * H.sheaveR]);
    // the spans above the roof of the engine house (the nearer sheave hides the top of the span of rope 1 on some stages: four places, one must show)
    const any = (r, us) => { const v = us.map(u => seen(noRope, mix(r.drum, r.sheave, u))).filter(q => q !== null); return v.length ? v.some(Boolean) : null; }; out.span1 = any(dr[0], [0.55, 0.65, 0.75, 0.86]); out.span2 = any(dr[1], [0.55, 0.65, 0.75, 0.86]);
    if (R.reveal.mine >= 0.99) { out.drum1 = [0.04, 0.1, 0.16].some(u => seen(noRope, mix(dr[0].drum, dr[0].sheave, u))); out.drum2 = [0.04, 0.1, 0.16].some(u => seen(noRope, mix(dr[1].drum, dr[1].sheave, u))); }
    out.ph = m.ph; out.z = cz; return out; };
}

(async () => {
  const t00 = Date.now(), b = await chromium.launch(), errs = [];
  const open = async (hash, vp, dpr) => { const ctx = await b.newContext({ viewport: vp || { width: 900, height: 760 }, deviceScaleFactor: dpr || 1 }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto('file://' + HTML + '#manual=1&calm=1&' + hash); await p.waitForFunction(() => window.EFWorldPage, null, { timeout: 60000 }); await p.addScriptTag({ path: GG }); await p.evaluate(inPage); return p; };
  const close = p => p.context().close();

  // ---------------------------------------------------------------- 1 opaque front surface: bank gate against tub
  for (const zoom of part('order') ? [1, 3] : []) { const p = await open('stage=3&cut=0'), r = await p.evaluate(zoom => { const E = EFWorldPage, S = E.S, m = S.mine, D = S.D, out = { list: [], planted: {} }; T.cam(zoom, [3.5, 4.3, 2.2]);
      // instants: the whole cycle in steps of 0.15 s for three winding cycles; every instant where gate and tub overlap on the screen counts
      for (let i = 0; i < 330; i++) { T.step(0.15); if (m.z < 1.999) continue; const o = T.order(null); if (o.both > 0 || o.unstable) out.list.push(o); }
      // planted faults, each at an instant where the other part is nearer
      for (const [name, near] of [['gateLast', 'tub'], ['gateFirst', 'leaf']]) { let ref = null, guard = 0; do { T.step(0.05); ref = m.z >= 1.999 ? T.order(null) : null; } while (!(ref && ref.decided === near && ref.both > 12) && guard++ < 1500); out.planted[name + 'Ref'] = ref; out.planted[name] = T.order(name); }
      return out; }, zoom);
    const leaf = r.list.filter(o => o.decided === 'leaf'), tub = r.list.filter(o => o.decided === 'tub'), sum = (l, k) => l.reduce((s, o) => s + o[k], 0), und = r.list.filter(o => !o.decided);
    data.order.push({ zoom, instants: r.list.length, leafNearer: { instants: leaf.length, pixels: sum(leaf, 'both'), wrong: sum(leaf, 'wrong') }, tubNearer: { instants: tub.length, pixels: sum(tub, 'both'), wrong: sum(tub, 'wrong') }, undecided: und.length, unstable: sum(r.list, 'unstable'), planted: r.planted });
    ok(`front surface, zoom ${zoom * 100} %: two drawings of the same state are identical (the comparison is valid)`, sum(r.list, 'unstable') === 0 && r.list.length > 20, `${r.list.length} instants with gate and tub overlapping on the screen`);
    ok(`front surface, zoom ${zoom * 100} %: where the bank gate leaf is nearer than the tub, the tub is not painted over it`, leaf.length >= 5 && sum(leaf, 'both') > 20 * zoom && sum(leaf, 'wrong') === 0, `${leaf.length} instants, ${sum(leaf, 'both')} pixels where both have paint and the order can be read, ${sum(leaf, 'wrong')} wrong`);
    ok(`front surface, zoom ${zoom * 100} %: where the tub is nearer than the leaf, the leaf is not painted over it`, tub.length >= 5 && sum(tub, 'both') > 20 * zoom && sum(tub, 'wrong') === 0, `${tub.length} instants, ${sum(tub, 'both')} pixels where both have paint and the order can be read, ${sum(tub, 'wrong')} wrong; ${und.length} instants not decided by the plane test (leaf edge-on or tub across the plane)`);
    ok(`front surface, zoom ${zoom * 100} %: planted fault "gate drawn after the tub on the bank" is found`, r.planted.gateLast.decided === 'tub' && r.planted.gateLast.wrong > 0 && r.planted.gateLastRef.wrong === 0, `${r.planted.gateLast.wrong} wrong pixels of ${r.planted.gateLast.both} (same instant without the fault: ${r.planted.gateLastRef.wrong})`);
    ok(`front surface, zoom ${zoom * 100} %: planted fault "gate drawn before the tub that stands behind it in the cage" is found`, r.planted.gateFirst.decided === 'leaf' && r.planted.gateFirst.wrong > 0 && r.planted.gateFirstRef.wrong === 0, `${r.planted.gateFirst.wrong} wrong pixels of ${r.planted.gateFirst.both} (same instant without the fault: ${r.planted.gateFirstRef.wrong})`); await close(p); }

  // ---------------------------------------------------------------- 2 the inspection view changes opacity only
  if (part('inspect')) { const script = async (hash, mode) => { const p = await open(hash), r = await p.evaluate(mode => { const E = EFWorldPage, R = E.R, mine = [3.3, 4.5, 1.6], away = [13.5, 9.5, 0.5], cam = (z, f) => { if (mode === 'still') return; R.setCam({ z: 1, tx: 0, ty: 0 }, null); E.cam.place(R.P(f), z); }, marks = [];
        const fault = () => { if (mode === 'fault') { if (R.reveal.mine > 0.5) E.S.opt.faults.gateEarly = true; else delete E.S.opt.faults.gateEarly; } }, run = n => { const tr = T.frames(n, fault); marks.push([tr.n, +R.reveal.mine.toFixed(3), +E.cam.get().z.toFixed(2), E.S.D.stages[0]]); };
        cam(1, mine); run(240); cam(2.5, mine); run(240); cam(3, mine); run(240); cam(1, mine); run(240);       // 100 % - 250 % - 300 % - 100 %: the fade in and out
        cam(3, away); run(240); cam(3, mine); run(240);                                                           // the mine off the screen and back
        E.setMineLevel(39); run(300); E.setMineLevel(60); run(300); E.setMineLevel(40); run(420);                 // stage switches in the running plant
        cam(2.5, mine); run(300); cam(1, mine); run(120); const tr = T.trace; return { h: tr.h, ev: tr.ev, n: tr.n, events: tr.events, leaf: tr.leaf, door: tr.door, plate: tr.plate, reveal: tr.reveal, zoom: tr.zoom, phases: Object.keys(tr.phases).length, marks, t: E.S.t }; }, mode); await close(p); return r; };
    const fade = await script('stage=3&speed=2', 'fade'), on = await script('stage=3&speed=2&cut=1', 'fade'), off = await script('stage=3&speed=2&cut=0', 'still'), fault = await script('stage=3&speed=2', 'fault'); data.invariance = { fade, on, off, fault };
    const same = (a, c) => a.h === c.h && a.ev === c.ev && a.n === c.n && a.events === c.events && a.leaf === c.leaf && a.door === c.door && a.plate === c.plate && a.t === c.t, hx = v => v.toString(16);
    ok('inspection view: the scripts did what they say (fade both ways with the zoom; forced on; forced off)', fade.reveal[0] === 0 && fade.reveal[1] >= 0.99 && fade.zoom[1] >= 2.99 && on.reveal[1] >= 0.99 && off.reveal[1] === 0 && fade.phases >= 10 && fade.events > 50, `fade: reveal ${fade.reveal.join(' to ')}, zoom ${fade.zoom.map(v => v.toFixed(2)).join(' to ')}, ${fade.n} frames, ${fade.events} events, ${fade.phases} phases; forced on: reveal up to ${on.reveal[1]}; forced off: ${off.reveal[1]}`);
    ok('inspection view: identical trace of the mine and identical event log with the fade following the zoom and with the cutaway forced off', same(fade, off), `trace ${hx(fade.h)} / ${hx(off.h)}, events ${hx(fade.ev)} / ${hx(off.ev)} (${fade.events} / ${off.events})`);
    ok('inspection view: identical trace and event log with the cutaway forced on', same(on, off), `trace ${hx(on.h)} / ${hx(off.h)}, events ${hx(on.ev)} / ${hx(off.ev)}`);
    ok('inspection view: gate clearances identical and never negative in all three (bank gate leaf, tub door, slide plate)', fade.leaf === off.leaf && on.leaf === off.leaf && off.leaf >= 0.005 && off.door >= -1e-6 && off.plate >= -1e-6, `leaf ${off.leaf.toFixed(4)}, door-ore ${off.door.toExponential(1)}, plate-ore ${off.plate.toFixed(4)} tiles`);
    ok('inspection view: planted fault "the bank gate stops blocking while the walls are faded" is found by the trace and by the clearance', !same(fault, off) && fault.leaf < 0.005, `trace ${hx(fault.h)} against ${hx(off.h)}; bank gate clearance ${fault.leaf.toFixed(4)} tiles`); }

  // ---------------------------------------------------------------- 3 rope ends of the stages drawn from primitives
  for (const stage of part('ropes') ? [1, 2, 4, 5] : []) for (const zoom of [1, 3]) { const VP = { width: 900, height: 1300 }, p = await open(`stage=${stage}` + (zoom === 3 ? '&cut=1' : '&cut=0'), VP), r = await p.evaluate(zoom => { const E = EFWorldPage, S = E.S, H = S.D.hoist, out = { n: 0, miss: {}, seen: {}, stop: 0, rev: 0, pack: !!E.mineProbe(), stageIndex: S.D.stages[0] }; let lastV = 0;
      const one = () => { const cz = S.cageFloor(); T.cam(zoom, zoom === 1 ? [3.1, 4.5, H.sheave1[2] / 2] : cz > 1.2 ? [3.0, 4.5, Math.min(cz + 1.2, H.deckZ)] : [2.4, 4.5, 0.9]); for (let i = 0; i < 30; i++) E.R.reveal.mine = zoom === 3 ? 1 : 0; const o = T.ropes(zoom); out.n++; for (const k of ['hanger', 'bridle', 'counter', 'hang1', 'hang2', 'sheave1', 'sheave2', 'span1', 'span2', 'drum1', 'drum2']) if (o[k] !== undefined && o[k] !== null) { out.seen[k] = (out.seen[k] || 0) + 1; if (!o[k]) out.miss[k] = (out.miss[k] || 0) + 1; } if (o.beyond) out.miss.beyond = (out.miss.beyond || 0) + 1; };
      for (let i = 0; i < 40; i++) { T.step(0.7); const v = S.mine.zV; if (v * lastV < 0) out.rev++; if (v) lastV = v; one(); }
      for (let i = 0; i < 4; i++) { T.step(1.3); T.step(1.2, true); out.stop++; one(); T.step(0.4); }       // emergency stop on the way, drawn while stopped
      return out; }, zoom);
    const p2 = await open(`stage=${stage}&fault=detachedRope` + (zoom === 3 ? '&cut=1' : '&cut=0'), VP), f = await p2.evaluate(zoom => { const E = EFWorldPage, S = E.S; let miss = 0, n = 0; for (let i = 0; i < 40; i++) { T.step(0.7); const cz = S.cageFloor(); if (cz + S.D.hoist.cage.h < 0.25 || cz > 0.3) continue; T.cam(zoom, [3.1, 4.5, 1.2]); const o = T.ropes(zoom); n++; if (o.hanger === false) miss++; } return { miss, n }; }, zoom); await close(p2);
    const miss = Object.entries(r.miss).map(e => e[0] + ' ' + e[1]).join(', '), seen = Object.entries(r.seen).map(e => e[0] + ' ' + e[1]).join(', '); data.ropes.push({ stage, zoom, stageIndex: r.stageIndex, instants: r.n, seen: r.seen, missing: r.miss, stops: r.stop, detachedRopeFound: f });
    ok(`rope ends, level stage ${stage} (index ${r.stageIndex}), zoom ${zoom * 100} %: rope pixels at the cage bridle, the counterweight, both sheaves${zoom === 3 ? ', the drum' : ''} and on both spans; the bridle reaches the cage roof; no rope below the bridle`, !r.pack && r.n >= 44 && !miss && (r.seen.hanger || 0) >= 8 && (r.seen.bridle || 0) >= 8 && (zoom === 1 ? (r.seen.counter || 0) >= 8 && r.seen.sheave1 >= 20 && r.seen.sheave2 >= 20 && r.seen.span2 >= 20 && r.seen.hang1 >= 8 && r.seen.hang2 >= 4 : r.seen.drum1 >= 20 && r.seen.drum2 >= 20), `${r.n} instants (${r.stop} while stopped); checked: ${seen}; missing: ${miss || 'none'}`);
    ok(`rope ends, level stage ${stage}, zoom ${zoom * 100} %: planted fault "detached rope" is found at the cage bridle`, f.n >= 2 && f.miss > 0, `${f.miss} of ${f.n} instants with the cage near the ground`); await close(p); }

  ok('no page error and no console error in any run', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
  if (REPORT) { fs.mkdirSync(REPORT, { recursive: true }); fs.writeFileSync(path.join(REPORT, 'gates.browser.json'), JSON.stringify({ results, data, seconds: (Date.now() - t00) / 1000 }, null, 1)); }
  console.log(`\n${results.length - fails} of ${results.length} checks passed in ${((Date.now() - t00) / 1000).toFixed(0)} s (headless desktop browser)`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
