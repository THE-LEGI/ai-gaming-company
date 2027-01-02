// Where do the halts come from? node hitch.cjs <game.html> <village.json> [cpu slow-down] [idle seconds]
// The recorder (probe.js) and the browser's CPU profiler run together; each halt gets the functions that ran in it. A session:
// standing still (the world clock steps), camera drives, zoom, one more building, night and day. Headless desktop, not a phone.
'use strict';
const fs = require('fs'), path = require('path'), open = require('./open.cjs');
const RATE = +process.argv[4] || 1, IDLE = +process.argv[5] || 100, OVER = RATE > 1 ? 200 : 60;
(async () => { const village = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
  const { br, page, game, errors } = await open(fs.readFileSync(process.argv[2], 'utf8'), { village, init: fs.readFileSync(path.join(__dirname, 'probe.js'), 'utf8') });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE }); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 2000 });
  await cdp.send('Profiler.start');
  const t0 = await game.evaluate(over => { const E = EFWorldPage, P = EFPerfProbe; P.start({ over }); P.wrap(EF10World, 'set', 'village set'); P.wrap(E, 'frame', 'game picture'); P.wrap(E, 'still', 'still picture'); P.wrap(E, 'setSite', 'new landscape'); P.wrap(E.env, 'setClock', 'clock set'); return performance.now(); }, OVER);
  const marks = [], at = async name => marks.push([name, await game.evaluate(t => (performance.now() - t) / 1000, t0)]);
  await at('still'); await page.waitForTimeout(IDLE * 1000);
  await at('drive'); for (let i = 0; i < 60; i++) { await game.evaluate(i => { const E = EFWorldPage, c = E.cam.get(), d = (i % 30 < 15 ? 1 : -1) * 45; E.cam.animateTo({ z: c.z, tx: c.tx + d, ty: c.ty + d }, 300); }, i); await page.waitForTimeout(350); }
  await at('zoom'); for (const z of [1.6, 1.6, .6, .6, 1.6, .6]) { await game.evaluate(z => EFWorldPage.cam.zoomBy(z), z); await page.waitForTimeout(2000); }
  await at('build'); await game.evaluate(v => { const items = v.message.efItems.concat([Object.assign({}, v.message.efItems[0], { key: 'extra', project: 'extra', at: [v.message.efItems[0].at[0] + 3, v.message.efItems[0].at[1] + 3] })]); EF10World.set(items, 1); }, village); await page.waitForTimeout(5000);
  await at('night and day'); for (const h of [22.2, 11]) { await game.evaluate(h => EFWorldPage.env.setClock(h), h); await page.waitForTimeout(5000); }
  await at('end');
  const { profile } = await cdp.send('Profiler.stop'), d = await game.evaluate(() => EFPerfProbe.data());
  // functions per halt: samples inside the halt's time window
  const nodes = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const times = []; let acc = 0; for (const dt of profile.timeDeltas) { acc += dt; times.push(acc / 1000); }
  const within = (from, to) => { const inc = new Map(); let n = 0, program = 0, gc = 0, idle = 0; for (let i = 0; i < profile.samples.length; i++) { if (times[i] < from || times[i] > to) continue; n++; let id = profile.samples[i]; const leaf = nodes.get(id).callFrame.functionName;
      if (leaf === '(program)') program++; else if (leaf === '(garbage collector)') gc++; else if (leaf === '(idle)') idle++;
      const seen = new Set(); while (id) { const f = nodes.get(id).callFrame.functionName; if (f && f[0] !== '(' && !seen.has(f)) { seen.add(f); inc.set(f, (inc.get(f) || 0) + 1); } id = parent.get(id); } }
    const pct = v => Math.round(100 * v / (n || 1)); return { browser: pct(program), gc: pct(gc), idle: pct(idle), top: [...inc].sort((a, b) => b[1] - a[1]).slice(0, 9).map(([f, v]) => f + ' ' + pct(v)) }; };
  const phase = s => marks.filter(m => m[1] <= s).pop()[0];
  console.log(JSON.stringify({ rate: RATE, seconds: d.seconds, frames: d.frames, over: d.over, heapPeakMiB: d.heapPeakMiB, memoryDrops: d.memoryDrops, haltsRecorded: d.halts.length, calls: d.calls.slice(0, 8) }));
  for (const h of d.halts.slice().sort((a, b) => b.gap - a.gap).slice(0, 16)) { const w = within(h.at * 1000 - h.gap, h.at * 1000); console.log(h.at + 's [' + phase(h.at) + '] ' + h.gap + 'ms freed ' + h.freedMiB + ' newPx ' + h.canvasMpx + ' | browser ' + w.browser + '% gc ' + w.gc + '% idle ' + w.idle + '% | ' + w.top.join(', ')); }
  if (errors.length) console.log(errors[0]); await br.close(); })();
