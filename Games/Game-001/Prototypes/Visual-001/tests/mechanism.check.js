// Checks the mechanism preview: material is conserved (nothing appears or vanishes), no store overflows, the chain keeps
// producing, and a blocked warehouse stops every machine upstream without losing material.   node tests/mechanism.check.js
'use strict';
const path = require('path'), { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 412, height: 915 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, '..', 'handover', 'mechanism-preview.html')); await p.waitForFunction(() => window.EFMech);
  const res = await p.evaluate(() => {
    const out = [], M = EFMech;
    for (const stage of [0, 2, 4]) for (const [speed, batch] of [[0.5, 1], [1, 1], [2, 1], [2.5, 10]]) {
      M.setup(stage); M.opt.speed = speed; M.opt.batch = batch; M.opt.stop = false; M.opt.trucks = true; const m0 = M.mass(); let drift = 0, over = '', bad = '';
      const run = (sec, each) => { for (let i = 0; i < sec * 120; i++) { M.step(1 / 120); const S = M.S; if (i % 12 === 0) { drift = Math.max(drift, Math.abs(M.mass() - m0)); if (S.hopper.n > S.hopper.cap) over = 'mine hopper'; if (S.fh.n > S.fh.cap) over = 'furnace hopper'; if (S.stock.length > S.cap) over = 'stock'; if (S.fur.melt > 8.5) over = 'melt';
        for (const k of ['z', 'tub', 'tip']) if (!isFinite(S.mine[k])) bad = 'mine.' + k; if (!isFinite(S.crane.x + S.crane.y + S.crane.h + S.crane.sx + S.crane.sy)) bad = 'crane'; if (Math.abs(S.crane.sx) > 0.6 || Math.abs(S.crane.sy) > 0.6) bad = 'crane swing too wide'; if (each) each(S); } } };
      run(400); const a = { made: M.S.made, poured: M.S.poured, sold: M.S.sold, stock: M.S.stock.length };
      M.opt.trucks = false; for (let n = 0; n < 80 && M.S.stock.length < 64; n++) run(100); for (let n = 0, was = -1; n < 30 && was !== M.S.made; n++) { was = M.S.made; run(150); } const full = M.S.stock.length, madeFull = M.S.made; run(150); const still = M.S.made === madeFull && M.S.belt.v < 0.01;   // blocked: everything must have stopped
      M.opt.trucks = true; run(300); const again = M.S.sold > a.sold && M.S.made > madeFull;                                                               // released: it starts again
      M.opt.stop = true; run(60); const s1 = M.S.made; run(30); const halted = M.S.made === s1 && M.S.belt.v < 0.01 && M.S.fur.heat < 0.9;
      out.push({ state: [M.S.truck.st, M.S.truck.load.length, M.S.crane.st, M.S.mine.st, M.S.table.items.length].join(), stage: stage + 1, speed, batch, ...a, drift: +drift.toFixed(6), over, bad, stockWhenBlocked: full, upstreamStops: still, restarts: again, stopWorks: halted });
    }
    return out;
  });
  let fail = errs.length; res.forEach(r => { const ok = r.drift < 1e-6 && !r.over && !r.bad && r.made > 0 && r.poured > 0 && r.sold > 0 && r.stockWhenBlocked === 64 && r.upstreamStops && r.restarts && r.stopWorks; if (!ok) fail++; console.log(ok ? 'ok  ' : 'FAIL', JSON.stringify(r)); });
  console.log(errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors'); await b.close();
  if (fail) { console.error('mechanism check FAILED'); process.exit(1); } console.log('mechanism check passed (' + res.length + ' runs)');
})();
