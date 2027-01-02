// G5.1 before/after pictures: node tests/compare.cjs <demo.html built from 8870230 with this demo/plan.js and scene.js>
// evidence/g51/<letter>.jpg: odd pairs are before and after with the same camera; the hut's other shores exist only after.
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const OUT = path.join(__dirname, '..', 'evidence', 'g51'), NEW = path.join(__dirname, '..', 'demo', 'demo.html'), OLD = process.argv[2] && path.resolve(process.argv[2]);
const PAIRS = [['station', 'layout=single&view=g_station', 'day'], ['station at night', 'layout=single&view=g_station', 'night'], ['house and hill', 'layout=slope&view=slope', 'day'], ['fishing hut on the lake', 'view=shore', 'day']];
const ONLY = [['hut, water farther out', 'view=shore&shore=short'], ['hut on the river', 'view=shore&shore=river'], ['no water: net store', 'view=shore&shore=store']];
(async () => {
  if (!OLD || !fs.existsSync(OLD)) { console.log('usage: node tests/compare.cjs <old demo.html>'); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true }); const br = await chromium.launch(), errors = [], images = []; let n = 0;
  const shot = async (page, hash, t, shows) => { const letter = 'abcdefghijklmnop'[n++], p = await br.newPage({ viewport: { width: 412, height: 600 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errors.push(letter + ' ' + e.message));
    await p.goto('file://' + page + '#' + hash + '&t=' + t); await p.waitForFunction(() => window.VillagePage, null, { timeout: 60000 });
    await p.addStyleTag({ content: 'body > *:not(canvas):not(#tag) { visibility: hidden !important }' });
    await p.evaluate(letter => { window.VillageHeld = true; window.VillagePage.still(); const d = document.createElement('div'); d.id = 'tag'; d.textContent = letter; d.style.cssText = 'position:fixed;right:6px;bottom:4px;z-index:99;color:#fff;font:700 14px system-ui;text-shadow:0 0 3px #000'; document.body.appendChild(d); }, letter);
    await p.waitForTimeout(250); await p.screenshot({ path: path.join(OUT, letter + '.jpg'), type: 'jpeg', quality: 84 }); await p.close(); images.push({ letter, shows, time: t }); };
  for (const [name, hash, t] of PAIRS) { await shot(OLD, hash, t, name + ', before'); await shot(NEW, hash, t, name + ', after'); }
  for (const [name, hash] of ONLY) await shot(NEW, hash, 'day', name);
  await br.close(); fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(images, null, 1) + '\n');
  console.log(n + ' pictures, page errors: ' + errors.length, errors.slice(0, 4)); process.exit(errors.length ? 1 : 0);
})();
