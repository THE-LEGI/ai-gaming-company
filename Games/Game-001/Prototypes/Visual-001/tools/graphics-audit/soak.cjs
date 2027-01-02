// Does memory keep growing? node soak.cjs <game.html> <village.json> [minutes]
// Camera drives, zoom and day/night changes; every half minute: JavaScript heap after a collection, and the pixels of all canvases the
// page ever made that still have a size (their memory, 4 bytes each). Headless desktop Chromium, not a phone.
'use strict';
const fs = require('fs'), open = require('./open.cjs');
const MIN = +process.argv[4] || 5;
const COUNT = `(() => { const all = [], mk = Document.prototype.createElement; Document.prototype.createElement = function (n, o) { const e = mk.call(this, n, o); if (String(n).toLowerCase() === 'canvas') all.push(new WeakRef(e)); return e; };
  if (window.OffscreenCanvas) { const O = window.OffscreenCanvas; window.OffscreenCanvas = class extends O { constructor(w, h) { super(w, h); all.push(new WeakRef(this)); } }; }
  window.__canvases = () => { let n = 0, px = 0; for (const r of all) { const c = r.deref(); if (c && c.width * c.height) { n++; px += c.width * c.height; } } return { n, mib: +(px * 4 / 1048576).toFixed(1) }; }; })()`;
(async () => { const { br, page, game, errors } = await open(fs.readFileSync(process.argv[2], 'utf8'), { village: JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), init: COUNT });
  const cdp = await page.context().newCDPSession(page); await cdp.send('HeapProfiler.enable');
  const sample = async t => { await cdp.send('HeapProfiler.collectGarbage'); const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize; const c = await game.evaluate(() => __canvases()); console.log(JSON.stringify({ min: +t.toFixed(1), heapMiB: +(heap / 1048576).toFixed(1), canvases: c.n, canvasMiB: c.mib })); };
  await sample(0); const start = Date.now(); let i = 0, next = 0.5;
  while ((Date.now() - start) / 60000 < MIN) { i++;
    await game.evaluate(i => { const E = EFWorldPage, c = E.cam.get(), d = (i % 16 < 8 ? 1 : -1) * 60; E.cam.animateTo({ z: c.z, tx: c.tx + d, ty: c.ty + (i % 8 < 4 ? d : -d) }, 0); E.R.setCam(E.cam.get(), null); if (i % 11 === 0) E.cam.zoomBy(i % 22 ? 1.5 : 1 / 1.5); if (i % 40 === 0) E.env.setClock(i % 80 ? 22.2 : 11); }, i);
    await page.waitForTimeout(400); const m = (Date.now() - start) / 60000; if (m >= next) { await sample(m); next += 0.5; } }
  if (errors.length) console.log(errors[0]); await br.close(); })();
