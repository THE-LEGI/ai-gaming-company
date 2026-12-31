// node --expose-gc tests/perf.cjs [report.json]: time and memory for 100, 1,000 and 10,000 residents
const fs = require('fs'), Id = require('..'), ms = f => { const a = process.hrtime.bigint(), v = f(); return [Number(process.hrtime.bigint() - a) / 1e6, v]; };
const out = [];
for (const n of [100, 1000, 10000]) {
  if (global.gc) global.gc(); const heap = process.memoryUsage().heapUsed, list = []; for (let i = 0, left = n; left > 0; i++) { const size = Math.min(left, 1 + (i * 7) % 5); list.push({ key: 'hh' + i, size }); left -= size; }
  const [make, R] = ms(() => { const R = Id.create('perf'); R.populate(list, { day: 0 }); return R; }); if (global.gc) global.gc();
  const kept = (process.memoryUsage().heapUsed - heap) / 1048576, [views] = ms(() => R.ids().forEach(id => R.view(id))), [save, text] = ms(() => R.save()), [load, L] = ms(() => Id.load(text)), [check, bad] = ms(() => R.check());
  const round = x => Math.round(x * 10) / 10;
  out.push({ residents: R.ids().length, generateMs: round(make), allViewsMs: round(views), saveMs: round(save), loadMs: round(load), checkMs: round(check), heapMB: round(kept), saveKB: Math.round(Buffer.byteLength(text) / 1024), loads: L.ok, contradictions: bad.length });
}
console.log(JSON.stringify(out, null, 1)); if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ node: process.version, runs: out }, null, 1) + '\n');
