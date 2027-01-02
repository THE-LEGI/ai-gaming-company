// What does each part of the picture cost? node ablate.cjs <game.html> <village.json> [repeats]
// Each variant is a temporary copy of the page with one part switched off at its entry; nothing is written into any module.
// 'script' = time of one picture's JavaScript, 'forced' = with the picture forced out (getImageData). Headless desktop Chromium, not a phone.
'use strict';
const fs = require('fs'), open = require('./open.cjs'), { chromium } = require('playwright');
const html = fs.readFileSync(process.argv[2], 'utf8'), village = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), REPEATS = +process.argv[4] || 3;
const off = (sig, body) => h => { if (h.split(sig).length !== 2) throw new Error('not found exactly once: ' + sig); return h.replace(sig, sig + body); };
const VARIANTS = {
  base: h => h,       // as the page ships
  'turbo off': h => h,
  'turbo on': h => h,
  'no foreground repaint': off('function over_(g, b, keep, draw) { ', 'draw(); return true; '),
  'no moving things': off('function paintLive(g, south) { ', 'return; '),
  'no river': off('function water(dt) {', 'return; '),
  'no effects': off('function effects(dt) { ', 'return; '),
  'no lake': off('function lakeLive(g) { ', 'return; '),
  'no lamp pools/glows': h => off('function lampPools() { ', 'return; ')(off('function flushGlows() { ', 'glows.length = 0; return; ')(h)),
};
const SCENES = { 'day still': [11, 0], 'day pan': [11, 5], 'night still': [22.2, 0], 'night pan': [22.2, 5] };
const med = a => { const s = a.slice().sort((x, y) => x - y); return +s[s.length >> 1].toFixed(1); };
(async () => { const br = await chromium.launch(), out = {};
  for (let round = 0; round < REPEATS; round++) for (const [name, patch] of Object.entries(VARIANTS).filter(([n]) => !process.env.ONLY || process.env.ONLY.split(',').includes(n))) {       // interleaved, so drift hits all alike
    const { ctx, game, errors } = await open(patch(html), { browser: br, village, init: name.startsWith('turbo') ? "try{localStorage.setItem('ef-dorf-fast','" + (name === 'turbo on' ? 1 : 0) + "')}catch(_){}" : undefined });
    for (const [scene, [clock, step]] of Object.entries(SCENES)) {
      const r = await game.evaluate(([clock, step]) => { const E = EFWorldPage, g = document.getElementById('cv').getContext('2d'), flush = () => g.getImageData(0, 0, 1, 1); E.mobile.auto && E.mobile.toggle();
        E.env.setClock(clock); const c0 = Object.assign({}, E.cam.get()); for (let i = 0; i < 20; i++) E.frame(1 / 60); flush(); const script = [], forced = []; let dir = 1;
        const move = i => { if (!step) return; if (i % 20 === 0) dir = -dir; const c = E.cam.get(); E.cam.animateTo({ z: c.z, tx: c.tx + dir * step, ty: c.ty + dir * step }, 0); E.R.setCam(E.cam.get(), null); };
        for (let i = 0; i < 80; i++) { move(i); const t = performance.now(); E.frame(1 / 60); script.push(performance.now() - t); flush(); forced.push(performance.now() - t); }
        E.cam.animateTo(c0, 0); E.R.setCam(E.cam.get(), null); return { script, forced }; }, [clock, step]);
      const o = (out[name] = out[name] || {}), s = (o[scene] = o[scene] || { script: [], forced: [] }); s.script.push(med(r.script)); s.forced.push(med(r.forced));
    }
    if (errors.length) console.error(name, errors[0]); await ctx.close(); console.error('done', round, name);
  }
  await br.close();
  console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([n, o]) => [n, Object.fromEntries(Object.entries(o).map(([s, v]) => [s, { script: med(v.script), forced: med(v.forced) }]))])), null, 1));
})();
