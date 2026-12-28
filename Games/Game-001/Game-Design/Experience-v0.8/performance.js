// Compares two builds of the page in the same way: node performance.js old/web new/web [idle]
// Phone-sized window, processor slowed down four times, the same save, the first screen in view.
// Counting frames makes the page draw 60 times per second. With "idle" nothing is counted: the page just runs, as on a phone.
'use strict';
const path = require('node:path'), fs = require('node:fs');
const { chromium } = require('playwright');
const SECONDS = 3, ROUNDS = 3, IDLE = process.argv[4] === 'idle';
const save = big => JSON.stringify({ version: 5, money: 1e6, ore: 0, steel: 0, totalEarned: 2e8, research: ['R00', 'R01', 'R02', 'R03', 'R04'],
  machines: { mine: { count: big ? 300 : 60, level: big ? 30 : 11 }, smelter: { count: big ? 290 : 50, level: big ? 30 : 10 }, depot: { count: big ? 280 : 50, level: big ? 30 : 10 } },
  contracts: { active: null, reserve: 0, held: 0, points: 0, completed: 0 }, company: { stage: 2, seen: 2, achievements: [], steelMade: 0 }, lastSeen: Date.now() });
const middle = a => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
(async () => {
  const browser = await chromium.launch();
  const one = async (web, big, calm) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: calm ? 'reduce' : 'no-preference' });
    const page = await context.newPage(), cdp = await context.newCDPSession(page), url = 'file://' + path.resolve(web);
    await page.goto(url + '/style.css');
    // Settings exist since 0.8. With them the new build shows its normal screen and not the note for the first start.
    await page.evaluate(async t => { await navigator.locks.query();   // see whenStorageIsReady in web/ui.js
      localStorage.setItem('endless-factory-save-5', t); localStorage.setItem('endless-factory-settings', '{"calm":null,"intro":"done"}'); }, save(big));
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Performance.enable');
    await page.goto(url + '/index.html');
    // Ready = the page has loaded and the game has started. Up to 0.7 the game starts before the page has loaded;
    // since 0.8 it first waits for an answer from the browser and marks its start.
    await page.waitForSelector('body:not(.starting)');
    const load = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0], s = performance.getEntriesByName('game-started')[0]; return Math.max(n.loadEventEnd, s ? s.startTime : 0) - n.startTime; });
    await page.waitForTimeout(1000);
    const read = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
    const a = await read();
    const frames = IDLE ? await page.waitForTimeout(SECONDS * 1000).then(() => ({ rate: NaN, longest: NaN })) : await page.evaluate(ms => new Promise(done => { let n = 0, longest = 0, last = performance.now(); const start = last;
      const f = t => { n++; longest = Math.max(longest, t - last); last = t; if (t - start < ms) requestAnimationFrame(f); else done({ rate: n / (t - start) * 1000, longest }); }; requestAnimationFrame(f); }), SECONDS * 1000);
    const b = await read();
    const tap = await page.evaluate(() => { const t = performance.now(); for (let i = 0; i < 50; i++) document.getElementById('tap').click(); document.body.offsetHeight; return (performance.now() - t) / 50; });
    await context.close();
    const share = k => (b[k] - a[k]) / SECONDS * 100;
    return { load, task: share('TaskDuration'), script: share('ScriptDuration'), layout: share('LayoutDuration') + share('RecalcStyleDuration'), rate: frames.rate, longest: frames.longest, tap, nodes: b.Nodes, heap: b.JSHeapUsedSize / 1e6 };
  };
  const size = web => fs.readdirSync(web).reduce((n, f) => n + fs.statSync(path.join(web, f)).size, 0) / 1024;
  console.log('| Build | Save | Size KB | Ready ms | Main thread busy % | Script % | Layout and style % | Frames/s | Longest frame ms | One tap ms | DOM nodes | Heap MB |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const big of [false, true]) for (const [name, web, calm] of [['old', process.argv[2], false], ['new', process.argv[3], false], ['new, less movement', process.argv[3], true]]) {
    const runs = []; for (let i = 0; i < ROUNDS; i++) runs.push(await one(web, big, calm));   // one after the other, so they do not disturb each other
    const m = k => middle(runs.map(r => r[k]));
    console.log(`| ${name} | ${big ? 'huge' : 'normal'} | ${size(web).toFixed(0)} | ${m('load').toFixed(0)} | ${m('task').toFixed(1)} | ${m('script').toFixed(1)} | ${m('layout').toFixed(1)} | ${m('rate').toFixed(0)} | ${m('longest').toFixed(0)} | ${m('tap').toFixed(2)} | ${m('nodes')} | ${m('heap').toFixed(1)} |`);
  }
  await browser.close();
})();
