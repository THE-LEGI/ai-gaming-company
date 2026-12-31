// Checks of the study: vegetation rules (node) and that the page switches without restarting the scene (browser).
'use strict';
const path = require('path'), V = require('../src/vegetation.js'), { chromium } = require('playwright');
let pass = 0, fail = 0; const ok = (name, c, info) => { if (c) pass++; else { fail++; console.log('FAIL', name, info === undefined ? '' : JSON.stringify(info)); } };
const trees = []; for (let i = 0; i < 600; i++) trees.push({ x: (i % 30) * 1.3, y: Math.floor(i / 30) * 1.3, z: 0, h: 1.1, kind: i % 6 ? 'pine' : 'broadleaf', s: 0.5 });
const input = { trees, shrubs: [], keep: [[10, 10, 16, 15]], water: null, free: () => true, height: () => 0 };
const a = V.vary('A', input), b = V.vary('B', input), c = V.vary('C', input), max = v => Math.max(...v.trees.map(t => t.h));
ok('A is the game as it is', a.trees === trees && a.shrubs.length === 0);
ok('same input, same result', JSON.stringify(V.vary('C', input)) === JSON.stringify(c));
ok('B and C have taller and more varied trees', max(b) > 2.5 && max(c) > max(b) && Math.min(...b.trees.map(t => t.h)) < 1.2, [max(b), max(c)]);
ok('heights stay believable (at most 11 m)', max(c) <= 5.5, max(c));
ok('trees are not all enlarged', b.trees.filter(t => t.h <= 1.1).length > b.trees.length * 0.1);
ok('no grown tree covers a kept building', [b, c].every(v => v.trees.every(t => t.h <= 1.1 || !V.hidden(input.keep, t.x, t.y, t.h))));
ok('C has clearings and more shrubs', c.shrubs.length > 0 && b.shrubs.length > 0);
(async () => {
  const browser = await chromium.launch(), p = await browser.newPage({ viewport: { width: 412, height: 915 } }), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await p.goto('file://' + path.join(__dirname, '..', 'visual-study.html') + '#run=0&cam=A&veg=A&logic=old'); await p.waitForFunction(() => window.VSPage, null, { timeout: 90000 });
  const state = () => p.evaluate(() => JSON.stringify([EFWorldPage.S.t, VSStudy.objs.map(o => o.ei.work), EFWorldPage.people ? 1 : 0]));
  const shot = () => p.evaluate(() => { window.VSHeld = true; VSPage.still(); return document.getElementById('cv').toDataURL(); });
  const s0 = await state(), first = await shot(), zoomed = [];
  for (const cam of ['B', 'C', 'D', 'E']) { await p.evaluate(cam => VSPage.set({ cam }), cam); zoomed.push(await shot()); }
  await p.evaluate(() => VSPage.set({ veg: 'C' })); await p.evaluate(() => VSPage.set({ veg: 'A', cam: 'A' }));
  ok('each distance gives its own picture', new Set([first, ...zoomed]).size === 5);
  ok('paused: switching keeps the simulation state', await state() === s0, [s0, await state()]);
  ok('paused: back at A the picture is the first one again', await shot() === first);
  const m = await p.evaluate(() => ['A', 'B', 'C', 'D', 'E'].map(cam => { VSPage.set({ cam }); return VSPage.measure(); }));
  ok('projected adult follows the distance exactly', m.every(v => Math.abs(v.adultCssPx / m[0].adultCssPx - v.z) < 1e-9), m.map(v => v.adultCssPx));
  await p.evaluate(() => { window.VSHeld = false; VSPage.set({ cam: 'C', run: 1 }); }); await p.waitForTimeout(1500);
  ok('running: the simulation goes on', await state() !== s0);
  await p.setViewportSize({ width: 360, height: 740 }); await p.waitForTimeout(600);
  const r = await p.evaluate(() => VSPage.measure()); ok('after a resize the distance is still 70 %', r.z === 0.7 && r.css[0] === 360, r);
  await p.evaluate(() => { window.VSHeld = true; VSPage.set({ t: 'night' }); VSPage.set({ t: 'day' }); });
  ok('the clock line of the game follows the switch', await p.evaluate(() => document.getElementById('clock').textContent.startsWith('11:')), await p.evaluate(() => document.getElementById('clock').textContent));
  // ---- ALPHA 10F.1: quarry, night and planting rules; each rule is also run with its effect planted away, which must be noticed
  await p.evaluate(() => { VSPage.set({ cam: 'C', veg: 'A', run: 0 }); });
  const q = await p.evaluate(() => ['old', 'hill', 'pit'].map(quarry => { VSPage.set({ quarry }); return [VSStudy.objs[2].ei.variant, EFWorldPage.S.t, VSStudy.objs[0].ei.work, VSStudy.objs[2].ei.work]; }));
  ok('the quarry switch changes only the quarry', q.map(v => v[0]).join() === 'old,hill,pit' && q.every(v => v[1] === q[0][1] && v[2] === q[0][2] && v[3] === q[0][3]), q);
  const light = () => p.evaluate(() => { const bright = night => { VSPage.set({ night }); VSPage.still(); const c = document.getElementById('cv'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 64) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 64) / 3; }; VSPage.set({ t: 'night' }); return [bright('old'), bright('new')]; });
  const n = await light(); ok('the new night is brighter than the old one and still a night', n[1] > n[0] * 1.15 && n[1] < 80, n);
  await p.evaluate(() => { VSPage.set({ night: 'old' }); window.__night = window.VSNight; window.__keep = VSRules.keepGreen; window.VSNight = () => {}; });
  const off = await light(); ok('planted: without the night rule the check would fail', !(off[1] > off[0] * 1.15), off);
  await p.evaluate(() => { window.VSNight = window.__night; VSPage.set({ t: 'day' }); });
  const inFields = () => p.evaluate(() => ['old', 'new'].map(logic => { VSPage.set({ logic }); const all = VSPage.site.trees.concat(VSPage.site.shrubs); return [all.length, all.filter(t => VSPage.site.fields.some(f => VSRules.inField(f, t.x, t.y, 0))).length]; }));
  const g = await inFields(); ok('the rules clear fields and wire', g[0][1] > 0 && g[1][1] === 0 && g[1][0] < g[0][0], g);
  await p.evaluate(() => { VSPage.set({ logic: 'old' }); VSRules.keepGreen = list => list; });
  const h = await inFields(); ok('planted: without the rules the check would fail', h[1][1] > 0, h);
  await p.evaluate(() => { VSRules.keepGreen = window.__keep; });
  // drawing cost and kept memory per quarry and night (desktop, not a phone)
  const cost = await p.evaluate(() => [['old', 'day'], ['hill', 'day'], ['pit', 'day'], ['hill', 'night']].map(([quarry, t]) => { VSPage.set({ quarry, t, night: 'new', logic: 'new', cam: 'C' }); const times = []; for (let i = 0; i < 90; i++) { const a = performance.now(); VSPage.step(1 / 30, 1); document.getElementById('cv').getContext('2d').getImageData(0, 0, 1, 1); times.push(performance.now() - a); } times.sort((x, y) => x - y); const m = VSPage.memory(); return { quarry, t, medianMs: +times[45].toFixed(1), p95Ms: +times[85].toFixed(1), groundMB: +(m.bytes / 1048576).toFixed(1), buildingsMB: +(m.buildings / 1048576).toFixed(1) }; }));
  require('fs').writeFileSync(path.join(__dirname, '..', 'evidence', '10f1', 'performance.json'), JSON.stringify({ environment: 'headless desktop Chromium, 412x915 CSS; not a phone measurement', rows: cost }, null, 1) + '\n');
  console.log(JSON.stringify(cost));
  ok('no errors', !errors.length, errors.slice(0, 3));
  console.log(`${pass} passed, ${fail} failed`); await browser.close(); process.exit(fail ? 1 : 0);
})();
