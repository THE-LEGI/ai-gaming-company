// G5.1 before/after pictures with the same camera: node tests/compare.cjs <demo.html of 497e124>. evidence/g51/<letter>.jpg, pairs.
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const OUT = path.join(__dirname, '..', 'evidence', 'g51'), NEW = path.join(__dirname, '..', 'demo.html'), OLD = process.argv[2] && path.resolve(process.argv[2]);
const SCENES = [['bridge at the edge of the known land', [22, -2], 2.2, 'day'], ['bridge, night', [22, -2], 2.2, 'night'], ['stones and bushes in unknown land', [16, 22], 1.9, 'day'], ['far', [8, 8], 0.6, 'day']];
(async () => { if (!OLD || !fs.existsSync(OLD)) { console.log('usage: node tests/compare.cjs <old demo.html>'); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true }); const br = await chromium.launch(), errors = [], images = []; let n = 0;
  for (const [shows, center, zoom, t] of SCENES) for (const [when, file] of [['before', OLD], ['after', NEW]]) { const letter = 'abcdefgh'[n++], p = await br.newPage({ viewport: { width: 412, height: 600 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errors.push(letter + ' ' + e.message));
    await p.goto('file://' + file + '#hold=1&land=1'); await p.waitForFunction(() => window.FOGPage, null, { timeout: 60000 });
    await p.addStyleTag({ content: 'body > *:not(canvas):not(#tag) { visibility: hidden !important } #cv, #fog { visibility: visible !important }' });
    await p.evaluate(([center, zoom, t, letter]) => { window.FOGHeld = true; FOGPage.set({ center, zoom, t, time: 2 }); const d = document.createElement('div'); d.id = 'tag'; d.textContent = letter; d.style.cssText = 'position:fixed;right:6px;bottom:4px;z-index:99;color:#fff;font:700 14px system-ui;text-shadow:0 0 3px #000'; document.body.appendChild(d); }, [center, zoom, t, letter]);
    await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, letter + '.jpg'), type: 'jpeg', quality: 84 }); await p.close(); images.push({ letter, shows, when, time: t }); }
  await br.close(); fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(images, null, 1) + '\n'); console.log(n + ' pictures, page errors: ' + errors.length, errors.slice(0, 4)); process.exit(errors.length ? 1 : 0); })();
