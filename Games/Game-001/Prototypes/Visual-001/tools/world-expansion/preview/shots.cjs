// Pictures of the review page: node shots.cjs  ->  ../screenshots/clean and ../screenshots/diagnostic
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { OUT } = require('./build.cjs'), DIR = path.join(__dirname, '../screenshots');
const only = process.argv[2];
(async () => { for (const d of ['clean', 'diagnostic']) fs.mkdirSync(path.join(DIR, d), { recursive: true }); const browser = await chromium.launch(), errors = [];
  async function open(land, w, h, dpr) { const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }); p.on('pageerror', e => errors.push(land + ': ' + e.message)); await p.goto('file://' + OUT + '#land=' + land); await p.waitForFunction(() => window.EWPage && EWPage.ready, null, { timeout: 120000 }); return p; }
  const settle = async p => { await p.waitForFunction(() => EFWorldPage.R.land.settled(), null, { timeout: 30000 }).catch(() => errors.push('unsettled')); await p.waitForTimeout(700); };
  const set = async (p, want) => { for (const k in want) if (await p.evaluate(k => EWPage.on[k], k) !== want[k]) { await p.evaluate(k => EWPage.toggle(k), k); await p.waitForTimeout(100); await p.waitForFunction(() => document.getElementById('ew-busy').hidden); } await settle(p); };
  // whole country, desktop size: before and after, clean; with diagnostics
  for (const [land, name] of [['original:0', 'original'], ['alpine:6', 'alpine6'], ['lowland:2', 'lowland2'], ['arid:5', 'arid5']]) { if (only && only !== name) continue;
    const p = await open(land, 1100, 720, 1);
    await set(p, { wide: false, art: true, far: true }); await p.evaluate(() => EWPage.clean('a')); await settle(p); await p.screenshot({ path: path.join(DIR, 'clean', name + '-before.png') });
    await set(p, { wide: true }); await p.screenshot({ path: path.join(DIR, 'clean', name + '-after.png') });
    await p.evaluate(() => EWPage.clean('')); await set(p, { line: true, ways: true }); await p.screenshot({ path: path.join(DIR, 'diagnostic', name + '-plots.png') }); await p.close(); }
  if (!only) for (const [w, h] of [[320, 568], [360, 740], [412, 915]]) { const p = await open('lowland:2', w, h, 2); await set(p, { wide: true, art: true, far: false });
    const q = await p.evaluate(() => { const l = EWPage.list().find(q => q.type === 'sawmill'); return l.at; }); await p.evaluate(q => { EWPage.focus(q[0], q[1], 1.8); EWPage.clean('b'); }, q); await settle(p); await p.screenshot({ path: path.join(DIR, 'clean', 'phone-' + w + '.png') });
    await p.evaluate(() => EWPage.clean('')); await set(p, { line: true }); await p.evaluate(q => EWPage.focus(q[0], q[1], 1.4), q); await settle(p); await p.screenshot({ path: path.join(DIR, 'diagnostic', 'phone-' + w + '-plots.png') }); await set(p, { line: false, need: true }); await p.screenshot({ path: path.join(DIR, 'diagnostic', 'phone-' + w + '-needs.png') }); await p.close(); }
  await browser.close(); console.log(errors.length ? errors.join('\n') : 'no page errors'); process.exit(errors.length ? 1 : 0); })();
