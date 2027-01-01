// G5: fog D on the real exploration areas of the original country (data/areas-original.json). Genuine frames evidence/g5/a..,
// checks: nothing over known land and works, cover on unknown land, nothing unknown drawn, reduced motion, cost (desktop Chromium, not a phone).
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const OUT = path.join(__dirname, '..', 'evidence', 'g5'), PAGE = 'file://' + path.join(__dirname, '..', 'demo.html');
// [name, centre in tiles, zoom, time]
const SCENES = [['trees and square edge', [16, 20], 1.7, 'day'], ['trees and square edge', [16, 20], 1.7, 'night'], ['halls', [12, 5], 1.5, 'day'], ['halls', [12, 5], 1.5, 'night'],
  ['bridge and river', [24, -2], 1.7, 'day'], ['hill in unknown land', [10, 31], 1.5, 'day'], ['people under way', null, 2.6, 'day'], ['people under way', null, 2.6, 'night'], ['far', [8, 8], 0.6, 'day']];
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const br = await chromium.launch(), errors = [], images = [];
  const p = await br.newPage({ viewport: { width: 412, height: 700 }, deviceScaleFactor: 2 }); p.on('pageerror', e => errors.push(e.message));
  await p.goto(PAGE + '#land=1'); await p.waitForFunction(() => window.FOGPage, null, { timeout: 60000 });
  await p.addStyleTag({ content: 'body > *:not(canvas):not(#tag) { visibility: hidden !important } #cv, #fog { visibility: visible !important }' });
  await p.evaluate(() => { window.FOGHeld = true; const d = document.createElement('div'); d.id = 'tag'; d.style.cssText = 'position:fixed;right:6px;bottom:4px;z-index:99;color:#fff;font:700 14px system-ui;text-shadow:0 0 3px #000'; document.body.appendChild(d); });
  let n = 0; for (const [name, center, zoom, t] of SCENES) { const letter = 'abcdefghi'[n++];
    await p.evaluate(([center, zoom, t, letter]) => { const g = FOGPage.journeys[0], at = EFExplore.along(g.way, g.progress); FOGPage.set({ center: center || [at.x, at.y], zoom, t, time: 2 }); document.getElementById('tag').textContent = letter; }, [center, zoom, t, letter]);
    await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, letter + '.jpg'), type: 'jpeg', quality: 82 }); images.push({ letter, shows: name, time: t }); }
  const checks = await p.evaluate(() => { const { real, journeys, fog, data, works } = FOGPage, out = {}; FOGPage.set({ center: [12, 8], zoom: 1, t: 'day' });
    const alpha = (x, y, z) => { fog.shade(Uint8ClampedArray.from([0, 0, z / EFMist.Z_MAX * 255, 255]), px, Object.assign({}, data, { style: 'D' }), { x0: x, y0: y, x1: x + 1, y1: y + 1 }); return px[3]; }, px = new Uint8ClampedArray(4);
    let inside = 0, insideMax = 0, outside = 0, outsideMin = 255;
    const deep = (x, y, want) => [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2], [2, -2], [-2, 2]].every(([a, b]) => real.known(x + a, y + b) === want);
    const near = (x, y) => journeys.some(j => { const q = EFExplore.along(j.way, j.progress); return Math.hypot(x - q.x, y - q.y) < 7; });
    for (let x = -30; x < 50; x += 1.5) for (let y = -34; y < 50; y += 1.5) { if (near(x, y)) continue; if (deep(x, y, true)) { inside++; insideMax = Math.max(insideMax, alpha(x, y, 0)); } else if (deep(x, y, false)) { outside++; outsideMin = Math.min(outsideMin, alpha(x, y, 0)); } }
    out.ground = { knownSamples: inside, maxAlphaOnKnown: insideMax, unknownSamples: outside, minAlphaOnUnknown: outsideMin };
    out.groups = journeys.map(j => { const q = EFExplore.along(j.way, j.progress); return { alphaAtGroup: alpha(q.x, q.y, 0), placeKnown: real.known(q.x, q.y) }; });
    const things = window.EFMistScene.things.filter(a => a.o), nature = EFMistVisibility.NATURE;
    out.objects = { total: things.length, hiddenInUnknownLand: things.filter(a => EFMistHide(a.o)).length, shownInUnknownLand: things.filter(a => !nature.includes(a.o.type) && !real.known(a.o.x, a.o.y) && !EFMistHide(a.o)).length };
    const c = document.getElementById('fog').getContext('2d'), ms = []; let b0 = fog.bases(), g0 = fog.grids(); const before = journeys.map(j => j.progress);
    for (let i = 0; i < 120; i++) { const a = performance.now(); FOGPage.frame(1 / 30); c.getImageData(0, 0, 1, 1); ms.push(performance.now() - a); } ms.sort((x, y) => x - y);
    out.walking = { frames: 120, groupsMoved: journeys.every((j, i) => j.progress !== before[i]), knowledgeRebuilds: fog.grids() - g0, landShapeRebuilds: fog.bases() - b0, frameWithGameMedianMs: +ms[60].toFixed(1), frameP95Ms: +ms[114].toFixed(1) };
    FOGPage.set({ calm: true }); const was = journeys.map(j => j.progress), a1 = alpha(40, 40, 0); for (let i = 0; i < 60; i++) FOGPage.frame(1 / 30);
    out.reducedMotion = { groupsStill: journeys.every((j, i) => j.progress === was[i]), mistStill: alpha(40, 40, 0) === a1 };
    return out; });
  await br.close(); fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ environment: 'headless desktop Chromium, not a phone', checks, images }, null, 1) + '\n');
  const g = checks.ground, bad = g.maxAlphaOnKnown > 8 || g.minAlphaOnUnknown < 40 || g.knownSamples < 50 || g.unknownSamples < 200 || checks.objects.shownInUnknownLand || !checks.reducedMotion.groupsStill || !checks.reducedMotion.mistStill || checks.walking.landShapeRebuilds || !checks.walking.groupsMoved || !checks.walking.knowledgeRebuilds || checks.groups.some(x => x.alphaAtGroup > 60);
  console.log('errors', errors.slice(0, 3), JSON.stringify(checks), bad ? 'FAIL' : 'ok'); process.exit(errors.length || bad ? 1 : 0);
})();
