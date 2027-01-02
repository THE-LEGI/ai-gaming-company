// Which moving things make the renderer repaint what stands in front of them, and what does it cost? node front.cjs <game.html> <village.json>
// A temporary copy of the page records, per moving thing, the things repainted and the time. Headless desktop Chromium, not a phone.
'use strict';
const fs = require('fs'), open = require('./open.cjs');
const SIG = 'draw(); if (!f[1].length) return true;', html = fs.readFileSync(process.argv[2], 'utf8');
if (html.split(SIG).length !== 2) throw new Error('signature not found exactly once');
const patched = html.replace(SIG, 'draw(); if (!f[1].length) return true; const __t = performance.now(); (window.__front || (window.__front = [])).push([keep, f[1], __t]);');
(async () => { const { br, game, errors } = await open(patched, { village: JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) });
  console.log(await game.evaluate(() => { const E = EFWorldPage; E.mobile.auto && E.mobile.toggle(); for (let i = 0; i < 20; i++) E.frame(1 / 60); window.__front = []; const N = 120; for (let i = 0; i < N; i++) E.frame(1 / 60);
    const by = new Map(); for (const [keep, list] of __front) { const e = by.get(keep) || { calls: 0, list }; e.calls++; e.list = list; by.set(keep, e); }
    const kind = a => a.t ? 'tree' : a.o ? a.o.type : 'other', total = {}; let repaints = 0; for (const e of by.values()) for (const a of e.list) { total[kind(a)] = (total[kind(a)] || 0) + e.calls; repaints += e.calls; }
    const sizes = [...by.values()].map(e => e.list.length).sort((a, b) => b - a);
    return JSON.stringify({ movingThingsWithFront: by.size, thingsRepaintedPerPicture: Math.round(repaints / N), largestFronts: sizes.slice(0, 8), byKindPerPicture: Object.fromEntries(Object.entries(total).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +(v / N).toFixed(1)])) }); }));
  if (errors.length) console.log(errors[0]); await br.close(); })();
