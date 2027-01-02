// G5.2b: the picture made in pieces is the one made at once; a camera that moves on drops the unfinished one; the renderer's
// settings are its own again between the pieces. node tests/slices.cjs   (browser check, headless)
'use strict';
const path = require('path'), { chromium } = require('playwright');
let passed = 0, failed = 0; const ok = (c, what) => { if (c) passed++; else { failed++; console.log('FAIL', what); } };
(async () => { const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 412, height: 700 }, deviceScaleFactor: 2 }), errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto('file://' + path.join(__dirname, '..', 'demo.html') + '#hold=1&land=1'); await p.waitForFunction(() => window.FOGPage, null, { timeout: 60000 });
  const r = await p.evaluate(async () => { window.FOGHeld = true; const wait = ms => new Promise(r => setTimeout(r, ms)), R = EFWorldPage.R;
    const pieces = async () => { FOGPage.paint(); await wait(160); let n = 0, clean = true; const own = () => JSON.stringify([R.sc, R.CW, R.CH]), before = own(); do { FOGPage.paint(); n++; clean = clean && own() === before; } while (FOGPage.stats().building && n < 400); return { n, clean, data: FOGPage.buffer().data.slice() }; };
    const differs = (a, b) => { let n = a.length !== b.length ? 1e9 : 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 0) n++; return n / a.length; };
    const out = [];
    for (const [center, zoom] of [[[8, 16], 1.8], [[11, 9], 0.6], [[12, 9], 1.15]]) {
      FOGPage.set({ center, zoom, time: 2 }); const once = FOGPage.buffer().data.slice(); FOGPage.set({ view: 'forest' }); FOGPage.move(center, zoom); const q = await pieces(); out.push({ n: q.n, clean: q.clean, differs: differs(once, q.data) }); }
    // interrupted: the camera moves on while the picture is half made
    FOGPage.set({ center: [12, 9], zoom: 1.15, time: 2 }); const want = FOGPage.buffer().data.slice(); FOGPage.set({ view: 'far' }); const old = FOGPage.buffer().data.slice();
    FOGPage.move([8, 16], 1.8); FOGPage.paint(); await wait(160); FOGPage.paint(); const half = FOGPage.stats().building, kept = differs(old, FOGPage.buffer().data) === 0;
    FOGPage.move([12, 9], 1.15); const q = await pieces(); return { out, half, kept, after: differs(want, q.data) }; });
  for (const q of r.out) { ok(q.n > 1, 'made in several pieces: ' + q.n); ok(q.clean, 'renderer settings restored between pieces'); ok(q.differs === 0, 'same picture as made at once, differs ' + q.differs); }
  ok(r.half && r.kept, 'the old picture stays while the new one is unfinished'); ok(r.after === 0, 'after an interruption the new place is right, differs ' + r.after);
  ok(!errors.length, errors[0]); await br.close(); console.log('fog slices check: ' + passed + ' passed, ' + failed + ' failed'); process.exit(failed ? 1 : 0); })();
