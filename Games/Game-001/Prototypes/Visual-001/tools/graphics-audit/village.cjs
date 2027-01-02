// With and without tools/village-art in the integrated page: node village.cjs <page.html> [rounds]
// The same village (places found by the game's own search), the same camera; 'without' hands every building back to the older drawing.
// forced = one picture including its drawing out, build = time from set() to a forced picture. Headless desktop Chromium, not a phone.
'use strict';
const fs = require('fs'), open = require('./open.cjs'), { chromium } = require('playwright');
const html = fs.readFileSync(process.argv[2], 'utf8'), ROUNDS = +process.argv[3] || 3, med = a => { const s = a.slice().sort((x, y) => x - y); return +s[s.length >> 1].toFixed(1); };
const TYPES = ['timber_house', 'house', 'brick_house', 'apartment', 'farm', 'bakery', 'garden', 'granary', 'tower', 'windmill', 'warehouse', 'station', 'grain_field', 'watermill', 'fishing_hut'];
(async () => { const br = await chromium.launch(), out = {}; let items = null;
  for (let round = 0; round < ROUNDS; round++) for (const name of ['with village art', 'without']) {
    const { ctx, page, game, errors } = await open(html, { browser: br, full: false });
    await page.setViewportSize({ width: 412, height: 892 });
    if (!items) { items = await game.evaluate(types => { const list = []; let n = 0; for (const type of types.concat(types.slice(0, 6))) { const q = EF10World.spot(type, list); if (!q) continue; list.push({ key: 'g' + ++n, type, at: [q.x, q.y], variant: q.variant || null, axis: q.axis, view: 'works', project: 'g' + n, levelled: false, parcel: null, given: false }); } return list; }, TYPES); console.error('placed', items.length, items.map(i => i.type).join()); }
    const r = await game.evaluate(([items, off]) => { const E = EFWorldPage, g = document.getElementById('cv').getContext('2d'), flush = () => g.getImageData(0, 0, 1, 1); E.mobile && E.mobile.auto && E.mobile.toggle();
      if (off) EF11Village.of = () => null;
      const cx = items.reduce((s, i) => s + i.at[0], 0) / items.length, cy = items.reduce((s, i) => s + i.at[1], 0) / items.length;
      let t = performance.now(); EF10World.set(items, 1); E.frame(1 / 60); flush(); const build = performance.now() - t; EF10World.goto && EF10World.goto(items[0].key); 
      for (let i = 0; i < 40; i++) E.frame(1 / 60); flush();
      const run = (clock, step) => { E.env.setClock(clock); for (let i = 0; i < 20; i++) E.frame(1 / 60); flush(); const a = []; let dir = 1; for (let i = 0; i < 80; i++) { if (step) { if (i % 20 === 0) dir = -dir; const c = E.cam.get(); E.cam.animateTo({ z: c.z, tx: c.tx + dir * step, ty: c.ty + dir * step }, 0); E.R.setCam(E.cam.get(), null); } const s = performance.now(); E.frame(1 / 60); flush(); a.push(performance.now() - s); } return a; };
      return { build, cam: E.cam.get(), 'day still': run(11, 0), 'day pan': run(11, 5), 'night still': run(22.2, 0) }; }, [items, name === 'without']);
    await page.screenshot({ path: process.env.SHOTS ? process.env.SHOTS + '/village-' + (name === 'without' ? 'without' : 'with') + '.png' : undefined, scale: 'css' });
    const o = out[name] = out[name] || {}; for (const k of ['day still', 'day pan', 'night still']) (o[k] = o[k] || []).push(med(r[k])); (o.build = o.build || []).push(r.build);
    if (errors.length) console.error(name, errors[0]); await ctx.close(); console.error('done', round, name, JSON.stringify(r.cam));
  }
  await br.close(); console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([n, o]) => [n, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, med(v)]))]))));
})();
